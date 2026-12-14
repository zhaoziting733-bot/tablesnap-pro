/**
 * Zero-cost Cloudflare Worker proxy for Creem License Key verification.
 * Keeps CREEM_API_KEY strictly server-side while supporting Chrome Extension clients.
 *
 * Deploy in 2 minutes:
 *   cd worker
 *   npx wrangler login
 *   npx wrangler secret put CREEM_API_KEY
 *   npx wrangler deploy
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...CORS_HEADERS
    }
  });
}

async function callCreem(env, path, payload) {
  if (!env.CREEM_API_KEY) {
    return { status: 500, data: { valid: false, error: "Server CREEM_API_KEY not configured." } };
  }
  const baseUrl = env.CREEM_TEST_MODE === "true"
    ? "https://test-api.creem.io"
    : "https://api.creem.io";

  const res = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": env.CREEM_API_KEY
    },
    body: JSON.stringify(payload)
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return jsonResponse({ ok: true, service: "tablesnap-license-worker" });
    }

    if (request.method !== "POST") {
      return jsonResponse({ valid: false, error: "Method not allowed" }, 405);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ valid: false, error: "Invalid JSON body" }, 400);
    }

    const key = String(body.key || "").trim();
    if (!key) {
      return jsonResponse({ valid: false, error: "Missing license key" }, 400);
    }

    if (url.pathname === "/activate") {
      const instanceName = String(body.instance_name || "TableSnap-Chrome").slice(0, 80);
      const { status, data } = await callCreem(env, "/v1/licenses/activate", {
        key,
        instance_name: instanceName
      });

      if (status >= 200 && status < 300) {
        const instanceId = data?.instance?.id || data?.instance_id || "";
        return jsonResponse({
          valid: true,
          status: data?.status || "active",
          instance_id: instanceId
        });
      }
      return jsonResponse(
        { valid: false, error: data?.message || data?.error || "License activation failed" },
        status
      );
    }

    if (url.pathname === "/validate") {
      const instanceId = String(body.instance_id || "").trim();
      if (!instanceId) {
        return jsonResponse({ valid: false, error: "Missing instance_id" }, 400);
      }
      const { status, data } = await callCreem(env, "/v1/licenses/validate", {
        key,
        instance_id: instanceId
      });

      const isActive = status >= 200 && status < 300 && data?.status !== "expired" && data?.status !== "disabled";
      return jsonResponse(
        { valid: isActive, status: data?.status || (isActive ? "active" : "invalid") },
        isActive ? 200 : status
      );
    }

    if (url.pathname === "/deactivate") {
      const instanceId = String(body.instance_id || "").trim();
      if (!instanceId) {
        return jsonResponse({ ok: true });
      }
      const { status, data } = await callCreem(env, "/v1/licenses/deactivate", {
        key,
        instance_id: instanceId
      });
      return jsonResponse({ ok: status >= 200 && status < 300, data }, status >= 200 && status < 300 ? 200 : status);
    }

    return jsonResponse({ valid: false, error: "Not found" }, 404);
  }
};
