import React, { useContext } from "react";
import "./Dashboard.css";
import { UserContext } from "../../../UserContext";
import owlyLogo from "../../assets/owly-logo.png";
import { useTranslation } from "react-i18next";

export default function Dashboard() {
  const userContext = useContext(UserContext);
  const { t } = useTranslation('dashboard');
  const user = userContext.user || userContext;

  return (
    <div className="welcome-container">
      <div className="welcome-content">
        {/* Logo de Owly */}
        <div className="welcome-logo">
          <div className="owly-icon-welcome">
            <img src={owlyLogo} alt="Owly Logo" />
          </div>
        </div>

        {/* Saludo personalizado */}
        <div className="welcome-greeting">
          <h1>{t('greeting', { name: user?.name || user?.username || "Usuario" })}</h1>
        </div>

        {/* Mensaje principal */}
        <div className="welcome-message">
          <h2>{t('title')}</h2>
          <p>
            {t('message')}
          </p>
        </div>

        {/* Decoración adicional */}
        <div className="welcome-decoration">
          <div className="decoration-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </div>
    </div>
  );
}
