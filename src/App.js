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
    const cookie = getCookie("autenticator_user");
    return cookie ? JSON.parse(decodeURIComponent(cookie)) : null;
  });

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
      const cookie = getCookie("autenticator_user");
      const parsed = cookie ? JSON.parse(decodeURIComponent(cookie)) : null;
      setUserAutenticate(prev => {
        if (JSON.stringify(prev) !== JSON.stringify(parsed)) {
          return parsed;
        }
        return prev;
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleMessage(event) {
      // Opcional: valida el origen para mayor seguridad
      if (event.origin !== process.env.REACT_APP_CHAT_URL_DEV) return;

      if (event.data && event.data.user) {
        setUserAutenticate(event.data.user);
        document.cookie = `autenticator_user=${encodeURIComponent(
          JSON.stringify(event.data.user)
        )};domain=.aulasneo.com;path=/;secure;SameSite=None`;
      }
    }

    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, []);

  // Sincroniza el contexto y las rutas
  return (
    <UserContext.Provider value={userAutenticate}>
      <Routes>
        {/* Ruta pública: login (también en /login) */}
        <Route path="/" element={
          !userAutenticate || userAutenticate.is_staff !== true
            ? <Authenticator setUser={setUserAutenticate} />
            : <Navigate to="/app" replace />
        } />
        <Route path="/login" element={<Authenticator setUser={setUserAutenticate} />} />
        <Route path="/register" element={<Authenticator setUser={setUserAutenticate} />} />
        <Route path="/reset_password" element={<Authenticator setUser={setUserAutenticate} />} />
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

