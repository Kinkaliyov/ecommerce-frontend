const API_BASE = "http://localhost:1515";

function appPath(relativeFromRoot) {
  const script = document.querySelector('script[src*="api.js"]');
  const src = script ? script.getAttribute("src") : "api.js";
  const base = src.replace(/api\.js(\?.*)?$/, "");
  return base + relativeFromRoot;
}

function currentPagePath() {
  return window.location.pathname.replace(/\\/g, "/");
}

function isLoginPage() {
  return currentPagePath().endsWith("/login/login.html");
}

function redirectToLogin() {
  if (isLoginPage()) return;
  window.location.href = appPath("login/login.html");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatMoney(value) {
  const number = Number(value);
  return Number.isFinite(number) ? `$${number.toFixed(2)}` : "$0.00";
}

function starRating(value) {
  const full = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
  return "★".repeat(full) + "☆".repeat(5 - full);
}

function productImageSrc(productId) {
  return `${API_BASE}/api/products/${productId}/image`;
}

function productTitle(product) {
  return [product.brand, product.model].filter(Boolean).join(" ");
}

function readErrorMessage(data, fallback) {
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (data.errors && typeof data.errors === "object") {
    const details = Object.values(data.errors).filter(Boolean);
    if (details.length) return details.join(", ");
  }
  return data.message || fallback;
}

// ---------- Error toast (replaces blocking window.alert for API errors) ----------
// A single Bootstrap alert pinned to the top-right corner. Everything is styled
// inline on purpose: no CSS file is touched, so the original design stays intact.
let errorToastTimer = null;
let errorToastHideTimer = null;

function hideErrorToast(toast) {
  if (!toast) return;
  window.clearTimeout(errorToastHideTimer);
  toast.style.opacity = "0";
  toast.style.transform = "translateX(24px)";
  errorToastHideTimer = window.setTimeout(() => toast.remove(), 250);
}

function showError(message) {
  const text =
    message == null || message === ""
      ? "Something went wrong. Please try again."
      : String(message);

  let toast = document.getElementById("appErrorToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "appErrorToast";
    toast.className = "alert alert-danger shadow";
    toast.setAttribute("role", "alert");
    toast.setAttribute("aria-live", "assertive");
    Object.assign(toast.style, {
      position: "fixed",
      top: "20px",
      right: "20px",
      zIndex: "9999",
      minWidth: "300px",
      display: "flex",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: "12px",
      margin: "0",
      opacity: "0",
      transform: "translateX(24px)",
      transition: "opacity 0.25s ease, transform 0.25s ease",
    });

    const messageNode = document.createElement("span");
    messageNode.className = "error-toast-message";

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "btn-close";
    closeButton.setAttribute("aria-label", "Close");
    closeButton.addEventListener("click", () => {
      window.clearTimeout(errorToastTimer);
      hideErrorToast(toast);
    });

    toast.append(messageNode, closeButton);
    document.body.appendChild(toast);
    // Force a reflow so the first appearance is animated too.
    void toast.offsetWidth;
  }

  // textContent (not innerHTML) so server messages can never inject markup.
  toast.querySelector(".error-toast-message").textContent = text;

  window.clearTimeout(errorToastHideTimer);
  window.clearTimeout(errorToastTimer);
  toast.style.opacity = "1";
  toast.style.transform = "translateX(0)";
  errorToastTimer = window.setTimeout(() => hideErrorToast(toast), 4000);

  return toast;
}

async function parseApiResponse(response, skipAuthRedirect) {
  if (response.status === 204) return null;

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  const hasToken = Boolean(localStorage.getItem("token"));
  // This backend never answers with 401: a missing or expired bearer token is
  // rejected by Spring Security's entry point with "403" and an EMPTY body.
  // So: 401, or 403 with an empty body, means "no valid session" -> drop the
  // stored session and send the user to the login page.
  // A 403 that carries a JSON error body (e.g. "You can only manage your own
  // products") is a real permission error for a logged-in user, so the session
  // is kept and the server message is shown to the caller.
  const unauthorized = response.status === 401;
  const forbiddenWithoutSession =
    response.status === 403 && (!hasToken || !text);

  if (!skipAuthRedirect && (unauthorized || forbiddenWithoutSession)) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    redirectToLogin();
    throw new Error("Session expired. Please log in again.");
  }

  if (!response.ok) {
    throw new Error(readErrorMessage(data, response.statusText || "Request failed"));
  }

  return data;
}

async function apiRequest(endpoint, method = "GET", body = null) {
  const headers = { Accept: "application/json" };
  const token = localStorage.getItem("token");
  if (token) headers.Authorization = `Bearer ${token}`;

  const init = { method, headers };
  if (body !== null && body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, init);
  const isAuthCall = endpoint.startsWith("/api/auth/");
  return parseApiResponse(response, isAuthCall);
}

async function apiUpload(endpoint, formData) {
  const headers = {};
  const token = localStorage.getItem("token");
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE}${endpoint}`, {
    method: "POST",
    headers,
    body: formData,
  });
  return parseApiResponse(response, false);
}

function saveSession(authResponse) {
  localStorage.setItem("token", authResponse.token);
  localStorage.setItem("user", JSON.stringify(authResponse.user || null));
}

function currentUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function requireAuth() {
  if (!localStorage.getItem("token")) {
    redirectToLogin();
    return false;
  }
  return true;
}

function setupAuthUI() {
  const token = localStorage.getItem("token");
  const user = currentUser();
  const loginBtn = document.getElementById("loginBtn");
  const logoutBtn = document.getElementById("logoutBtn");
  const usernameDisplay = document.getElementById("usernameDisplay");

  if (usernameDisplay) {
    usernameDisplay.textContent = user && token ? user.username : "";
  }
  if (loginBtn) loginBtn.style.display = token ? "none" : "";
  if (logoutBtn) {
    logoutBtn.style.display = token ? "" : "none";
    logoutBtn.addEventListener("click", (event) => {
      event.preventDefault();
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      redirectToLogin();
    });
  }
}

// Shows the "Create Product" button only for SELLER / ADMIN users.
// `createProductPath` is a path relative to the project root (where api.js lives).
function setupCreateProductButton(createProductPath = "newproduct.html") {
  const button = document.getElementById("createProductBtn");
  if (!button) return;

  const user = currentUser();
  const hasToken = Boolean(localStorage.getItem("token"));
  const canCreateProduct = Boolean(
    hasToken && user && (user.role === "SELLER" || user.role === "ADMIN")
  );

  button.classList.toggle("d-none", !canCreateProduct);
  button.style.display = canCreateProduct ? "" : "none";

  if (canCreateProduct) {
    button.addEventListener("click", () => {
      window.location.href = appPath(createProductPath);
    });
  }
}

document.addEventListener("DOMContentLoaded", setupAuthUI);
