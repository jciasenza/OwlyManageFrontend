import React, { useEffect, useState } from "react";
import { getUserCookie } from "../../../context/cookieUtils";
import { User, Mail, BarChart2, Zap } from "lucide-react";
import Combobox from "../../components/Combobox/Combobox";
import "./Profile.css";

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
  const [user, setUser] = useState(null);
  const [usage] = useState(mockUsage);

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

  useEffect(() => {
    // Get user from cookie/context
    const userData = getUserCookie();
    setUser(userData);
    // TODO: fetch real usage data from API if available
  }, []);

  if (!user) return <div className="profile-container">Loading...</div>;

  return (
    <div className="profile-container">
      <div className="profile-header">
        <div className="profile-avatar">
          <User size={44} />
        </div>
        <div className="profile-info-main">
          <h2>{user.name || user.username || "Usuario"}</h2>
          <div className="profile-email">
            <Mail size={18} /> {user.email}
          </div>
        </div>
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
          <div>{usage.promptCredits.total - usage.promptCredits.used} left</div>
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
    </div>
  );
}
