import React, { useEffect, useState, useContext, useCallback } from "react";
import { Shield, Wrench } from "lucide-react";
import "./RoleToolPermissionModal.css";
import customFetch from "../../../../helpers/axios";
import { normalizeApiResponse } from "../../../../helpers/apiUtils";
import { UserContext } from "../../../../UserContext";
import Combobox from "../../../components/Combobox/Combobox";
import ButtonClose from "../../../components/ButtonClose/ButtonClose";
import ButtonSave from "../../../components/ButtonSave/ButtonSave";
import ButtonCancel from "../../../components/ButtonCancel/ButtonCancel";
import ButtonDelete from "../../../components/ButtonDelete/ButtonDelete";
import ConfirmModal from "../../../components/ConfirmModal/ConfirmModal";
import { useTranslation } from "react-i18next";

export default function RoleToolPermissionModal({
  isOpen,
  onClose,
  permission,
  onSaved,
  onDeleted,
  integrations = [],
}) {
  const { t } = useTranslation('permissions');
  const user = useContext(UserContext);

  // Try multiple ways to get the access token
  const accessToken =
    user?.access ||
    user?.user?.access ||
    user?.token ||
    (() => {
      // Fallback: try to get from cookie if context fails
      const cookie = document.cookie
        .split("; ")
        .find((row) => row.startsWith("autenticator_user="));
      if (cookie) {
        try {
          const userObj = JSON.parse(decodeURIComponent(cookie.split("=")[1]));
          return userObj.access;
        } catch (e) {
          return null;
        }
      }
      return null;
    })();

  const [formData, setFormData] = useState({
    integration: "",
    name: "",
    display_name: "",
    tools: [], // array of ids
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [initialLoad, setInitialLoad] = useState(false); // Track if we're in initial load

  const [integrationOptions, setIntegrationOptions] = useState([]);
  const [toolsOptions, setToolsOptions] = useState([]);

  const fetchIntegrations = useCallback(async () => {
    try {
      const resp = await customFetch.get(
        "/api/integrations/integration/dropdown/",
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const data = Array.isArray(resp.data)
        ? resp.data
        : normalizeApiResponse(resp.data).results || [];
      setIntegrationOptions(
        data.map((i) => ({
          value: i.id ?? i.value ?? i.pk ?? i.name,
          label: i.display_name || i.name || String(i.id),
        }))
      );
    } catch (e) {
      console.error("Failed to fetch integrations", e);
    }
  }, [accessToken]);

  const fetchTools = useCallback(
    async (integrationId = null) => {
      try {
        let url = "/api/tools_layer/tools/dropdown/";
        if (integrationId) {
          url += `?integration=${integrationId}`;
        }

        const resp = await customFetch.get(url, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        const data = Array.isArray(resp.data)
          ? resp.data
          : normalizeApiResponse(resp.data).results || [];
        setToolsOptions(
          data.map((t) => {
            const toolId = t.id ?? t.value ?? t.pk ?? t.name;
            // Ensure consistent ID type (convert to number if it's a numeric string)
            const normalizedId =
              typeof toolId === "string" && !isNaN(toolId)
                ? parseInt(toolId, 10)
                : toolId;
            return {
              value: normalizedId,
              label: t.display_name || t.name || String(toolId),
            };
          })
        );
      } catch (e) {
        console.error("Failed to fetch tools", e);
        setToolsOptions([]);
      }
    },
    [accessToken]
  );

  // Fetch complete permission data for editing
  const fetchPermissionDetails = useCallback(
    async (permissionId) => {
      try {
        if (!accessToken) {
          setErrors({
            general: t('modal.errors.authMissing'),
          });
          return;
        }

        setIsLoading(true);
        const resp = await customFetch.get(
          `/api/auth/role-tool-permissions/${permissionId}/`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const permissionData = resp.data;

        // Extract integration ID properly
        let integrationId = "";
        if (permissionData.integration) {
          if (
            typeof permissionData.integration === "object" &&
            permissionData.integration.id
          ) {
            integrationId = permissionData.integration.id;
          } else if (
            typeof permissionData.integration === "number" ||
            typeof permissionData.integration === "string"
          ) {
            integrationId = permissionData.integration;
          }
        } else if (permissionData.integration_id) {
          integrationId = permissionData.integration_id;
        }

        // Map the complete data to formData
        const toolsIds = (permissionData.tools || []).map((tool) => {
          const toolId = typeof tool === "object" ? tool.id : tool;
          // Ensure we use the same type as the dropdown (convert to number if it's a numeric string)
          return typeof toolId === "string" && !isNaN(toolId)
            ? parseInt(toolId, 10)
            : toolId;
        });

        setFormData({
          integration: integrationId,
          name: permissionData.name || "",
          display_name: permissionData.display_name || "",
          tools: toolsIds,
        });

        // Mark as initial load completed for edit mode
        setInitialLoad(true);
      } catch (e) {
        console.error("Failed to fetch permission details", e);
        if (e.response?.status === 401) {
          setErrors({ general: t('modal.errors.authFailed') });
        } else {
          setErrors({ general: t('modal.errors.loadFailed') });
        }
      } finally {
        setIsLoading(false);
      }
    },
    [accessToken, t]
  );

  useEffect(() => {
    if (!isOpen) return;

    // Always fetch fresh integration options
    if (integrations && integrations.length > 0) {
      setIntegrationOptions(
        integrations.map((i) => ({
          value: i.id ?? i.value ?? i.pk ?? i.name,
          label: i.display_name || i.name || String(i.id),
        }))
      );
    } else {
      fetchIntegrations();
    }

    // Handle permission data
    if (permission && permission.id) {
      // EDIT MODE: fetch complete permission details
      fetchPermissionDetails(permission.id);
    } else {
      // CREATE MODE: reset form and ensure NO tools are shown
      setFormData({ integration: "", name: "", display_name: "", tools: [] });
      setToolsOptions([]); // Ensure no tools are shown in create mode
      setInitialLoad(false); // Reset initial load flag
      setIsLoading(false);
    }

    setErrors({});
    setShowDeleteConfirm(false);
  }, [
    isOpen,
    permission,
    integrations,
    fetchIntegrations,
    fetchPermissionDetails,
  ]);

  // Watcher for integration changes to filter tools
  useEffect(() => {
    // Skip if we're loading permission details
    if (isLoading && permission) return;

    // IMPORTANT: Only trigger watcher if:
    // 1. Edit mode: after permission data is loaded (initialLoad = true from fetchPermissionDetails)
    // 2. Create mode: after user manually selects integration (initialLoad = true from onChange)
    if (!initialLoad) return;

    if (
      formData.integration &&
      formData.integration !== "" &&
      (typeof formData.integration === "number" ||
        (typeof formData.integration === "string" && formData.integration !== ""))
    ) {
      // Only clear tools if user manually changes integration in CREATE mode
      // In EDIT mode, preserve the loaded tools
      const isUserChangeInCreateMode = !permission; // Only clear in create mode when user changes

      if (isUserChangeInCreateMode) {
        setFormData((prev) => ({ ...prev, tools: [] }));
      }

      // Fetch tools filtered by integration
      fetchTools(formData.integration);
    } else {
      // If no valid integration, clear tools options
      setToolsOptions([]);
      if (!permission) {
        // Only clear tools in create mode
        setFormData((prev) => ({ ...prev, tools: [] }));
      }
    }
  }, [formData.integration, fetchTools, isLoading, permission, initialLoad]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleToolToggle = (toolId) => {
    setFormData((prev) => {
      const exists = prev.tools.includes(toolId);
      return {
        ...prev,
        tools: exists
          ? prev.tools.filter((id) => id !== toolId)
          : [...prev.tools, toolId],
      };
    });
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.integration)
      newErrors.integration = t('modal.errors.validation.integration');
    if (!formData.name.trim()) newErrors.name = t('modal.errors.validation.name');
    if (!formData.display_name.trim())
      newErrors.display_name = t('modal.errors.validation.displayName');
    if (!formData.tools || formData.tools.length === 0)
      newErrors.tools = t('modal.errors.validation.tools');
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsLoading(true);
    try {
      const payload = {
        integration: formData.integration,
        name: formData.name.trim(),
        display_name: formData.display_name.trim(),
        tools: formData.tools,
        organization:
          user?.organization?.id ||
          user?.organization_id?.id ||
          user?.organization_id ||
          null,
      };

      if (permission && permission.id) {
        const resp = await customFetch.patch(
          `/api/auth/role-tool-permissions/${permission.id}/`,
          payload,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        onSaved?.(resp.data);
      } else {
        const resp = await customFetch.post(
          "/api/auth/role-tool-permissions/",
          payload,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        onSaved?.(resp.data);
      }
      onClose();
    } catch (error) {
      if (error.response?.data) {
        const apiErrors = {};
        Object.keys(error.response.data).forEach((key) => {
          const first = Array.isArray(error.response.data[key])
            ? error.response.data[key][0]
            : error.response.data[key];
          apiErrors[key] = first;
        });
        setErrors(apiErrors);
      } else {
        setErrors({ general: t('modal.errors.general') });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!permission?.id) return;
    setIsLoading(true);
    try {
      await customFetch.delete(
        `/api/auth/role-tool-permissions/${permission.id}/`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      onDeleted?.(permission.id);
      onClose();
    } catch (e) {
      setErrors({ general: t('modal.errors.deleteFailed') });
    } finally {
      setIsLoading(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) onClose();
  };

  if (!isOpen) return null;

  // Show loading while fetching permission details
  if (permission && isLoading) {
    return (
      <div className="rtp-modal-overlay">
        <div className="rtp-modal">
          <div className="rtp-modal-header">
            <div className="rtp-modal-title-section">
              <Shield className="rtp-modal-icon" size={20} />
              <h2 className="rtp-modal-title">{t('modal.loadingTitle')}</h2>
            </div>
            <ButtonClose
              onClick={handleClose}
              className="rtp-close-btn"
              ariaLabel={t('modal.closeAria')}
              size={20}
            />
          </div>
          <div
            className="rtp-form"
            style={{ textAlign: "center", padding: "2rem" }}
          >
            <div>{t('modal.loadingDetails')}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rtp-modal-overlay">
      <div className="rtp-modal">
        <div className="rtp-modal-header">
          <div className="rtp-modal-title-section">
            <Shield className="rtp-modal-icon" size={20} />
            <h2 className="rtp-modal-title">
              {permission ? t('modal.editTitle') : t('modal.createTitle')}
            </h2>
          </div>
          <ButtonClose
            onClick={handleClose}
            className="rtp-close-btn"
            ariaLabel={t('modal.closeAria')}
            size={20}
            disabled={isLoading}
          />
        </div>

        <form onSubmit={handleSubmit} className="rtp-form">
          {errors.general && (
            <div className="rtp-error-general">{errors.general}</div>
          )}

          <div className="rtp-field">
            <label htmlFor="integration" className="rtp-label">
              {t('modal.fields.integration')}
            </label>
            <Combobox
              className="combobox-full"
              value={formData.integration}
              options={[
                { value: "", label: t('modal.fields.integrationPlaceholder') },
                ...integrationOptions,
              ]}
              onChange={(val) => {
                setFormData((prev) => ({ ...prev, integration: val }));
                if (errors.integration)
                  setErrors((prev) => ({ ...prev, integration: "" }));
                // Mark as initial load completed when user selects integration in create mode
                if (!permission) {
                  setInitialLoad(true);
                }
              }}
              label={t('modal.fields.integrationLabel')}
              placeholder={t('modal.fields.integrationPlaceholder')}
              disabled={isLoading}
              buttonClass={`rtp-input ${errors.integration ? "error" : ""}`}
            />
            {errors.integration && (
              <span className="rtp-error">{errors.integration}</span>
            )}
          </div>

          <div className="rtp-field">
            <label htmlFor="name" className="rtp-label">
              {t('modal.fields.name')}
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className={`rtp-input ${errors.name ? "error" : ""}`}
              placeholder={t('modal.fields.namePlaceholder')}
              disabled={isLoading}
              maxLength={50}
            />
            {errors.name && <span className="rtp-error">{errors.name}</span>}
          </div>

          <div className="rtp-field">
            <label htmlFor="display_name" className="rtp-label">
              {t('modal.fields.displayName')}
            </label>
            <input
              type="text"
              id="display_name"
              name="display_name"
              value={formData.display_name}
              onChange={handleInputChange}
              className={`rtp-input ${errors.display_name ? "error" : ""}`}
              placeholder={t('modal.fields.displayNamePlaceholder')}
              disabled={isLoading}
              maxLength={100}
            />
            {errors.display_name && (
              <span className="rtp-error">{errors.display_name}</span>
            )}
          </div>

          <div className="rtp-field">
            <label htmlFor="organization" className="rtp-label">
              {t('modal.fields.organization')}
            </label>
            <input
              type="text"
              id="organization"
              value={
                user?.organization?.name ||
                user?.organization_id?.name ||
                "Aulasneo"
              }
              className="rtp-input"
              disabled
              readOnly
            />
          </div>

          <div className="rtp-field">
            <label className="rtp-label">{t('modal.fields.tools')}</label>
            <div className="rtp-tools-list">
              {toolsOptions.length > 0 ? (
                toolsOptions.map((opt) => (
                  <label key={opt.value} className="rtp-tool-item">
                    <input
                      type="checkbox"
                      checked={formData.tools.includes(opt.value)}
                      onChange={() => handleToolToggle(opt.value)}
                      disabled={isLoading}
                    />
                    <Wrench size={14} className="rtp-tool-icon" />
                    <span>{opt.label}</span>
                  </label>
                ))
              ) : (
                <div className="rtp-muted">
                  {formData.integration
                    ? t('modal.fields.noToolsForIntegration')
                    : t('modal.fields.selectIntegrationFirst')}
                </div>
              )}
            </div>
            {errors.tools && <span className="rtp-error">{errors.tools}</span>}
          </div>

          <div className="rtp-actions">
            {permission && (
              <ButtonDelete
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                disabled={isLoading}
              />
            )}
            <div className="rtp-actions-right">
              <ButtonCancel
                type="button"
                onClick={handleClose}
                disabled={isLoading}
              />
              <ButtonSave
                type="submit"
                disabled={isLoading}
                isEdit={!!permission}
                isLoading={isLoading}
              />
            </div>
          </div>
        </form>

        <ConfirmModal
          isOpen={showDeleteConfirm}
          title={t('modal.confirm.deleteTitle')}
          message={t('modal.confirm.deleteMessage')}
          confirmText={t('modal.confirm.confirm')}
          cancelText={t('modal.confirm.cancel')}
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
          loading={isLoading}
        />
      </div>
    </div>
  );
}
