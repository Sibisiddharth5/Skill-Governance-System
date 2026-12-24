// SGS API fetch wrapper for FastAPI backend

const BASE_URL = import.meta.env.VITE_API_URL || "";

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean>;
}

let refreshPromise: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  const refresh = localStorage.getItem("sgs_refresh");
  if (!refresh) return false;
  try {
    const res = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refresh }),
    });
    if (!res.ok) {
      localStorage.removeItem("sgs_token");
      localStorage.removeItem("sgs_refresh");
      return false;
    }
    const data = await res.json();
    localStorage.setItem("sgs_token", data.access_token);
    if (data.refresh_token) localStorage.setItem("sgs_refresh", data.refresh_token);
    return true;
  } catch {
    return false;
  }
}

function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = tryRefresh().finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}

export async function apiFetch<T = any>(path: string, options: RequestOptions = {}, _retried = false): Promise<T> {
  const { params, headers, ...restOptions } = options;

  let url = `${BASE_URL}${path}`;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null) {
        searchParams.append(key, String(val));
      }
    });
    url += `?${searchParams.toString()}`;
  }

  const reqHeaders = new Headers(headers);
  const token = localStorage.getItem("sgs_token");
  if (token) {
    reqHeaders.set("Authorization", `Bearer ${token}`);
  }

  if (!(restOptions.body instanceof FormData) && !reqHeaders.has("Content-Type")) {
    reqHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...restOptions,
    headers: reqHeaders,
  });

  // Access token expired → rotate refresh token once and retry
  if (response.status === 401 && !_retried && !path.includes("/auth/")) {
    if (await refreshSession()) {
      return apiFetch<T>(path, options, true);
    }
  }

  if (!response.ok) {
    let errorMessage = `HTTP error! Status: ${response.status}`;
    try {
      const errorData = await response.json();
      errorMessage = errorData.detail || errorData.message || errorMessage;
    } catch (e) {
      errorMessage = response.statusText || errorMessage;
    }
    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}
