// cookieUtils.js
// Utilidades para manejar el usuario en cookies

export function getUserCookie() {
  try {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; autenticator_user=`);
    if (parts.length === 2) {
      const cookieValue = parts.pop().split(";").shift();
      console.log('Raw cookie size:', cookieValue.length, 'bytes');
      
      const userData = JSON.parse(decodeURIComponent(cookieValue));
      console.log('Parsed user data:', userData);
      
      // Validar integridad básica de los datos
      if (userData && typeof userData === 'object' && (userData.email || userData.username)) {
        // Verificar que tenga token de acceso
        if (!userData.access && !userData.token) {
          console.warn('User data missing access token, clearing cookie');
          removeUserCookie();
          return null;
        }
        return userData;
      } else {
        console.warn('Invalid user data in cookie, clearing it', userData);
        removeUserCookie();
        return null;
      }
    }
  } catch (error) {
    console.error('Error parsing user cookie:', error);
    console.log('Current cookies:', document.cookie);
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

// Función para optimizar los datos del usuario antes de guardarlos en cookie
export function optimizeUserDataForCookie(userData) {
  if (!userData) return null;
  
  // Crear una copia optimizada con solo los campos esenciales
  const optimized = {
    username: userData.username,
    email: userData.email,
    name: userData.name,
    access: userData.access,
    refresh: userData.refresh,
    is_staff: userData.is_staff,
    organization_id: userData.organization_id,
    // Marcar el origen de la sesión para evitar conflictos
    app_origin: 'owly-manage-frontend',
    auth_origin: userData.provider || 'owly-manage-frontend'
  };
  
  // Solo incluir organización si es pequeña o esencial
  if (userData.organization && typeof userData.organization === 'object') {
    // Solo guardar campos esenciales de la organización
    optimized.organization = {
      id: userData.organization.id,
      name: userData.organization.name,
      slug: userData.organization.slug
    };
  }
  
  // Incluir provider solo si existe
  if (userData.provider) {
    optimized.provider = userData.provider;
  }
  
  // Incluir timestamp solo si existe
  if (userData.timestamp) {
    optimized.timestamp = userData.timestamp;
  }
  
  return optimized;
}

export function setUserCookie(user) {
  try {
    // Optimizar los datos del usuario para reducir el tamaño de la cookie
    const optimizedUser = optimizeUserDataForCookie(user);
    const userJson = JSON.stringify(optimizedUser);
    const encodedUser = encodeURIComponent(userJson);
    
    console.log('Setting user cookie - Original user:', user);
    console.log('Setting user cookie - Optimized user:', optimizedUser);
    console.log('Setting user cookie - JSON size:', userJson.length, 'bytes');
    console.log('Setting user cookie - Encoded size:', encodedUser.length, 'bytes');
    
    // Verificar límite de tamaño de cookie (4KB aprox)
    if (encodedUser.length > 4000) {
      console.warn('Cookie size exceeds 4KB limit:', encodedUser.length, 'bytes');
      console.warn('This may cause cookie to be rejected by browser');
    }
    
    const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    const domain = isLocalhost ? "" : "domain=.aulasneo.com;";
    const cookieString = `autenticator_user=${encodedUser};${domain}path=/;secure;SameSite=None`;
    
    console.log('Full cookie string size:', cookieString.length, 'bytes');
    
    document.cookie = cookieString;
    
    // Verificar que la cookie se guardó correctamente
    setTimeout(() => {
      const savedCookie = getUserCookie();
      if (!savedCookie) {
        console.error('Cookie was not saved correctly! This may be due to size limits or domain issues.');
      } else {
        console.log('Cookie saved successfully');
      }
    }, 100);
    
  } catch (error) {
    console.error('Error setting user cookie:', error);
  }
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

// Función de diagnóstico para verificar el estado de las cookies
export function diagnoseAuthState() {
  console.group('🔍 Auth State Diagnosis');
  
  // Verificar cookies
  console.log('📋 All cookies:', document.cookie);
  
  const userCookie = getUserCookie();
  console.log('👤 User cookie data:', userCookie);
  
  if (userCookie) {
    console.log('✅ User cookie is valid');
    console.log('📧 Email:', userCookie.email);
    console.log('👤 Username:', userCookie.username);
    console.log('🔑 Has access token:', !!userCookie.access);
    console.log('🔄 Has refresh token:', !!userCookie.refresh);
    console.log('👔 Is staff:', userCookie.is_staff);
    console.log('🏢 Organization ID:', userCookie.organization_id);
  } else {
    console.log('❌ No valid user cookie found');
  }
  
  // Verificar tamaño de la cookie
  try {
    const rawCookie = document.cookie.split('autenticator_user=')[1]?.split(';')[0];
    if (rawCookie) {
      console.log('📏 Cookie size:', rawCookie.length, 'bytes');
      if (rawCookie.length > 4000) {
        console.warn('⚠️ Cookie exceeds 4KB limit!');
      }
    }
  } catch (e) {
    console.log('❌ Error checking cookie size:', e);
  }
  
  // Verificar localStorage y sessionStorage
  const localStorageKeys = Object.keys(localStorage).filter(key => 
    key.includes('auth') || key.includes('token') || key.includes('user')
  );
  const sessionStorageKeys = Object.keys(sessionStorage).filter(key => 
    key.includes('auth') || key.includes('token') || key.includes('user')
  );
  
  console.log('💾 LocalStorage auth keys:', localStorageKeys);
  console.log('🔄 SessionStorage auth keys:', sessionStorageKeys);
  
  console.groupEnd();
}
