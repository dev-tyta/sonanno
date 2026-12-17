/* Sonanno api.js: talking to the server. The site works without it: S.api.on is false when no server address is set.
   The address comes from <meta name="sonanno-api">, written by tools/build.mjs from SONANNO_API. */
(function (root) {
  'use strict';
  const S = (root.Sonanno = root.Sonanno || {}), KEY = 'sonanno:token';
  const meta = root.document && document.querySelector('meta[name=sonanno-api]');
  /* on this computer only, a server address can also come from localStorage 'sonanno:api', so local tries need no rebuild */
  const local = () => { try { return root.location && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? localStorage.getItem('sonanno:api') : ''; } catch (e) { return ''; } };
  const raw = (meta && meta.content) || local() || '', base = raw === '/' ? '' : raw.replace(/\/+$/, ''); // "/": the server shares this address
  const get = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const set = (t) => { try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch (e) { /* private mode: signed in for this page only */ } };
  const signedIn = () => !!(raw && get());

  class ApiError extends Error {
    constructor(status, body) { super((body && body.error && body.error.message) || 'Something went wrong. Try again.'); this.status = status; this.code = body && body.error ? body.error.code : 'network'; this.body = body || {}; }
  }

  /* one request. Throws ApiError with .code; a lost sign-in clears the token */
  async function call(method, path, body) {
    let res;
    try {
      const t = get(), bearer = t && t !== 'cookie'; // on the same address the server keeps the sign-in in a cookie the page cannot read
      res = await fetch(base + path, { method, credentials: base ? 'omit' : 'same-origin', headers: { ...(bearer ? { Authorization: 'Bearer ' + t } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    } catch (e) { throw new ApiError(0, { error: { code: 'offline', message: 'No connection. Your work is kept on this device.' } }); }
    const out = res.status === 204 ? {} : await res.json().catch(() => ({}));
    if (res.status === 401) set(null);
    if (!res.ok) throw new ApiError(res.status, out);
    return out;
  }

  const ask = (email) => call('POST', '/v1/auth/otp/request', { email });
  async function verify(email, code, name) { const out = await call('POST', '/v1/auth/otp/verify', { email, code, name }); set(out.token || 'cookie'); return out.user; }
  /* signing out also clears this device, so the next person on a shared computer sees nothing */
  async function signOut() {
    try { await call('POST', '/v1/auth/logout'); } catch (e) { /* the token goes either way */ }
    set(null);
    if (S.review) S.review.clear();
    if (S.keep) await S.keep.clear().catch(() => {});
    try { localStorage.removeItem('sonanno:left'); } catch (e) { /* nothing kept */ }
  }

  S.api = { on: !!raw, base, ApiError, call, ask, verify, signOut, signedIn, me: () => call('GET', '/v1/me') };
})(typeof globalThis !== 'undefined' ? globalThis : this);
