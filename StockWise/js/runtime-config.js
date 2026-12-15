/* Public deployment settings: URLs only, never secrets. */
(function () {
  var localDjango = "http://localhost:8000";
  window.STOCKWISE_AUTH_API_BASE = window.STOCKWISE_AUTH_API_BASE ||
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
      ? localDjango
      : "");

  // Kept separate while the existing inventory data API is migrated. It can
  // validate a Django access token only when its JWT_SECRET matches
  // JWT_SIGNING_KEY; see DEPLOYMENT.md.
  window.STOCKWISE_DATA_API_BASE = window.STOCKWISE_DATA_API_BASE ||
    "https://stockwise-sigma-six.vercel.app";
})();
