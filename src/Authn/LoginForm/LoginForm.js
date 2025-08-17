import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./LoginForm.css";
import { setUserCookie } from "../../context/cookieUtils";
// SSO utilities for dynamic organization detection and URL building
import { handleSSOCallback, buildSSOUrl, getSSOModeFromUrl } from '../../utils/ssoUtils';
import OrganizationSelectorModal from '../../components/OrganizationSelectorModal';

export default function LoginForm({
  setUser,
  onAuthenticated,
  onRegisterLink,
  useProd = true
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showOrgModal, setShowOrgModal] = useState(false);
  const navigate = useNavigate();

  // Verificar callback SSO al cargar el componente
  useEffect(() => {
    // console.log('[DEBUG] LoginForm - Checking for SSO callback...');
    // console.log('[DEBUG] LoginForm - Current URL:', window.location.href);
    // console.log('[DEBUG] LoginForm - Fragment:', window.location.hash);
    
    const ssoCallback = handleSSOCallback();
    // console.log('[DEBUG] LoginForm - SSO Callback result:', ssoCallback);
    
    if (ssoCallback) {
      if (ssoCallback.success) {
        // SSO exitoso - completar login automáticamente
        
        // Crear objeto de usuario con los tokens SSO y datos reales del backend
        const userInfo = ssoCallback.userInfo || {};
        const organizationInfo = ssoCallback.organization || {};
        const date_joined = userInfo.dateJoined || userInfo.date_joined || null;
        const userObj = {
          // Tokens en el nivel raíz (como espera el sistema)
          access: ssoCallback.accessToken,
          refresh: ssoCallback.refreshToken,
          
          // Datos de usuario en el nivel raíz (compatibilidad con sistema existente)
          id: userInfo.userId,
          username: userInfo.username || 'SSO User',
          email: userInfo.email || 'sso@user.com',
          name: userInfo.name || userInfo.username || 'SSO User',
          is_staff: userInfo.isStaff || false,
          is_superuser: userInfo.isSuperuser || false,
          is_active: userInfo.isActive !== false,
          level: userInfo.level ?? null,
          date_joined,
          
          // Información de organización
          organization: organizationInfo || {
            id: null,
            name: 'Unknown Organization',
            slug: 'unknown'
          },
          organization_id: organizationInfo?.id || null,
          
          // Metadatos SSO
          provider: ssoCallback.provider || 'openedx',
          message: ssoCallback.message || 'Login successful.',
          timestamp: ssoCallback.timestamp || new Date().toISOString(),
          
          // Mantener estructura anidada para compatibilidad futura
          user: {
            id: userInfo.userId,
            username: userInfo.username || 'SSO User',
            email: userInfo.email || 'sso@user.com',
            name: userInfo.name || userInfo.username || 'SSO User',
            is_staff: userInfo.isStaff || false,
            is_superuser: userInfo.isSuperuser || false,
            is_active: userInfo.isActive !== false,
            level: userInfo.level ?? null,
            date_joined,
            organization: organizationInfo || {
              id: null,
              name: 'Unknown Organization',
              slug: 'unknown'
            },
            organization_id: organizationInfo?.id || null,
          }
        };
        
        // Guardar tokens en cookies
        setUserCookie(userObj);
        
        // Actualizar estado del usuario
        setUser(userObj);
        
        // Completar autenticación y redirigir
        if (onAuthenticated && typeof onAuthenticated === 'function') {
          try {
            onAuthenticated(userObj);
            // console.log('[DEBUG] LoginForm - onAuthenticated callback executed successfully');
          } catch (err) {
            console.error('[ERROR] LoginForm - Error in onAuthenticated callback:', err);
          }
        }
        
        // Redirigir al dashboard
        navigate("/app", { replace: true });
        
        // Limpiar parámetros de URL
        window.history.replaceState({}, document.title, window.location.pathname);
        return;
      } else {
        // Error en SSO
        setError(`Error SSO: ${ssoCallback.error}`);
      }
    }
    
    // Verificar errores de SSO en query params
    const urlParams = new URLSearchParams(window.location.search);
    const ssoError = urlParams.get('sso_error');
    const provider = urlParams.get('provider');
    
    if (ssoError) {
      setError(`Error SSO (${provider}): ${decodeURIComponent(ssoError)}`);
      // Limpiar los parámetros de error de la URL
      const newUrl = window.location.pathname;
      window.history.replaceState(null, null, newUrl);
    }
  }, [navigate, onAuthenticated, setUser]);

  // Función para manejar el login con SSO (modo automático por origin) - Comentada temporalmente
  /*
  const handleSSOLogin = (provider = 'openedx') => {
    try {
      // Elegir modo según la URL actual: si hay ?redirect=..., usar redirect_client
      const mode = getSSOModeFromUrl();
      // Construir URL SSO dinámicamente usando origin y response_mode
      const ssoUrl = buildSSOUrl(useProd, mode);
      
      // Redirigir al SSO
      window.location.href = ssoUrl;
    } catch (err) {
      setError("Error iniciando SSO");
      console.error("SSO Error:", err);
    }
  };
  */

  // Función para manejar selección manual de organización
  const handleOrganizationSelect = (organization) => {
    try {
      const mode = getSSOModeFromUrl();
      const baseUrl = useProd
        ? process.env.REACT_APP_SSO_BASE_URL_PROD || 'https://backend.owly.aulasneo.com/api/auth/connect/by-origin/'
        : process.env.REACT_APP_SSO_BASE_URL_DEV || 'http://127.0.0.1:8005/api/auth/connect/by-origin/';
      
      // Normalizar URL base
      let ssoBase = baseUrl.trim();
      ssoBase = ssoBase.split('#')[0].split('?')[0];
      if (ssoBase.endsWith('/connect')) ssoBase += '/';
      if (ssoBase.endsWith('/connect/')) {
        ssoBase += 'by-origin/';
      } else if (ssoBase.endsWith('/connect/by-origin')) {
        ssoBase += '/';
      }

      const params = new URLSearchParams({
        organization_id: organization.id,
        response_mode: mode || 'redirect'
      });

      const ssoUrl = `${ssoBase}?${params.toString()}`;
      
      console.log(`Iniciando SSO para organización: ${organization.name} (ID: ${organization.id})`);
      console.log(`URL SSO: ${ssoUrl}`);
      
      // Redirigir al SSO con organización específica
      window.location.href = ssoUrl;
    } catch (err) {
      setError("Error iniciando SSO con organización seleccionada");
      console.error("SSO Organization Error:", err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const loginUrl = process.env.NODE_ENV === "production"
          ? process.env.REACT_APP_BASE_URL_PROD + "/api/auth/login/"
          : process.env.REACT_APP_BASE_URL_DEV + "/api/auth/login/";

      const response = await fetch(loginUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        let errorMsg = "Login failed. Please check your username and password.";
        if (response.status === 401 || response.status === 403) {
          errorMsg = "Invalid credentials. Please try again.";
        } else if (response.status >= 500) {
          errorMsg = "Server error. Please try again later.";
        } else if (response.status === 0) {
          errorMsg = "Network error. Please check your connection.";
        } else if (typeof data === "object" && data !== null && !Array.isArray(data)) {
          const fieldLabels = {
            username: "Username",
            password: "Password",
          };
          const messages = Object.entries(data).flatMap(([field, msgs]) => {
            // Si es non_field_errors con mensaje español de credenciales, reemplaza por inglés
            if (field === "non_field_errors" && Array.isArray(msgs)) {
              return msgs.map(msg =>
                msg.includes("No es posible iniciar sesión")
                  ? "Invalid credentials. Please try again."
                  : msg
              );
            }
            const label = fieldLabels[field] || field;
            return Array.isArray(msgs)
              ? msgs.map((msg) => `${label}: ${msg}`)
              : [`${label}: ${msgs}`];
          });
          errorMsg = messages.join("\n");
        } else if (data && (data.detail || data.message)) {
          errorMsg = data.detail || data.message;
        }
        setError(errorMsg);
        return;
      }
      if (data.access && data.user && data.refresh) {
        const organization = data.organization || data.user.organization;
        const organization_id = data.organization_id || (organization && organization.id) || (data.user.organization_id);
        const userObj = {
          username: data.user.username,
          email: data.user.email,
          access: data.access,
          refresh: data.refresh,
          is_staff: data.user.is_staff,
          organization_id,
          organization,
        };
        setUserCookie(userObj);
        if (setUser) setUser(userObj);

        if (onAuthenticated) onAuthenticated(userObj);
        navigate("/app", { replace: true });
      } else {
        setError("No access token received. Please try again.");
      }
    } catch (err) {
      setError("Network or server error. Please try again later.");
    }
  };

  return (
    <div>
      <h2>Login Owly</h2>
      <p className="register-text">
        If you haven't created an account yet, please{" "}
        <button
          type="button"
          className="as-link"
          onClick={(e) => {
            e.preventDefault();
            if (onRegisterLink) onRegisterLink();
          }}
        >
          register
        </button>{" "}
        first.
      </p>
      <form className="login-form" onSubmit={handleSubmit}>
        <input
          type="text"
          name="username"
          placeholder="Username or Email"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          className="login-input"
        />
        <div className="password-input-wrapper">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="login-input-password"
          />
          <button
            type="button"
            className="password-toggle-btn-auth"
            aria-label={showPassword ? "Hide password" : "Show password"}
            onClick={() => setShowPassword((v) => !v)}
            tabIndex={0}
          >
            {showPassword ? (
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#888"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M1 1l22 22" />
                <path d="M17.94 17.94A10.05 10.05 0 0 1 12 19C7 19 2.73 15.11 1 12c.74-1.32 1.81-2.87 3.22-4.29M9.53 9.53A3.5 3.5 0 0 1 12 8.5a3.5 3.5 0 0 1 3.5 3.5c0 .47-.09.91-.26 1.32" />
              </svg>
            ) : (
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#888"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <ellipse cx="12" cy="12" rx="10" ry="7" />
                <circle cx="12" cy="12" r="3.5" />
              </svg>
            )}
          </button>
        </div>
        {error && (
          <div className="login-error" style={{
            maxWidth: "100%",
            whiteSpace: "pre-line",
            overflow: "hidden",
            textOverflow: "ellipsis",
            minHeight: 32,
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}>{error}</div>
        )}
        <button type="submit" className="login-button">
          Login
        </button>
      </form>
      
      {/* Separador "or" */}
      <div className="sso-separator">
        or
      </div>

      {/* Botones de SSO */}
      <div className="sso-buttons">
        {/* Botón automático comentado temporalmente
        <button 
          type="button" 
          className="sso-button"
          onClick={() => handleSSOLogin('openedx')}
        >
          Login with OpenedX (Auto)
        </button>
        */}
        
        <button 
          type="button" 
          className="sso-button"
          onClick={() => setShowOrgModal(true)}
        >
          Login with OpenedX
        </button>
      </div>

      {/* Modal de selección de organizaciones */}
      <OrganizationSelectorModal
        isOpen={showOrgModal}
        onClose={() => setShowOrgModal(false)}
        onSelectOrganization={handleOrganizationSelect}
        useProd={useProd}
      />
    </div>
  );
}
