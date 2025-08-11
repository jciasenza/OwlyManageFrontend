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
          "/api/integrations/integration/",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        console.log("Integrations data from API:", response.data);
        // Los datos están en response.data.results debido a la paginación
        const integrationsData = response.data.results || response.data;
        setIntegrations(Array.isArray(integrationsData) ? integrationsData : []);
        setLoading(false);
      } catch (err) {
        setLoading(false);
        console.error("Error fetching integrations:", err);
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
      let config = null;
      if (integration.id) {
        // Buscar por ID específico
        const url = `/api/integrations/organization_platform/${integration.id}/`;
        const response = await customFetch.get(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        config = response.data;
      } else {
        // Buscar por integración (puede devolver varios)
        const url = `/api/integrations/organization_platform/`;
        const response = await customFetch.get(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        // Aquí puedes filtrar por organización si lo necesitas
        config = Array.isArray(response.data)
          ? response.data.find(cfg => cfg.integration_id === integration.id)
          : response.data;
      }
      setConfigData(config || null);
    } catch (error) {
      setConfigData(null);
    }
  };

  // Handler para guardar config
  const handleSaveConfigIntegration = async ({
    integrationFields,
    platformFields,
    onError,
  }) => {
    if (!integrationToConfigure) return;
    setIsSavingConfig(true);
    try {
      // PATCH integración principal
      const urlIntegration = `/api/integrations/integration/${integrationToConfigure.id}/`;
      const responseIntegration = await customFetch.patch(
        urlIntegration,
        integrationFields
      );
      setIntegrations((prev) =>
        prev.map((i) =>
          i.id === integrationToConfigure.id ? responseIntegration.data : i
        )
      );

      // PATCH/POST configuración de plataforma
      // Construir el payload con los campos requeridos para el backend
      const now = new Date().toISOString();
      const payload = {
        base_url: platformFields.base_url,
        secret_key: platformFields.secret_key,
        client_id: platformFields.client_id,
        callback_url: platformFields.callback_url,
        integration: integrationToConfigure.id, // solo el ID
        organization_id: platformFields.organization_id,
        users_count: integrationToConfigure.users_count || 0,
        created: configData && configData.created ? configData.created : now,
        modified: now
      };


      // Si por error viene como objeto, fuerzalo a número:
      if (
        payload.integration &&
        typeof payload.integration === "object" &&
        payload.integration.id
      ) {
        payload.integration = payload.integration.id;
      }
      if (configData && configData.id) {
        await customFetch.patch(
          `/api/integrations/organization_platform/${configData.id}/`,
          payload,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      } else {
        await customFetch.post(
          `/api/integrations/organization_platform/`,
          payload,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      }

      setShowConfigureModal(false);
      setIntegrationToConfigure(null);
      setConfigData(null);
    } catch (error) {
      if (error.response && error.response.data) {
        // Propaga errores al modal para mostrar mensajes
        if (typeof onError === "function") {
          onError(error.response.data);
        }
      }
    }
    setIsSavingConfig(false);
  };

  // CRUD handlers para Integrations
  const handleSaveIntegration = async (integrationData, editingIntegration) => {
    if (editingIntegration) {
      // PATCH
      try {
        const url = `/api/integrations/integration/${editingIntegration.id}/`;
        const response = await customFetch.patch(url, integrationData);
        setIntegrations((prev) =>
          prev.map((i) => (i.id === editingIntegration.id ? response.data : i))
        );
      } catch (error) {
        console.error("Error actualizando integración:", error);
      }
    } else {
      // POST
      try {
        const response = await customFetch.post(
          "/api/integrations/integration/",
          integrationData
        );
        setIntegrations((prev) => [...prev, response.data]);
      } catch (error) {
        console.error("Error creando integración:", error);
      }
    }
  };

  const handleDeleteIntegration = async (integrationId) => {
    try {
      const url = `/api/integrations/integration/${integrationId}/`;
      await customFetch.delete(url);
      setIntegrations((prev) => prev.filter((i) => i.id !== integrationId));
    } catch (error) {
      console.error("Error eliminando integración:", error);
    }
  };

  if (loading) return <div>Cargando integraciones...</div>;

  // Filtrar integraciones del backend según búsqueda y categoría
  const safeIntegrations = Array.isArray(integrations) ? integrations : [];
  const filteredIntegrations = safeIntegrations.filter((integration) => {
    const matchesSearch =
      !searchTerm ||
      (integration.display_name && integration.display_name
        .toLowerCase()
        .includes(searchTerm.toLowerCase())) ||
      (integration.name && integration.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (integration.integration_name && integration.integration_name.toLowerCase().includes(searchTerm.toLowerCase()));

    return matchesSearch;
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
                <button
                  className={`integrations-integration-status ${
                    integration.is_active ? "active" : "inactive"
                  }`}
                  title={integration.is_active ? "Deactivate" : "Activate"}
                  onClick={async () => {
                    await handleSaveIntegration(
                      { is_active: !integration.is_active },
                      integration
                    );
                  }}
                  style={{ position: "absolute", top: "2rem", right: "1rem" }}
                >
                  {integration.is_active ? "Active" : "Inactive"}
                </button>
                <div className="integrations-integration-card-content">
                  <div className="integrations-integration-icon">
                    <GraduationCap size={32} />
                  </div>
                  <div>
                    <div className="integrations-integration-title">
                      {integration.display_name || integration.name || integration.integration_name || 'Sin nombre'}
                    </div>
                    <div className="integrations-integration-type">
                      {integration.integration_name || integration.name || 'Tipo no especificado'}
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
                    onClick={() => handleConfigureIntegration(integration)}
                    className="integrations-integration-action-btn"
                  >
                    Configure
                  </button>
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
                aria-label="Cerrar advertencia"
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
                  {integrationToDelete?.display_name ||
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

        {/* Modal de configuración de integración */}
        <IntegrationModal
          isOpen={showConfigureModal}
          onClose={() => {
            setShowConfigureModal(false);
            setIntegrationToConfigure(null);
            setConfigData(null);
          }}
          integration={integrationToConfigure}
          configData={configData}
          onSave={async (configPayload) => {
            await handleSaveConfigIntegration({
              integrationFields: {},
              platformFields: { ...configPayload, organization_id: user?.organization_id },
            });
          }}
          isSaving={isSavingConfig}
          mode="configure"
        />
      </div>

      {/* Configuration Modal Placeholder */}
      <IntegrationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        integration={null} // solo alta por ahora
        onSave={async (data) => {
          await handleSaveIntegration(data, null);
          setIsModalOpen(false);
        }}
        existingIntegrations={integrations}
        mode="add"
      />
    </div>
  );
}
