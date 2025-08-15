import React, { useState, useEffect, useContext } from "react";
import AllUsersTable from "./AllUsersTable";
import "./Usage.css";
import Combobox from "../../components/Combobox/Combobox";  
import { TrendingUp, TrendingDown, ChevronRight } from "lucide-react";
import Button from "../../components/Button/Button";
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

  // Card colors now handled by CSS theme classes usage-stat--theme-0..7

  // Helper function to get user avatar colors
  // Avatar colors are handled via CSS classes: usage-avatar--0..7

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
        <div className="usage-center">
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
        <div className="usage-center usage-error">
          <p>Error loading statistics: {error.response?.data?.detail || error.message}</p>
          <button 
            onClick={() => window.location.reload()}
            className="usage-retry-btn"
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
        <div className="usage-center">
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
          return (
            <div
              key={stat.label}
              className={`usage-stat-card usage-stat--theme-${index % 8}`}
            >
              <div className="usage-stat-label">{stat.label}</div>
              <div className="usage-stat-value">{stat.value}</div>
              <div className={`usage-stat-trend ${getTrendClass(stat.change)}`}>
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
          return (
            <div
              key={stat.label}
              className={`usage-stat-card usage-stat--theme-${(index + 4) % 8}`}
            >
              <div className="usage-stat-label">{stat.label}</div>
              <div className="usage-stat-value">{stat.value}</div>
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
                className="usage-date-range usage-combobox-small"
                value={viewType}
                onChange={setViewType}
                options={[
                  { value: "tokens", label: "Tokens" },
                  { value: "users", label: "Users" },
                  { value: "messages", label: "Messages" },
                ]}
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
                className="usage-date-range usage-combobox-medium"
                value={secondaryView}
                onChange={setSecondaryView}
                options={[
                  { value: "users", label: "Users" },
                  { value: "messages", label: "Messages" },
                  { value: "tokens", label: "Tokens" },
                ]}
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
          <div className="usage-top-users-header">
            <div className="usage-table-title">🏆 Top Users</div>
            <Button
              variant="primary"
              size="md"
              onClick={() => setShowAllUsers(true)}
              rightIcon={<ChevronRight size={16} />}
            >
              See more
            </Button>
          </div>
          <div className="usage-top-users-list">
            {statsData.top_users.slice(0, 5).map((user, index) => (
              <div
                key={user.email}
                className="usage-top-user-item"
              >
                <div
                  className={`usage-top-user-avatar usage-avatar--${index % 8}`}
                >
                  {index + 1}
                </div>
                <div className="usage-top-user-flex">
                  <div className="usage-top-user-row">
                    <div>
                      <div className="usage-table-user">{user.name}</div>
                      <div className="usage-table-dept">{user.email}</div>
                    </div>
                    <div className="usage-top-user-right">
                      <div className="usage-table-tokens">
                        {user.total_tokens.toLocaleString()}
                      </div>
                      <div className="usage-table-messages">
                        {user.total_messages} messages
                      </div>
                      <div className="usage-table-messages usage-top-user-avg">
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
