// cookieUtils.js
// Utilidades para manejar el usuario en cookies

export function getUserCookie() {
  try {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; autenticator_user=`);
    if (parts.length === 2) {
      return JSON.parse(decodeURIComponent(parts.pop().split(";").shift()));
    }
  } catch {
    return null;
  }
  return null;
}

export function setUserCookie(user) {
  const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const domain = isLocalhost ? "" : "domain=.aulasneo.com;";
  document.cookie = `autenticator_user=${encodeURIComponent(JSON.stringify(user))};${domain}path=/;secure;SameSite=None`;
}

export function removeUserCookie() {
  const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const domain = isLocalhost ? "" : "domain=.aulasneo.com;";
  document.cookie = `autenticator_user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; ${domain}path=/; secure; SameSite=None`;
}
