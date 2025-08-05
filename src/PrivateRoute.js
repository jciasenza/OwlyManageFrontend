import React from "react";
import { Navigate } from "react-router-dom";

export default function PrivateRoute({ user, children }) {
  if (!user) {
    // Si no hay usuario autenticado, redirige a la raíz (muestra login)
    return <Navigate to="/" replace />;
  }
  return children;
}
