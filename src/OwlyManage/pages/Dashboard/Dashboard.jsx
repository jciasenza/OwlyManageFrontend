import React, { useContext } from "react";
import "./Dashboard.css";
import { UserContext } from "../../../UserContext";
import owlyLogo from "../../assets/owly-logo.png";


export default function Dashboard() {
  const userContext = useContext(UserContext);
  const user = userContext.user || userContext;

  return (
    <div className="welcome-container">
      <div className="welcome-content">
        {/* Logo de Owly */}
        <div className="welcome-logo">
          <div className="owly-logo">
            <div className="owly-icon"><img src={owlyLogo} alt="Owly Logo" /></div>
          </div>
        </div>

        {/* Saludo personalizado */}
        <div className="welcome-greeting">
          <h1>¡Hola, {user?.name || user?.username || "Usuario"}!</h1>
        </div>

        {/* Mensaje principal */}
        <div className="welcome-message">
          <h2>Meet Owly: Your AI Agent for LMS</h2>
          <p>
            Revolutionary AI agent that transforms how educators and learners 
            interact with LMS platforms. Owly provides intelligent assistance, 
            automated workflows, and personalized learning experiences enhanced 
            by learning analytics.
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
