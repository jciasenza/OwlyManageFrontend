import React, { useState, useContext, useEffect, useMemo } from "react";
import {
  User,
  Mail,
  BarChart2,
  Zap,
  Activity,
  MessageSquare,
  Repeat,
  Plus,
  Puzzle,
  Calendar,
  Settings,
  ExternalLink,
} from "lucide-react";
import Combobox from "../../components/Combobox/Combobox";
import UserModal from "../UserManagement/UserModal/UserModal";
import AddIntegrationModal from "./AddIntegrationModal/AddIntegrationModal";
import EditIntegrationModal from "./EditIntegrationModal/EditIntegrationModal";
import Button from "../../components/Button/Button";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import "./Profile.css";
import "../UserManagement/UserManagement.css";
import { UserContext } from "../../../UserContext";
import customFetch from "../../../helpers/axios";
import { normalizeApiResponse } from "../../../helpers/apiUtils";

// Account Activity mock aligned with backend payload shared by the user
const mockAccountActivity = {
  period: {
    start_date: "2025-08-02",
    end_date: "2025-08-08",
    days: 7,
  },
  summary: {
    total_tokens: 656214,
    total_messages: 50,
    total_iterations: 88,
    total_tool_calls: 38,
    total_prompts: 50,
    days_active: 2,
    avg_daily_tokens: 328107.0,
    last_activity_date: "2025-08-07",
  },
  models_used: [
    {
      id: 2,
      name: "ChatGPT OSS 120B",
      tokens: 435965,
      messages: 38,
    },
    {
      id: 1,
      name: "Claude Sonnet 4",
      tokens: 220249,
      messages: 12,
    },
  ],
  daily: [
    {
      date: "2025-08-06",
      tokens: 395144,
      messages: 28,
      iterations: 49,
      tool_calls: 21,
      prompts: 28,
    },
    {
      date: "2025-08-07",
      tokens: 261070,
      messages: 22,
      iterations: 39,
      tool_calls: 17,
      prompts: 22,
    },
  ],
};

export default function Profile() {
  const userContext = useContext(UserContext);
  const setUser = userContext.setUser || (() => {});

  // Fusionar userContext.user con userContext para asegurar que access esté presente
  // Usar useMemo para evitar bucles infinitos en useEffect
  const user = useMemo(() => {
    return userContext.user
      ? { ...userContext, ...userContext.user }
      : userContext;
  }, [userContext]);
  const [accountActivity, setAccountActivity] = useState(mockAccountActivity);
  const [users, setUsers] = useState([]);
  const [levelOptions, setLevelOptions] = useState([]);
  const [tokenLimits, setTokenLimits] = useState({});
  const [userIntegrations, setUserIntegrations] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAddIntegrationOpen, setIsAddIntegrationOpen] = useState(false);
  const [updatingIntegrationIds, setUpdatingIntegrationIds] = useState([]);
  const [isEditIntegrationOpen, setIsEditIntegrationOpen] = useState(false);
  const [integrationToEdit, setIntegrationToEdit] = useState(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [integrationToToggle, setIntegrationToToggle] = useState(null);

  // Normaliza la forma del usuario para unificar organization/organization_id
  const normalizeUserShape = (u) => {
    if (!u || typeof u !== "object") return u;
    const out = { ...u };
    // Si organization_id viene como objeto, úsalo como organization y guarda el id numérico
    if (out.organization_id && typeof out.organization_id === "object") {
      out.organization = out.organization_id;
      out.organization_id =
        out.organization?.id ?? out.organization_id?.id ?? out.organization_id;
    }
    // Si organization es objeto, asegura organization_id sea el id
    if (out.organization && typeof out.organization === "object") {
      out.organization_id = out.organization?.id ?? out.organization_id;
    }
    return out;
  };

  // Handler para guardar cambios de perfil
  const handleSaveProfile = async (dataToSave) => {
    try {
      const userId = currentUser.id;
      const headers =
        user && user.access
          ? { headers: { Authorization: `Bearer ${user.access}` } }
          : {};
      const patchResponse = await customFetch.patch(
        `/api/users/${userId}/`,
        dataToSave,
        headers
      );
      const normalized = normalizeApiResponse(patchResponse.data);
      const updatedUser = normalizeUserShape(normalized.results[0]);

      setUser(updatedUser);
      setUsers((prev) =>
        prev.map((u) => (u.id === updatedUser.id ? updatedUser : u))
      );
      setIsModalOpen(false);
    } catch (e) {
      alert("Error updating profile");
      console.error("Error PATCH profile:", e?.response || e);
    }
  };

  const openEditIntegration = (integration) => {
    setIntegrationToEdit(integration);
    setIsEditIntegrationOpen(true);
  };

  // Open mini modal to confirm toggle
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

  // Toggle active state of a user integration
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

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await customFetch.get("/api/users/");

        const normalized = normalizeApiResponse(response.data);
        const items = Array.isArray(normalized.results)
          ? normalized.results.map((u) => normalizeUserShape(u))
          : [];
        setUsers(items);
      } catch (error) {
        console.error("Failed to fetch users:", error);
        setUsers([]);
      }
    };

    const fetchLevelsAndTokenLimits = async () => {
      try {
        const res = await customFetch.get(
          "/api/levels/",
          user && user.access
            ? { headers: { Authorization: `Bearer ${user.access}` } }
            : {}
        );
        const normalized = normalizeApiResponse(res.data);
        const data = normalized.results || [];

        const levels = data.map((level) => ({
          value: level.id,
          label: level.name,
        }));
        setLevelOptions(levels);

        const limits = {};
        data.forEach((level) => {
          limits[level.id] = level.token_limit;
        });
        setTokenLimits(limits);
      } catch (error) {
        setLevelOptions([]);
        setTokenLimits({});
      }
    };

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
      fetchUsers();
      fetchLevelsAndTokenLimits();
      fetchUserIntegrations();
    }
  }, [user]);

  // Opciones de rango de fechas
  const dateRangeOptions = [
    { value: "1d", label: "Last day" },
    { value: "7d", label: "Last 7 days" },
    { value: "30d", label: "Last 30 days" },
    { value: "90d", label: "Last 90 days" },
    { value: "365d", label: "Last year" },
  ];
  const [dateRange, setDateRange] = useState("30d");

  const handleDateRangeChange = (val) => {
    setDateRange(val);
    // Hook para actualizar Account Activity desde backend cuando haya endpoint
    // const days = parseInt(val);
    // fetchAccountActivity(days);
  };

  // Abrir modal para agregar integración
  const handleAddIntegration = () => {
    setIsAddIntegrationOpen(true);
  };

  // Recargar integraciones del usuario (para usar luego de crear una nueva)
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

  // Integración real con backend para Account Activity
  const fetchAccountActivity = async (days) => {
    try {
      const headers =
        user && user.access
          ? { headers: { Authorization: `Bearer ${user.access}` } }
          : {};
      const { data } = await customFetch.get(
        `/api/logic_layer/usage/account-activity/?days=${days}`,
        headers
      );
      setAccountActivity(data);
    } catch (e) {
      console.error("Error fetching account activity", e?.response || e);
    }
  };

  // Carga inicial de Account Activity basado en el rango seleccionado
  useEffect(() => {
    if (user && user.access) {
      const days = parseInt(dateRange);
      fetchAccountActivity(days);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, dateRange]);

  // Buscar el usuario logueado en el array de users usando el email (campo común) y normalizar su forma
  const currentUser = normalizeUserShape(
    (Array.isArray(users) && users.find((u) => u.email === user.email)) || user
  );

  // Helpers de formato
  const fmt = new Intl.NumberFormat();
  const shortNum = (n) =>
    n >= 1_000_000
      ? `${(n / 1_000_000).toFixed(1)}M`
      : n >= 1_000
      ? `${(n / 1_000).toFixed(1)}k`
      : `${n}`;
  const toPrettyDate = (iso) =>
    iso ? new Date(iso).toLocaleDateString() : "-";

  return (
    <div>
      <div className="profile-container">
        <div className="profile-header">
          <div className="profile-info-header">
            <div
              className="profile-avatar"
              role="button"
              tabIndex={0}
              title="Edit profile"
              data-tooltip="Edit my profile"
              onClick={() => setIsModalOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setIsModalOpen(true);
                }
              }}
              style={{ cursor: "pointer" }}
            >
              <User size={44} />
            </div>
            <div className="profile-info-main">
              <h2>
                {currentUser.name || currentUser.username || "User"}
                {/* Badge de nivel: nombre y tokens */}
                {currentUser.level &&
                  (() => {
                    const lvl = levelOptions.find(
                      (l) => l.value === currentUser.level
                    );
                    const lvlName = lvl ? lvl.label : currentUser.level;
                    const tokens =
                      tokenLimits[currentUser.level] ??
                      tokenLimits[String(currentUser.level)] ??
                      currentUser.tokenLimit ??
                      "";

                    return (
                      <>
                        <span
                          className={`user-badge filter-${currentUser.level}`}
                        >
                          {lvlName}
                        </span>
                        {tokens && (
                          <span className="profile-tokens-badge">
                            · {tokens} tokens
                          </span>
                        )}
                      </>
                    );
                  })()}
              </h2>
              <div className="profile-email">
                <Mail size={18} /> {currentUser.email}
              </div>
              {/* Campos extra */}
              <div className="profile-extra-info">
                <span>
                  <b>Created:</b>{" "}
                  {currentUser.date_joined
                    ? new Date(currentUser.date_joined).toLocaleString()
                    : "-"}
                </span>
                <span>
                  <b>Active:</b> {currentUser.is_active ? "Yes" : "No"}
                </span>
                <span>
                  <b>Staff:</b> {currentUser.is_staff ? "Yes" : "No"}
                </span>
                <span>
                  <b>Superuser:</b> {currentUser.is_superuser ? "Yes" : "No"}
                </span>
                <span>
                  <b>Organization:</b> {currentUser?.organization?.name || "-"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="profile-activity">
          <span>
            <h1 className="profile-activity-title">Account Activity</h1>
            <div className="profile-activity-date">
              <Calendar size={14} />
              <span style={{ marginLeft: 6 }}>
                {toPrettyDate(accountActivity?.period?.start_date)} –{" "}
                {toPrettyDate(accountActivity?.period?.end_date)}
              </span>
              <span style={{ marginLeft: 10, color: "#7a7a9f" }}>
                · {accountActivity?.period?.days || "-"} days
              </span>
            </div>
          </span>
          <Combobox
            className="usage-date-range"
            value={dateRange}
            onChange={handleDateRangeChange}
            options={dateRangeOptions}
          />
        </div>

        {/* Account Activity colorful cards */}
        <div className="activity-cards">
          <div className="activity-card gradient-purple">
            <div className="card-icon">
              <Activity size={18} />
            </div>
            <div className="card-title">Total Tokens</div>
            <div className="card-value">
              {fmt.format(accountActivity.summary.total_tokens)}
            </div>
            <div className="card-sub">
              Avg/day{" "}
              {fmt.format(Math.round(accountActivity.summary.avg_daily_tokens))}
            </div>
          </div>
          <div className="activity-card gradient-blue">
            <div className="card-icon">
              <MessageSquare size={18} />
            </div>
            <div className="card-title">Messages</div>
            <div className="card-value">
              {fmt.format(accountActivity.summary.total_messages)}
            </div>
            <div className="card-sub">
              Days active {accountActivity.summary.days_active}
            </div>
          </div>
          <div className="activity-card gradient-teal">
            <div className="card-icon">
              <Repeat size={18} />
            </div>
            <div className="card-title">Iterations</div>
            <div className="card-value">
              {fmt.format(accountActivity.summary.total_iterations)}
            </div>
            <div className="card-sub">
              Tool calls {fmt.format(accountActivity.summary.total_tool_calls)}
            </div>
          </div>
          <div className="activity-card gradient-orange">
            <div className="card-icon">
              <Puzzle size={18} />
            </div>
            <div className="card-title">Prompts</div>
            <div className="card-value">
              {fmt.format(accountActivity.summary.total_prompts)}
            </div>
            <div className="card-sub">
              Last activity{" "}
              {toPrettyDate(accountActivity.summary.last_activity_date)}
            </div>
          </div>
        </div>

        {/* Models usage chips */}
        <div className="models-usage">
          <div className="models-usage-title">
            <BarChart2 size={18} /> <span>Models used</span>
          </div>
          <div className="models-usage-grid">
            {accountActivity.models_used.map((m) => (
              <div className="model-chip" key={m.id}>
                <div className="model-name">{m.name}</div>
                <div className="model-stats">
                  <span>{shortNum(m.tokens)} tokens</span>
                  <span>· {m.messages} msgs</span>
                </div>
                <div className="model-bar">
                  <div
                    className="model-bar-inner"
                    style={{
                      width: `${Math.min(
                        100,
                        (m.tokens /
                          (accountActivity.summary.total_tokens || 1)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Daily activity mini bars */}
        <div className="daily-activity">
          <div className="daily-activity-title">
            <Zap size={18} /> <span>Daily tokens</span>
          </div>
          <div className="daily-bars">
            {(() => {
              const max = Math.max(
                ...accountActivity.daily.map((d) => d.tokens),
                1
              );
              return accountActivity.daily.map((d) => (
                <div
                  className="daily-bar"
                  key={d.date}
                  title={`${d.date}: ${fmt.format(d.tokens)} tokens`}
                >
                  <div
                    className="daily-bar-inner"
                    style={{
                      height: `${Math.max(
                        8,
                        Math.round((d.tokens / max) * 100)
                      )}%`,
                    }}
                  />
                  <div className="daily-bar-label">
                    {new Date(d.date).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </div>
                </div>
              ));
            })()}
          </div>
        </div>

        {/* Platform Integrations */}
        <div className="platform-integrations">
          <div className="platform-integrations-header">
            <div className="platform-integrations-title">
              <Settings size={18} /> <span>Platform Integrations</span>
            </div>
            <Button
              variant="primary"
              size="md"
              onClick={handleAddIntegration}
              leftIcon={<Plus size={16} />}
            >
              Add integration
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
                      title="Edit username or tools"
                      aria-label="Edit integration"
                    >
                      <ExternalLink size={16} />
                      <span>
                        {integration.integration?.name || "Unknown Platform"}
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
                          ? "Click to deactivate"
                          : "Click to activate"
                      }
                      aria-pressed={integration.is_active}
                    >
                      {updatingIntegrationIds.includes(integration.id)
                        ? "Updating…"
                        : integration.is_active
                        ? "Active"
                        : "Inactive"}
                    </button>
                  </div>
                  <div className="integration-details">
                    <div className="integration-username">
                      <span className="label">Username in platform:</span>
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
                      title="Edit selected tools"
                      aria-label="Edit selected tools"
                      style={{ marginTop: 6 }}
                    >
                      <div
                        className="tools-pill"
                        title="Number of selected tools"
                      >
                        <Puzzle size={14} />
                        <span>
                          {Array.isArray(integration.tools_selected)
                            ? integration.tools_selected.length
                            : Array.isArray(integration.selected_tools)
                            ? integration.selected_tools.length
                            : 0}{" "}
                          tools selected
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
                      title="Edit available tools"
                      aria-label="Edit available tools"
                      style={{ marginTop: 6 }}
                    >
                      <div
                        className="tools-pill"
                        title="Number of available tools"
                      >
                        <Puzzle size={14} />
                        <span>
                          {(integration.allowed_tools || []).length} tools
                          available
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="no-integrations">
              <p>No platform integrations configured yet.</p>
            </div>
          )}
        </div>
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
          title="Confirm status change"
          message={`Are you sure you want to ${integrationToToggle?.is_active ? "deactivate" : "activate"} this integration?`}
          confirmText={integrationToToggle?.is_active ? "Deactivate" : "Activate"}
          cancelText="Cancel"
          onConfirm={handleConfirmToggle}
          onCancel={handleCancelToggle}
          loading={integrationToToggle ? updatingIntegrationIds.includes(integrationToToggle.id) : false}
        />
        <UserModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          user={currentUser}
          users={users}
          tokenLimits={tokenLimits}
          levelOptions={levelOptions}
          onSave={handleSaveProfile}
        />
      </div>
    </div>
  );
}
