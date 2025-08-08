import React, { useState, useContext, useEffect } from "react";
import { User, Mail, BarChart2, Zap } from "lucide-react";
import Combobox from "../../components/Combobox/Combobox";
import UserModal from "../../components/userModal/UserModal";
import "./Profile.css";
import { UserContext } from "../../../UserContext";
import customFetch from "../../../helpers/axios";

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

export default function Profile() {
  const userContext = useContext(UserContext);
  const user = userContext.user || userContext;
  const setUser = userContext.setUser || (() => {});
  const [usage] = useState(mockUsage);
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
      await customFetch.patch(`/api/users/${userId}/`, dataToSave, headers);
      const res = await customFetch.get(`/api/users/${userId}/`, headers);
      setUser(res.data);
      setUsers((prev) =>
        prev.map((u) => (u.id === res.data.id ? res.data : u))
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
        console.log("Users data from API (Profile):", response.data);
        // Los datos están en response.data.results debido a la paginación
        const usersData = response.data.results || response.data;
        setUsers(Array.isArray(usersData) ? usersData : []);
      } catch (error) {
        console.error("Failed to fetch users:", error);
        setUsers([]); // Asegurar que users siempre sea un array
      }
    };

    const fetchLevelsAndTokenLimits = async () => {
      try {
        const response = await customFetch.get(
          "/api/levels/dropdown/",
          user && user.access
            ? { headers: { Authorization: `Bearer ${user.access}` } }
            : {}
        );
        
        // Procesar datos para levelOptions
        const levels = response.data.map((level) => ({
          value: level.id,
          label: level.name,
        }));
        setLevelOptions(levels);
        
        // Procesar datos para tokenLimits
        const limits = {};
        response.data.forEach(level => {
          limits[level.id] = level.token_limit;
        });
        setTokenLimits(limits);
        
        console.log("Levels and token limits from API (Profile):", { levels, limits });
      } catch (error) {
        console.error("Error al obtener niveles y límites de tokens:", error);
        setLevelOptions([]);
        setTokenLimits({});
      }
    };

    if (user && user.access) {
      fetchUsers();
      fetchLevelsAndTokenLimits();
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
    // Aquí podrías actualizar usage.usageDates según la selección
  };

  // Buscar el usuario logueado en el array de users usando el email (campo común)
  const currentUser = users.find((u) => u.email === user.email) || user;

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
            <div style={{ fontSize: "0.9em", color: "#888" }}>
              Analytics update every three hours
            </div>
          </span>
          <Combobox
            className="usage-date-range"
            value={dateRange}
            onChange={handleDateRangeChange}
            options={dateRangeOptions}
          />
        </div>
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
