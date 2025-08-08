import React, { useState, useContext, useEffect } from "react";
import {
  User,
  Mail,
  BarChart2,
  Zap,
  Activity,
  MessageSquare,
  Repeat,
  Puzzle,
  Calendar,
} from "lucide-react";
import Combobox from "../../components/Combobox/Combobox";
import UserModal from "../../components/userModal/UserModal";
import "./Profile.css";
import { UserContext } from "../../../UserContext";
import customFetch from "../../../helpers/axios";
import { normalizeApiResponse } from "../../../helpers/apiUtils";

// Dummy usage data for mockup, replace with real API call if available
const mockUsage = {
  conversations: 32,
  linesWritten: 2508,
  messages: 972,
  creditsUsed: 230.25,
  modelUsage: [
    { label: "GPT-4.1", percent: 99 },
    { label: "SWE-1", percent: 1 },
  ],
  promptCredits: { used: 234, total: 500 },
  usageDates: {
    from: "07/06/2025",
    to: "08/04/2025",
  },
  nextRefresh: "Aug 14, 2025",
  nextBilling: "Aug 14, 2025",
};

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
  const user = userContext.user || userContext;
  const setUser = userContext.setUser || (() => {});
  const [usage] = useState(mockUsage);
  const [accountActivity, setAccountActivity] = useState(mockAccountActivity);
  const [users, setUsers] = useState([]);
  const [levelOptions, setLevelOptions] = useState([]);
  const [tokenLimits, setTokenLimits] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Handler para guardar cambios de perfil
  const handleSaveProfile = async (dataToSave) => {
    try {
      const userId = currentUser.id;
      const headers =
        user && user.access
          ? { headers: { Authorization: `Bearer ${user.access}` } }
          : {};
      const patchResponse = await customFetch.patch(`/api/users/${userId}/`, dataToSave, headers);
      const normalized = normalizeApiResponse(patchResponse.data);
      const updatedUser = normalized.results[0];
      
      setUser(updatedUser);
      setUsers((prev) =>
        prev.map((u) => (u.id === updatedUser.id ? updatedUser : u))
      );
      setIsModalOpen(false);
    } catch (e) {
      alert("Error al actualizar perfil");
      console.error("Error PATCH perfil:", e?.response || e);
    }
  };

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await customFetch.get("/api/users/");
        const normalized = normalizeApiResponse(response.data);
        setUsers(normalized.results);
      } catch (error) {
        console.error("Failed to fetch users:", error);
        setUsers([]);
      }
    };

    const fetchLevels = async () => {
      try {
        const response = await customFetch.get(
          "/api/levels/dropdown/",
          user && user.access
            ? { headers: { Authorization: `Bearer ${user.access}` } }
            : {}
        );
        const levels = response.data.map((level) => ({
          value: level.id,
          label: level.name,
        }));
        setLevelOptions(levels);
        return levels;
      } catch (error) {
        setLevelOptions([]);
        return [];
      }
    };

    const fetchTokenLimits = async (levels) => {
      const limits = {};
      for (const level of levels) {
        try {
          const response = await customFetch.get(
            `/api/levels/${level.value}/`,
            user && user.access
              ? { headers: { Authorization: `Bearer ${user.access}` } }
              : {}
          );
          limits[level.value] = response.data.token_limit;
        } catch (error) {
          limits[level.value] = 0;
        }
      }
      setTokenLimits(limits);
    };

    if (user && user.access) {
      fetchUsers();
      fetchLevels().then((levels) => {
        fetchTokenLimits(levels);
      });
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
    // Actualiza Account Activity desde backend
    const days = parseInt(val);
    fetchAccountActivity(days);
  };

  // Integración real con backend para Account Activity
  const fetchAccountActivity = async (days) => {
    try {
      const headers =
        user && user.access ? { headers: { Authorization: `Bearer ${user.access}` } } : {};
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

  // Buscar el usuario logueado en el array de users usando el email (campo común)
  const currentUser = users.find((u) => u.email === user.email) || user;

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
        <div
          className="profile-header"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div className="profile-avatar">
              <User size={44} />
            </div>
            <div className="profile-info-main">
              <h2 style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {currentUser.name || currentUser.username || "Usuario"}
                {/* Badge de nivel: nombre y tokens */}
                {currentUser.level &&
                  (() => {
                    const lvl = levelOptions.find(
                      (l) => l.value === currentUser.level
                    );
                    const lvlName = lvl ? lvl.label : currentUser.level;
                    const tokens =
                      tokenLimits[currentUser.level] ||
                      currentUser.tokenLimit ||
                      "";
                    return (
                      <>
                        <span
                          className={`user-badge filter-${currentUser.level}`}
                          style={{ marginLeft: 8 }}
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
                  <b>Creado:</b>{" "}
                  {currentUser.date_joined
                    ? new Date(currentUser.date_joined).toLocaleString()
                    : "-"}
                </span>
                <span>
                  <b>Activo:</b> {currentUser.is_active ? "Sí" : "No"}
                </span>
                <span>
                  <b>Staff:</b> {currentUser.is_staff ? "Sí" : "No"}
                </span>
                <span>
                  <b>Superuser:</b> {currentUser.is_superuser ? "Sí" : "No"}
                </span>
              </div>
            </div>
          </div>
          <button className="profile-edit-btn" onClick={() => setIsModalOpen(true)}>
            Edit profile
          </button>
        </div>

        <div className="profile-activity">
          <span>
            <b>Account Activity</b>
            <div className="profile-activity-date">
              <Calendar size={14} />
              <span style={{ marginLeft: 6 }}>
                {toPrettyDate(accountActivity?.period?.start_date)} – {" "}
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
            <div className="card-icon"><Activity size={18} /></div>
            <div className="card-title">Total Tokens</div>
            <div className="card-value">{fmt.format(accountActivity.summary.total_tokens)}</div>
            <div className="card-sub">Avg/day {fmt.format(Math.round(accountActivity.summary.avg_daily_tokens))}</div>
          </div>
          <div className="activity-card gradient-blue">
            <div className="card-icon"><MessageSquare size={18} /></div>
            <div className="card-title">Messages</div>
            <div className="card-value">{fmt.format(accountActivity.summary.total_messages)}</div>
            <div className="card-sub">Days active {accountActivity.summary.days_active}</div>
          </div>
          <div className="activity-card gradient-teal">
            <div className="card-icon"><Repeat size={18} /></div>
            <div className="card-title">Iterations</div>
            <div className="card-value">{fmt.format(accountActivity.summary.total_iterations)}</div>
            <div className="card-sub">Tool calls {fmt.format(accountActivity.summary.total_tool_calls)}</div>
          </div>
          <div className="activity-card gradient-orange">
            <div className="card-icon"><Puzzle size={18} /></div>
            <div className="card-title">Prompts</div>
            <div className="card-value">{fmt.format(accountActivity.summary.total_prompts)}</div>
            <div className="card-sub">Last activity {toPrettyDate(accountActivity.summary.last_activity_date)}</div>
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
                    style={{ width: `${Math.min(100, (m.tokens / (accountActivity.summary.total_tokens || 1)) * 100)}%` }}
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
              const max = Math.max(...accountActivity.daily.map((d) => d.tokens), 1);
              return accountActivity.daily.map((d) => (
                <div className="daily-bar" key={d.date} title={`${d.date}: ${fmt.format(d.tokens)} tokens`}>
                  <div
                    className="daily-bar-inner"
                    style={{ height: `${Math.max(8, Math.round((d.tokens / max) * 100))}%` }}
                  />
                  <div className="daily-bar-label">{new Date(d.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</div>
                </div>
              ));
            })()}
          </div>
        </div>
        {/* Legacy usage section (kept for now) */}
        <div className="profile-usage-section">
          <div className="profile-usage-block">
            <Zap size={20} />
            <span>
              <b>Total Cascade conversations</b>
              <div className="profile-usage-big">{usage.conversations}</div>
            </span>
          </div>
          <div className="profile-usage-block">
            <Zap size={20} />
            <span>
              <b>Total credits used</b>
              <div className="profile-usage-big">{usage.creditsUsed}</div>
            </span>
          </div>
          <div className="profile-usage-block">
            <BarChart2 size={20} />
            <span>
              <b>Cascade model usage</b>
              <div>
                {usage.modelUsage.map((m) => (
                  <span key={m.label} style={{ marginRight: 10 }}>
                    {m.label} {m.percent}%
                  </span>
                ))}
              </div>
            </span>
          </div>
        </div>
        <div className="profile-usage-block">
          <Zap size={20} />
          <span style={{ width: "100%" }}>
            <b>User Prompt credits</b>
            <div>
              {usage.promptCredits.used} / {usage.promptCredits.total} used
            </div>
            <div>
              {usage.promptCredits.total - usage.promptCredits.used} left
            </div>
            <div
              className="usage-department-bar"
              style={{ marginTop: 8, marginBottom: 0 }}
            >
              <div
                className="usage-department-bar-inner"
                style={{
                  width: `${Math.round(
                    (usage.promptCredits.used / usage.promptCredits.total) * 100
                  )}%`,
                  background: "#6366f1",
                  height: "100%",
                  minWidth: 8,
                  transition: "width 0.4s cubic-bezier(.4,0,.2,1)",
                }}
              />
            </div>
            <div style={{ fontSize: "0.95em", color: "#6366f1", marginTop: 2 }}>
              {Math.round(
                (usage.promptCredits.used / usage.promptCredits.total) * 100
              )}
              % used
            </div>
          </span>
        </div>

        <div className="profile-footer">
          <div>
            Next plan refresh is in 9 days on <b>{usage.nextRefresh}</b>.
          </div>
          <div>
            Next billing cycle is in 9 days on <b>{usage.nextBilling}</b>.
          </div>
        </div>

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
