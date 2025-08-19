import React, { useEffect, useState } from "react";
import { UserContext } from "./UserContext";
import { Routes, Route, Navigate } from "react-router-dom";
import OwlyManage from "./OwlyManage/OwlyManage";
import Authenticator from "./Authn/Authenticator";
import PrivateRoute from "./PrivateRoute";
import { initializeAutoSSO, triggerAutoSSO, getEdxUserInfo } from "./context/cookieUtils";

function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(";").shift();
  return null;
}

// === Dynamic cross-domain cookie deletion helpers ===
// Build parent domain candidates from current hostname.
// Example: apps.campus.example.co -> [".campus.example.co", ".example.co"]
function getDomainCandidates() {
  const host = window.location.hostname || "";
  const parts = host.split(".");
  const parents = [];
  for (let i = 1; i < parts.length; i++) {
    const parent = parts.slice(i).join(".");
    // Skip pure TLDs like "com"
    if (parent.split(".").length > 1) parents.push(parent);
  }
  // Return both dotted and non-dotted variants for robustness
  const variants = [];
  parents.forEach((p) => {
    if (p && p.includes(".")) {
      variants.push("." + p);
      variants.push(p);
    }
  });
  // Also include the exact current host as last resort
  if (host) variants.push(host);
  return Array.from(new Set(variants));
}

function deleteCookieDynamic(name) {
  const expires = "expires=Thu, 01 Jan 1970 00:00:00 GMT";
  const sameSiteSecure = "; SameSite=None; secure";
  const domainCandidates = getDomainCandidates();
  const pathSegments = (window.location.pathname || "/")
    .split("/")
    .filter(Boolean);
  const dynamicPaths = [
    "/",
    ...pathSegments.map((_, i, arr) => "/" + arr.slice(0, i + 1).join("/")),
  ];
  const pathCandidates = Array.from(
    new Set(["/", "/app", "/dashboard", "/lms", "/courses", ...dynamicPaths])
  );

  // Host-only attempts
  document.cookie = `${name}=; ${expires}; path=/`;
  pathCandidates.forEach((p) => {
    document.cookie = `${name}=; ${expires}; path=${p}`;
    // Also try Max-Age
    document.cookie = `${name}=; Max-Age=0; path=${p}`;
  });

  // Domain-based attempts
  domainCandidates.forEach((domain) => {
    document.cookie = `${name}=; ${expires}; path=/; domain=${domain}${sameSiteSecure}`;
    document.cookie = `${name}=; ${expires}; path=/; domain=${domain}`; // without SameSite/Secure
    document.cookie = `${name}=; Max-Age=0; path=/; domain=${domain}`;
    pathCandidates.forEach((p) => {
      document.cookie = `${name}=; ${expires}; path=${p}; domain=${domain}${sameSiteSecure}`;
      document.cookie = `${name}=; ${expires}; path=${p}; domain=${domain}`;
      document.cookie = `${name}=; Max-Age=0; path=${p}; domain=${domain}`;
    });
  });

  if (typeof window !== "undefined" && window.owlyManageDebug) {
    console.log(`[Owly Manage] Attempted to delete cookie "${name}" with`, {
      domainCandidates,
      pathCandidates,
    });
  }
}

function deleteClientCookies(list) {
  const cookies = list && list.length ? list : ["autenticator_user"];
  // console.log("[Owly Manage] Deleting client cookies (dynamic domains):", cookies);
  cookies.forEach(deleteCookieDynamic);
}

// Expose debug helpers for manual validation in browser console
if (typeof window !== "undefined") {
  window.owlyManageDebug = Object.assign({}, window.owlyManageDebug || {}, {
    deleteCookieDynamic,
    deleteClientCookies,
    getDomainCandidates,
    getCookie,
    initializeAutoSSO,
    triggerAutoSSO,
    getEdxUserInfo,
  });
}

export default function App() {
  const [userAutenticate, setUserAutenticate] = useState(() => {
    // Al iniciar, intenta leer el usuario de la cookie
    try {
      const cookie = getCookie("autenticator_user");
      if (cookie) {
        const parsed = JSON.parse(decodeURIComponent(cookie));
        // Validar que tenga al menos los campos básicos
        if (
          parsed &&
          typeof parsed === "object" &&
          (parsed.email || parsed.username)
        ) {
          return parsed;
        }
      }
    } catch (error) {
      console.warn("Error parsing user cookie, clearing it:", error);
      // Si hay error en el parsing, limpiar la cookie corrupta (dinámico)
      deleteCookieDynamic("autenticator_user");
    }
    return null;
  });

  // Helpers para debugging de postMessage
  const logPostMessageDebug = (message, data) => {
    if (typeof window !== "undefined" && window.owlyManageDebug) {
      // console.log(`[Owly Manage][PostMessage] ${message}`, data);
    }
  };

  // Listener para logout desde plataforma del cliente
  useEffect(() => {
    const handleClientLogout = (event) => {
      // 1) Petición explícita de limpieza de cookies desde el chat
      if (event.data?.type === "owly-clear-client-cookies") {
        deleteClientCookies(event.data?.cookies);
        // No retornamos: también podemos proceder con logout interno si aplica
      }

      // 2) Verificar que el mensaje sea de logout del cliente
      if (
        event.data?.type === "client-platform-logout" ||
        event.data?.type === "owly-client-logout" ||
        event.data?.type === "owly-logout" ||
        event.data?.action === "logout"
      ) {
        // Borrar cookies del cliente de forma dinámica
        deleteClientCookies([
          "autenticator_user",
          "authenticator_user",
          "edx-user-info",
        ]);

        // Ejecutar logout interno
        handleInternalLogout();
      } else if (event.data?.type) {
        // console.log('[Owly Manage] ❌ Message ignored - not a logout event. Type:', event.data.type);
      } else {
      }
    };

    window.addEventListener("message", handleClientLogout);

    return () => {
      window.removeEventListener("message", handleClientLogout);
    };
  }, []);

  // Función para ejecutar logout interno
  const handleInternalLogout = () => {
    try {
      // Limpiar cookie(s) de usuario de forma dinámica
      deleteClientCookies([
        "autenticator_user",
        "authenticator_user",
        "edx-user-info",
      ]);

      // Limpiar estado del usuario
      setUserAutenticate(null);

      // Limpiar localStorage si hay datos relacionados
      try {
        localStorage.removeItem("owly_user");
        localStorage.removeItem("sso_user_data");
        sessionStorage.removeItem("owly_session");
      } catch (e) {
        console.warn("[Owly Manage] Error clearing storage:", e);
      }
    } catch (error) {
      console.error("[Owly Manage] Error during internal logout:", error);
    }
  };

  // Función para manejar los datos SSO del fragment de la URL
  useEffect(() => {
    const handleSSOCallback = () => {
      // Verificar errores de SSO en query params
      const urlParams = new URLSearchParams(window.location.search);
      const ssoError = urlParams.get("sso_error");
      const provider = urlParams.get("provider");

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
          const accessToken = params.get("access_token");
          const refreshToken = params.get("refresh_token");
          const email = params.get("email");
          const username = params.get("username");
          const name = params.get("name");
          const isStaff = params.get("is_staff") === "true";
          const ssoProvider = params.get("provider");

          // Si tenemos los datos necesarios del SSO
          if (accessToken && email && username) {
            // Intenta obtener organization_id y organization del fragmento SSO
            const organization_id = params.get("organization_id");
            let organization = null;
            try {
              organization = params.get("organization")
                ? JSON.parse(params.get("organization"))
                : null;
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
              timestamp: params.get("timestamp"),
              organization_id:
                organization_id || (organization && organization.id) || null,
              organization: organization,
            };

            // Guardar en cookie y establecer el usuario
            const isLocalhost =
              window.location.hostname === "localhost" ||
              window.location.hostname === "127.0.0.1";
            const domain = isLocalhost ? "" : "domain=.aulasneo.com;";
            document.cookie = `autenticator_user=${encodeURIComponent(
              JSON.stringify(ssoUserData)
            )};${domain}path=/;secure;SameSite=None`;
            setUserAutenticate(ssoUserData);

            // Limpiar el fragment de la URL
            window.history.replaceState(
              null,
              null,
              window.location.pathname + window.location.search
            );
          }
        } catch (error) {
          console.error("Error procesando callback SSO:", error);
        }
      }
    };

    // Ejecutar al cargar la página
    handleSSOCallback();
  }, []);

  // Listener adicional para BroadcastChannel (comunicación cross-tab)
  useEffect(() => {
    let channel = null;

    try {
      // BroadcastChannel para comunicación entre pestañas del mismo origen
      channel = new BroadcastChannel("owly-logout-channel");

      channel.addEventListener("message", (event) => {
        logPostMessageDebug("BroadcastChannel message received:", event.data);

        if (
          event.data?.type === "client-platform-logout" ||
          event.data?.type === "owly-client-logout" ||
          event.data?.type === "owly-logout" ||
          event.data?.action === "logout"
        ) {
          deleteClientCookies([
            "autenticator_user",
            "authenticator_user",
            "edx-user-info",
          ]);
          handleInternalLogout();
        }
      });

      logPostMessageDebug("BroadcastChannel listener setup complete", null);
    } catch (error) {
      console.warn("[Owly Manage] BroadcastChannel not supported:", error);
    }

    return () => {
      if (channel) {
        try {
          channel.close();
        } catch (error) {
          console.warn("[Owly Manage] Error closing BroadcastChannel:", error);
        }
      }
    };
  }, []);

  // Listener para localStorage events (fallback adicional)
  useEffect(() => {
    const handleStorageEvent = (event) => {
      if (event.key === "owly-logout-event" && event.newValue) {
        try {
          const logoutData = JSON.parse(event.newValue);
          logPostMessageDebug(
            "localStorage logout event received:",
            logoutData
          );

          if (
            logoutData?.type === "client-platform-logout" ||
            logoutData?.type === "owly-client-logout" ||
            logoutData?.type === "owly-logout" ||
            logoutData?.action === "logout"
          ) {
            deleteClientCookies([
              "autenticator_user",
              "authenticator_user",
              "edx-user-info",
            ]);
            handleInternalLogout();
          }
        } catch (error) {
          console.warn(
            "[Owly Manage] Error parsing localStorage logout event:",
            error
          );
        }
      }
    };

    window.addEventListener("storage", handleStorageEvent);
    logPostMessageDebug("localStorage listener setup complete", null);

    return () => {
      window.removeEventListener("storage", handleStorageEvent);
    };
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

  // Initialize SSO auto-login functionality
  useEffect(() => {
    initializeAutoSSO();
  }, []);

  // Listen for SSO success events
  useEffect(() => {
    const handleSSOSuccess = (event) => {
      const userData = event.detail?.user;
      if (userData) {
        setUserAutenticate(userData);
      }
    };

    window.addEventListener('owly-edx-sso-success', handleSSOSuccess);
    window.addEventListener('sso-authenticated', handleSSOSuccess);

    return () => {
      window.removeEventListener('owly-edx-sso-success', handleSSOSuccess);
      window.removeEventListener('sso-authenticated', handleSSOSuccess);
    };
  }, []);

  // Sincroniza el contexto con la cookie cada 2 segundos
  useEffect(() => {
    const interval = setInterval(() => {
      try {
        const cookie = getCookie("autenticator_user");
        const parsed = cookie ? JSON.parse(decodeURIComponent(cookie)) : null;

        // Validar integridad de los datos
        if (
          parsed &&
          typeof parsed === "object" &&
          !(parsed.email || parsed.username)
        ) {
          console.warn("Invalid user data detected, clearing cookie");
          deleteCookieDynamic("autenticator_user");
          setUserAutenticate(null);
          return;
        }

        setUserAutenticate((prev) => {
          if (JSON.stringify(prev) !== JSON.stringify(parsed)) {
            return parsed;
          }
          return prev;
        });
      } catch (error) {
        console.warn("Error parsing cookie during sync:", error);
        // Limpiar cookie corrupta (dinámico)
        deleteCookieDynamic("autenticator_user");
        setUserAutenticate(null);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleMessage(event) {
      // Opcional: valida el origen para mayor seguridad
      if (
        event.origin !== process.env.REACT_APP_CHAT_URL_DEV &&
        event.origin !== process.env.REACT_APP_CHAT_URL_PROD
      )
        return;

      if (event.data && event.data.type === "REQUEST_USER") {
        // Responder con el usuario actual
        const currentUser =
          userAutenticate || getCookie("autenticator_user")
            ? JSON.parse(decodeURIComponent(getCookie("autenticator_user")))
            : null;

        if (currentUser) {
          // console.log("Sending user to chat application:", currentUser);
          event.source.postMessage(
            {
              type: "USER_RESPONSE",
              user: currentUser,
            },
            event.origin
          );
        } else {
          // console.log("No user found, sending NO_USER response");
          event.source.postMessage(
            {
              type: "NO_USER",
            },
            event.origin
          );
        }
      } else if (event.data && event.data.user) {
        // Recibir usuario de otra aplicación
        setUserAutenticate(event.data.user);
        const isLocalhost =
          window.location.hostname === "localhost" ||
          window.location.hostname === "127.0.0.1";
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
        <Route
          path="/"
          element={
            userAutenticate ? (
              <Navigate to="/app" replace />
            ) : (
              <Authenticator setUser={setUserAutenticate} />
            )
          }
        />
        <Route
          path="/login"
          element={<Authenticator setUser={setUserAutenticate} />}
        />
        <Route
          path="/register"
          element={<Authenticator setUser={setUserAutenticate} />}
        />
        <Route
          path="/reset_password/:uid/:token"
          element={<Authenticator setUser={setUserAutenticate} />}
        />
        <Route
          path="/forgot_password"
          element={<Authenticator setUser={setUserAutenticate} />}
        />

        {/* Rutas privadas: todo OwlyManage y subrutas */}
        <Route
          path="/app/*"
          element={
            <PrivateRoute user={userAutenticate}>
              <OwlyManage />
            </PrivateRoute>
          }
        />

        {/* Cualquier otra ruta redirige a / */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </UserContext.Provider>
  );
}
