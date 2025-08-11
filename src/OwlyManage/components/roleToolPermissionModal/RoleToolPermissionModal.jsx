import React, { useEffect, useState, useContext, useCallback } from "react";
import { X, Save, Trash2, Shield, Wrench } from "lucide-react";
import "./RoleToolPermissionModal.css";
import customFetch from "../../../helpers/axios";
import { normalizeApiResponse } from "../../../helpers/apiUtils";
import { UserContext } from "../../../UserContext";

export default function RoleToolPermissionModal({
  isOpen,
  onClose,
  permission, // null for create, object for edit
  onSaved, // callback after successful save
  onDeleted, // optional callback after delete
  integrations = [], // optional pre-fetched integrations
}) {
  const user = useContext(UserContext);
  const [formData, setFormData] = useState({
    integration: "",
    name: "",
    display_name: "",
    tools: [], // array of ids
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [integrationOptions, setIntegrationOptions] = useState([]);
  const [toolsOptions, setToolsOptions] = useState([]);

  const fetchIntegrations = useCallback(async () => {
    try {
      const resp = await customFetch.get(
        "/api/integrations/integration/dropdown/",
        { headers: { Authorization: `Bearer ${user.access}` } }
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
  }, [user.access]);

  const fetchTools = useCallback(async () => {
    try {
      const resp = await customFetch.get(
        "/api/tools_layer/tools/dropdown/",
        { headers: { Authorization: `Bearer ${user.access}` } }
      );
      const data = Array.isArray(resp.data)
        ? resp.data
        : normalizeApiResponse(resp.data).results || [];
      setToolsOptions(
        data.map((t) => ({
          value: t.id ?? t.value ?? t.pk ?? t.name,
          label: t.display_name || t.name || String(t.id),
        }))
      );
    } catch (e) {
      console.error("Failed to fetch tools", e);
    }
  }, [user.access]);

  useEffect(() => {
    if (!isOpen) return;

    // preload integrations from props or fetch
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

    fetchTools();

    if (permission) {
      setFormData({
        integration:
          permission.integration_id ?? permission.integration ?? "",
        name: permission.name || "",
        display_name: permission.display_name || "",
        tools: (permission.tools || permission.tools_ids || []).map((t) =>
          typeof t === "object" ? (t.id ?? t.value ?? t.pk) : t
        ),
      });
    } else {
      setFormData({ integration: "", name: "", display_name: "", tools: [] });
    }

    setErrors({});
    setShowDeleteConfirm(false);
  }, [isOpen, permission, integrations, fetchIntegrations, fetchTools]);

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
    if (!formData.integration) newErrors.integration = "Integration is required";
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.display_name.trim())
      newErrors.display_name = "Display name is required";
    if (!formData.tools || formData.tools.length === 0)
      newErrors.tools = "Select at least one tool";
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
      };

      if (permission && permission.id) {
        const resp = await customFetch.patch(
          `/api/auth/role-tool-permissions/${permission.id}/`,
          payload,
          { headers: { Authorization: `Bearer ${user.access}` } }
        );
        onSaved?.(resp.data);
      } else {
        const resp = await customFetch.post(
          "/api/auth/role-tool-permissions/",
          payload,
          { headers: { Authorization: `Bearer ${user.access}` } }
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
        setErrors({ general: "An error occurred. Please try again." });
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
        { headers: { Authorization: `Bearer ${user.access}` } }
      );
      onDeleted?.(permission.id);
      onClose();
    } catch (e) {
      setErrors({ general: "Failed to delete permission." });
    } finally {
      setIsLoading(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="rtp-modal-overlay">
      <div className="rtp-modal">
        <div className="rtp-modal-header">
          <div className="rtp-modal-title-section">
            <Shield className="rtp-modal-icon" size={20} />
            <h2 className="rtp-modal-title">
              {permission ? "Edit Permission" : "Create Permission"}
            </h2>
          </div>
          <button onClick={handleClose} className="rtp-close-btn" disabled={isLoading}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="rtp-form">
          {errors.general && <div className="rtp-error-general">{errors.general}</div>}

          <div className="rtp-field">
            <label htmlFor="integration" className="rtp-label">Integration *</label>
            <select
              id="integration"
              name="integration"
              value={formData.integration}
              onChange={handleInputChange}
              className={`rtp-input ${errors.integration ? "error" : ""}`}
              disabled={isLoading}
            >
              <option value="">Select integration</option>
              {integrationOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            {errors.integration && <span className="rtp-error">{errors.integration}</span>}
          </div>

          <div className="rtp-field">
            <label htmlFor="name" className="rtp-label">Name *</label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className={`rtp-input ${errors.name ? "error" : ""}`}
              placeholder="e.g., admin, viewer"
              disabled={isLoading}
              maxLength={50}
            />
            {errors.name && <span className="rtp-error">{errors.name}</span>}
          </div>

          <div className="rtp-field">
            <label htmlFor="display_name" className="rtp-label">Display Name *</label>
            <input
              type="text"
              id="display_name"
              name="display_name"
              value={formData.display_name}
              onChange={handleInputChange}
              className={`rtp-input ${errors.display_name ? "error" : ""}`}
              placeholder="e.g., Admin Role"
              disabled={isLoading}
              maxLength={100}
            />
            {errors.display_name && <span className="rtp-error">{errors.display_name}</span>}
          </div>

          <div className="rtp-field">
            <label className="rtp-label">Tools *</label>
            <div className="rtp-tools-list">
              {toolsOptions.map((opt) => (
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
              ))}
              {toolsOptions.length === 0 && (
                <div className="rtp-muted">No tools found.</div>
              )}
            </div>
            {errors.tools && <span className="rtp-error">{errors.tools}</span>}
          </div>

          <div className="rtp-actions">
            {permission && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="rtp-btn rtp-btn-danger"
                disabled={isLoading}
              >
                <Trash2 size={16} />
                Delete
              </button>
            )}
            <div className="rtp-actions-right">
              <button
                type="button"
                onClick={handleClose}
                className="rtp-btn rtp-btn-secondary"
                disabled={isLoading}
              >
                Cancel
              </button>
              <button type="submit" className="rtp-btn rtp-btn-primary" disabled={isLoading}>
                <Save size={16} />
                {isLoading ? "Saving..." : permission ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </form>

        {showDeleteConfirm && (
          <div className="rtp-delete-overlay">
            <div className="rtp-delete-dialog">
              <p>Are you sure you want to delete this permission?</p>
              <div className="rtp-delete-actions">
                <button
                  className="rtp-btn rtp-btn-secondary"
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={isLoading}
                >
                  Cancel
                </button>
                <button
                  className="rtp-btn rtp-btn-danger"
                  onClick={handleDelete}
                  disabled={isLoading}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
