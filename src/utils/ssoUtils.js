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
export const buildSSOUrl = (organizationName, useProd = true) => {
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
export const initiateSSOLogin = async (useProd = true) => {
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
    
    // Buscar tokens en query params o fragment
    const accessToken = urlParams.get('access_token') || fragment.get('access_token');
    const refreshToken = urlParams.get('refresh_token') || fragment.get('refresh_token');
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
      // Usar los datos del usuario que vienen directamente del backend en el fragment
      // El backend ya envía todos los datos necesarios, no necesitamos decodificar JWT
      const userInfo = {
        userId: fragment.get('user_id'),
        username: fragment.get('username') || 'SSO User',
        email: fragment.get('email') || 'sso@user.com',
        name: fragment.get('name') || fragment.get('username') || 'SSO User',
        isStaff: fragment.get('is_staff') === 'true',
        isSuperuser: fragment.get('is_superuser') === 'true',
        isActive: fragment.get('is_active') === 'true',
        tokenType: fragment.get('token_type') || 'Bearer',
        expiresIn: fragment.get('expires_in') || '3600',
        timestamp: fragment.get('timestamp')
      };
      

      
      return {
        success: true,
        accessToken,
        refreshToken,
        provider: provider || 'openedx',
        // Información del usuario directamente del backend
        userInfo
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
