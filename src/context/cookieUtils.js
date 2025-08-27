// cookieUtils.js
// Utilidades para manejar el usuario en cookies

// Debug logging flag (disabled for production)
const debugLog = (...args) => {
  // Disabled for production
  // if (typeof window !== 'undefined' && window.owlyManageDebug) {
  //   console.log('[Owly Manage Debug]', ...args);
  // }
};

// SSO state management
let ssoInProgress = false;
let lastSSOAttempt = 0;
let backendFailureCount = 0;
let ssoAutoDisabled = false;
const SSO_COOLDOWN = 30000; // 30 seconds
const MAX_BACKEND_FAILURES = 3;

function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(";").shift();
  return null;
}

// Función para obtener datos de usuario desde sso_user_data (prioridad) o autenticator_user (fallback)
export function getUserCookie() {
  try {
    // Prioridad 1: Buscar en sso_user_data
    const ssoUserData = getCookie("sso_user_data");
    if (ssoUserData) {
      const userData = JSON.parse(decodeURIComponent(ssoUserData));
      
      // Validar integridad básica de los datos
      if (userData && typeof userData === 'object' && (userData.email || userData.username)) {
        debugLog('[DEBUG] User data loaded from sso_user_data cookie');
        return userData;
      } else {
        console.warn('Invalid user data in sso_user_data cookie, trying autenticator_user');
      }
    }

    // Prioridad 2: Fallback a autenticator_user (compatibilidad)
    const value = `; ${document.cookie}`;
    const parts = value.split(`; autenticator_user=`);
    if (parts.length === 2) {
      const userData = JSON.parse(decodeURIComponent(parts.pop().split(";").shift()));
      
      // Validar integridad básica de los datos
      if (userData && typeof userData === 'object' && (userData.email || userData.username)) {
        debugLog('[DEBUG] User data loaded from autenticator_user cookie (fallback)');
        return userData;
      } else {
        console.warn('Invalid user data in autenticator_user cookie, clearing both');
        removeUserCookie();
        return null;
      }
    }
  } catch (error) {
    console.warn('Error parsing user cookies:', error);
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
  
  // Establecer tanto sso_user_data como autenticator_user para compatibilidad
  document.cookie = `sso_user_data=${encodeURIComponent(JSON.stringify(user))};${domain}path=/;secure;SameSite=None`;
  document.cookie = `autenticator_user=${encodeURIComponent(JSON.stringify(user))};${domain}path=/;secure;SameSite=None`;
}

export function removeUserCookie() {
  const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
  const domain = isLocalhost ? "" : "domain=.aulasneo.com;";
  
  // Limpiar ambas cookies
  document.cookie = `sso_user_data=; expires=Thu, 01 Jan 1970 00:00:00 UTC; ${domain}path=/; secure; SameSite=None`;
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
    'sso_user_data', // Agregar nueva cookie SSO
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

/**
 * Get EdX user info from cookie (edx-user-info)
 * Checks current domain and parent domain
 */
export function getEdxUserInfo() {
  try {
    // Check current domain first
    let edxCookie = getCookieByName('edx-user-info');
    
    // If not found and we're in an iframe, try parent domain
    if (!edxCookie && window.parent !== window) {
      try {
        edxCookie = getCookieByName('edx-user-info', true);
      } catch (e) {
        debugLog('[DEBUG] Cannot access parent domain cookies:', e.message);
      }
    }
    
    if (edxCookie) {
      const parsed = JSON.parse(decodeURIComponent(edxCookie));
      debugLog('[DEBUG] EdX user info found:', parsed);
      return parsed;
    }
    
    debugLog('[DEBUG] No EdX user info cookie found');
    return null;
  } catch (error) {
    debugLog('[DEBUG] Error parsing EdX user info:', error);
    return null;
  }
}

/**
 * Get cookie by name with optional parent domain check
 */
function getCookieByName(name, checkParent = false) {
  const cookies = checkParent && window.parent !== window 
    ? (window.parent.document ? window.parent.document.cookie : document.cookie)
    : document.cookie;
    
  const value = `; ${cookies}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) {
    return parts.pop().split(';').shift();
  }
  return null;
}

/**
 * Check if SSO attempt is allowed (cooldown and failure limits)
 */
function canAttemptSSO() {
  if (ssoAutoDisabled) {
    debugLog('[DEBUG] SSO auto-disabled due to previous errors');
    return false;
  }
  
  if (ssoInProgress) {
    debugLog('[DEBUG] SSO already in progress');
    return false;
  }
  
  const now = Date.now();
  if (now - lastSSOAttempt < SSO_COOLDOWN) {
    debugLog('[DEBUG] SSO cooldown active, waiting...');
    return false;
  }
  
  if (backendFailureCount >= MAX_BACKEND_FAILURES) {
    debugLog('[DEBUG] Too many backend failures, SSO disabled');
    return false;
  }
  
  return true;
}

/**
 * Mark backend failure for circuit breaker logic
 */
function markBackendFailure() {
  backendFailureCount++;
  debugLog('[DEBUG] Backend failure count:', backendFailureCount);
}

/**
 * Build SSO URL for iframe or redirect
 */
function buildSSOUrl(responseMode = 'redirect') {
  const isProduction = window.location.hostname.includes('owly.aulasneo.com');
  const baseUrl = isProduction 
    ? 'https://backend.owly.aulasneo.com'
    : 'http://127.0.0.1:8005'; // Usar localhost para desarrollo
    
  // Backend unificado espera 'origin' (p. ej. https://apps.campus.aulasneo.com)
  const params = new URLSearchParams({
    response_mode: responseMode,
    origin: window.location.origin,
  });

  // Usar endpoint correcto /by-origin/ según configuración del backend
  return `${baseUrl}/api/auth/connect/by-origin/?${params.toString()}`;
}

/**
 * Trigger SSO in iframe for silent login
 */
function triggerSSOInIframe(isManualLogin = false) {
  return new Promise((resolve, reject) => {
    debugLog('[DEBUG] Starting iframe SSO attempt...');
    
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.style.width = '0';
    iframe.style.height = '0';
    
    let resolved = false;
    let timeoutId;
    
    const cleanup = () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    };
    
    const resolveOnce = (result) => {
      if (!resolved) {
        resolved = true;
        cleanup();
        resolve(result);
      }
    };
    
    const rejectOnce = (error) => {
      if (!resolved) {
        resolved = true;
        cleanup();
        reject(error);
      }
    };
    
    // Set timeout
    timeoutId = setTimeout(() => {
      debugLog('[DEBUG] Iframe SSO timeout');
      rejectOnce(new Error('SSO iframe timeout'));
    }, 30000);
    
    // Error handler for iframe
    iframe.onerror = () => {
      debugLog('[DEBUG] Iframe error event triggered');
      if (isManualLogin) {
        // For manual login, redirect to main site on error
        window.location.href = 'https://www.owly.aulasneo.com/';
        return;
      }
      rejectOnce(new Error('Iframe failed to load'));
    };
    
    // Load handler to check for errors in iframe content
    iframe.onload = () => {
      try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        const iframeUrl = iframe.contentWindow.location.href;
        
        // Check for error 400 in URL or content
        if (iframeUrl.includes('error=400') || iframeUrl.includes('sso_error')) {
          debugLog('[DEBUG] Error 400 detected in iframe URL');
          ssoAutoDisabled = true;
          
          if (isManualLogin) {
            window.location.href = 'https://www.owly.aulasneo.com/';
            return;
          }
          
          rejectOnce(new Error('SSO Error 400'));
          return;
        }
        
        // Check iframe content for error indicators
        if (iframeDoc && iframeDoc.body) {
          const bodyText = iframeDoc.body.textContent || '';
          if (bodyText.includes('400') || bodyText.includes('Bad Request') || bodyText.includes('error')) {
            debugLog('[DEBUG] Error content detected in iframe');
            ssoAutoDisabled = true;
            
            if (isManualLogin) {
              window.location.href = 'https://www.owly.aulasneo.com/';
              return;
            }
            
            rejectOnce(new Error('SSO Error in content'));
            return;
          }
        }
      } catch (e) {
        // Cross-origin restrictions, continue with fragment monitoring
        debugLog('[DEBUG] Cross-origin iframe, monitoring fragment...');
      }
    };
    
    // Monitor for URL fragment changes
    const checkFragment = () => {
      try {
        const iframeUrl = iframe.contentWindow.location.href;
        const fragment = iframe.contentWindow.location.hash;
        
        if (fragment && fragment.includes('access_token')) {
          debugLog('[DEBUG] SSO success detected in iframe fragment');
          const ssoData = parseSSOFragment(fragment);
          if (ssoData && ssoData.access) {
            resolveOnce(ssoData);
            return;
          }
        }
        
        if (iframeUrl.includes('error=400')) {
          debugLog('[DEBUG] Error 400 detected in iframe URL during monitoring');
          ssoAutoDisabled = true;
          
          if (isManualLogin) {
            window.location.href = 'https://www.owly.aulasneo.com/';
            return;
          }
          
          rejectOnce(new Error('SSO Error 400'));
          return;
        }
      } catch (e) {
        // Cross-origin restrictions, continue monitoring
      }
      
      if (!resolved) {
        setTimeout(checkFragment, 500);
      }
    };
    
    document.body.appendChild(iframe);
    iframe.src = buildSSOUrl('redirect');
    
    // Start monitoring after a short delay
    setTimeout(checkFragment, 1000);
  });
}

/**
 * Parse SSO fragment from URL
 */
function parseSSOFragment(fragment) {
  try {
    const params = new URLSearchParams(fragment.substring(1));
    
    // Usar la nueva estructura de datos del backend (access, refresh, user object)
    const access = params.get('access');
    const refresh = params.get('refresh');
    const message = params.get('message');
    const userJson = params.get('user');
    const organizationJson = params.get('organization');
    
    if (access && message && userJson) {
      // Parsear objeto user desde JSON
      const user = JSON.parse(decodeURIComponent(userJson));
      const organization = organizationJson ? JSON.parse(decodeURIComponent(organizationJson)) : null;
      
      return {
        access,
        refresh,
        message,
        user,
        organization,
        // Mantener compatibilidad con estructura anterior
        access_token: access,
        refresh_token: refresh,
        email: user.email,
        username: user.username,
        name: user.name,
        user_id: user.id,
        is_staff: user.is_staff,
        is_superuser: user.is_superuser,
        is_active: user.is_active,
        level: user.level,
        date_joined: user.date_joined,
        success: true
      };
    }
    
    // Fallback para estructura legacy
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    const email = params.get('email');
    const username = params.get('username');
    const name = params.get('name');
    
    if (accessToken && email && username) {
      return {
        access: accessToken,
        refresh: refreshToken,
        access_token: accessToken,
        refresh_token: refreshToken,
        email,
        username,
        name,
        success: true
      };
    }
    
    return null;
  } catch (error) {
    debugLog('[DEBUG] Error parsing SSO fragment:', error);
    return null;
  }
}

/**
 * Trigger automatic SSO login
 */
export async function triggerAutoSSO(edxUserData) {
  try {
    // Check if user is already logged in with real tokens
    const existingUserData = getUserCookie();
    if (existingUserData && existingUserData.access && existingUserData.access !== 'auto-login-token') {
      debugLog('[DEBUG] User already logged in with real tokens, skipping SSO attempt');
      return false;
    }
    
    // Check for EdX user info
    const edxUserInfo = getEdxUserInfo();
    if (edxUserInfo) {
      debugLog('[DEBUG] OpenEdX cookies detected, proceeding with SSO to get real backend data');
    } else {
      debugLog('[DEBUG] No OpenEdX cookies found, skipping SSO attempt');
      return false;
    }
    
    if (!canAttemptSSO()) {
      return false;
    }
    
    ssoInProgress = true;
    lastSSOAttempt = Date.now();
    debugLog('[DEBUG] Starting SSO attempt...');
    
    const ssoData = await triggerSSOInIframe();
    if (ssoData && ssoData.access) {
      debugLog('[DEBUG] Silent SSO successful via iframe integration');
      
      // Set user cookie with SSO data
      setUserCookie(ssoData);
      
      // Dispatch success events
      window.dispatchEvent(new CustomEvent('owly-edx-sso-success', { 
        detail: { user: ssoData } 
      }));
      window.dispatchEvent(new CustomEvent('sso-authenticated', { 
        detail: { user: ssoData } 
      }));
      
      return true;
    } else {
      debugLog('[DEBUG] Failed to process SSO iframe data');
      markBackendFailure();
      return false;
    }
  } catch (error) {
    debugLog('[DEBUG] Iframe SSO integration failed:', error.message);
    markBackendFailure();
    return false;
  } finally {
    ssoInProgress = false;
  }
}

/**
 * Initialize SSO auto-login functionality
 */
export function initializeAutoSSO() {
  // Enable debug logging temporarily
  if (typeof window !== 'undefined') {
    window.owlyManageDebug = true;
    debugLog('[DEBUG] SSO auto-login initialization started');
  }
  
  // Listen for EdX user info requests from parent/child frames
  window.addEventListener('message', (event) => {
    if (event.data?.type === 'owly-request-edx-user-info') {
      const edxUserInfo = getEdxUserInfo();
      event.source.postMessage({
        type: 'owly-edx-user-info-response',
        data: edxUserInfo
      }, event.origin);
    }
    
    if (event.data?.type === 'owly-edx-user-info-response' && event.data?.data) {
      debugLog('[DEBUG] Received EdX user info from parent frame:', event.data.data);
      // Trigger SSO with received data
      triggerAutoSSO(event.data.data);
    }
  });
  
  // Check for automatic SSO on page load
  setTimeout(() => {
    const existingUser = getUserCookie();
    if (!existingUser || !existingUser.access || existingUser.access === 'auto-login-token') {
      debugLog('[DEBUG] No valid user session found, checking for EdX cookies...');
      const edxUserInfo = getEdxUserInfo();
      if (edxUserInfo) {
        debugLog('[DEBUG] EdX user info found, triggering auto SSO');
        triggerAutoSSO(edxUserInfo);
      } else {
        debugLog('[DEBUG] No EdX user info found, requesting from parent frame...');
        if (window.parent !== window) {
          window.parent.postMessage({ type: 'owly-request-edx-user-info' }, '*');
        }
      }
    }
  }, 1000);
}
