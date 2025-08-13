import React, { useEffect, useState } from "react";
import { UserContext } from "./UserContext";
import { Routes, Route, Navigate } from "react-router-dom";
import OwlyManage from "./OwlyManage/OwlyManage";
import Authenticator from "./Authn/Authenticator";
import PrivateRoute from "./PrivateRoute";

function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(";").shift();
  return null;
}

export default function App() {
  const [userAutenticate, setUserAutenticate] = useState(() => {
    // Al iniciar, intenta leer el usuario de la cookie
    try {
      const cookie = getCookie("autenticator_user");
      if (cookie) {
        const parsed = JSON.parse(decodeURIComponent(cookie));
        // Validar que tenga al menos los campos básicos
        if (parsed && typeof parsed === 'object' && (parsed.email || parsed.username)) {
          return parsed;
        }
      }
    } catch (error) {
      console.warn('Error parsing user cookie, clearing it:', error);
      // Si hay error en el parsing, limpiar la cookie corrupta
      const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
      const domain = isLocalhost ? "" : "domain=.aulasneo.com;";
      document.cookie = `autenticator_user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; ${domain}path=/; secure; SameSite=None`;
    }
    return null;
  });

  // Helpers SSE
  const getBackendBase = () => {
    const host = window.location.hostname;
    const isLocal = host === 'localhost' || host === '127.0.0.1';
    return isLocal ? 'http://localhost:3002' : 'https://backend.owly.aulasneo.com';
    // Si en el futuro hay ENV vars, reemplazar por process.env.REACT_APP_BACKEND_URL
  };

  const getAccessTokenFromCookie = () => {
    try {
      const cookie = getCookie('autenticator_user');
      if (!cookie) return null;
      const parsed = JSON.parse(decodeURIComponent(cookie));
      // Compatibilidad: algunos flujos guardan "access"; otros podrían usar "access_token"
      return parsed?.access || parsed?.access_token || null;
    } catch {
      return null;
    }
  };

  // Listener para logout desde plataforma del cliente
  useEffect(() => {
    const handleClientLogout = (event) => {
      // Log todos los mensajes para debugging
      console.log('[Owly Manage] Message received:', event.data);
      
      // Verificar que el mensaje sea de logout del cliente
      if (event.data?.type === 'client-platform-logout' || 
          event.data?.type === 'owly-client-logout' ||
          event.data?.action === 'logout') {
        console.log('[Owly Manage] ✅ Client platform logout detected:', event.data);
        
        // Ejecutar logout interno
        handleInternalLogout();
      } else {
        console.log('[Owly Manage] ❌ Message ignored - not a logout event');
      }
    };
    
    // Escuchar mensajes de logout del cliente
    console.log('[Owly Manage] 🎧 Setting up logout event listener...');
    window.addEventListener('message', handleClientLogout);
    
    // Cleanup
    return () => {
      console.log('[Owly Manage] 🔇 Removing logout event listener...');
      window.removeEventListener('message', handleClientLogout);
    };
  }, []);
  
  // Función para ejecutar logout interno
  const handleInternalLogout = () => {
    console.log('[Owly Manage] Executing internal logout...');
    
    try {
      // Limpiar cookie de usuario
      const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
      const domain = isLocalhost ? "" : "domain=.aulasneo.com;";
      document.cookie = `autenticator_user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; ${domain}path=/; secure; SameSite=None`;
      
      // Limpiar estado del usuario
      setUserAutenticate(null);
      
      // Limpiar localStorage si hay datos relacionados
      try {
        localStorage.removeItem('owly_user');
        localStorage.removeItem('sso_user_data');
        sessionStorage.removeItem('owly_session');
      } catch (e) {
        console.warn('[Owly Manage] Error clearing storage:', e);
      }
      
      console.log('[Owly Manage] Internal logout completed successfully');
      
      // Opcional: redirigir a login o mostrar mensaje
      // window.location.reload(); // Si quieres recargar la página
      
    } catch (error) {
      console.error('[Owly Manage] Error during internal logout:', error);
    }
  };

  // Función para manejar los datos SSO del fragment de la URL
  useEffect(() => {
    const handleSSOCallback = () => {
      // Verificar errores de SSO en query params
      const urlParams = new URLSearchParams(window.location.search);
      const ssoError = urlParams.get('sso_error');
      const provider = urlParams.get('provider');
      
      if (ssoError) {
        console.error(`SSO Error from ${provider}:`, ssoError);
        // Aquí podrías mostrar un mensaje de error al usuario
        // Por ejemplo, usando un estado de error global o notificación
        return;
      }

      // Manejar datos SSO del fragment
      const fragment = window.location.hash.substring(1); // Quita el #
      if (fragment) {
        try {
          const params = new URLSearchParams(fragment);
          const accessToken = params.get('access_token');
          const refreshToken = params.get('refresh_token');
          const email = params.get('email');
          const username = params.get('username');
          const name = params.get('name');
          const isStaff = params.get('is_staff') === 'true';
          const ssoProvider = params.get('provider');

          // Si tenemos los datos necesarios del SSO
          if (accessToken && email && username) {
            // Intenta obtener organization_id y organization del fragmento SSO
            const organization_id = params.get('organization_id');
            let organization = null;
            try {
              organization = params.get('organization') ? JSON.parse(params.get('organization')) : null;
            } catch {
              organization = null;
            }
            const ssoUserData = {
              username: username,
              email: email,
              name: name,
              access: accessToken,
              refresh: refreshToken,
              is_staff: isStaff,
              provider: ssoProvider,
              timestamp: params.get('timestamp'),
              organization_id: organization_id || (organization && organization.id) || null,
              organization: organization,
            };

            // Guardar en cookie y establecer el usuario
            const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
            const domain = isLocalhost ? "" : "domain=.aulasneo.com;";
            document.cookie = `autenticator_user=${encodeURIComponent(
              JSON.stringify(ssoUserData)
            )};${domain}path=/;secure;SameSite=None`;
            setUserAutenticate(ssoUserData);
            
            // Limpiar el fragment de la URL
            window.history.replaceState(null, null, window.location.pathname + window.location.search);
          }
        } catch (error) {
          console.error('Error procesando callback SSO:', error);
        }
      }
    };

    // Ejecutar al cargar la página
    handleSSOCallback();
  }, []);

  // Suscripción SSE (sin polling): escucha eventos de logout desde el backend
  useEffect(() => {
    let es = null;
    let stopped = false;
    let retry = 0;

    const start = () => {
      const token = getAccessTokenFromCookie();
      if (!token) {
        // No hay token, no iniciamos SSE
        return;
      }
      const base = getBackendBase();
      const url = `${base}/api/auth/session/stream/?token=${encodeURIComponent(token)}`;
      console.log('[Owly Manage][SSE] Connecting to', url);
      es = new EventSource(url, { withCredentials: false });

      es.addEventListener('logout', (e) => {
        try {
          const payload = JSON.parse(e.data);
          console.log('[Owly Manage][SSE] 🔴 Logout event received:', payload);
        } catch {}
        handleInternalLogout();
      });

      es.onmessage = (e) => {
        // Eventos genéricos si el backend los emite como default
        // No acción por ahora
      };

      es.onerror = (e) => {
        console.warn('[Owly Manage][SSE] Error, will reconnect with backoff:', e);
        if (es) {
          es.close();
          es = null;
        }
        if (!stopped) {
          retry = Math.min(retry + 1, 6);
          const delay = Math.pow(2, retry) * 1000; // 1s,2s,4s,8s,16s,32s
          setTimeout(start, delay);
        }
      };

      es.onopen = () => {
        console.log('[Owly Manage][SSE] Connected');
        retry = 0;
      };
    };

    // Inicia SSE cuando haya usuario (o token en cookie)
    start();

    return () => {
      stopped = true;
      if (es) {
        try { es.close(); } catch {}
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userAutenticate]);

  useEffect(() => {
    // Si no hay usuario tras 500ms, pide el usuario a la app principal
    setTimeout(() => {
      const cookie = getCookie("autenticator_user");
      if (!cookie && window.parent !== window) {
        window.parent.postMessage({ type: "REQUEST_USER" }, "*");
      }
    }, 500);
  }, []);

  // Sincroniza el contexto con la cookie cada 2 segundos
  useEffect(() => {
    const interval = setInterval(() => {
      try {
        const cookie = getCookie("autenticator_user");
        const parsed = cookie ? JSON.parse(decodeURIComponent(cookie)) : null;
        
        // Validar integridad de los datos
        if (parsed && typeof parsed === 'object' && !(parsed.email || parsed.username)) {
          console.warn('Invalid user data detected, clearing cookie');
          const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
          const domain = isLocalhost ? "" : "domain=.aulasneo.com;";
          document.cookie = `autenticator_user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; ${domain}path=/; secure; SameSite=None`;
          setUserAutenticate(null);
          return;
        }
        
        setUserAutenticate(prev => {
          if (JSON.stringify(prev) !== JSON.stringify(parsed)) {
            return parsed;
          }
          return prev;
        });
      } catch (error) {
        console.warn('Error parsing cookie during sync:', error);
        // Limpiar cookie corrupta
        const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
        const domain = isLocalhost ? "" : "domain=.aulasneo.com;";
        document.cookie = `autenticator_user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; ${domain}path=/; secure; SameSite=None`;
        setUserAutenticate(null);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleMessage(event) {
      // Opcional: valida el origen para mayor seguridad
      if (event.origin !== process.env.REACT_APP_CHAT_URL_DEV && 
          event.origin !== process.env.REACT_APP_CHAT_URL_PROD) return;

      if (event.data && event.data.type === "REQUEST_USER") {
        // Responder con el usuario actual
        const currentUser = userAutenticate || getCookie("autenticator_user") ? 
          JSON.parse(decodeURIComponent(getCookie("autenticator_user"))) : null;
        
        if (currentUser) {
          console.log("Sending user to chat application:", currentUser);
          event.source.postMessage({ 
            type: "USER_RESPONSE", 
            user: currentUser 
          }, event.origin);
        } else {
          console.log("No user found, sending NO_USER response");
          event.source.postMessage({ 
            type: "NO_USER" 
          }, event.origin);
        }
      } else if (event.data && event.data.user) {
        // Recibir usuario de otra aplicación
        setUserAutenticate(event.data.user);
        const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
        const domain = isLocalhost ? "" : "domain=.aulasneo.com;";
        document.cookie = `autenticator_user=${encodeURIComponent(
          JSON.stringify(event.data.user)
        )};${domain}path=/;secure;SameSite=None`;
      }
    }

    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [userAutenticate]);

  // Sincroniza el contexto y las rutas
  return (
    <UserContext.Provider value={userAutenticate}>
      <Routes>
        {/* Ruta pública: login (también en /login) */}
        <Route path="/" element={
          userAutenticate
            ? <Navigate to="/app" replace />
            : <Authenticator setUser={setUserAutenticate} />
        } />
        <Route path="/login" element={<Authenticator setUser={setUserAutenticate} />} />
        <Route path="/register" element={<Authenticator setUser={setUserAutenticate} />} />
        <Route path="/reset_password/:uid/:token" element={<Authenticator setUser={setUserAutenticate} />} />
        <Route path="/forgot_password" element={<Authenticator setUser={setUserAutenticate} />} />

        {/* Rutas privadas: todo OwlyManage y subrutas */}
        <Route path="/app/*" element={
          <PrivateRoute user={userAutenticate}>
            <OwlyManage />
          </PrivateRoute>
        } />

        {/* Cualquier otra ruta redirige a / */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </UserContext.Provider>
  );
}
