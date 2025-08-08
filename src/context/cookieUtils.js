// cookieUtils.js
// Utilidades para manejar el usuario en cookies

export function getUserCookie() {
  try {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; autenticator_user=`);
    if (parts.length === 2) {
      const userData = JSON.parse(decodeURIComponent(parts.pop().split(";").shift()));
      
      // Validar integridad básica de los datos
      if (userData && typeof userData === 'object' && (userData.email || userData.username)) {
        return userData;
      } else {
        console.warn('Invalid user data in cookie, clearing it');
        removeUserCookie();
        return null;
      }
    }
  } catch (error) {
    console.warn('Error parsing user cookie:', error);
    removeUserCookie();
    return null;
  }
  return null;
}

// Función para validar la integridad de los datos de usuario
export function validateUserData(userData) {
  if (!userData || typeof userData !== 'object') {
    return false;
  }
  
  // Validaciones básicas
  const hasValidIdentifier = userData.email || userData.username;
  const hasValidAuth = userData.access || userData.token;
  
  return hasValidIdentifier && hasValidAuth;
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

// Función para limpiar completamente todos los datos de autenticación
export function clearAllAuthData() {
  // Limpiar cookie del usuario
  removeUserCookie();
  
  // Limpiar localStorage
  try {
    localStorage.removeItem('autenticator_user');
    localStorage.removeItem('user_token');
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_data');
    localStorage.removeItem('sso_data');
    // Limpiar cualquier otra clave relacionada con autenticación
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.includes('auth') || key.includes('token') || key.includes('user') || key.includes('sso')) {
        localStorage.removeItem(key);
      }
    });
  } catch (error) {
    console.warn('Error limpiando localStorage:', error);
  }
  
  // Limpiar sessionStorage
  try {
    sessionStorage.removeItem('autenticator_user');
    sessionStorage.removeItem('user_token');
    sessionStorage.removeItem('access_token');
    sessionStorage.removeItem('refresh_token');
    sessionStorage.removeItem('user_data');
    sessionStorage.removeItem('sso_data');
    // Limpiar cualquier otra clave relacionada con autenticación
    const keys = Object.keys(sessionStorage);
    keys.forEach(key => {
      if (key.includes('auth') || key.includes('token') || key.includes('user') || key.includes('sso')) {
        sessionStorage.removeItem(key);
      }
    });
  } catch (error) {
    console.warn('Error limpiando sessionStorage:', error);
  }
  
  // Limpiar todas las cookies relacionadas con autenticación
  const cookiesToClear = [
    'autenticator_user',
    'auth_token',
    'access_token',
    'refresh_token',
    'user_session',
    'sso_session',
    'jwt_token'
  ];
  
  const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const domain = isLocalhost ? "" : "domain=.aulasneo.com;";
  
  cookiesToClear.forEach(cookieName => {
    // Limpiar cookie en el dominio actual
    document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
    // Limpiar cookie en el dominio con configuración completa
    document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; ${domain}path=/; secure; SameSite=None`;
    // Limpiar cookie sin dominio (para localhost)
    if (!isLocalhost) {
      document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
    }
  });
}
