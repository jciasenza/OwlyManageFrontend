import React, { useState, useEffect, useContext, useMemo } from "react";
import { Settings, Plus, ExternalLink, Puzzle } from "lucide-react";
import Button from "../../../components/Button/Button";
import AddIntegrationModal from "../AddIntegrationModal/AddIntegrationModal";
import EditIntegrationModal from "../EditIntegrationModal/EditIntegrationModal";
import ConfirmModal from "../../../components/ConfirmModal/ConfirmModal";
import { useTranslation } from "react-i18next";
import { UserContext } from "../../../../UserContext";
import customFetch from "../../../../helpers/axios";
import { normalizeApiResponse } from "../../../../helpers/apiUtils";
import "./PlatformIntegrations.css";

const PlatformIntegrations = () => {
  const { t } = useTranslation("profile");
  const userContext = useContext(UserContext);
  
  // Memoize user to prevent useEffect dependency changes on every render
  const user = useMemo(() => {
    return userContext.user ? { ...userContext, ...userContext.user } : userContext;
  }, [userContext]);

  const [userIntegrations, setUserIntegrations] = useState([]);
  const [isAddIntegrationOpen, setIsAddIntegrationOpen] = useState(false);
  const [updatingIntegrationIds, setUpdatingIntegrationIds] = useState([]);
  const [isEditIntegrationOpen, setIsEditIntegrationOpen] = useState(false);
  const [integrationToEdit, setIntegrationToEdit] = useState(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [integrationToToggle, setIntegrationToToggle] = useState(null);

  const openEditIntegration = (integration) => {
    setIntegrationToEdit(integration);
    setIsEditIntegrationOpen(true);
  };

  const confirmToggle = (integration) => {
    setIntegrationToToggle(integration);
    setIsConfirmOpen(true);
  };

  const handleConfirmToggle = async () => {
    if (!integrationToToggle) return;
    await toggleIntegrationActive(integrationToToggle);
    setIsConfirmOpen(false);
    setIntegrationToToggle(null);
  };

  const handleCancelToggle = () => {
    setIsConfirmOpen(false);
    setIntegrationToToggle(null);
  };

  const toggleIntegrationActive = async (integration) => {
    try {
      setUpdatingIntegrationIds((prev) => [...prev, integration.id]);
      const headers =
        user && user.access
          ? { headers: { Authorization: `Bearer ${user.access}` } }
          : {};
      await customFetch.patch(
        `/api/user-integrations/${integration.id}/`,
        { is_active: !integration.is_active },
        headers
      );
      await reloadUserIntegrations();
    } catch (e) {
      console.error("Failed to update integration status:", e?.response || e);
      alert("Failed to update integration status");
    } finally {
      setUpdatingIntegrationIds((prev) =>
        prev.filter((id) => id !== integration.id)
      );
    }
  };

  const handleAddIntegration = () => {
    setIsAddIntegrationOpen(true);
  };

  const reloadUserIntegrations = async () => {
    try {
      const headers =
        user && user.access
          ? { headers: { Authorization: `Bearer ${user.access}` } }
          : {};
      const response = await customFetch.get(
        "/api/user-integrations/",
        headers
      );
      const normalized = normalizeApiResponse(response.data);
      setUserIntegrations(normalized.results || []);
    } catch (error) {
      console.error("Failed to reload user integrations:", error);
    }
  };

  useEffect(() => {
    const fetchUserIntegrations = async () => {
      try {
        const headers =
          user && user.access
            ? { headers: { Authorization: `Bearer ${user.access}` } }
            : {};
        const response = await customFetch.get(
          "/api/user-integrations/",
          headers
        );
        const normalized = normalizeApiResponse(response.data);
        setUserIntegrations(normalized.results || []);
      } catch (error) {
        console.error("Failed to fetch user integrations:", error);
        setUserIntegrations([]);
      }
    };

    if (user && user.access) {
      fetchUserIntegrations();
    }
  }, [user]);

  return (
    <div className="platform-integrations">
      <div className="platform-integrations-header">
        <div className="platform-integrations-title">
          <Settings size={18} /> <span>{t("integrations.title")}</span>
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={handleAddIntegration}
          leftIcon={<Plus size={16} />}
        >
          {t("integrations.add")}
        </Button>
      </div>
      {userIntegrations.length > 0 ? (
        <div className="integrations-grid">
          {userIntegrations.map((integration) => (
            <div
              key={integration.id}
              className={`integration-card ${
                integration.is_active ? "active" : "inactive"
              }`}
            >
              <div className="integration-header">
                <div
                  className="integration-platform"
                  onClick={() => openEditIntegration(integration)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openEditIntegration(integration);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  title={t("integrations.editUsernameOrTools")}
                  aria-label={t("integrations.editIntegrationAria")}
                >
                  <ExternalLink size={16} />
                  <span>
                    {integration.integration?.name || t("integrations.unknown")}
                  </span>
                </div>
                <button
                  className={`user-mgmt-table-status ${
                    integration.is_active ? "active" : "inactive"
                  }`}
                  onClick={() => confirmToggle(integration)}
                  disabled={updatingIntegrationIds.includes(integration.id)}
                  title={
                    integration.is_active
                      ? t("integrations.status.clickToDeactivate")
                      : t("integrations.status.clickToActivate")
                  }
                  aria-pressed={integration.is_active}
                >
                  {updatingIntegrationIds.includes(integration.id)
                    ? t("integrations.status.updating")
                    : integration.is_active
                    ? t("integrations.status.active")
                    : t("integrations.status.inactive")}
                </button>
              </div>
              <div className="integration-details">
                <div className="integration-username">
                  <span className="label">{t("integrations.usernameInPlatform")}</span>
                  <span className="value">
                    {integration.external_user_id}
                  </span>
                </div>
                {/* Selected tools */}
                <div
                  className="integration-tools-count clickable"
                  onClick={() => openEditIntegration(integration)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openEditIntegration(integration);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  title={t("integrations.editUsernameOrTools")}
                  aria-label={t("integrations.editUsernameOrTools")}
                  style={{ marginTop: 6 }}
                >
                  <div
                    className="tools-pill"
                    title={t("integrations.toolsSelected", { count: Array.isArray(integration.tools_selected)
                        ? integration.tools_selected.length
                        : Array.isArray(integration.selected_tools)
                        ? integration.selected_tools.length
                        : 0 })}
                  >
                    <Puzzle size={14} />
                    <span>
                      {t("integrations.toolsSelected", { count: Array.isArray(integration.tools_selected)
                        ? integration.tools_selected.length
                        : Array.isArray(integration.selected_tools)
                        ? integration.selected_tools.length
                        : 0 })}
                    </span>
                  </div>
                </div>
                {/* Available tools */}
                <div
                  className="integration-tools-count clickable"
                  onClick={() => openEditIntegration(integration)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openEditIntegration(integration);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  title={t("integrations.editUsernameOrTools")}
                  aria-label={t("integrations.editUsernameOrTools")}
                  style={{ marginTop: 6 }}
                >
                  <div
                    className="tools-pill"
                    title={t("integrations.toolsAvailable", { count: (integration.allowed_tools || []).length })}
                  >
                    <Puzzle size={14} />
                    <span>
                      {t("integrations.toolsAvailable", { count: (integration.allowed_tools || []).length })}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="no-integrations">
          <p>{t("integrations.none")}</p>
        </div>
      )}
      
      <AddIntegrationModal
        isOpen={isAddIntegrationOpen}
        onClose={() => setIsAddIntegrationOpen(false)}
        user={user}
        onAdded={reloadUserIntegrations}
      />
      <EditIntegrationModal
        isOpen={isEditIntegrationOpen}
        onClose={() => setIsEditIntegrationOpen(false)}
        user={user}
        userIntegration={integrationToEdit}
        onEdited={reloadUserIntegrations}
      />
      <ConfirmModal
        isOpen={isConfirmOpen}
        title={t("integrations.confirm.title")}
        message={integrationToToggle?.is_active ? t("integrations.confirm.messageDeactivate") : t("integrations.confirm.messageActivate")}
        confirmText={integrationToToggle?.is_active ? t("integrations.confirm.deactivate") : t("integrations.confirm.activate")}
        cancelText={t("integrations.confirm.cancel")}
        onConfirm={handleConfirmToggle}
        onCancel={handleCancelToggle}
        loading={integrationToToggle ? updatingIntegrationIds.includes(integrationToToggle.id) : false}
      />
    </div>
  );
};

export default PlatformIntegrations;
