import React, { useEffect, useState } from "react";
import customFetch from "../../../helpers/axios";
import { normalizeApiResponse } from "../../../helpers/apiUtils";
import { Search, ChevronLeft, ChevronRight, ArrowUpDown } from "lucide-react";
import Combobox from "../../components/Combobox/Combobox";
import "./Usage.css";

const ITEMS_PER_PAGE = 10;

export default function AllUsersTable({ onBack, agentId }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [page, setPage] = useState(1);
  const [sortColumn, setSortColumn] = useState("usage_date");
  const [sortDirection, setSortDirection] = useState("desc");
  const [dateFilter, setDateFilter] = useState("all");
  const [pagination, setPagination] = useState({
    count: 0,
    next: null,
    previous: null
  });

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: page.toString(),
          ordering: `${sortDirection === "desc" ? "-" : ""}${sortColumn}`,
          date_filter: dateFilter,
          search: searchTerm
        });
        if (agentId) {
          params.append('agent', String(agentId));
        }
        
        const response = await customFetch.get(`/api/logic_layer/usage/?${params}`);
        const normalizedResponse = normalizeApiResponse(response.data);
        setUsers(normalizedResponse.results);
        setPagination({
          count: normalizedResponse.count,
          next: normalizedResponse.next,
          previous: normalizedResponse.previous
        });
      } catch (err) {
        setError(err);
        setUsers([]);
        setPagination({ count: 0, next: null, previous: null });
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [page, sortColumn, sortDirection, dateFilter, searchTerm, agentId]);

  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const renderSortableHeader = (column, label, align = 'left') => (
    <th 
      style={{ 
        padding: '1rem', 
        textAlign: align, 
        fontWeight: '500', 
        cursor: 'pointer',
        fontSize: '0.875rem'
      }}
      onClick={() => handleSort(column)}
    >
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '0.5rem',
        justifyContent: align === 'right' ? 'flex-end' : 'flex-start' 
      }}>
        {label}
        <ArrowUpDown 
          size={14} 
          style={{ 
            opacity: sortColumn === column ? 1 : 0.5,
            transform: sortColumn === column && sortDirection === 'desc' ? 'rotate(180deg)' : 'none',
            color: '#E5E7EB'
          }} 
        />
      </div>
    </th>
  );

  const totalPages = Math.ceil(pagination.count / ITEMS_PER_PAGE);

  return (
    <div className="usage-all-users-root">
      <div className="user-mgmt-table-section">
        {/* Header with search and filters */}
        <div className="user-mgmt-table-header">
          <div className="text-2xl font-semibold leading-none tracking-tight">
            Users Usage
          </div>

          <div className="user-mgmt-searchbar">
            <div className="user-mgmt-searchbar-input-wrapper">
              <Search className="user-mgmt-searchbar-icon" size={16} />
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="user-mgmt-filter-select pl-10"
              />
            </div>

            <Combobox
              value={dateFilter}
              onChange={setDateFilter}
              options={[
                { value: "all", label: "All Time" },
                { value: "today", label: "Today" },
                { value: "week", label: "This Week" },
                { value: "month", label: "This Month" },
                { value: "year", label: "This Year" },
              ]}
              buttonClass="user-mgmt-filter-select"
            />

            <button 
              onClick={onBack}
              style={{
                background: "linear-gradient(135deg, #8B5CF6 0%, #6366F1 100%)",
                color: "white",
                border: "none",
                borderRadius: "8px",
                padding: "0.6rem 1.2rem",
                fontSize: "0.875rem",
                fontWeight: "500",
                cursor: "pointer",
                transition: "all 0.2s ease",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem"
              }}
            >
              ← Back
            </button>
          </div>
        </div>

        {loading && (
          <div style={{ 
            textAlign: 'center', 
            padding: '3rem', 
            background: 'var(--card)',
            borderRadius: '12px',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)'
          }}>
            <p style={{ color: 'var(--muted-foreground)' }}>Loading users...</p>
          </div>
        )}
        
        {error && (
          <div style={{ 
            textAlign: 'center', 
            padding: '2rem',
            background: 'var(--destructive)',
            color: 'white',
            borderRadius: '12px',
            boxShadow: '0 4px 6px rgba(220, 38, 38, 0.1)'
          }}>
            <p>Error: {error.message}</p>
          </div>
        )}
        
        {!loading && !error && (
          <div className="usage-users-table-wrapper" style={{
            background: 'var(--card)',
            borderRadius: '12px',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
            overflowX: 'auto',
            overflowY: 'hidden',
            padding: '1.5rem'
          }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '0.875rem'
            }}>
              <thead>
                <tr style={{
                  borderBottom: '1px solid #E5E7EB'
                }}>
                  <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600', color: '#ffffff' }}>#</th>
                  {renderSortableHeader('name', 'Name')}
                  {renderSortableHeader('email', 'Email')}
                  {renderSortableHeader('tokens_consumed', 'Tokens', 'right')}
                  {renderSortableHeader('final_responses', 'Messages', 'right')}
                  {renderSortableHeader('iterations', 'Iterations', 'right')}
                  {renderSortableHeader('tool_calls', 'Tool Calls', 'right')}
                  {renderSortableHeader('prompts', 'Prompts', 'right')}
                  {renderSortableHeader('usage_date', 'Usage Date')}
                  {renderSortableHeader('agent', 'Agent')}
                </tr>
              </thead>
              <tbody>
                {users.map((u, idx) => (
                  <tr 
                    key={u.id}
                    style={{
                      borderBottom: '1px solid var(--border)',
                      transition: 'all 0.2s ease',
                      background: 'white',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = '#f8fafc';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'white';
                    }}
                  >
                    <td style={{ padding: '1rem' }}>{((page - 1) * ITEMS_PER_PAGE) + idx + 1}</td>
                    <td style={{ padding: '1rem', fontWeight: '500' }}>{u.user?.name || '-'}</td>
                    <td style={{ padding: '1rem', color: 'var(--muted-foreground)' }}>{u.user?.email || '-'}</td>
                    <td style={{ padding: '1rem', textAlign: 'right', fontWeight: '500' }}>{u.tokens_consumed?.toLocaleString() || '-'}</td>
                    <td style={{ padding: '1rem', textAlign: 'right' }}>{u.final_responses || '-'}</td>
                    <td style={{ padding: '1rem', textAlign: 'right' }}>{u.iterations || '-'}</td>
                    <td style={{ padding: '1rem', textAlign: 'right' }}>{u.tool_calls || '-'}</td>
                    <td style={{ padding: '1rem', textAlign: 'right' }}>{u.prompts || '-'}</td>
                    <td style={{ padding: '1rem' }}>{u.usage_date ? new Date(u.usage_date).toLocaleDateString() : '-'}</td>
                    <td style={{ padding: '1rem', fontWeight: '500' }}>{u.llm_model_name || '-'}</td>

                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {pagination.count > 0 && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1rem 0',
                marginTop: '1rem',
                borderTop: '1px solid var(--border)'
              }}>
                <div style={{ color: 'var(--muted-foreground)', fontSize: '0.875rem' }}>
                  Showing {((page - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(page * ITEMS_PER_PAGE, pagination.count)} of {pagination.count} entries
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="user-mgmt-action-btn"
                    style={{ opacity: page === 1 ? 0.5 : 1 }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    padding: '0 1rem',
                    color: 'var(--foreground)',
                    fontWeight: '500'
                  }}>
                    Page {page} of {totalPages}
                  </div>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="user-mgmt-action-btn"
                    style={{ opacity: page === totalPages ? 0.5 : 1 }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {!loading && !error && users.length === 0 && (
          <div className="text-center py-8">
            <Search size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No users found
            </h3>
            <p className="text-gray-600">
              Try adjusting your search or filters
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
