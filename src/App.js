import React, { useEffect, useState } from "react";
import { UserContext } from "./UserContext";
import { Routes, Route, Navigate } from "react-router-dom";
import OwlyManage from "./OwlyManage/OwlyManage";

export default function App() {
  const [userAutenticate, setUserAutenticate] = useState(() => {
    // Al iniciar, intenta leer el usuario de localStorage
    const userFromStorage = localStorage.getItem("user");
    return userFromStorage ? JSON.parse(userFromStorage) : null;
  });

  useEffect(() => {
    function handleMessage(event) {
      // Opcional: valida el origen para mayor seguridad
      if (event.origin !== process.env.REACT_APP_CHAT_URL_DEV) return;

      if (event.data && event.data.user) {
        setUserAutenticate(event.data.user);
        localStorage.setItem("user", JSON.stringify(event.data.user));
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
        Redirección automática de /config a /config/dashboard
        <Route
          path="/config"
          element={<Navigate to="/config/dashboard" replace />}
        />
        <Route
          path="/config/*"
          element={<OwlyManage userAutenticate={userAutenticate} />}
        />
      </Routes>
    </UserContext.Provider>
  );
}
