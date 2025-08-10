import React, { useEffect, useState } from "react";
import { UserContext } from "./UserContext";
import { Routes, Route, Navigate } from "react-router-dom";
import OwlyManage from "./OwlyManage/OwlyManage";
import Authenticator from "./Authn/Authenticator";
import PrivateRoute from "./PrivateRoute";
import { setUserCookie, diagnoseAuthState } from "./context/cookieUtils";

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

  // Exponer función de diagnóstico globalmente para debugging
  useEffect(() => {
    window.owlyAuthDiagnose = diagnoseAuthState;
    console.log('🔧 Debug function available: window.owlyAuthDiagnose()');
    
    // Función global para verificar cookies manualmente
    window.owlyCheckCookies = () => {
      console.group('🍪 Manual Cookie Check');
      console.log('Full document.cookie:', document.cookie);
      const userCookie = getCookie("autenticator_user");
      console.log('autenticator_user exists:', !!userCookie);
      if (userCookie) {
        try {
          const parsed = JSON.parse(decodeURIComponent(userCookie));
          console.log('Parsed user data:', parsed);
        } catch (e) {
          console.error('Error parsing cookie:', e);
        }
      }
      console.groupEnd();
    };
    console.log('🔧 Manual cookie check: window.owlyCheckCookies()');
    
    // Listener para eventos de localStorage que pueden causar logout
    const handleStorageChange = (event) => {
      console.log('💾 localStorage event:', event.key, event.newValue);
      if (event.key === 'logout-event' || event.key === 'owly-logout-event') {
        console.log('🔴 LOGOUT EVENT DETECTED in localStorage - this may cause session termination!');
        console.log('🔴 Event details:', event);
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    // Monitorear cambios en las cookies cada 500ms
    let lastCookieValue = document.cookie;
    const cookieMonitor = setInterval(() => {
      const currentCookieValue = document.cookie;
      if (currentCookieValue !== lastCookieValue) {
        console.log('🍪 COOKIE CHANGED!');
        console.log('🍪 Before:', lastCookieValue);
        console.log('🍪 After:', currentCookieValue);
        
        // Verificar específicamente la cookie autenticator_user
        const oldUserCookie = lastCookieValue.includes('autenticator_user=');
        const newUserCookie = currentCookieValue.includes('autenticator_user=');
        
        if (oldUserCookie && !newUserCookie) {
          console.log('🔴 AUTENTICATOR_USER COOKIE WAS DELETED!');
          console.log('🔴 Stack trace of where this happened:');
          console.trace();
        }
        
        lastCookieValue = currentCookieValue;
      }
    }, 500);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(cookieMonitor);
    };
  }, []);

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

            console.log('SSO callback - Setting user data:', ssoUserData);
            console.log('SSO callback - Token sizes:', {
              access: accessToken?.length,
              refresh: refreshToken?.length
            });

            // Guardar en cookie usando la función optimizada
            setUserCookie(ssoUserData);
            
            // Notificar a otras aplicaciones sobre el cambio de autenticación
            localStorage.setItem('auth_change', Date.now().toString());
            localStorage.removeItem('auth_change'); // Limpiar inmediatamente para disparar el evento
            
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

  useEffect(() => {
    // Si no hay usuario tras 500ms, pide el usuario a la app principal
    setTimeout(() => {
      const cookie = getCookie("autenticator_user");
      if (!cookie && window.parent !== window) {
        window.parent.postMessage({ type: "REQUEST_USER" }, "*");
      }
    }, 500);
  }, []);

  // Sincroniza el contexto con la cookie cada 5 segundos (OPTIMIZADO)
  useEffect(() => {
    let interval = null;
    
    // Función para verificar cookies
    const checkCookie = () => {
      try {
        const cookie = getCookie("autenticator_user");
        console.log('Cookie sync check - Raw cookie exists:', !!cookie);
        
        if (!cookie) {
          console.log('No cookie found during sync, clearing user state');
          setUserAutenticate(null);
          return;
        }
        
        const parsed = cookie ? JSON.parse(decodeURIComponent(cookie)) : null;
        console.log('Cookie sync check - Parsed data:', parsed ? 'Valid' : 'Invalid');
        
        // Validar integridad de los datos
        if (parsed && typeof parsed === 'object' && !(parsed.email || parsed.username)) {
          console.warn('Invalid user data detected during sync, clearing cookie');
          const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
          const domain = isLocalhost ? "" : "domain=.aulasneo.com;";
          document.cookie = `autenticator_user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; ${domain}path=/; secure; SameSite=None`;
          setUserAutenticate(null);
          return;
        }
        
        // Verificar que tenga token de acceso
        if (parsed && !parsed.access && !parsed.token) {
          console.warn('User data missing access token during sync, clearing cookie');
          const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
          const domain = isLocalhost ? "" : "domain=.aulasneo.com;";
          document.cookie = `autenticator_user=; expires=Thu, 01 Jan 1970 00:00:00 UTC; ${domain}path=/; secure; SameSite=None`;
          setUserAutenticate(null);
          return;
        }
        
        setUserAutenticate(prev => {
          if (JSON.stringify(prev) !== JSON.stringify(parsed)) {
            console.log('User state updated during sync');
            return parsed;
          }
          return prev;
        });
      } catch (error) {
        console.error('Error parsing cookie during sync:', error);
        console.log('Current cookie value:', getCookie("autenticator_user"));
      }
    };
    
    // Función para manejar eventos de storage
    const handleStorageChange = (event) => {
      console.log('Storage change event:', event.key, event.newValue);
      if (event.key === 'auth_change' && event.newValue) {
        console.log('Auth change detected from other app, checking cookie');
        setTimeout(checkCookie, 100); // Pequeño delay para que la cookie esté actualizada
      }
    };
    
    // Iniciar verificaciones solo cuando la pestaña está visible
    const startChecking = () => {
      if (!document.hidden) {
        interval = setInterval(checkCookie, 5000);
        console.log('Started cookie checking (5s interval)');
      }
    };
    
    // Detener verificaciones cuando la pestaña está oculta
    const stopChecking = () => {
      if (interval) {
        clearInterval(interval);
        interval = null;
        console.log('Stopped cookie checking (tab hidden)');
      }
    };
    
    // Manejar cambios de visibilidad
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopChecking();
      } else {
        startChecking();
      }
    };
    
    // Configurar event listeners
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('storage', handleStorageChange);
    
    // Iniciar verificaciones inmediatamente si la pestaña está visible
    startChecking();
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('storage', handleStorageChange);
      stopChecking();
    };
  }, []);

  useEffect(() => {
    function handleMessage(event) {
      console.log('📨 Received message:', event.data, 'from origin:', event.origin);
      
      // Opcional: valida el origen para mayor seguridad
      if (event.origin !== process.env.REACT_APP_CHAT_URL_DEV && 
          event.origin !== process.env.REACT_APP_CHAT_URL_PROD) {
        console.log('❌ Message from unauthorized origin, ignoring');
        return;
      }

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
      } else if (event.data && event.data.type === "SSO_LOGOUT") {
        console.log('🔴 Received SSO_LOGOUT message - this may be causing the issue!');
        console.log('🔴 SSO_LOGOUT source:', event.source);
        console.log('🔴 SSO_LOGOUT origin:', event.origin);
        // NO hacer logout aquí, solo logear
      } else if (event.data && event.data.user) {
        // Recibir usuario de otra aplicación
        console.log('Received user from external app:', event.data.user);
        setUserAutenticate(event.data.user);
        setUserCookie(event.data.user);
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
