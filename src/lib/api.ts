const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://52.64.40.205:4003/api';

console.log("base url is ", process.env.NEXT_PUBLIC_API_URL);

// The API can work out the store from the host the page is opened on (<slug>.<platform domain>).
export function tenantHeader(): Record<string, string> {
  return typeof window === 'undefined' ? {} : { 'X-Tenant-Host': window.location.host };
}

// The admin panel and the POS have one common address for every store, so their requests name
// the store signed in to (its slug, saved at login under `key`). Sessions from before that fall
// back to the host.
function savedStoreHeader(key: string): Record<string, string> {
  const store = typeof window === 'undefined' ? null : localStorage.getItem(key);
  return store ? { 'X-Tenant-Slug': store } : tenantHeader();
}
export const adminTenantHeader = () => savedStoreHeader('admin_store');
export const posTenantHeader = () => savedStoreHeader('pos_store');

// tokenKey/loginPath separate tenant admins (admin_token) from super admins (platform_token).
function makeClient(tokenKey: string, loginPath: string, tenant: () => Record<string, string>) {
  async function request(path: string, options: RequestInit = {}) {
    const token = typeof window === 'undefined' ? null : localStorage.getItem(tokenKey);
    const headers: Record<string, string> = {
      ...tenant(),
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers as Record<string, string> || {}),
    };
    const res = await fetch(`${BASE}${path}`, { ...options, headers });
    if (res.status === 401 && !path.includes("/auth/")) {
      localStorage.removeItem(tokenKey);
      window.location.href = `${loginPath}?expired=1`;
      throw new Error("Session expired");
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }));
      throw new Error(err.error || 'Request failed');
    }
    return res.json();
  }

  return {
    get: (path: string) => request(path),
    post: (path: string, body: unknown) =>
      request(path, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) }),
    put: (path: string, body: unknown) =>
      request(path, { method: 'PUT', body: body instanceof FormData ? body : JSON.stringify(body) }),
    patch: (path: string, body?: unknown) =>
      request(path, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
    delete: (path: string) => request(path, { method: 'DELETE' }),
  };
}

export const api = makeClient('admin_token', '/admin/login', adminTenantHeader);
export const platformApi = makeClient('platform_token', '/platform/login', tenantHeader);

export const UPLOADS = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5001';
