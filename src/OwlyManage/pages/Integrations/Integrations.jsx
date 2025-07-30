import React, { useState } from "react";
import "./Integrations.css";
import {
  Search,
  Database,
  GraduationCap,
  MessageSquare,
} from "lucide-react";
import Combobox from "../../components/Combobox/Combobox";

// Mock integrations data
const existingIntegrations = [
  {
    id: 1,
    name: "Canvas",
    type: "lms",
    isActive: true,
    lastSync: "2024-07-25T10:30:00Z",
    config: { apiKey: "***hidden***", domain: "universidad.instructure.com" },
  },
  {
    id: 2,
    name: "Blackboard",
    type: "lms",
    isActive: false,
    lastSync: null,
    config: {},
  },
  {
    id: 3,
    name: "Open edX",
    type: "lms",
    isActive: true,
    lastSync: "2024-07-25T09:15:00Z",
    config: { apiKey: "***hidden***", baseUrl: "courses.universidad.edu" },
  },
  {
    id: 4,
    name: "D2L Brightspace",
    type: "lms",
    isActive: false,
    lastSync: null,
    config: {},
  },
];

const availableIntegrations = [
  {
    id: "moodle",
    name: "Moodle",
    type: "lms",
    description: "Integration with Moodle platform for course and student sync",
    popular: true,
    icon: GraduationCap,
  },
  {
    id: "google-classroom",
    name: "Google Classroom",
    type: "lms",
    description:
      "Connect with Google Classroom for virtual classroom management",
    popular: true,
    icon: GraduationCap,
  },
  {
    id: "microsoft-teams",
    name: "Microsoft Teams",
    type: "communication",
    description: "Integration with Teams for notifications and collaboration",
    popular: false,
    icon: MessageSquare,
  },
  {
    id: "salesforce",
    name: "Salesforce Education",
    type: "crm",
    description: "Student relationship management and academic tracking",
    popular: false,
    icon: Database,
  },
];

const integrationCategories = [
  {
    type: "lms",
    name: "Learning Management Systems",
    description: "Educational platforms like Canvas, Blackboard, Moodle",
    icon: GraduationCap,
    color: "text-blue-600",
  },
  {
    type: "sis",
    name: "Student Information Systems",
    description: "Academic and student data management",
    icon: Database,
    color: "text-green-600",
  },
  {
    type: "communication",
    name: "Communication Tools",
    description: "Messaging and collaboration platforms",
    icon: MessageSquare,
    color: "text-purple-600",
  },
];

export default function Integrations() {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [selectedIntegration, setSelectedIntegration] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Combine existing and available integrations for unified display
  const allIntegrations = [
    ...existingIntegrations.map((int) => ({ ...int, isExisting: true })),
    ...availableIntegrations
      .filter(
        (avail) =>
          !existingIntegrations.some((exist) => exist.name === avail.name)
      )
      .map((int) => ({ ...int, isExisting: false, isActive: false })),
  ];

  const filteredIntegrations = allIntegrations.filter((integration) => {
    const matchesSearch =
      !searchTerm ||
      integration.name.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory =
      categoryFilter === "all" || integration.type === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const handleConfigureIntegration = (integration) => {
    setSelectedIntegration(integration);
    setIsModalOpen(true);
  };

  // const handleToggleIntegration = (integrationId) => {
  //   // Simulate toggle
  //   console.log("Toggling integration:", integrationId);
  // };

  const handleConnectIntegration = (integration) => {
    // Simulate connection
    console.log("Connecting integration:", integration.name);
  };

  // Calculate stats for categories
  const categoryStats = integrationCategories.map((category) => {
    const active = existingIntegrations.filter(
      (int) => int.type === category.type && int.isActive
    ).length;
    const total = existingIntegrations.filter(
      (int) => int.type === category.type
    ).length;
    return { ...category, active, total: Math.max(total, active) };
  });

  return (
    <div className="integrations-root">
      {/* Page Header */}
      <div className="integrations-header">
        <div>
          <h1 className="integrations-title">Integrations</h1>
          <p className="integrations-subtitle">
            Connect Owly with your existing systems and platforms
          </p>
        </div>
      </div>

      {/* Integration Categories */}
      <div className="integrations-categories">
        {categoryStats.map((category) => {
          const Icon = category.icon;
          return (
            <div key={category.type} className="integrations-category-card">
              <div className="flex items-center justify-between mb-4">
                <span className="integrations-category-title">
                  {category.name}
                </span>
                <Icon className={`h-8 w-8 ${category.color}`} />
              </div>
              <p className="integrations-category-description">
                {category.description}
              </p>
              <div className="integrations-category-stats">
                <div className="flex justify-between">
                  <span>Active:</span>
                  <span className="integrations-category-active">
                    {category.active}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Total:</span>
                  <span>{category.total}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* All Integrations in One Frame */}
      <div className="integrations-integration-list-card">
        <div className="integrations-integration-list-header">
          <div>
            <h3 className="integrations-title integrations-integration-list-title">
              All Integrations
            </h3>
            <p className="integrations-subtitle">
              Manage all your platform connections
            </p>
          </div>
          <div className="integrations-searchbar">
            <div className="integrations-searchbar-input-wrapper">
              <Search className="integrations-searchbar-icon" size={16} />
              <input
                placeholder="Search integrations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="integrations-searchbar-input"
              />
            </div>
            <Combobox
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={[
                { value: "all", label: "All Categories" },
                { value: "lms", label: "LMS" },
                { value: "sis", label: "SIS" },
                { value: "crm", label: "CRM" },
                { value: "communication", label: "Communication" },
              ]}
              buttonClass="integrations-filter"
            />
          </div>
        </div>
        <div className="integrations-list">
          {filteredIntegrations.map((integration) => {
            const Icon =
              integration.type === "lms"
                ? GraduationCap
                : integration.type === "communication"
                ? MessageSquare
                : Database;
            return (
              <div
                key={integration.id}
                className="integrations-integration-card"
              >
                <div className="integrations-integration-card-content">
                  <div className="integrations-integration-header">
                    <div className="integrations-integration-icon">
                      <Icon className="integrations-integration-icon-svg" />
                    </div>
                    <div>
                      <div className="integrations-integration-title">
                        {integration.name}
                      </div>
                      <div className="integrations-integration-type">
                        {integration.type}
                      </div>
                    </div>
                    <span
                      className={`integrations-integration-status ${
                        integration.isExisting
                          ? integration.isActive
                            ? "active"
                            : "inactive"
                          : "available"
                      }`}
                    >
                      {integration.isExisting
                        ? integration.isActive
                          ? "Active"
                          : "Inactive"
                        : "Available"}
                    </span>
                  </div>
                  <div className="integrations-integration-desc">
                    {integration.isExisting
                      ? integration.isActive
                        ? `Connected • Last sync: ${
                            integration.lastSync
                              ? new Date(
                                  integration.lastSync
                                ).toLocaleDateString()
                              : "Never"
                          }`
                        : `${integration.name} is ready to configure and activate.`
                      : integration.description}
                  </div>
                  <div className="integrations-integration-actions">
                    {integration.isExisting ? (
                      <button
                        onClick={() => handleConfigureIntegration(integration)}
                        className="integrations-integration-action-btn"
                      >
                        Configurar
                      </button>
                    ) : (
                      <button
                        onClick={() => handleConnectIntegration(integration)}
                        className="integrations-integration-action-btn integrations-integration-action-btn-primary"
                      >
                        Connect
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {/* Empty State */}
          {filteredIntegrations.length === 0 && (
            <div className="integrations-empty-state">
              <Database size={48} className="integrations-empty-state-icon" />
              <div className="integrations-empty-state-title">
                No integrations found
              </div>
              <div className="integrations-empty-state-desc">
                {searchTerm || categoryFilter !== "all"
                  ? "Try adjusting your search or filter criteria."
                  : "No integrations available."}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Configuration Modal Placeholder */}
      {isModalOpen && (
        <div className="integrations-modal-overlay">
          <div className="integrations-modal">
            <div className="integrations-modal-title">
              Configure {selectedIntegration?.name}
            </div>
            <div className="integrations-modal-desc">
              Here you would add the specific configuration fields for{" "}
              {selectedIntegration?.name}.
            </div>
            <div className="integrations-modal-actions">
              <button
                onClick={() => setIsModalOpen(false)}
                className="integrations-modal-btn"
              >
                Cancel
              </button>
              <button
                onClick={() => setIsModalOpen(false)}
                className="integrations-modal-btn integrations-modal-btn-primary"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
