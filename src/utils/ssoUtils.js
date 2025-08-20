/**
 * Utilidades para manejo de SSO (Single Sign-On)
 * Ahora construye URLs dinámicas usando el origin (referer) en lugar de organization_name.
 */

// Ya no se necesita detectar organization_name; el backend normaliza por origin.

/**
 * Determina el response_mode a partir de la URL actual.
 * Si existe ?redirect=..., usamos 'redirect_client'. De lo contrario, 'redirect'.
 */
export const getSSOModeFromUrl = () => {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.has('redirect') ? 'redirect_client' : 'redirect';
  } catch (_) {
    return 'redirect';
  }
};

/**
 * Construye la URL SSO dinámicamente
 * @param {boolean} useProd - Si usar URLs de producción o desarrollo
 * @param {('redirect'|'redirect_client')} responseMode - Modo de respuesta del backend
 * @returns {string} URL completa para iniciar SSO
 */
export const buildSSOUrl = (useProd = true, responseMode = 'redirect') => {
  // Determinar si estamos en producción de forma dinámica sin hardcodear dominios
  const isProduction = useProd !== false && (
    process.env.NODE_ENV === 'production' ||
    window.location.protocol === 'https:' ||
    (!window.location.hostname.includes('localhost') && !window.location.hostname.includes('127.0.0.1'))
  );
  
  // Usar variables de entorno si están disponibles, sino usar URLs por defecto
  const rawBase = isProduction
    ? (process.env.REACT_APP_SSO_BASE_URL_PROD || 'https://backend.owly.aulasneo.com/api/auth/connect/by-origin/')
    : (process.env.REACT_APP_SSO_BASE_URL_DEV || 'http://127.0.0.1:8005/api/auth/connect/by-origin/');

  if (!rawBase) {
    throw new Error('SSO base URL no configurada en variables de entorno');
  }

  // Normalizar base para apuntar a /api/auth/connect/by-origin/ (endpoint correcto)
  // Casos soportados en variables:
  //  - https://backend/.../api/auth/connect/by-origin/
  //  - https://backend/.../api/auth/connect/by-origin
  //  - https://backend/.../api/auth/connect/ (legacy, agregar by-origin)
  //  - https://backend/.../api/auth/connect (legacy, agregar by-origin)
  let baseUrl = rawBase.trim();
  // eliminar query/fragment accidentales
  baseUrl = baseUrl.split('#')[0].split('?')[0];

  // Asegurar que termine con /by-origin/
  if (baseUrl.endsWith('/connect')) {
    baseUrl += '/by-origin/';
  } else if (baseUrl.endsWith('/connect/')) {
    baseUrl += 'by-origin/';
  } else if (baseUrl.endsWith('/connect/by-origin')) {
    baseUrl += '/';
  } else if (!baseUrl.endsWith('/connect/by-origin/')) {
    // Si no termina correctamente, agregar la parte faltante
    if (!baseUrl.includes('/by-origin')) {
      baseUrl = baseUrl.replace('/connect', '/connect/by-origin');
    }
    if (!baseUrl.endsWith('/')) baseUrl += '/';
  }

  const origin = window.location.origin;
  const params = new URLSearchParams({
    origin,
    response_mode: responseMode || 'redirect'
  });

  return `${baseUrl}?${params.toString()}`;
};

/**
 * Inicia el flujo SSO automáticamente (por defecto en modo redirect)
 * @param {boolean} useProd - Si usar URLs de producción o desarrollo
 * @param {('redirect'|'redirect_client')} responseMode - Modo de respuesta del backend
 * @returns {Promise<void>}
 */
export const initiateSSOLogin = async (useProd = true, responseMode = 'redirect') => {
  try {
    // Construir URL SSO dinámicamente usando origin y response_mode indicado
    const ssoUrl = buildSSOUrl(useProd, responseMode);
    
    // console.log(`Iniciando SSO via origin: ${window.location.origin}`);
    // console.log(`URL SSO: ${ssoUrl}`);
    
    // Redirigir al SSO
    window.location.href = ssoUrl;
  } catch (err) {
    console.error("SSO Error:", err);
    throw new Error(`Error iniciando SSO: ${err.message}`);
  }
};



/**
 * Maneja los parámetros de callback SSO en la URL actual
 * @returns {object|null} Datos del callback SSO si existen
 */
export const handleSSOCallback = () => {
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const fragment = new URLSearchParams(window.location.hash.substring(1));
    
    // Buscar tokens en query params o fragment (nombres correctos del backend)
    const accessToken = urlParams.get('access') || fragment.get('access') || urlParams.get('access_token') || fragment.get('access_token');
    const refreshToken = urlParams.get('refresh') || fragment.get('refresh') || urlParams.get('refresh_token') || fragment.get('refresh_token');
    const error = urlParams.get('error') || fragment.get('error');
    const ssoError = urlParams.get('sso_error');
    const provider = urlParams.get('provider') || fragment.get('provider');
    
    if (error || ssoError) {
      return {
        success: false,
        error: error || ssoError,
        provider: provider || 'unknown'
      };
    }
    
    if (accessToken) {
      // console.log('[DEBUG] handleSSOCallback - Access token found, parsing user data...');
      
      // Parsear datos JSON del usuario y organización del backend
      let userInfo = {};
      let organizationInfo = {};
      
      try {
        const userJsonString = fragment.get('user');
        const orgJsonString = fragment.get('organization');
        
        if (userJsonString) {
          const decodedUserJson = decodeURIComponent(userJsonString);
          userInfo = JSON.parse(decodedUserJson);
        }
        
        if (orgJsonString) {
          const decodedOrgJson = decodeURIComponent(orgJsonString);
          organizationInfo = JSON.parse(decodedOrgJson);
          // console.log('[DEBUG] handleSSOCallback - Parsed organization info:', organizationInfo);
        }
      } catch (parseError) {
        console.error('[ERROR] handleSSOCallback - Error parsing JSON data:', parseError);
        // Fallback a datos por defecto si hay error de parsing
        userInfo = {
          id: null,
          username: 'SSO User',
          email: 'sso@user.com',
          name: 'SSO User',
          level: null,
          date_joined: null,
          is_staff: false,
          is_superuser: false,
          is_active: true
        };
      }
      
      // Convertir estructura para compatibilidad con LoginForm
      const finalUserInfo = {
        userId: userInfo.id,
        username: userInfo.username || 'SSO User',
        email: userInfo.email || 'sso@user.com',
        name: userInfo.name || userInfo.username || 'SSO User',
        level: userInfo.level || null,
        dateJoined: userInfo.date_joined || null,
        isStaff: userInfo.is_staff || false,
        isSuperuser: userInfo.is_superuser || false,
        isActive: userInfo.is_active !== false
      };
      
      // console.log('[DEBUG] handleSSOCallback - Final user info:', finalUserInfo);
      // console.log('[DEBUG] handleSSOCallback - Organization info:', organizationInfo);
      
      return {
        success: true,
        accessToken,
        refreshToken,
        provider: provider || 'openedx',
        userInfo: finalUserInfo,
        organization: organizationInfo,
        message: fragment.get('message') || 'Login successful.',
        timestamp: fragment.get('timestamp') || new Date().toISOString()
      };
    }
    
    return null;
  } catch (err) {
    console.error("Error procesando callback SSO:", err);
    return {
      success: false,
      error: 'Error procesando callback SSO'
    };
  }
};

/**
 * Hook personalizado para manejar SSO (siempre en modo redirect)
 * @param {boolean} useProd - Si usar URLs de producción
 * @returns {object} Funciones y estado para manejar SSO
 */
export const useSSO = (useProd = true) => {
  const login = async () => {
    return initiateSSOLogin(useProd);
  };
  
  const getLoginUrl = () => {
    return buildSSOUrl(useProd);
  };
  
  return {
    login,
    getLoginUrl,
    handleCallback: handleSSOCallback
  };
};
