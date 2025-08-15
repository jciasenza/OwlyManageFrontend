/**
 * Utilidades para manejo de SSO (Single Sign-On)
 * Permite detectar automáticamente la organización y construir URLs dinámicas
 */

/**
 * Obtiene el organization_name dinámicamente desde múltiples fuentes
 * @returns {string} El nombre de la organización detectado
 */
export const getOrganizationName = () => {
  // 1. Intentar obtener de localStorage/cookies si el usuario ya está logueado
  try {
    const userCookie = document.cookie
      .split('; ')
      .find(row => row.startsWith('user='));
    
    if (userCookie) {
      const userData = JSON.parse(decodeURIComponent(userCookie.split('=')[1]));
      if (userData.organization && userData.organization.name) {
        return userData.organization.name.toLowerCase();
      }
      if (userData.organization && userData.organization.slug) {
        return userData.organization.slug;
      }
    }
  } catch (err) {
    console.log("No se pudo obtener organización del usuario:", err);
  }

  // 2. Intentar detectar desde el dominio/subdomain actual
  try {
    const hostname = window.location.hostname;
    
    // Para dominios como: aulasneo.owly.com, admin.aulasneo.owly.com, etc.
    if (hostname.includes('.owly.')) {
      const parts = hostname.split('.');
      // Buscar el subdominio que no sea 'www', 'admin', 'chat', etc.
      const organizationPart = parts.find(part => 
        part !== 'www' && 
        part !== 'admin' && 
        part !== 'chat' && 
        part !== 'api' && 
        part !== 'backend' &&
        part !== 'owly' &&
        part.length > 2
      );
      
      if (organizationPart) {
        console.log(`Organización detectada desde dominio: ${organizationPart}`);
        return organizationPart;
      }
    }
    
    // Para dominios como: owly.aulasneo.com
    if (hostname.includes('.aulasneo.com')) {
      return 'aulasneo';
    }
    
    // Para localhost con parámetros de query
    const urlParams = new URLSearchParams(window.location.search);
    const orgFromUrl = urlParams.get('org') || urlParams.get('organization');
    if (orgFromUrl) {
      console.log(`Organización detectada desde URL: ${orgFromUrl}`);
      return orgFromUrl;
    }
    
  } catch (err) {
    console.log("No se pudo detectar organización desde dominio:", err);
  }

  // 3. Usar organización por defecto desde variables de entorno
  const defaultOrg = process.env.REACT_APP_DEFAULT_ORGANIZATION_NAME || 'aulasneo';
  console.log(`Usando organización por defecto: ${defaultOrg}`);
  return defaultOrg;
};

/**
 * Construye la URL SSO dinámicamente (siempre en modo redirect para frontend)
 * @param {string} organizationName - Nombre de la organización
 * @param {boolean} useProd - Si usar URLs de producción o desarrollo
 * @returns {string} URL completa para iniciar SSO
 */
export const buildSSOUrl = (organizationName, useProd = false) => {
  const baseUrl = useProd
    ? process.env.REACT_APP_SSO_BASE_URL_PROD
    : process.env.REACT_APP_SSO_BASE_URL_DEV;
  
  if (!baseUrl) {
    throw new Error('SSO base URL no configurada en variables de entorno');
  }

  const params = new URLSearchParams({
    organization_name: organizationName,
    response_mode: 'redirect'  // Frontend siempre usa modo redirect
  });

  return `${baseUrl}?${params.toString()}`;
};

/**
 * Inicia el flujo SSO automáticamente (siempre en modo redirect)
 * @param {boolean} useProd - Si usar URLs de producción o desarrollo
 * @returns {Promise<void>}
 */
export const initiateSSOLogin = async (useProd = false) => {
  try {
    // Obtener organization_name dinámicamente
    const organizationName = getOrganizationName();
    
    // Construir URL SSO dinámicamente (siempre redirect)
    const ssoUrl = buildSSOUrl(organizationName, useProd);
    
    console.log(`Iniciando SSO para organización: ${organizationName}`);
    console.log(`URL SSO: ${ssoUrl}`);
    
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
      console.log('[DEBUG] handleSSOCallback - Access token found, parsing user data...');
      
      // Parsear datos JSON del usuario y organización del backend
      let userInfo = {};
      let organizationInfo = {};
      
      try {
        const userJsonString = fragment.get('user');
        const orgJsonString = fragment.get('organization');
        
        console.log('[DEBUG] handleSSOCallback - User JSON string:', userJsonString);
        console.log('[DEBUG] handleSSOCallback - Organization JSON string:', orgJsonString);
        
        if (userJsonString) {
          const decodedUserJson = decodeURIComponent(userJsonString);
          userInfo = JSON.parse(decodedUserJson);
          console.log('[DEBUG] handleSSOCallback - Parsed user info:', userInfo);
        }
        
        if (orgJsonString) {
          const decodedOrgJson = decodeURIComponent(orgJsonString);
          organizationInfo = JSON.parse(decodedOrgJson);
          console.log('[DEBUG] handleSSOCallback - Parsed organization info:', organizationInfo);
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
      
      console.log('[DEBUG] handleSSOCallback - Final user info:', finalUserInfo);
      console.log('[DEBUG] handleSSOCallback - Organization info:', organizationInfo);
      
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
export const useSSO = (useProd = false) => {
  const organizationName = getOrganizationName();
  
  const login = async () => {
    return initiateSSOLogin(useProd);
  };
  
  const getLoginUrl = () => {
    return buildSSOUrl(organizationName, useProd);
  };
  
  return {
    organizationName,
    login,
    getLoginUrl,
    handleCallback: handleSSOCallback
  };
};
