import React, { useState, useEffect, useContext } from "react";
import { UserContext } from "../../../UserContext";
import "./Integrations.css";
import IntegrationModal from "../../components/integrationModal/IntegrationModal";
import { Search, Database, GraduationCap } from "lucide-react";
import customFetch from "../../../helpers/axios";

export default function Integrations() {
  const [showConfigureModal, setShowConfigureModal] = useState(false);
  const [integrationToConfigure, setIntegrationToConfigure] = useState(null);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [configData, setConfigData] = useState(null);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [integrationToDelete, setIntegrationToDelete] = useState(null);
  const [isDeletingIntegration, setIsDeletingIntegration] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const user = useContext(UserContext);
  const [integrations, setIntegrations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Obtener token del contexto o de la cookie
  function getCookie(name) {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(";").shift();
    return null;
  }
  const token =
    user?.access ||
    (() => {
      const cookie = getCookie("autenticator_user");
      if (cookie) {
        try {
          const userObj = JSON.parse(decodeURIComponent(cookie));
          return userObj.access;
        } catch (e) {
          return null;
        }
      }
      return null;
    })();

  useEffect(() => {
    if (!token) return;
    const fetchIntegrations = async () => {
      try {
        const response = await customFetch.get(
          "/api/integrations/organization_platform/",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        console.log("Organization platform data from API:", response.data);
        const integrationsData = response.data.results || response.data;
        setIntegrations(Array.isArray(integrationsData) ? integrationsData : []);
        setLoading(false);
      } catch (err) {
        setLoading(false);
        console.error("Error fetching organization_platform list:", err);
      }
    };
    fetchIntegrations();
  }, [token]);

  // Handler para abrir modal de configuración y cargar datos existentes
  const handleConfigureIntegration = async (integration) => {
    setIntegrationToConfigure(integration);
    setShowConfigureModal(true);
    setIsSavingConfig(false);
    try {
      // Buscar por ID específico para obtener datos completos
      const url = `/api/integrations/organization_platform/${integration.id}/`;
      const response = await customFetch.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setConfigData(response.data);
    } catch (error) {
      console.error("Error fetching organization_platform details:", error);
      setConfigData(null);
    }
  };

  // Handler para guardar config
  const handleSaveConfigIntegration = async (configPayload, onError) => {
    if (!integrationToConfigure) return;
    setIsSavingConfig(true);
    try {
      // PATCH configuración de plataforma por PK
      const payload = { ...configPayload, organization: user?.organization_id };
      if (configData && configData.id) {
        await customFetch.patch(
          `/api/integrations/organization_platform/${configData.id}/`,
          payload,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      }
      // Si llegamos aquí, la operación fue exitosa
      setShowConfigureModal(false);
      setIntegrationToConfigure(null);
      setConfigData(null);
      // Recargar la lista de integraciones
      const response = await customFetch.get(
        "/api/integrations/organization_platform/",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const integrationsData = response.data.results || response.data;
      setIntegrations(Array.isArray(integrationsData) ? integrationsData : []);
    } catch (error) {
      if (error.response && error.response.data) {
        // Llamar la función de error del modal
        if (typeof onError === "function") {
          onError(error.response.data);
        }
      } else {
        // Error genérico
        if (typeof onError === "function") {
          onError({ general: ["An error occurred. Please try again."] });
        }
      }
      // Rechazar la promesa para que el modal no se cierre
      throw error;
    } finally {
      setIsSavingConfig(false);
    }
  };

  // Create handler for organization_platform
  const handleCreateOrganizationPlatform = async (formData) => {
    try {
      const payload = {
        base_url: formData.base_url,
        secret_key: formData.secret_key,
        client_id: formData.client_id,
        callback_url: formData.callback_url,
        others_url: formData.others_url,
        is_active: Boolean(formData.is_active),
        integration: typeof formData.platform === "string" ? Number(formData.platform) : formData.platform,
        organization: user?.organization_id,
      };
      await customFetch.post(
        `/api/integrations/organization_platform/`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Refrescar la lista desde el backend
      const response = await customFetch.get(
        "/api/integrations/organization_platform/",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const integrationsData = response.data.results || response.data;
      setIntegrations(Array.isArray(integrationsData) ? integrationsData : []);
    } catch (error) {
      console.error("Error creating organization_platform:", error);
      throw error; // Para que el modal maneje el error
    }
  };

  const handleDeleteIntegration = async (integrationId) => {
    try {
      const url = `/api/integrations/organization_platform/${integrationId}/`;
      await customFetch.delete(url, { headers: { Authorization: `Bearer ${token}` } });
      setIntegrations((prev) => prev.filter((i) => i.id !== integrationId));
    } catch (error) {
      console.error("Error deleting organization_platform:", error);
    }
  };

  if (loading) return <div>Loading integrations...</div>;

  // Filtrar integraciones del backend según búsqueda y categoría
  const safeIntegrations = Array.isArray(integrations) ? integrations : [];
  const filteredIntegrations = safeIntegrations.filter((op) => {
    const q = (searchTerm || "").toLowerCase();
    if (!q) return true;
    const nested = op?.integration && typeof op.integration === "object" ? op.integration : {};
    const haystack = [
      op.display_name,
      op.name,
      op.integration_name,
      nested.display_name,
      nested.name,
      nested.integration_name,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });

  return (
    <div className="integrations-root">
      {/* Page Header */}
      <div className="integrations-header">
        <div>
          <h1 className="integrations-title">Integrations</h1>
          <p className="integrations-subtitle">
            Connect Owly with your existing systems and platforms
          </p>
        </div>

        <button
          className="integrations-add-btn"
          onClick={() => {
            setIsModalOpen(true);
          }}
        >
          + Add Integration
        </button>
      </div>

      {/* All Integrations in One Frame */}
      <div className="integrations-integration-list-card">
        <div className="integrations-integration-list-header">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div>
              <h3 className="integrations-title integrations-integration-list-title">
                All Platforms
              </h3>
              <p className="integrations-subtitle">
                Manage all your platform connections
              </p>
            </div>
          </div>
          <div className="integrations-searchbar">
            <div className="integrations-searchbar-input-wrapper">
              <Search className="integrations-searchbar-icon" size={16} />
              <input
                placeholder="Search integrations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="integrations-searchbar-input"
              />
            </div>
          </div>
        </div>
        <div className="integrations-list">
          {filteredIntegrations.map((integration) => (
            <React.Fragment key={integration.id || integration.name}>
              <div
                className={`integrations-integration-card`}
                style={{ position: "relative" }}
              >
                {typeof integration.is_active !== "undefined" && (
                  <button
                    className={`integrations-integration-status ${
                      integration.is_active ? "active" : "inactive"
                    }`}
                    title={integration.is_active ? "Deactivate" : "Activate"}
                    onClick={async () => {
                      // Optional: toggle active via PATCH organization_platform
                      try {
                        const newVal = !integration.is_active;
                        await customFetch.patch(
                          `/api/integrations/organization_platform/${integration.id}/`,
                          { is_active: newVal },
                          { headers: { Authorization: `Bearer ${token}` } }
                        );
                        setIntegrations((prev) => prev.map((i) => (i.id === integration.id ? { ...i, is_active: newVal } : i)));
                      } catch (e) {
                        console.error("Error toggling active:", e);
                      }
                    }}
                    style={{ position: "absolute", top: "2rem", right: "1rem" }}
                  >
                    {integration.is_active ? "Active" : "Inactive"}
                  </button>
                )}
                <div
                  className="integrations-integration-card-content"
                  onClick={() => handleConfigureIntegration(integration)}
                  style={{ cursor: "pointer" }}
                >
                  <div className="integrations-integration-icon">
                    <GraduationCap size={32} />
                  </div>
                  <div>
                    <div className="integrations-integration-title">
                      {(
                        (integration.integration && typeof integration.integration === 'object' && (integration.integration.display_name || integration.integration.name)) ||
                        integration.display_name || integration.name || integration.integration_name || 'Untitled'
                      )}
                    </div>
                    <div className="integrations-integration-type">
                      {(
                        (integration.integration && typeof integration.integration === 'object' && (integration.integration.name || integration.integration.integration_name)) ||
                        integration.integration_name || integration.name || 'Not specified'
                      )}
                    </div>
                  </div>
                  <div className="integrations-integration-desc">
                    Last modified:{" "}
                    {integration.modified
                      ? new Date(integration.modified).toLocaleDateString()
                      : "-"}
                  </div>
                </div>
                <div className="integrations-integration-actions">
                  <button
                    className="integrations-delete-btn integrations-delete-btn-abs"
                    title="Delete integration"
                    onClick={() => {
                      setIntegrationToDelete(integration);
                      setShowDeleteModal(true);
                    }}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 6h18M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </React.Fragment>
          ))}
          {/* Empty State */}
          {filteredIntegrations.length === 0 && (
            <div className="integrations-empty-state">
              <Database size={48} className="integrations-empty-state-icon" />
              <div className="integrations-empty-state-title">
                No integrations found
              </div>
              <div className="integrations-empty-state-desc">
                {searchTerm
                  ? "Try adjusting your search or filter criteria."
                  : "No integrations available."}
              </div>
            </div>
          )}
        </div>

        {/* Modal de confirmación de borrado */}
        {showDeleteModal && (
          <div className="integration-modal-overlay" style={{ zIndex: 2000 }}>
            <div
              className="integration-modal"
              style={{
                minWidth: 300,
                maxWidth: 380,
                padding: "2rem 2rem 1.5rem 2rem",
              }}
            >
              <button
                className="integration-modal-close"
                onClick={() => setShowDeleteModal(false)}
                aria-label="Close warning"
                style={{
                  position: "absolute",
                  top: 14,
                  right: 14,
                  background: "none",
                  border: "none",
                  fontSize: 20,
                  color: "#888",
                  cursor: "pointer",
                  zIndex: 2,
                }}
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#888"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
              <div style={{ fontWeight: 600, fontSize: 18, marginBottom: 12 }}>
                Delete integration{" "}
                <b>
                  {integrationToDelete?.integration?.name || integrationToDelete?.display_name ||
                    integrationToDelete?.name}
                </b>
                ?
              </div>
              <div style={{ color: "#b91c1c", marginBottom: 18 }}>
                This action cannot be undone. Are you sure you want to
                permanently delete this integration?
              </div>
              <div
                style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}
              >
                <button
                  className="integration-modal-btn"
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  disabled={isDeletingIntegration}
                >
                  Cancel
                </button>
                <button
                  className="integration-modal-btn integration-modal-btn-primary"
                  style={{ background: "#dc2626", color: "#fff" }}
                  type="button"
                  disabled={isDeletingIntegration}
                  onClick={async () => {
                    if (!integrationToDelete) return;
                    setIsDeletingIntegration(true);
                    await handleDeleteIntegration(integrationToDelete.id);
                    setShowDeleteModal(false);
                    setIntegrationToDelete(null);
                    setIsDeletingIntegration(false);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Configure Integration Modal */}
        <IntegrationModal
          isOpen={showConfigureModal}
          onClose={() => {
            setShowConfigureModal(false);
            setIntegrationToConfigure(null);
            setConfigData(null);
          }}
          integration={integrationToConfigure}
          configData={configData}
          onSave={handleSaveConfigIntegration}
          isSaving={isSavingConfig}
          mode="configure"
        />
      </div>

      {/* Add Integration Modal */}
      <IntegrationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        integration={null}
        onSave={async (data, onError) => {
          try {
            await handleCreateOrganizationPlatform(data);
            setIsModalOpen(false);
          } catch (error) {
            if (error.response && error.response.data && onError) {
              onError(error.response.data);
            } else if (onError) {
              onError({ general: ["An error occurred. Please try again."] });
            }
            throw error; // No cerrar modal si hay error
          }
        }}
        existingIntegrations={integrations}
        mode="add"
      />
    </div>
  );
}
