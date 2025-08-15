import React, { useEffect, useState } from "react";
import customFetch from "../../../helpers/axios";
import { normalizeApiResponse } from "../../../helpers/apiUtils";
import { Search, ChevronLeft, ChevronRight, ArrowUpDown } from "lucide-react";
import Combobox from "../../components/Combobox/Combobox";
import "./AllUsersTable.css";
import Button from "../../components/Button/Button";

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
      className={`usage-sortable-th ${align === 'right' ? 'align-right' : ''}`}
      onClick={() => handleSort(column)}
    >
      <div className={`usage-sortable-header ${align === 'right' ? 'justify-end' : ''}`}>
        {label}
        <ArrowUpDown 
          size={14}
          className={`usage-sort-icon ${sortColumn === column ? 'active' : ''} ${sortColumn === column && sortDirection === 'desc' ? 'desc' : ''}`}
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

            <Button
              variant="primary"
              size="md"
              style={{
              height: '2.25rem',
              width: 'fit-content',
              }}
              onClick={onBack}
              leftIcon={<ChevronLeft size={16} />}
            >
              Back
            </Button>
          </div>
        </div>

        {loading && (
          <div className="usage-loading">
            <p className="usage-pagination-info">Loading users...</p>
          </div>
        )}
        
        {error && (
          <div className="usage-error">
            <p>Error: {error.message}</p>
          </div>
        )}
        
        {!loading && !error && (
          <div className="usage-users-table-wrapper usage-users-table-card">
            <table className="usage-users-table">
              <thead>
                <tr className="usage-users-thead-row">
                  <th className="usage-th-index">#</th>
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
                    className="usage-row"
                  >
                    <td className="usage-td">{((page - 1) * ITEMS_PER_PAGE) + idx + 1}</td>
                    <td className="usage-td usage-td-strong">{u.user?.name || '-'}</td>
                    <td className="usage-td usage-td-muted">{u.user?.email || '-'}</td>
                    <td className="usage-td usage-td-right usage-td-strong">{u.tokens_consumed?.toLocaleString() || '-'}</td>
                    <td className="usage-td usage-td-right">{u.final_responses || '-'}</td>
                    <td className="usage-td usage-td-right">{u.iterations || '-'}</td>
                    <td className="usage-td usage-td-right">{u.tool_calls || '-'}</td>
                    <td className="usage-td usage-td-right">{u.prompts || '-'}</td>
                    <td className="usage-td">{u.usage_date ? new Date(u.usage_date).toLocaleDateString() : '-'}</td>
                    <td className="usage-td usage-td-strong">{u.llm_model_name || '-'}</td>

                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {pagination.count > 0 && (
              <div className="usage-pagination">
                <div className="usage-pagination-info">
                  Showing {((page - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(page * ITEMS_PER_PAGE, pagination.count)} of {pagination.count} entries
                </div>
                <div className="usage-pagination-controls">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    leftIcon={<ChevronLeft size={16} />}
                  />
                  <div className="usage-page-label">
                    Page {page} of {totalPages}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    leftIcon={<ChevronRight size={16} />}
                  />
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
