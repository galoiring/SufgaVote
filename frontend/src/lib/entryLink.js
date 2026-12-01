// Fragments stay on the device when the browser requests the page.
export function loginUrlFor(code) {
  const url = new URL('/login', window.location.origin);
  url.hash = new URLSearchParams({ pass: code }).toString();
  return url.href;
}

export function codeFromInput(value) {
  const text = value.trim();
  if (/^[a-z0-9]{6}$/i.test(text.replace(/[ -]/g, ''))) return text.replace(/[ -]/g, '').toUpperCase();
  try {
    const url = new URL(text);
    if (url.origin !== window.location.origin || url.pathname !== '/login') return '';
    const pass = new URLSearchParams(url.hash.slice(1)).get('pass') || url.searchParams.get('code') || '';
    return /^[a-z0-9]{6}$/i.test(pass) ? pass.toUpperCase() : '';
  } catch {
    return '';
  }
}
