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
  // Replace with your live Creem Checkout Link (e.g., https://www.creem.io/payment/prod_xxxxx)
  CHECKOUT_URL: "https://www.creem.io/payment/YOUR_CREEM_PRODUCT_ID",
  // Replace with your deployed Cloudflare Worker URL (e.g., https://tablesnap-license.YOUR_SUBDOMAIN.workers.dev)
  LICENSE_API_BASE: "https://tablesnap-license.YOUR_SUBDOMAIN.workers.dev",
  // Re-validate active license against Creem every 7 days
  REVALIDATE_INTERVAL_MS: 7 * 24 * 60 * 60 * 1000,
  // Support contact email displayed inside the Pro modal
  SUPPORT_EMAIL: "support@tablesnappro.dev"
};
