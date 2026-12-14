/**
 * TableSnap Pro Configuration
 * Replace CHECKOUT_URL and LICENSE_API_BASE after creating your Creem product
 * and deploying worker/src/index.js to Cloudflare Workers (free tier).
 */
export const CONFIG = {
  APP_NAME: "TableSnap Pro",
  VERSION: "1.0.0",
  FREE_ROW_LIMIT: 50,
  PRICE_LABEL: "$9 one-time",
  // Checkout Link for TableSnap Pro — Lifetime License ($9 one-time)
  CHECKOUT_URL: "https://zhaozit.gumroad.com/l/tablesnap-pro",
  // Gumroad public license verification (zero-backend, no secret API key needed)
  LICENSE_PROVIDER: "gumroad",
  GUMROAD_PRODUCT_ID: "bT8w3NWlRwmzyN-D_tkyRg==",
  MAX_LICENSE_USES: 5,
  // Optional Creem license worker fallback
  LICENSE_API_BASE: "https://tablesnap-license.YOUR_SUBDOMAIN.workers.dev",
  // Re-validate active license against Creem every 7 days
  REVALIDATE_INTERVAL_MS: 7 * 24 * 60 * 60 * 1000,
  // Support contact email displayed inside the Pro modal
  SUPPORT_EMAIL: "support@tablesnappro.dev"
};
