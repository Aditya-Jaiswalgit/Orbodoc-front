const configuredApiUrl =
  import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || "";
const isLocalDevelopmentApi = /^https?:\/\/(?:localhost|127\.0\.0\.1):5000\/api\/?$/i.test(
  configuredApiUrl,
);

const rawApiUrl =
  import.meta.env.DEV && (!configuredApiUrl || isLocalDevelopmentApi)
    ? "/api"
    : configuredApiUrl || "/api";

export const API_ROOT = rawApiUrl.replace(/\/+$/, "");
export const API_ORIGIN = API_ROOT.replace(/\/api$/, "");
export const API_LOADING_EVENT = "orbodoc:api-loading";

const LEGACY_API_ROOT = "http://localhost:5000/api";
const LEGACY_RELATIVE_API_PATHS = ["/appointments"];
let unauthorizedRedirectSuppressedUntil = 0;

export const suppressUnauthorizedRedirects = (durationMs = 2500) => {
  unauthorizedRedirectSuppressedUntil = Math.max(
    unauthorizedRedirectSuppressedUntil,
    Date.now() + durationMs,
  );
};

const isLoginRequest = (url: string) =>
  url.includes("/auth/patient/login") ||
  url.includes("/auth/staff/login") ||
  url.includes("/auth/login") ||
  url.includes("/auth/signin");

export const clearStoredAuthSession = () => {
  sessionStorage.clear();
  localStorage.removeItem("token");
  localStorage.removeItem("accessToken");
  localStorage.removeItem("authToken");
  localStorage.removeItem("auth_token");
};

export const handleUnauthorizedApiResponse = (url: string, status: number) => {
  if (Date.now() < unauthorizedRedirectSuppressedUntil) return;

  const hasActiveSession = Boolean(
    sessionStorage.getItem("token") ||
      sessionStorage.getItem("accessToken") ||
      localStorage.getItem("token") ||
      localStorage.getItem("auth_token"),
  );

  if (status !== 401 || !hasActiveSession || isLoginRequest(url)) return;

  clearStoredAuthSession();
  if (window.location.pathname !== "/login") {
    window.location.replace("/login");
  }
};

const rewriteLegacyUrl = (input: string) => {
  const legacyRelativePath = LEGACY_RELATIVE_API_PATHS.find(
    (path) =>
      input === path ||
      input.startsWith(`${path}?`) ||
      input.startsWith(`${path}/`),
  );

  // Older appointment screens called the frontend origin directly. Keep page
  // navigation at /appointments untouched while correcting window.fetch calls.
  if (legacyRelativePath) {
    return `${API_ROOT}${input}`;
  }
  if (input.startsWith(LEGACY_API_ROOT)) {
    return `${API_ROOT}${input.slice(LEGACY_API_ROOT.length)}`;
  }
  if (input.startsWith("http://localhost:5000")) {
    return `${API_ORIGIN}${input.slice("http://localhost:5000".length)}`;
  }
  return input;
};

export const installApiBaseRewrite = () => {
  const currentWindow = window as Window & {
    __apiRewriteInstalled?: boolean;
  };

  if (currentWindow.__apiRewriteInstalled) return;
  currentWindow.__apiRewriteInstalled = true;

  const originalFetch = window.fetch.bind(window);
  let pendingGetRequests = 0;

  const notifyLoading = () => {
    window.dispatchEvent(
      new CustomEvent(API_LOADING_EVENT, {
        detail: { pending: pendingGetRequests },
      }),
    );
  };

  const trackRequest = (url: string, method: string, request: () => Promise<Response>) => {
    const isApiGet = method.toUpperCase() === "GET" && (
      url.startsWith(API_ROOT) ||
      url.startsWith(API_ORIGIN) ||
      url.includes("/api/")
    );

    if (!isApiGet) return request();

    pendingGetRequests += 1;
    notifyLoading();

    return request().finally(() => {
      pendingGetRequests = Math.max(0, pendingGetRequests - 1);
      notifyLoading();
    });
  };

  const runRequest = (
    url: string,
    method: string,
    request: () => Promise<Response>,
  ) =>
    trackRequest(url, method, request).then((response) => {
      handleUnauthorizedApiResponse(url, response.status);
      return response;
    });

  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    const method = init?.method || (input instanceof Request ? input.method : "GET");

    if (typeof input === "string") {
      const rewritten = rewriteLegacyUrl(input);
      return runRequest(rewritten, method, () => originalFetch(rewritten, init));
    }
    if (input instanceof URL) {
      const rewritten = rewriteLegacyUrl(input.toString());
      return runRequest(rewritten, method, () => originalFetch(new URL(rewritten), init));
    }
    if (input instanceof Request) {
      const rewritten = rewriteLegacyUrl(input.url);
      if (rewritten !== input.url) {
        const request = new Request(rewritten, input);
        return runRequest(rewritten, method, () => originalFetch(request, init));
      }
      return runRequest(input.url, method, () => originalFetch(input, init));
    }
    return originalFetch(input as RequestInfo, init);
  }) as typeof window.fetch;
};


