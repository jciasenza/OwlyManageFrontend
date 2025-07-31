import React, { useState } from "react";
import "./Usage.css";
import { Download, TrendingUp, TrendingDown } from "lucide-react";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
} from "recharts";

// Mock data
const dailyUsageData = [
  { date: "2024-07-19", tokens: 2400, users: 45, messages: 120 },
  { date: "2024-07-20", tokens: 1398, users: 38, messages: 98 },
  { date: "2024-07-21", tokens: 9800, users: 62, messages: 245 },
  { date: "2024-07-22", tokens: 3908, users: 55, messages: 156 },
  { date: "2024-07-23", tokens: 4800, users: 48, messages: 178 },
  { date: "2024-07-24", tokens: 3800, users: 52, messages: 134 },
  { date: "2024-07-25", tokens: 4300, users: 58, messages: 189 },
];

const departmentUsage = [
  { name: "Engineering", tokens: 15430, users: 245, percentage: 35 },
  { name: "Mathematics", tokens: 12800, users: 189, percentage: 28 },
  { name: "Physics", tokens: 8900, users: 156, percentage: 22 },
  { name: "Chemistry", tokens: 6750, users: 98, percentage: 15 },
];

const topUsers = [
  {
    name: "Dr. Carlos López",
    department: "Mathematics",
    tokens: 2300,
    messages: 145,
  },
  {
    name: "Prof. Isabel Martín",
    department: "Chemistry",
    tokens: 1850,
    messages: 98,
  },
  { name: "Ana Rodríguez", department: "Physics", tokens: 1650, messages: 87 },
  {
    name: "María García",
    department: "Engineering",
    tokens: 1420,
    messages: 76,
  },
  { name: "Juan Pérez", department: "History", tokens: 890, messages: 54 },
];

const hourlyUsage = [
  { hour: "00:00", tokens: 120 },
  { hour: "02:00", tokens: 80 },
  { hour: "04:00", tokens: 45 },
  { hour: "06:00", tokens: 200 },
  { hour: "08:00", tokens: 890 },
  { hour: "10:00", tokens: 1250 },
  { hour: "12:00", tokens: 1650 },
  { hour: "14:00", tokens: 1420 },
  { hour: "16:00", tokens: 1800 },
  { hour: "18:00", tokens: 1200 },
  { hour: "20:00", tokens: 800 },
  { hour: "22:00", tokens: 450 },
];

export default function Usage() {
  const [dateRange, setDateRange] = useState("7d");
  const [viewType, setViewType] = useState("tokens");

  const totalTokens = dailyUsageData.reduce((sum, day) => sum + day.tokens, 0);
  const totalUsers = new Set(dailyUsageData.flatMap((day) => day.users)).size;
  const totalMessages = dailyUsageData.reduce(
    (sum, day) => sum + day.messages,
    0
  );
  const avgTokensPerUser = Math.round(totalTokens / totalUsers);

  return (
    <div className="usage-root">
      {/* Page Header */}
      <div className="usage-header">
        <div>
          <h1 className="usage-title">Token Usage</h1>
          <p className="usage-subtitle">
            Analyze token consumption and usage patterns
          </p>
        </div>
        <div>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="usage-date-range"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
          <button
            className="usage-view-toggle-btn"
            style={{ marginLeft: "1rem" }}
          >
            <Download size={16} />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="usage-stats">
        <div className="usage-stat-card">
          <div className="usage-stat-label">Total Tokens</div>
          <div className="usage-stat-value">{totalTokens.toLocaleString()}</div>
          <div className="usage-stat-trend usage-stat-trend-up">
            <TrendingUp size={12} className="usage-stat-icon" />
            +12% vs previous period
          </div>
        </div>
        <div className="usage-stat-card">
          <div className="usage-stat-label">Active Users</div>
          <div className="usage-stat-value">{totalUsers}</div>
          <div className="usage-stat-trend usage-stat-trend-up">
            <TrendingUp size={12} className="usage-stat-icon" />
            +8% vs previous period
          </div>
        </div>
        <div className="usage-stat-card">
          <div className="usage-stat-label">Average per User</div>
          <div className="usage-stat-value">{avgTokensPerUser}</div>
          <div className="usage-stat-trend usage-stat-trend-down">
            <TrendingDown size={12} className="usage-stat-icon" />
            -3% vs previous period
          </div>
        </div>
        <div className="usage-stat-card">
          <div className="usage-stat-label">Total Messages</div>
          <div className="usage-stat-value">
            {totalMessages.toLocaleString()}
          </div>
          <div className="usage-stat-trend usage-stat-trend-up">
            <TrendingUp size={12} className="usage-stat-icon" />
            +15% vs previous period
          </div>
        </div>
      </div>

      {/* Usage Charts */}
      <div className="usage-charts">
        {/* Daily Usage Trend */}
        <div className="usage-chart-card">
          <div className="usage-chart-title">Daily Usage Trend</div>
          <div>
            <select
              value={viewType}
              onChange={(e) => setViewType(e.target.value)}
              className="usage-date-range"
              style={{ width: "120px", marginBottom: "1rem" }}
            >
              <option value="tokens">Tokens</option>
              <option value="users">Users</option>
              <option value="messages">Messages</option>
            </select>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={dailyUsageData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="date"
                  stroke="var(--muted-foreground)"
                  tickFormatter={(value) =>
                    new Date(value).toLocaleDateString("es-ES", {
                      month: "short",
                      day: "numeric",
                    })
                  }
                />
                <YAxis stroke="var(--muted-foreground)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: "6px",
                  }}
                  labelFormatter={(value) =>
                    new Date(value).toLocaleDateString("es-ES")
                  }
                />
                <Area
                  type="monotone"
                  dataKey={viewType}
                  stroke="var(--primary)"
                  fill="hsl(262, 83%, 95%)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Hourly Usage Pattern */}
        <div className="usage-chart-card">
          <div className="usage-chart-title">Hourly Usage Pattern</div>
          <div>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={hourlyUsage}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="hour" stroke="var(--muted-foreground)" />
                <YAxis stroke="var(--muted-foreground)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: "6px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="tokens"
                  stroke="var(--primary)"
                  strokeWidth={3}
                  dot={{ fill: "var(--primary)", strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Department Usage & Top Users */}
      <div className="usage-charts">
        {/* Department Usage */}
        <div className="usage-table-section">
          <div className="usage-table-title">Department Usage</div>
          <div>
            {departmentUsage.map((dept) => (
              <div key={dept.name} style={{ marginBottom: "1.3rem" }}>
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span className="usage-table-user">{dept.name}</span>
                  <span className="usage-table-tokens">
                    {dept.tokens.toLocaleString()} tokens ({dept.users}{" "}
                    usuarios)
                  </span>
                </div>
                <div className="usage-department-bar">
                  <div
                    className="usage-department-bar-inner"
                    style={{ width: `${dept.percentage}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Users */}
        <div className="usage-table-section">
          <div className="usage-table-title">Top Users</div>
          <div>
            {topUsers.map((user, index) => (
              <div
                key={user.name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "1rem",
                  marginBottom: "1rem",
                }}
              >
                <div
                  style={{
                    width: "2rem",
                    height: "2rem",
                    borderRadius: "50%",
                    background: "#6366f1",
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 600,
                  }}
                >
                  {index + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <div>
                      <div className="usage-table-user">{user.name}</div>
                      <div className="usage-table-dept">{user.department}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="usage-table-tokens">
                        {user.tokens.toLocaleString()}
                      </div>
                      <div className="usage-table-messages">
                        {user.messages} messages
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
