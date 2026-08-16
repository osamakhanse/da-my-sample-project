import axios from "axios";
import Swal from "sweetalert2";
import router from '../router';
import { saveClientPortalRedirect, clearClientPortalHome } from '@/utils/client-portal-redirect';

const API_URL = "http://localhost:8080";

const LOGIN_URL = "/api/v1/auth/login";
const REFRESH_URL = "/api/v1/auth/refresh";
const LOGOUT_URL = "/api/v1/auth/logout";
const AUTH_REDIRECT = "/auth/boxed-signin";

// Frontend pathnames that must never redirect to the employee login page.
// Client portal includes nested room/line routes under /client/procurement/:uuid/...
const PUBLIC_PATH_PATTERN = /^\/client-response\/\d+$|^\/client\/procurement\/[^/]+(?:\/.*)?$|^\/contractor\/procurement\/[^/]+(?:\/.*)?$/;

// API endpoints callable without an access token
const PUBLIC_API_PATTERNS = [
  LOGIN_URL,
  REFRESH_URL,
  /\/api\/v1\/clients\/procurements\/[^/]+\/verify-email$/,
  /\/api\/v1\/clients\/procurements\/[^/]+\/verify-otp$/,
  /\/api\/v1\/clients\/procurements\/[^/]+\/setup-account$/,
  /\/api\/v1\/contractor\/procurements\/public\/[^/]+$/,
  /\/api\/v1\/contractor\/procurements\/public\/.+\/items\/.+\/attachments$/,
  /\/api\/v1\/files\/download/,
];

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

let isRefreshing = false;
let refreshSubscribers = [];
// When true, in-flight refresh must not rewrite tokens after an intentional logout
let authSessionInvalidated = false;

const getRequestPath = (url = "") => {
  if (!url) return "";
  try {
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return new URL(url).pathname;
    }
  } catch {
    // fall through
  }
  return url;
};

const isPublicApiUrl = (url = "") => {
  const path = getRequestPath(url);
  return PUBLIC_API_PATTERNS.some((pattern) => {
    if (typeof pattern === "string") {
      return path.includes(pattern);
    }
    return pattern.test(path);
  });
};

const isLogoutApiUrl = (url = "") => getRequestPath(url).includes(LOGOUT_URL);

const isPublicPathname = (pathname = "") => {
  return PUBLIC_PATH_PATTERN.test(pathname);
};

/** True for any client-portal URL, including nested /rooms and /lines paths. */
export const isClientPortalPathname = (pathname = "") => {
  return /^\/client\/procurement\/[^/]+(?:\/.*)?$/.test(pathname);
};

/** Base share-link path (/client/procurement/:uuid) for returning to portal auth. */
const getClientPortalBasePath = (pathname = "") => {
  const match = pathname.match(/^(\/client\/procurement\/[^/]+)/);
  return match ? match[1] : null;
};

const stripAuthorizationHeader = (config) => {
  if (!config?.headers) return;
  if (typeof config.headers.delete === "function") {
    config.headers.delete("Authorization");
    config.headers.delete("authorization");
  } else {
    delete config.headers.Authorization;
    delete config.headers.authorization;
  }
};

const subscribeTokenRefresh = (cb) => {
  refreshSubscribers.push(cb);
};

/** Notify waiters with a token (success) or null (failure/logout) so queued promises always settle. */
const flushRefreshSubscribers = (token) => {
  const subscribers = refreshSubscribers;
  refreshSubscribers = [];
  subscribers.forEach((cb) => {
    try {
      cb(token);
    } catch (e) {
      console.error("Refresh subscriber callback failed:", e);
    }
  });
};

const onRefreshed = (token) => {
  flushRefreshSubscribers(token);
};

const rejectRefreshSubscribers = () => {
  flushRefreshSubscribers(null);
};

/** Block refresh from resurrecting a session; keep tokens so logout API can still run. */
export const beginAuthSessionLogout = () => {
  authSessionInvalidated = true;
  isRefreshing = false;
  rejectRefreshSubscribers();
};

/** Clear tokens and interceptor refresh state. */
export const clearAuthSession = () => {
  authSessionInvalidated = true;
  isRefreshing = false;
  rejectRefreshSubscribers();
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  clearClientPortalHome();
  if (api.defaults?.headers?.common) {
    delete api.defaults.headers.common.Authorization;
    delete api.defaults.headers.common.authorization;
  }
};

/** Call after a successful login so subsequent refreshes are allowed again. */
export const markAuthSessionActive = () => {
  authSessionInvalidated = false;
};

const redirectToLogin = () => {
  clearAuthSession();

  const pathname = window.location.pathname;

  // Client portal: never send external clients to the employee /auth/boxed-signin page.
  // Preserve deep-link fullPath (incl. ?roomId=&itemId=) for restore after re-auth.
  if (isClientPortalPathname(pathname)) {
    const fullPath = pathname + (window.location.search || "");
    saveClientPortalRedirect(fullPath);
    const portalBase = getClientPortalBasePath(pathname);
    // Prefer sheet root + original query (email deep links); nested path still stored for restore
    const search = window.location.search || "";
    const target = (portalBase || pathname) + search;
    if (`${window.location.pathname}${window.location.search}` !== target) {
      window.location.assign(target);
    } else {
      window.location.reload();
    }
    return Promise.reject(new Error("Client portal session expired - showing portal auth"));
  }

  if (isPublicPathname(pathname)) {
    return Promise.reject(new Error("Public route - no redirect"));
  }

  if (router.currentRoute.value.path !== AUTH_REDIRECT) {
    router.push(AUTH_REDIRECT);
  }
  return Promise.reject(new Error("Session expired - redirecting to login"));
};

api.interceptors.request.use(
  (config) => {
    if (isPublicApiUrl(config.url)) {
      // Never attach a previous user's Bearer token to login / verify / setup / refresh
      stripAuthorizationHeader(config);
      return config;
    }

    // After logout starts, block everything except the logout call itself
    if (authSessionInvalidated && !isLogoutApiUrl(config.url)) {
      return Promise.reject(new Error("Auth session cleared"));
    }

    const accessToken = localStorage.getItem("accessToken");
    if (!accessToken) {
      return redirectToLogin();
    }

    config.headers["Authorization"] = `Bearer ${accessToken}`;
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (!error.config || isPublicApiUrl(error.config.url)) {
      return Promise.reject(error);
    }

    const originalRequest = error.config;

    if (originalRequest._retry || getRequestPath(originalRequest.url).includes(REFRESH_URL)) {
      return Promise.reject(error);
    }

    if (authSessionInvalidated) {
      return Promise.reject(error);
    }

    if (error.response && error.response.status === 403) {
      // 403 = Forbidden: user is authenticated but lacks permission.
      // NEVER treat this as an expired token — do not refresh or logout.
      const data = error.response.data;
      const message =
        (typeof data === "string" && data.trim()) ||
        data?.description ||
        data?.message ||
        "You don't have permission to perform this action.";
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "warning",
        title: message,
        showConfirmButton: false,
        timer: 3500,
        timerProgressBar: true,
        customClass: { container: "toast" },
      });
      return Promise.reject(error);
    }

    if (error.response && error.response.status === 401) {
      const refreshToken = localStorage.getItem("refreshToken");

      if (!refreshToken) {
        return redirectToLogin();
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          subscribeTokenRefresh((token) => {
            if (authSessionInvalidated || !token) {
              reject(error);
              return;
            }
            originalRequest.headers.Authorization = `Bearer ${token}`;
            resolve(api(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await api.post(REFRESH_URL, { refreshToken });

        // Logout won the race — do not resurrect the previous session
        if (authSessionInvalidated) {
          isRefreshing = false;
          rejectRefreshSubscribers();
          return Promise.reject(new Error("Auth session cleared"));
        }

        localStorage.setItem("accessToken", data.token);
        if (data.refreshToken) {
          localStorage.setItem("refreshToken", data.refreshToken);
        }

        originalRequest.headers.Authorization = `Bearer ${data.token}`;
        isRefreshing = false;
        onRefreshed(data.token);

        return api(originalRequest);
      } catch (refreshError) {
        console.error("Token refresh failed:", refreshError);
        isRefreshing = false;
        // Settle queued requests before redirect clears session state
        rejectRefreshSubscribers();
        return redirectToLogin();
      }
    }

    return Promise.reject(error);
  }
);

export default api;
