import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowLeft, CheckCircle2, Search, Plus, Puzzle, Globe } from "lucide-react";
import customFetch from "../../../../helpers/axios";
import { normalizeApiResponse } from "../../../../helpers/apiUtils";
import "./AddIntegrationModal.css";
import Button from "../../../components/Button/Button";
import ButtonClose from "../../../components/ButtonClose/ButtonClose";
import ButtonCancel from "../../../components/ButtonCancel/ButtonCancel";
import { useTranslation } from "react-i18next";

// Utilities to enrich the integration cards with brand-like gradients
const hashString = (s = "") => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i);
  return Math.abs(h);
};

const pickPalette = (seed = "") => {
  const palettes = [
    { from: "#f0f9ff", to: "#e0e7ff", ring: "#93c5fd" }, // blue
    { from: "#fdf2f8", to: "#ede9fe", ring: "#f0abfc" }, // pink-purple
    { from: "#ecfccb", to: "#d9f99d", ring: "#84cc16" }, // lime
    { from: "#ffedd5", to: "#fee2e2", ring: "#fb923c" }, // orange-rose
    { from: "#dcfce7", to: "#bbf7d0", ring: "#34d399" }, // green
    { from: "#e0e7ff", to: "#ddd6fe", ring: "#a78bfa" }, // indigo-violet
  ];
  const idx = hashString(seed) % palettes.length;
  return palettes[idx];
};

const parseDisplay = (item = {}) => {
  const raw = item.display_name || item.name || item.title || "Integration";
  const [providerPart, rest] = raw.split(" - ");
  const provider = (providerPart || raw).trim();
  const url = (rest || "").trim();
  let host = url;
  try {
    if (url) host = new URL(url).hostname;
  } catch (e) {
    host = url.replace(/^https?:\/\//, "");
  }
  return { provider, url, host, raw };
};

export default function AddIntegrationModal({ isOpen, onClose, user, onAdded }) {
  const { t } = useTranslation("profile");
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [integrations, setIntegrations] = useState([]);
  const [selectedIntegration, setSelectedIntegration] = useState(null);

  const [tools, setTools] = useState([]);
  const [selectedToolIds, setSelectedToolIds] = useState([]);
  const [toolsQuery, setToolsQuery] = useState("");
  const [externalUserId, setExternalUserId] = useState("");

  const authHeaders = useMemo(() => (
    user && user.access ? { headers: { Authorization: `Bearer ${user.access}` } } : {}
  ), [user]);

  useEffect(() => {
    if (!isOpen) return;
    // Reset state each time it's opened
    setStep(1);
    setError("");
    setSelectedIntegration(null);
    setSelectedToolIds([]);
    setTools([]);
    setExternalUserId("");

    const fetchIntegrations = async () => {
      try {
        setLoading(true);
        const res = await customFetch.get(
          "/api/integrations/organization_platform/dropdown/",
          authHeaders
        );
        const normalized = normalizeApiResponse(res.data);
        setIntegrations(normalized.results || res.data || []);
      } catch (e) {
        console.error("Failed to fetch integrations", e?.response || e);
        setError(t("integrations.modal.errors.loadIntegrations"));
      } finally {
        setLoading(false);
      }
    };

    fetchIntegrations();
  }, [isOpen, authHeaders, t]);

  const goNext = async () => {
    if (step === 1) {
      if (!selectedIntegration) return;
      // Load tools for the selected integration using Access Tools pattern
      try {
        setLoading(true);
        setError("");
        const getRes = await customFetch.get(
          `/api/tools_layer/tools/dropdown/?integration=${selectedIntegration.id}`,
          authHeaders
        );
        const normalized = normalizeApiResponse(getRes.data);
        const toolsData = normalized.results || getRes.data || [];
        setTools(toolsData);
        setSelectedToolIds([]);
        setStep(2);
      } catch (e) {
        console.error("Failed to fetch tools", e?.response || e);
        setError(t("integrations.modal.errors.loadTools"));
      } finally {
        setLoading(false);
      }
    } else if (step === 2) {
      // Proceed to user info step
      setStep(3);
    }
  };

  const goBack = () => {
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
  };

  const toggleTool = (tool) => {
    setSelectedToolIds((prev) => {
      const set = new Set(prev);
      if (set.has(tool.id)) set.delete(tool.id);
      else set.add(tool.id);
      return Array.from(set);
    });
  };

  const selectAll = () => {
    setSelectedToolIds(tools.map((t) => t.id));
  };

  const clearAll = () => {
    setSelectedToolIds([]);
  };

  const filteredTools = useMemo(() => {
    const q = toolsQuery.trim().toLowerCase();
    if (!q) return tools;
    return tools.filter((t) => `${t.name || t.title || ""}`.toLowerCase().includes(q));
  }, [tools, toolsQuery]);

  const handleCreate = async () => {
    if (!selectedIntegration) return;
    try {
      setLoading(true);
      setError("");
      const payload = {
        integration: selectedIntegration.id,
        external_user_id: externalUserId.trim(),
        tools_selected: selectedToolIds,
      };
      await customFetch.post("/api/user-integrations/", payload, authHeaders);
      if (onAdded) onAdded();
      onClose();
    } catch (e) {
      console.error("Failed to create user integration", e?.response || e);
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
      setError(msg || t("integrations.modal.errors.create"));
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="aimodal-overlay" role="dialog" aria-modal="true">
      <div className="aimodal">
        <div className="aimodal-header">
          <div className="aimodal-title">{t("integrations.modal.newTitle")}</div>
          <ButtonClose ariaLabel={t("integrations.modal.footer.cancel")} onClick={onClose} />
        </div>

        <div className="aimodal-steps">
          <div className={`step ${step === 1 ? "active" : ""}`}>
            <span className="step-index">1</span>
            <span className="step-label">{t("integrations.modal.steps.integration")}</span>
          </div>
          <div className={`step ${step === 2 ? "active" : ""}`}>
            <span className="step-index">2</span>
            <span className="step-label">{t("integrations.modal.steps.tools")}</span>
          </div>
          <div className={`step ${step === 3 ? "active" : ""}`}>
            <span className="step-index">3</span>
            <span className="step-label">{t("integrations.modal.steps.user")}</span>
          </div>
        </div>

        {error && <div className="aimodal-error">{error}</div>}

        {step === 1 && (
          <div className="step-panel">
            {loading && <div className="loading">{t("integrations.modal.loading.loadingIntegrations")}</div>}
            {!loading && (
              <div className="integration-cards-grid">
                {integrations.map((item) => {
                  const info = parseDisplay(item);
                  const pal = pickPalette(info.provider);
                  const selected = selectedIntegration?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      className={`integration-card-option ${selected ? "selected" : ""}`}
                      onClick={() => setSelectedIntegration(item)}
                      title={info.raw}
                      style={{
                        "--from": pal.from,
                        "--to": pal.to,
                        "--ring": pal.ring,
                      }}
                    >
                      <div className="card-top">
                        {selected && (
                          <div className="check" aria-label="Selected">
                            <CheckCircle2 size={18} />
                          </div>
                        )}
                      </div>
                      <div className="name">{info.provider}</div>
                      <div className="host">
                        <Globe size={12} />
                        <span>{info.host || item.display_name}</span>
                      </div>

                    </button>
                  );
                })}
                {integrations.length === 0 && (
                  <div className="empty">{t("integrations.modal.empty.noIntegrations")}</div>
                )}
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="step-panel">
            <div className="tools-toolbar">
              <div className="searchbox">
                <Search size={14} />
                <input
                  type="text"
                  placeholder={t("integrations.modal.placeholders.searchTool")}
                  value={toolsQuery}
                  onChange={(e) => setToolsQuery(e.target.value)}
                />
              </div>
              <div className="bulk-actions">
                <Button variant="primary" size="sm" onClick={selectAll}>{t("integrations.modal.bulk.selectAll")}</Button>
                <Button variant="primary" size="sm" onClick={clearAll}>{t("integrations.modal.bulk.clear")}</Button>
              </div>
            </div>

            {loading && <div className="loading">{t("integrations.modal.loading.loadingTools")}</div>}

            {!loading && (
              <div className="tools-grid">
                {filteredTools.map((tool) => (
                  <label key={tool.id} className={`tool-item ${selectedToolIds.includes(tool.id) ? "on" : ""}`}>
                    <input
                      type="checkbox"
                      checked={selectedToolIds.includes(tool.id)}
                      onChange={() => toggleTool(tool)}
                    />
                    <div className="tool-ico"><Puzzle size={14} /></div>
                    <div className="tool-name">{tool.name || tool.title}</div>
                  </label>
                ))}
                {filteredTools.length === 0 && (
                  <div className="empty">{t("integrations.modal.empty.noTools")}</div>
                )}
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="step-panel">
            <div className="form-grid">
              <div className="form-field">
                <label className="label">{t("integrations.modal.labels.organization")}</label>
                <input
                  type="text"
                  value={user?.organization?.name || user?.organization_id?.name || "Aulasneo"}
                  disabled
                />
              </div>
              <div className="form-field">
                <label className="label">{t("integrations.modal.labels.externalUsername")}</label>
                <input
                  type="text"
                  placeholder={t("integrations.modal.placeholders.externalUsernameEg")}
                  value={externalUserId}
                  onChange={(e) => setExternalUserId(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        <div className="aimodal-footer">
          {step > 1 ? (
            <Button
              variant="secondary"
              onClick={goBack}
              disabled={loading}
              leftIcon={<ArrowLeft size={16} />}
            >
              {t("integrations.modal.footer.back")}
            </Button>
          ) : (
            <ButtonCancel onClick={onClose}>{t("integrations.modal.footer.cancel")}</ButtonCancel>
          )}

          {step === 1 && (
            <Button
              variant="primary"
              onClick={goNext}
              disabled={!selectedIntegration || loading}
              rightIcon={<ArrowRight size={16} />}
            >
              {t("integrations.modal.footer.next")}
            </Button>
          )}
          {step === 2 && (
            <Button
              variant="primary"
              onClick={goNext}
              disabled={loading}
              rightIcon={<ArrowRight size={16} />}
            >
              {t("integrations.modal.footer.next")}
            </Button>
          )}
          {step === 3 && (
            <Button
              variant="success"
              onClick={handleCreate}
              disabled={loading || !externalUserId.trim()}
              leftIcon={<Plus size={16} />}
            >
              {t("integrations.modal.footer.add")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
