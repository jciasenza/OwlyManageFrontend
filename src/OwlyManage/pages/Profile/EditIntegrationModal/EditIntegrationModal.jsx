import React, { useEffect, useMemo, useState } from "react";
import { Search, Puzzle } from "lucide-react";
import customFetch from "../../../../helpers/axios";
import { normalizeApiResponse } from "../../../../helpers/apiUtils";
// Reuse the same modal styles
import "../AddIntegrationModal/AddIntegrationModal.css";
// Component-specific styles
import "./EditIntegrationModal.css";
import ButtonCancel from "../../../components/ButtonCancel/ButtonCancel";
import ButtonClose from "../../../components/ButtonClose/ButtonClose";
import ButtonSave from "../../../components/ButtonSave/ButtonSave";
import Button from "../../../components/Button/Button";
import { useTranslation } from "react-i18next";

export default function EditIntegrationModal({
  isOpen,
  onClose,
  user,
  userIntegration,
  onEdited,
}) {
  const { t } = useTranslation("profile");
  const [loadingFetch, setLoadingFetch] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [tools, setTools] = useState([]);
  const [selectedToolIds, setSelectedToolIds] = useState([]);
  const [toolsQuery, setToolsQuery] = useState("");

  const [externalUserId, setExternalUserId] = useState("");

  // (removed unused initial state tracking)

  const authHeaders = useMemo(
    () => (user && user.access ? { headers: { Authorization: `Bearer ${user.access}` } } : {}),
    [user]
  );

  useEffect(() => {
    if (!isOpen || !userIntegration?.id) return;

    let cancelled = false;
    // Reset
    setError("");
    setTools([]);
    setLoadingFetch(true);

    const run = async () => {
      try {
        // 1) Fetch fresh integration detail by PK
        const detailRes = await customFetch.get(
          `/api/user-integrations/${userIntegration.id}/`,
          authHeaders
        );
        if (cancelled) return;
        const detail = detailRes?.data || {};

        const currentUserId = detail?.external_user_id || "";
        setExternalUserId(currentUserId);

        // Preselect tools from detail
        let preselected = [];
        if (Array.isArray(detail?.tools_selected)) {
          preselected = detail.tools_selected
            .map((t) => (typeof t === 'number' ? String(t) : String(t?.id)))
            .filter((v) => v != null);
        } else if (Array.isArray(detail?.selected_tools)) {
          preselected = detail.selected_tools
            .map((t) => (typeof t === 'number' ? String(t) : String(t?.id)))
            .filter((v) => v != null);
        } else if (Array.isArray(detail?.allowed_tools)) {
          preselected = detail.allowed_tools
            .map((t) => (typeof t === 'number' ? String(t) : String(t?.id)))
            .filter((v) => v != null);
        }
        setSelectedToolIds(preselected);

        const integrationPlatformId = detail?.integration?.id;
        if (!integrationPlatformId) return;

        // 2) Fetch available tools for the integration platform
        const getRes = await customFetch.get(
          `/api/tools_layer/tools/dropdown/?integration=${integrationPlatformId}`,
          authHeaders
        );
        if (cancelled) return;
        const normalized = normalizeApiResponse(getRes.data);
        const toolsData = normalized.results || getRes.data || [];
        setTools(toolsData);
      } catch (e) {
        console.error("Failed to load integration details/tools for edit modal", e?.response || e);
        if (!cancelled) setError(t("integrations.modal.errors.loadEdit"));
      } finally {
        if (!cancelled) setLoadingFetch(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [isOpen, userIntegration?.id, authHeaders, t]);

  const filteredTools = useMemo(() => {
    const q = toolsQuery.trim().toLowerCase();
    if (!q) return tools;
    return tools.filter((t) => `${t.name || t.title || ""}`.toLowerCase().includes(q));
  }, [tools, toolsQuery]);

  const toggleTool = (tool) => {
    setSelectedToolIds((prev) => {
      const set = new Set(prev);
      const id = String(tool.id);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      return Array.from(set);
    });
  };

  const selectAll = () => setSelectedToolIds(tools.map((t) => String(t.id)));
  const clearAll = () => setSelectedToolIds([]);

  const handleSave = async () => {
    if (!userIntegration) return;
    try {
      setSaving(true);
      setError("");

      // Always send tools_selected as an array (can be empty). Let backend clear if []
      const payload = {
        external_user_id: (externalUserId || "").trim(),
        tools_selected: selectedToolIds.map((id) => Number(id)),
      };
      console.debug("PATCH /api/user-integrations/%s payload", userIntegration.id, payload);
      await customFetch.patch(
        `/api/user-integrations/${userIntegration.id}/`,
        payload,
        authHeaders
      );

      onEdited && onEdited();
      onClose && onClose();
    } catch (e) {
      console.error("Failed to update integration", e?.response || e);
      const resp = e?.response?.data;
      let msg = "";
      if (resp) {
        if (Array.isArray(resp?.non_field_errors) && resp.non_field_errors.length) {
          msg = resp.non_field_errors[0];
        } else if (typeof resp?.detail === "string") {
          msg = resp.detail;
        } else if (typeof resp?.error === "string") {
          msg = resp.error;
        } else if (typeof resp?.message === "string") {
          msg = resp.message;
        } else if (typeof resp === "string") {
          msg = resp;
        } else if (typeof resp === "object" && resp) {
          const firstKey = Object.keys(resp)[0];
          const val = firstKey ? resp[firstKey] : null;
          if (Array.isArray(val) && val.length && typeof val[0] === "string") {
            msg = val[0];
          }
        }
      }
      setError(msg || t("integrations.modal.errors.update"));
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="aimodal-overlay" role="dialog" aria-modal="true">
      <div className="aimodal aimodal-relative">
        {(loadingFetch || saving) && (
          <div className="aimodal-loading-overlay" aria-label={saving ? t("integrations.modal.loading.saving") : t("integrations.modal.loading.loading")}>
            <div className="aimodal-loading-box">
              <svg width="20" height="20" viewBox="0 0 50 50" aria-hidden="true">
                <circle cx="25" cy="25" r="20" stroke="#4f46e5" strokeWidth="5" fill="none" strokeLinecap="round" />
                <circle cx="25" cy="25" r="20" stroke="#c7d2fe" strokeWidth="5" fill="none" strokeDasharray="100" strokeDashoffset="60">
                  <animateTransform attributeName="transform" type="rotate" from="0 25 25" to="360 25 25" dur="0.9s" repeatCount="indefinite" />
                </circle>
              </svg>
              <span className="aimodal-loading-text">
                {saving ? t("integrations.modal.loading.saving") : t("integrations.modal.loading.loading")}
              </span>
            </div>
          </div>
        )}
        <div className="aimodal-header">
          <div className="aimodal-title">{t("integrations.modal.editTitle")}</div>
          <ButtonClose ariaLabel={t("integrations.modal.footer.cancel")} onClick={onClose} />
        </div>

        {error ? <div className="aimodal-error">{error}</div> : null}

        <div className="step-panel">
          {/* Username */}
          <div className="form-grid mb-12">
            <div className="form-field">
              <label className="label">{t("integrations.modal.labels.usernameInPlatform")}</label>
              <input
                type="text"
                value={externalUserId}
                onChange={(e) => setExternalUserId(e.target.value)}
                placeholder={t("integrations.modal.placeholders.enterUsername")}
              />
            </div>
          </div>

          {/* Tools */}
          <div className="tools-toolbar">
            <div className="searchbox">
              <Search size={16} />
              <input
                type="text"
                placeholder={t("integrations.modal.placeholders.searchTools")}
                value={toolsQuery}
                onChange={(e) => setToolsQuery(e.target.value)}
              />
            </div>
            <div className="bulk-actions">
              <Button variant="primary" size="sm" onClick={selectAll} disabled={!tools.length || saving}>
                {t("integrations.modal.bulk.selectAll")}
              </Button>
              <Button variant="primary" size="sm" onClick={clearAll} disabled={!tools.length || saving}>
                {t("integrations.modal.bulk.clear")}
              </Button>
            </div>
          </div>

          {loadingFetch && !tools.length ? (
            <div className="loading">{t("integrations.modal.loading.loadingTools")}</div>
          ) : tools.length === 0 ? (
            <div className="empty">{t("integrations.modal.empty.noToolsForIntegration")}</div>
          ) : (
            <div className="tools-grid">
              {filteredTools.map((tool) => {
                const checked = selectedToolIds.map(String).includes(String(tool.id));
                return (
                  <label key={tool.id} className={`tool-item ${checked ? "on" : ""}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTool(tool)}
                    />
                    <Puzzle size={16} className="tool-ico" />
                    <span className="tool-name">{tool.name || tool.title || "Tool"}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <div className="aimodal-footer">
          <ButtonCancel onClick={onClose} disabled={saving}>{t("integrations.modal.footer.cancel")}</ButtonCancel>
          <ButtonSave
            className="btn primary"
            onClick={handleSave}
            disabled={saving}
          >
            {t("integrations.modal.footer.saveChanges")}
          </ButtonSave>
        </div>
      </div>
    </div>
  );
}
