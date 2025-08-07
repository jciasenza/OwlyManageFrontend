import React from "react";
import { Navigate } from "react-router-dom";

/**
 * allowedForStaffOnly: boolean (si es true, solo staff puede ver la ruta)
 * user: objeto de usuario
 */
export default function PrivateRoute({ user, children, allowedForStaffOnly = false }) {
  if (!user) {
    // Si no hay usuario autenticado, redirige a la raíz (muestra login)
    return <Navigate to="/" replace />;
  }

  // Si la ruta es solo para staff y el usuario no es staff, redirige a su perfil
  if (allowedForStaffOnly && user.is_staff !== true) {
    return <Navigate to="/app/my-profile" replace />;
  }

  return children;
}
