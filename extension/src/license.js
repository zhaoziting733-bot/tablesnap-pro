/**
 * Zero-backend License Manager supporting Gumroad (/v2/licenses/verify, no secret key needed)
 * with optional Cloudflare Worker Creem fallback.
 */
import { CONFIG } from "./config.js";

const STORAGE_KEY = "tablesnap_pro_license_v1";

function getStorage() {
  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
    return {
      get: (key) => new Promise((resolve) => chrome.storage.local.get([key], (res) => resolve(res[key] || null))),
      set: (key, val) => new Promise((resolve) => chrome.storage.local.set({ [key]: val }, resolve)),
      remove: (key) => new Promise((resolve) => chrome.storage.local.remove([key], resolve))
    };
  }
  return {
    get: async (key) => {
      try {
        return JSON.parse(localStorage.getItem(key) || "null");
      } catch {
        return null;
      }
    },
    set: async (key, val) => localStorage.setItem(key, JSON.stringify(val)),
    remove: async (key) => localStorage.removeItem(key)
  };
}

async function verifyGumroad(key, incrementUses) {
  if (!CONFIG.GUMROAD_PRODUCT_ID) {
    return { ok: false, error: "Product license ID not configured yet." };
  }
  const params = new URLSearchParams({
    product_id: CONFIG.GUMROAD_PRODUCT_ID,
    license_key: key,
    increment_uses_count: incrementUses ? "true" : "false"
  });
  const res = await fetch("https://api.gumroad.com/v2/licenses/verify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString()
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    return { ok: false, error: data.message || "Invalid license key." };
  }
  const p = data.purchase || {};
  if (p.refunded || p.chargebacked) {
    return { ok: false, error: "This license was refunded or cancelled." };
  }
  if (incrementUses && typeof data.uses === "number" && data.uses > (CONFIG.MAX_LICENSE_USES || 5)) {
    return { ok: false, error: `License activation limit (${CONFIG.MAX_LICENSE_USES || 5} devices) reached.` };
  }
  return { ok: true, instanceId: p.sale_id || p.id || "gumroad" };
}

export async function getLicenseState() {
  const storage = getStorage();
  const saved = await storage.get(STORAGE_KEY);
  if (!saved || !saved.active) {
    return { active: false, key: "", instanceId: "", validatedAt: 0 };
  }

  const isStale = Date.now() - (saved.validatedAt || 0) > CONFIG.REVALIDATE_INTERVAL_MS;
  if (isStale && saved.key) {
    revalidateSilent(saved.key, saved.instanceId).catch(() => {});
  }
  return saved;
}

export async function activateLicense(rawKey) {
  const key = String(rawKey || "").trim();
  if (!key || key.length < 8) {
    return { ok: false, error: "Please paste the license key from your purchase receipt email." };
  }

  try {
    if (CONFIG.LICENSE_PROVIDER === "gumroad" && CONFIG.GUMROAD_PRODUCT_ID) {
      const check = await verifyGumroad(key, true);
      if (!check.ok) return check;
      const record = { active: true, key, instanceId: check.instanceId, validatedAt: Date.now() };
      await getStorage().set(STORAGE_KEY, record);
      return { ok: true, state: record };
    }

    if (CONFIG.LICENSE_API_BASE.includes("YOUR_SUBDOMAIN")) {
      return { ok: false, error: "License server is not configured yet." };
    }

    const instanceName = `TableSnap-Chrome-${navigator.platform || "Desktop"}`;
    const res = await fetch(`${CONFIG.LICENSE_API_BASE.replace(/\/$/, "")}/activate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, instance_name: instanceName })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.valid) {
      return { ok: false, error: data.error || "Invalid or maxed license key." };
    }

    const record = { active: true, key, instanceId: data.instance_id || "", validatedAt: Date.now() };
    await getStorage().set(STORAGE_KEY, record);
    return { ok: true, state: record };
  } catch (err) {
    return { ok: false, error: `Network error verifying license: ${err.message}` };
  }
}

async function revalidateSilent(key, instanceId) {
  const storage = getStorage();
  if (CONFIG.LICENSE_PROVIDER === "gumroad" && CONFIG.GUMROAD_PRODUCT_ID) {
    const check = await verifyGumroad(key, false);
    if (check.ok) {
      await storage.set(STORAGE_KEY, { active: true, key, instanceId, validatedAt: Date.now() });
    } else if (/invalid|refunded|cancelled/i.test(check.error || "")) {
      await storage.remove(STORAGE_KEY);
    }
    return;
  }

  if (CONFIG.LICENSE_API_BASE.includes("YOUR_SUBDOMAIN") || !instanceId) return;
  const res = await fetch(`${CONFIG.LICENSE_API_BASE.replace(/\/$/, "")}/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, instance_id: instanceId })
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.valid) {
    await storage.set(STORAGE_KEY, { active: true, key, instanceId, validatedAt: Date.now() });
  } else if (res.status === 404 || res.status === 410 || data.valid === false) {
    await storage.remove(STORAGE_KEY);
  }
}

export async function deactivateLicense() {
  const storage = getStorage();
  const saved = await storage.get(STORAGE_KEY);
  if (
    CONFIG.LICENSE_PROVIDER !== "gumroad" &&
    saved &&
    saved.key &&
    saved.instanceId &&
    !CONFIG.LICENSE_API_BASE.includes("YOUR_SUBDOMAIN")
  ) {
    fetch(`${CONFIG.LICENSE_API_BASE.replace(/\/$/, "")}/deactivate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: saved.key, instance_id: saved.instanceId })
    }).catch(() => {});
  }
  await storage.remove(STORAGE_KEY);
  return { active: false };
}
