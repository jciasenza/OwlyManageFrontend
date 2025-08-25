import React, { useEffect, useState } from "react";
import { UserContext } from "./UserContext";
import { Routes, Route, Navigate } from "react-router-dom";
import OwlyManage from "./OwlyManage/OwlyManage";
import Authenticator from "./Authn/Authenticator";
import PrivateRoute from "./PrivateRoute";
import { initializeAutoSSO, triggerAutoSSO, getEdxUserInfo } from "./context/cookieUtils";
import { handleSSOCallback } from "./utils/ssoUtils";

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

// Immediate chat teardown to be used on logout
function teardownChatNow() {
  try {
    const HIDE_STYLE_ID = 'owly-chat-hide-style';
    const payloads = [
      { type: 'owly-chat-open', isOpen: false, isMaximized: false },
      { type: 'CLOSE_CHAT' },
      { type: 'MINIMIZE_CHAT' },
      { type: 'OWLY_CHAT_HIDE' },
    ];
    const frames = Array.from(document.querySelectorAll('iframe'));
    frames.forEach((f) => {
      try {
        const src = f.getAttribute('src') || '';
        const origin = src ? new URL(src).origin : '*';
        if (f.contentWindow) {
          payloads.forEach((p) => {
            try { f.contentWindow.postMessage(p, origin); } catch (_) {}
            try { f.contentWindow.postMessage(p, '*'); } catch (_) {}
          });
        }
      } catch (_) {}
    });
    payloads.forEach((p) => { try { window.postMessage(p, '*'); } catch (_) {} });

    // Remove chat script
    const script = document.getElementById('owly-chat-embed-script');
    if (script && script.parentNode) script.parentNode.removeChild(script);
    
    // Remove chat iframes
    Array.from(document.querySelectorAll('iframe')).forEach((f) => {
      const src = f.getAttribute('src') || '';
      if (src.includes('chat.owly.aulasneo.com') || src.includes('owly-chat')) {
        try { f.remove(); } catch (_) {}
      }
    });
    // Remove containers in light DOM
    Array.from(document.querySelectorAll('[data-owly-chat], .owly-chat-container, #owly-chat-container'))
      .forEach((el) => { try { el.remove(); } catch (_) {} });
    // Remove containers inside open Shadow DOMs
    try {
      const walker = document.createTreeWalker(document, NodeFilter.SHOW_ELEMENT);
      const selectors = ['[data-owly-chat]', '.owly-chat-container', '#owly-chat-container'];
      const visitShadow = (root) => {
        try {
          selectors.forEach((sel) => {
            root.querySelectorAll(sel).forEach((el) => { try { el.remove(); } catch (_) {} });
          });
        } catch (_) {}
      };
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node && node.shadowRoot) visitShadow(node.shadowRoot);
      }
    } catch (_) {}

    // Add defensive hide style
    if (!document.getElementById(HIDE_STYLE_ID)) {
      const style = document.createElement('style');
      style.id = HIDE_STYLE_ID;
      style.textContent = `
        iframe[src*="chat.owly.aulasneo.com"],
        [data-owly-chat],
        .owly-chat-container,
        #owly-chat-container { display: none !important; visibility: hidden !important; }
      `;
      document.head.appendChild(style);
    }
  } catch (_) {}
}

// Expose teardown for debugging/manual calls if needed
if (typeof window !== 'undefined') {
  window.owlyTeardownChatNow = teardownChatNow;
}

// Ensure chat script present and request open/maximize
async function ensureChatAndOpen() {
  try {
    const CHAT_SCRIPT_ID = 'owly-chat-embed-script';
    const CHAT_SRC = 'https://chat.owly.aulasneo.com/owly-chatbot-embed.min.js';
    const CHAT_BASE_ORIGIN = 'https://chat.owly.aulasneo.com';

    // 1) Ensure script exists
    const injectScript = () => new Promise((resolve) => {
      let s = document.getElementById(CHAT_SCRIPT_ID);
      if (s) return resolve(true);
      s = document.createElement('script');
      s.id = CHAT_SCRIPT_ID;
      s.src = CHAT_SRC;
      s.async = true;
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      document.body.appendChild(s);
    });
    await injectScript();

    // 2) Helper to broadcast open/maximize
    const broadcastOpen = () => {
      const payloads = [
        { type: 'owly-chat-open', isOpen: true, isMaximized: true },
        { type: 'OPEN_CHAT', maximize: true },
        { type: 'MAXIMIZE_CHAT' },
      ];
      // Window level (only '*', since this window's origin is not the chat origin)
      payloads.forEach((p) => { try { window.postMessage(p, '*'); } catch (_) {} });
      // Iframes
      Array.from(document.querySelectorAll('iframe')).forEach((f) => {
        try {
          const src = f.getAttribute('src') || '';
          const origin = src ? new URL(src).origin : '*';
          if (f.contentWindow) payloads.forEach((p) => {
            // Prefer strict origin for our chat iframes
            const target = origin.includes('chat.owly.aulasneo.com') ? CHAT_BASE_ORIGIN : origin;
            try { f.contentWindow.postMessage(p, target); } catch (_) {}
            try { f.contentWindow.postMessage(p, '*'); } catch (_) {}
          });
        } catch (_) {}
      });
      // Try DOM clicks as last resort
      const selectors = [
        '[data-owly-chat-launcher]', '.owly-chat-launcher', '.owly-chat-button',
        'button[aria-label*="Owly" i]', 'button[aria-label*="chat" i]', '#owly-chat-launcher',
      ];
      selectors.forEach((sel) => { const el = document.querySelector(sel); if (el) { try { el.click(); } catch (_) {} } });
    };

    // 3) Retry a few times to catch late iframe injection
    let attempts = 0;
    const maxAttempts = 15;
    const interval = setInterval(() => {
      attempts += 1;
      broadcastOpen();
      if (attempts >= maxAttempts) clearInterval(interval);
    }, 150);
    // Fire once immediately
    broadcastOpen();
  } catch (_) {}
}

// Expose opener globally
if (typeof window !== 'undefined') {
  window.owlyOpenChatNow = ensureChatAndOpen;
  window.owlyChatBaseOrigin = 'https://chat.owly.aulasneo.com';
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
      // Teardown chat immediately (no espera a efectos)
      try { teardownChatNow(); } catch (_) {}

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
    const processSSOCallback = () => {
      try {
        const ssoResult = handleSSOCallback();
        
        if (ssoResult && ssoResult.success) {
          // console.log('[DEBUG] SSO Callback successful:', ssoResult);
          
          // Convertir estructura de ssoUtils a formato esperado por App.js
          const ssoUserData = {
            username: ssoResult.userInfo.username,
            email: ssoResult.userInfo.email,
            name: ssoResult.userInfo.name,
            access: ssoResult.accessToken,
            refresh: ssoResult.refreshToken,
            is_staff: ssoResult.userInfo.isStaff,
            provider: ssoResult.provider,
            timestamp: ssoResult.timestamp,
            organization_id: ssoResult.organization?.id || null,
            organization: ssoResult.organization,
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
        } else if (ssoResult && !ssoResult.success) {
          console.error('SSO Error:', ssoResult.error);
          // Aquí podrías mostrar un mensaje de error al usuario
        }
      } catch (error) {
        console.error("Error procesando callback SSO:", error);
      }
    };

    // Ejecutar al cargar la página
    processSSOCallback();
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

  // Listen for SSO success events and cross-frame SSO triggers
  useEffect(() => {
    const handleSSOSuccess = (event) => {
      const userData = event.detail?.user;
      if (userData) {
        setUserAutenticate(userData);
      }
    };

    const handleCrossFrameSSO = (event) => {
      // Escuchar eventos de SSO desde owly-frontend
      if (event.data?.type === 'owly-trigger-sso' || event.data?.type === 'trigger-sso-login') {
        // console.log('[Owly Manage] Received SSO trigger from parent frame');
        
        // Importar dinámicamente initiateSSOLogin para evitar dependencia permanente
        import('./utils/ssoUtils').then(({ initiateSSOLogin }) => {
          try {
            const useProd = event.data?.useProd !== false; // Default true
            initiateSSOLogin(useProd);
          } catch (err) {
            console.error('[Owly Manage] SSO trigger failed:', err);
          }
        }).catch(err => {
          console.error('[Owly Manage] Failed to load SSO utils:', err);
        });
      }
    };

    // Event listeners para SSO success
    window.addEventListener('owly-edx-sso-success', handleSSOSuccess);
    window.addEventListener('sso-authenticated', handleSSOSuccess);
    
    // PostMessage listener para triggers cross-frame
    window.addEventListener('message', handleCrossFrameSSO);

    return () => {
      window.removeEventListener('owly-edx-sso-success', handleSSOSuccess);
      window.removeEventListener('sso-authenticated', handleSSOSuccess);
      window.removeEventListener('message', handleCrossFrameSSO);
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

  // Conditionally load/unload chat embed based on authentication
  useEffect(() => {
    const CHAT_SCRIPT_ID = 'owly-chat-embed-script';
    const CHAT_SRC = 'https://chat.owly.aulasneo.com/owly-chatbot-embed.min.js';
    const HIDE_STYLE_ID = 'owly-chat-hide-style';
    const isAuthenticated = !!(
      userAutenticate &&
      (userAutenticate.access || userAutenticate.email || userAutenticate.username)
    );

    const removeChatArtifacts = () => {
      // Attempt to close/minimize via messaging
      try {
        const payloads = [
          { type: 'owly-chat-open', isOpen: false, isMaximized: false },
          { type: 'CLOSE_CHAT' },
          { type: 'MINIMIZE_CHAT' },
          { type: 'OWLY_CHAT_HIDE' },
        ];
        const frames = Array.from(document.querySelectorAll('iframe'));
        frames.forEach((f) => {
          try {
            const src = f.getAttribute('src') || '';
            const origin = src ? new URL(src).origin : '*';
            if (f.contentWindow) {
              payloads.forEach((p) => {
                try { f.contentWindow.postMessage(p, origin); } catch (_) {}
                try { f.contentWindow.postMessage(p, '*'); } catch (_) {}
              });
            }
          } catch (_) {}
        });
        payloads.forEach((p) => { try { window.postMessage(p, '*'); } catch (_) {} });
      } catch (_) {}

      // Remove script
      const existing = document.getElementById(CHAT_SCRIPT_ID);
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      // Remove any chat iframes added by the embed
      const iframes = Array.from(document.querySelectorAll('iframe'));
      iframes.forEach((f) => {
        const src = f.getAttribute('src') || '';
        if (src.includes('chat.owly.aulasneo.com') || src.includes('owly-chat')) {
          try { f.remove(); } catch (_) {}
        }
      });
      // Remove known containers in light DOM
      const containers = Array.from(document.querySelectorAll('[data-owly-chat], .owly-chat-container, #owly-chat-container'));
      containers.forEach((el) => { try { el.remove(); } catch (_) {} });
      // Remove containers inside open Shadow DOMs
      try {
        const walker = document.createTreeWalker(document, NodeFilter.SHOW_ELEMENT);
        const selectors = ['[data-owly-chat]', '.owly-chat-container', '#owly-chat-container'];
        const visitShadow = (root) => {
          try {
            selectors.forEach((sel) => {
              root.querySelectorAll(sel).forEach((el) => { try { el.remove(); } catch (_) {} });
            });
          } catch (_) {}
        };
        while (walker.nextNode()) {
          const node = walker.currentNode;
          if (node && node.shadowRoot) visitShadow(node.shadowRoot);
        }
      } catch (_) {}

      // Add a defensive hide style while logged out
      if (!document.getElementById(HIDE_STYLE_ID)) {
        const style = document.createElement('style');
        style.id = HIDE_STYLE_ID;
        style.textContent = `
          iframe[src*="chat.owly.aulasneo.com"],
          [data-owly-chat],
          .owly-chat-container,
          #owly-chat-container { display: none !important; visibility: hidden !important; }
        `;
        document.head.appendChild(style);
      }
    };

    if (isAuthenticated) {
      // Inject script if not present
      if (!document.getElementById(CHAT_SCRIPT_ID)) {
        const s = document.createElement('script');
        s.id = CHAT_SCRIPT_ID;
        s.src = CHAT_SRC;
        s.async = true;
        document.body.appendChild(s);
      }
      // Remove defensive hide style (if any)
      const hide = document.getElementById(HIDE_STYLE_ID);
      if (hide && hide.parentNode) hide.parentNode.removeChild(hide);
    } else {
      // Not authenticated: ensure chat is not shown
      removeChatArtifacts();
    }

    // Cleanup when component unmounts
    return () => {
      if (!isAuthenticated) {
        removeChatArtifacts();
      }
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
