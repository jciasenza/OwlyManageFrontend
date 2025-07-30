import React, { useState, useEffect } from "react";
import "./Dashboard.css";
import {
  Users,
  MessageSquare,
  Calendar,
  CheckCircle,
  Clock,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

// Mock data
const stats = {
  totalUsers: "2,431",
  activeUsers: "1,234",
  monthlyTokens: "45,678",
  dailyMessages: "892",
};

const activityData = [
  { name: "Mon", messages: 120, tokens: 2400 },
  { name: "Tue", messages: 190, tokens: 1398 },
  { name: "Wed", messages: 300, tokens: 9800 },
  { name: "Thu", messages: 280, tokens: 3908 },
  { name: "Fri", messages: 200, tokens: 4800 },
  { name: "Sat", messages: 150, tokens: 3800 },
  { name: "Sun", messages: 100, tokens: 4300 },
];

const userTypeData = [
  { name: "Students", value: 65, color: "hsl(262, 83%, 58%)" },
  { name: "Teachers", value: 25, color: "hsl(268, 100%, 85%)" },
  { name: "Administrators", value: 10, color: "hsl(270, 20%, 95%)" },
];

const recentActivity = [
  {
    id: 1,
    action: "New user registered",
    user: "María García",
    time: "5 minutes ago",
    type: "user",
  },
  {
    id: 2,
    action: "Integration enabled",
    user: "Canvas LMS",
    time: "15 minutes ago",
    type: "integration",
  },
  {
    id: 3,
    action: "Chat completed",
    user: "Carlos López",
    time: "30 minutes ago",
    type: "chat",
  },
  {
    id: 4,
    action: "Token limit reached",
    user: "Ana Rodríguez",
    time: "1 hour ago",
    type: "warning",
  },
];

export default function Dashboard() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => setLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="owly-space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="owly-card">
              <div className="owly-card-content">
                <div className="h-16 skeleton rounded-lg"></div>
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="owly-card">
            <div className="owly-card-content">
              <div className="h-64 skeleton rounded-lg"></div>
            </div>
          </div>
          <div className="owly-card">
            <div className="owly-card-content">
              <div className="h-64 skeleton rounded-lg"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-root">
      {/* Page Header */}
      <div className="dashboard-header">
        <div>
          <h1 className="dashboard-title">Dashboard</h1>
          <p className="dashboard-subtitle">
            General overview of Owly activity
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Azul: Usuarios */}
        <div className="dashboard-stat-card dashboard-stat-card--users relative">
          {/* SVG arriba a la derecha */}
          <div className="dashboard-stat-icon"> 
            {/* Título y valores */}
  
            <div className="dashboard-stat-content">
              <div className="dashboard-stat-title">Total Users</div>
              <div className="dashboard-stat-value">{stats.totalUsers}</div>
            </div>
            <div className="icon-wrapper">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="icon-circle-check"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
            </div>

          </div>
          {/* Tendencia */}
          <div className="dashboard-stat-trend">
            <span className="dashboard-trend-badge">+12%</span> from last month
          </div>
        </div>
        {/* Amarillo: Tokens */}
        <div className="dashboard-stat-card dashboard-stat-card--tokens relative">
          <div className="dashboard-stat-icon">
            <div className="dashboard-stat-content">
              <div className="dashboard-stat-title">Monthly Tokens</div>
              <div className="dashboard-stat-value">{stats.monthlyTokens}</div>
            </div>
            <div className="icon-wrapper">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="icon-circle-check"
              >
                <circle cx="8" cy="8" r="6"></circle>
                <path d="M18.09 10.37A6 6 0 1 1 10.34 18"></path>
                <path d="M7 6h1v4"></path>
                <path d="m16.71 13.88.7.71-2.82 2.82"></path>
              </svg>
            </div>
          </div>
          <div className="dashboard-stat-trend">
            <span className="dashboard-trend-badge">75%</span> of limit
          </div>
        </div>
        {/* Verde: Activos */}
        <div className="dashboard-stat-card dashboard-stat-card--active relative">
          <div className="dashboard-stat-icon">
            <div className="dashboard-stat-content">
              <div className="dashboard-stat-title">Active Users</div>
              <div className="dashboard-stat-value">{stats.activeUsers}</div>
            </div>
            <div className="icon-wrapper">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="icon-circle-check"
              >
                <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"></path>
              </svg>
            </div>
          </div>
          <div className="dashboard-stat-trend">
            <span className="dashboard-trend-badge">+8%</span> from last week
          </div>
        </div>
        {/* Violeta: Mensajes */}
        <div className="dashboard-stat-card dashboard-stat-card--messages relative">
          <div className="dashboard-stat-icon">
            <div className="dashboard-stat-content">
              <div className="dashboard-stat-title">Daily Messages</div>
              <div className="dashboard-stat-value">{stats.dailyMessages}</div>
            </div>
            <div className="icon-wrapper">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="icon-circle-check"
              >
                <path d="M21.801 10A10 10 0 1 1 17 3.335"></path>
                <path d="m9 11 3 3L22 4"></path>
              </svg>
            </div>
          </div>
          <div className="dashboard-stat-trend">
            <span className="dashboard-trend-badge">+15%</span> from yesterday
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="dashboard-charts">
        {/* Activity Chart */}
        <div className="dashboard-chart-card">
          <div className="dashboard-chart-title">Weekly Activity</div>
          <p className="dashboard-subtitle">Messages and tokens used per day</p>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={activityData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" stroke="var(--muted-foreground)" />
              <YAxis stroke="var(--muted-foreground)" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#fff",
                  border: "1px solid #e5e7eb",
                }}
              />
              <Bar dataKey="messages" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="tokens" fill="#6366f1" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="dashboard-chart-card">
          <div className="dashboard-chart-title">User Types</div>
          <p className="dashboard-subtitle">Distribution of user roles</p>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={userTypeData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={80}
                innerRadius={60}
                label
              >
                {userTypeData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 space-y-2">
            {userTypeData.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between"
              >
                <div className="flex items-center space-x-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  ></div>
                  <span className="text-sm">{item.name}</span>
                </div>
                <span className="text-sm font-medium">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="dashboard-activity">
        <div className="dashboard-activity-title">Actividad Reciente</div>
        <div className="dashboard-activity-list">
          {recentActivity.map((activity) => {
            const getIcon = (type) => {
              switch (type) {
                case "user":
                  return <Users size={16} />;
                case "integration":
                  return <CheckCircle size={16} />;
                case "chat":
                  return <MessageSquare size={16} />;
                case "warning":
                  return <Clock size={16} />;
                default:
                  return <Calendar size={16} />;
              }
            };

            const getIconColor = (type) => {
              switch (type) {
                case "user":
                  return "var(--primary)";
                case "integration":
                  return "hsl(142, 76%, 36%)";
                case "chat":
                  return "hsl(221, 83%, 53%)";
                case "warning":
                  return "hsl(48, 96%, 53%)";
                default:
                  return "var(--muted-foreground)";
              }
            };

            return (
              <div key={activity.id} className="dashboard-activity-item">
                <div
                  className="dashboard-activity-icon"
                  style={{
                    color: getIconColor(activity.type),
                  }}
                >
                  {getIcon(activity.type)}
                </div>
                <div className="dashboard-activity-content">
                  <span className="dashboard-activity-action">
                    {activity.action}
                  </span>
                  <span className="dashboard-activity-user">
                    {activity.user}
                  </span>
                </div>
                <span className="dashboard-activity-timestamp">
                  {activity.time}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
