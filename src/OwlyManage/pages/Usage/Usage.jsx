import React, { useState, useEffect, useContext } from "react";
import AllUsersTable from "./AllUsersTable";
import "./Usage.css";
import Combobox from "../../components/Combobox/Combobox";  
import { TrendingUp, TrendingDown } from "lucide-react";
import { UserContext } from "../../../UserContext";
import customFetch from "../../../helpers/axios";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
} from "recharts";

export default function Usage() {
  const [dateRange, setDateRange] = useState("7");
  const [viewType, setViewType] = useState("tokens");
  const [secondaryView, setSecondaryView] = useState("users");
  const [statsData, setStatsData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showAllUsers, setShowAllUsers] = useState(false);
  // Agents dropdown state
  const [agents, setAgents] = useState([{ value: 'all', label: 'All agents' }]);
  const [selectedAgent, setSelectedAgent] = useState('all');
  const user = useContext(UserContext);

  // Fetch data when component mounts or dateRange changes
  useEffect(() => {
    const fetchStats = async () => {
      if (!user || !user.access) return;
      
      setLoading(true);
      setError(null);
      
      try {
        const params = new URLSearchParams({ days: String(dateRange) });
        if (selectedAgent && selectedAgent !== 'all') {
          params.append('llm_model__id', String(selectedAgent));
        }
        const response = await customFetch.get(`/api/logic_layer/usage/stats/?${params.toString()}`);
        setStatsData(response.data);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [dateRange, selectedAgent, user]);

  // Fetch agents for dropdown
  useEffect(() => {
    const fetchAgents = async () => {
      try {
        const res = await customFetch.get('/api/logic_layer/agents/dropdown/');
        const options = Array.isArray(res.data)
          ? [{ value: 'all', label: 'All agents' }, ...res.data.map(a => ({ value: a.id, label: a.name }))]
          : [{ value: 'all', label: 'All agents' }];
        setAgents(options);
      } catch (e) {
        setAgents([{ value: 'all', label: 'All agents' }]);
      }
    };
    fetchAgents();
  }, []);

  // Helper function to format trend percentage
  const formatTrendPercentage = (value) => {
    if (value === 0) return "0% vs previous period";
    const sign = value > 0 ? "+" : "";
    return `${sign}${Math.round(value)}% vs previous period`;
  };

  // Helper function to get trend icon and color
  const getTrendIcon = (value) => {
    if (value > 0) {
      return <TrendingUp size={12} color="#16a34a" className="usage-stat-icon" />;
    } else if (value < 0) {
      return <TrendingDown size={12} color="#dc2626" className="usage-stat-icon" />;
    } else {
      return <TrendingUp size={12} color="#6b7280" className="usage-stat-icon" />;
    }
  };

  // Helper function to get card colors
  const getCardStyle = (index) => {
    const cardStyles = [
      { bg: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', text: '#ffffff' },
      { bg: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', text: '#ffffff' },
      { bg: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', text: '#ffffff' },
      { bg: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', text: '#ffffff' },
      { bg: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', text: '#ffffff' },
      { bg: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)', text: '#1f2937' },
      { bg: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)', text: '#1f2937' },
      { bg: 'linear-gradient(135deg, #ff8a80 0%, #ff80ab 100%)', text: '#ffffff' }
    ];
    return cardStyles[index % cardStyles.length];
  };

  // Helper function to get user avatar colors
  const getUserColor = (index) => {
    const colors = [
      '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b',
      '#ef4444', '#8b5cf6', '#14b8a6', '#f97316'
    ];
    return colors[index % colors.length];
  };

  // Helper function to get trend class
  const getTrendClass = (value) => {
    return value >= 0 ? "usage-stat-trend-up" : "usage-stat-trend-down";
  };


  // Navegación interna: mostrar tabla de todos los usuarios
  if (showAllUsers) {
    return <AllUsersTable onBack={() => setShowAllUsers(false)} agentId={selectedAgent === 'all' ? null : selectedAgent} />;
  }

  // Loading state
  if (loading) {
    return (
      <div className="usage-root">
        <div className="usage-header">
          <div>
            <h1 className="usage-title">Token Usage</h1>
            <p className="usage-subtitle">Analyze token consumption and usage patterns</p>
          </div>
        </div>
        <div style={{ textAlign: "center", padding: "2rem" }}>
          <p>Loading statistics...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="usage-root">
        <div className="usage-header">
          <div>
            <h1 className="usage-title">Token Usage</h1>
            <p className="usage-subtitle">Analyze token consumption and usage patterns</p>
          </div>
        </div>
        <div style={{ textAlign: "center", padding: "2rem", color: "red" }}>
          <p>Error loading statistics: {error.response?.data?.detail || error.message}</p>
          <button 
            onClick={() => window.location.reload()}
            style={{ marginTop: '1rem', padding: '0.5rem 1rem', cursor: 'pointer' }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // No data state
  if (!statsData) {
    return (
      <div className="usage-root">
        <div className="usage-header">
          <div>
            <h1 className="usage-title">Token Usage</h1>
            <p className="usage-subtitle">Analyze token consumption and usage patterns</p>
          </div>
        </div>
        <div style={{ textAlign: "center", padding: "2rem" }}>
          <p>No data available</p>
        </div>
      </div>
    );
  }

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
        <div className="usage-filters">
          <Combobox
            id="usage-date-range"
            value={dateRange}
            options={[
              { value: "7", label: "Last 7 days" },
              { value: "30", label: "Last 30 days" },
              { value: "90", label: "Last 90 days" }
            ]}
            onChange={setDateRange}
            className="usage-date-range"
          />

          <Combobox
            id="usage-agent-filter"
            value={selectedAgent}
            options={agents}
            onChange={setSelectedAgent}
            className="usage-date-range"
            label="Agents"
          />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="usage-stats">
        {[
          { label: "Total Tokens", value: statsData.total_tokens.toLocaleString(), change: statsData.total_tokens_change },
          { label: "Active Users", value: statsData.active_users, change: statsData.active_users_change },
          { label: "Average per User", value: Math.round(statsData.average_per_user), change: statsData.average_per_user_change },
          { label: "Total Messages", value: statsData.total_messages.toLocaleString(), change: statsData.total_messages_change }
        ].map((stat, index) => {
          const cardStyle = getCardStyle(index);
          return (
            <div 
              key={stat.label}
              className="usage-stat-card" 
              style={{ 
                background: cardStyle.bg, 
                color: cardStyle.text,
                border: 'none',
                // boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                transform: 'translateY(0)',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-5px)';
                // e.target.style.boxShadow = '0 20px 40px rgba(0,0,0,0.2)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)';
                // e.target.style.boxShadow = '0 10px 25px rgba(0,0,0,0.1)';
              }}
            >
              <div className="usage-stat-label" style={{ color: cardStyle.text, opacity: 0.9 }}>{stat.label}</div>
              <div className="usage-stat-value" style={{ color: cardStyle.text, fontSize: '2rem', fontWeight: 'bold' }}>{stat.value}</div>
              <div className={`usage-stat-trend ${getTrendClass(stat.change)}`} style={{ color: cardStyle.text, opacity: 0.8 }}>
                {getTrendIcon(stat.change)}
                {formatTrendPercentage(stat.change)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Additional Stats Cards */}
      <div className="usage-stats">
        {[
          { label: "Total Iterations", value: statsData.total_iterations.toLocaleString() },
          { label: "Tool Calls", value: statsData.total_tool_calls.toLocaleString() },
          { label: "Total Prompts", value: statsData.total_prompts.toLocaleString() },
          { label: "Avg Tokens/Iteration", value: Math.round(statsData.avg_tokens_per_iteration) }
        ].map((stat, index) => {
          const cardStyle = getCardStyle(index + 4);
          return (
            <div 
              key={stat.label}
              className="usage-stat-card" 
              style={{ 
                background: cardStyle.bg, 
                color: cardStyle.text,
                border: 'none',
                // boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                transform: 'translateY(0)',
                transition: 'all 0.3s ease'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-5px)';
                // e.target.style.boxShadow = '0 20px 40px rgba(0,0,0,0.2)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)';
                // e.target.style.boxShadow = '0 10px 25px rgba(0,0,0,0.1)';
              }}
            >
              <div className="usage-stat-label" style={{ color: cardStyle.text, opacity: 0.9 }}>{stat.label}</div>
              <div className="usage-stat-value" style={{ color: cardStyle.text, fontSize: '2rem', fontWeight: 'bold' }}>{stat.value}</div>
            </div>
          );
        })}
      </div>

      {/* Usage Charts */}
      <div className="usage-charts">
        {/* LEFT: stacked charts */}
        <div className="usage-left-col">
          {/* Daily Usage Trend */}
          <div className="usage-chart-card">
            <div className="usage-chart-title">Daily Usage Trend</div>
            <div>
              <Combobox
                className="usage-date-range"
                value={viewType}
                onChange={setViewType}
                options={[
                  { value: "tokens", label: "Tokens" },
                  { value: "users", label: "Users" },
                  { value: "messages", label: "Messages" },
                ]}
                style={{ width: "120px", marginBottom: "1rem" }}
              />
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={statsData.daily_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis
                    dataKey="date"
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    tickFormatter={(value) =>
                      new Date(value).toLocaleDateString("es-ES", {
                        month: "short",
                        day: "numeric",
                      })
                    }
                  />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: "8px",
                      // boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)"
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

          {/* Secondary Chart Card */}
          <div className="usage-chart-card">
            <div className="usage-chart-title">Daily Breakdown</div>
            <div>
              <Combobox
                className="usage-date-range"
                value={secondaryView}
                onChange={setSecondaryView}
                options={[
                  { value: "users", label: "Users" },
                  { value: "messages", label: "Messages" },
                  { value: "tokens", label: "Tokens" },
                ]}
                style={{ width: "140px", marginBottom: "0.75rem" }}
              />
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={statsData.daily_trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis
                  dataKey="date"
                  stroke="var(--muted-foreground)"
                  fontSize={12}
                  tickFormatter={(value) =>
                    new Date(value).toLocaleDateString("es-ES", {
                      month: "short",
                      day: "numeric",
                    })
                  }
                />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    // boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)"
                  }}
                  labelFormatter={(value) =>
                    new Date(value).toLocaleDateString("es-ES")
                  }
                />
                <Bar dataKey={secondaryView} fill="#6366F1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        </div>

        {/* RIGHT: Top Users */}
        <div className="usage-table-section usage-top-users-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div className="usage-table-title">🏆 Top Users</div>
            <button 
              onClick={() => setShowAllUsers(true)}
              style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                padding: '0.5rem 1rem',
                fontSize: '0.875rem',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                // boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}
              onMouseEnter={(e) => {
                e.target.style.transform = 'translateY(-1px)';
                // e.target.style.boxShadow = '0 4px 8px rgba(0,0,0,0.15)';
              }}
              onMouseLeave={(e) => {
                e.target.style.transform = 'translateY(0)';
                // e.target.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
              }}
            >
              See more →
            </button>
          </div>
          <div className="usage-top-users-list">
            {statsData.top_users.slice(0, 5).map((user, index) => (
              <div
                key={user.email}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "1rem",
                  marginBottom: "1rem",
                  background: 'var(--card)',
                  borderRadius: '8px',
                  padding: '1rem',
                  border: '1px solid var(--border)',
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  // e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)';
                  e.currentTarget.style.borderColor = 'var(--primary)';
                }}
                onMouseLeave={(e) => {
                  // e.currentTarget.style.boxShadow = 'none';
                  e.currentTarget.style.borderColor = 'var(--border)';
                }}
              >
                <div
                  style={{
                    width: "2.5rem",
                    height: "2.5rem",
                    borderRadius: "50%",
                    background: getUserColor(index),
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 600,
                    fontSize: '0.875rem'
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
                      <div className="usage-table-dept">{user.email}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="usage-table-tokens">
                        {user.total_tokens.toLocaleString()}
                      </div>
                      <div className="usage-table-messages">
                        {user.total_messages} messages
                      </div>
                      <div className="usage-table-messages" style={{ fontSize: '0.8em', color: 'var(--muted-foreground)' }}>
                        Avg: {user.avg_daily_tokens} tokens/day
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
