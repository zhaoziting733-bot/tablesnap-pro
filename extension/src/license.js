/**
 * Creem License Manager (via zero-cost Cloudflare Worker proxy).
 * Never stores any Creem secret API key inside the Chrome Extension.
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

export async function getLicenseState() {
  const storage = getStorage();
  const saved = await storage.get(STORAGE_KEY);
  if (!saved || !saved.active) {
    return { active: false, key: "", instanceId: "", validatedAt: 0 };
  }

  // Revalidate silently in background if stale
  const isStale = Date.now() - (saved.validatedAt || 0) > CONFIG.REVALIDATE_INTERVAL_MS;
  if (isStale && saved.key && saved.instanceId && !CONFIG.LICENSE_API_BASE.includes("YOUR_SUBDOMAIN")) {
    validateLicenseSilent(saved.key, saved.instanceId).catch(() => {});
  }
  return saved;
}

export async function activateLicense(rawKey) {
  const key = String(rawKey || "").trim();
  if (!key || key.length < 8) {
    return { ok: false, error: "Please enter a valid license key from your Creem receipt email." };
  }

  if (CONFIG.LICENSE_API_BASE.includes("YOUR_SUBDOMAIN")) {
    return {
      ok: false,
      error: "License server URL is not configured yet. Deploy worker/ and update src/config.js."
    };
  }

  const instanceName = `TableSnap-Chrome-${navigator.platform || "Desktop"}`;
  try {
    const res = await fetch(`${CONFIG.LICENSE_API_BASE.replace(/\/$/, "")}/activate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, instance_name: instanceName })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.valid) {
      return { ok: false, error: data.error || "Invalid or already-maxed license key." };
    }

    const record = {
      active: true,
      key,
      instanceId: data.instance_id || "",
      validatedAt: Date.now()
    };
    await getStorage().set(STORAGE_KEY, record);
    return { ok: true, state: record };
  } catch (err) {
    return { ok: false, error: `Network error contacting license server: ${err.message}` };
  }
}

async function validateLicenseSilent(key, instanceId) {
  const res = await fetch(`${CONFIG.LICENSE_API_BASE.replace(/\/$/, "")}/validate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, instance_id: instanceId })
  });
  const data = await res.json().catch(() => ({}));
  const storage = getStorage();
  if (res.ok && data.valid) {
    await storage.set(STORAGE_KEY, { active: true, key, instanceId, validatedAt: Date.now() });
  } else if (res.status === 404 || res.status === 410 || data.valid === false) {
    await storage.remove(STORAGE_KEY);
  }
}

export async function deactivateLicense() {
  const storage = getStorage();
  const saved = await storage.get(STORAGE_KEY);
  if (saved && saved.key && saved.instanceId && !CONFIG.LICENSE_API_BASE.includes("YOUR_SUBDOMAIN")) {
    fetch(`${CONFIG.LICENSE_API_BASE.replace(/\/$/, "")}/deactivate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: saved.key, instance_id: saved.instanceId })
    }).catch(() => {});
  }
  await storage.remove(STORAGE_KEY);
  return { active: false };
}
