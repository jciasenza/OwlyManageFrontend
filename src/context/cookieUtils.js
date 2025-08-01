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
  document.cookie = `autenticator_user=${encodeURIComponent(JSON.stringify(user))};domain=.aulasneo.com;path=/;secure;SameSite=None`;
}
