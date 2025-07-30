import React, { useState, useEffect } from "react";
import { X, User, Shield, GraduationCap, BookOpen, Users } from "lucide-react";
import "./UserModal.css";
import Combobox from "../Combobox/Combobox";

const roleOptions = [
  { value: "admin", label: "Administrator", icon: Shield },
  { value: "course_creator", label: "Course Creator", icon: BookOpen },
  { value: "teacher", label: "Teacher", icon: GraduationCap },
  { value: "teacher_assistant", label: "Teaching Assistant", icon: Users },
  { value: "student", label: "Student", icon: User },
];

const departmentOptions = [
  { value: "Engineering", label: "Engineering" },
  { value: "Mathematics", label: "Mathematics" },
  { value: "Social Sciences", label: "Social Sciences" },
  { value: "Law", label: "Law" },
  { value: "Medicine", label: "Medicine" },
];

const waffleFlagOptions = [
  "Standard",
  "Advanced",
  "Beta",
  "Premium",
  "Early Access",
  "Pro Features",
];

export default function UserModal({ isOpen, onClose, user, onSave }) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "student",
    department: "",
    tokenLimit: 1000,
    status: "active",
    waffleFlags: ["Standard"],
  });

  const [selectedWaffleFlags, setSelectedWaffleFlags] = useState(["Standard"]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || "",
        email: user.email || "",
        role: user.role || "student",
        department: user.department || "",
        tokenLimit: user.tokenLimit || 1000,
        status: user.status || "active",
        waffleFlags: user.waffleFlags || ["Standard"],
      });
      setSelectedWaffleFlags(user.waffleFlags || ["Standard"]);
    } else {
      setFormData({
        name: "",
        email: "",
        role: "student",
        department: "",
        tokenLimit: 1000,
        status: "active",
        waffleFlags: ["Standard"],
      });
      setSelectedWaffleFlags(["Standard"]);
    }
  }, [user, isOpen]);

  const handleFormChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleWaffleFlagToggle = (flag) => {
    const newFlags = selectedWaffleFlags.includes(flag)
      ? selectedWaffleFlags.filter((f) => f !== flag)
      : [...selectedWaffleFlags, flag];

    // Ensure at least one flag is selected
    if (newFlags.length === 0) {
      return;
    }

    setSelectedWaffleFlags(newFlags);
    setFormData((prev) => ({ ...prev, waffleFlags: newFlags }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const dataToSave = {
        ...formData,
        waffleFlags: selectedWaffleFlags,
      };
      await onSave(dataToSave);
      onClose();
    } catch (error) {
      console.error("Error saving user:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedRole =
    roleOptions.find((r) => r.value === formData.role) || roleOptions[4];
  const RoleIcon = selectedRole.icon;

  if (!isOpen) return null;

  return (
    <div className="user-mgmt-modal-overlay">
      <div className="user-mgmt-modal">
        {/* Modal Header */}
        <div className="flex justify-between items-center mb-6 user-mgmt-modal-header">
          {user && (
            <div className="bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div
                  className="user-avatar"
                  style={{ backgroundColor: "hsl(262, 83%, 95%)" }}
                >
                  <span
                    className="font-semibold"
                    style={{ color: "var(--primary)" }}
                  >
                    {user.name?.charAt(0) || "U"}
                  </span>
                </div>
                <div>
                  <p
                    className="owly-user-management-name"
                    style={{ fontWeight: "bold", fontSize: "1rem" }}
                  >
                    {user.name}
                  </p>
                  <p
                    className="owly-user-management-email"
                    style={{ fontSize: "0.8rem", color: "rgb(28 28 28)" }}
                  >
                    {user.email}
                  </p>
                </div>
              </div>
            </div>
          )}
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: 28,
              color: "#888",
              zIndex: 200,
            }}
            disabled={isSubmitting}
          >
            <X size={24} />
          </button>
        </div>

        {/* Modal Content */}
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-6">
            {/* Name Field */}
            <div className="item-custom">
              <label className="label-custom">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleFormChange("name", e.target.value)}
                className="user-mgmt-filter-select"
                placeholder="e.g. John Smith"
                required
                disabled={isSubmitting}
              />
            </div>

            {/* Email Field */}
            <div className="item-custom">
              <label className="label-custom">Email Address</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleFormChange("email", e.target.value)}
                className="user-mgmt-filter-select"
                placeholder="user@university.edu"
                required
                disabled={isSubmitting}
              />
            </div>

            {/* Role Field */}
            <div className="item-custom">
              <label className="label-custom">Role</label>
              <Combobox
                value={formData.role}
                options={roleOptions}
                onChange={(val) => handleFormChange("role", val)}
                label="Rol"
              />
            </div>
            <div className="label-inline">
              <RoleIcon size={16} style={{ color: "var(--primary)" }} />
              <span>Rol seleccionado: {selectedRole.label}</span>
            </div>

            {/* Department Field */}
            <div className="item-custom">
              <label className="label-custom">Department</label>
              <Combobox
                value={formData.department}
                options={departmentOptions}
                onChange={(val) => handleFormChange("department", val)}
                label="Departamento"
              />
            </div>

            {/* Token Limit Field */}
            <div className="item-custom">
              <label className="label-custom">Token Limit (per month)</label>
              <input
                type="number"
                value={formData.tokenLimit}
                onChange={(e) =>
                  handleFormChange("tokenLimit", parseInt(e.target.value) || 0)
                }
                className="user-mgmt-filter-select"
                min="0"
                step="100"
                placeholder="e.g. 1000"
                disabled={isSubmitting}
              />
            </div>

            {/* Waffle Flags */}
            <div>
              <label className="label-custom">Feature Flags</label>
              <div className="space-y-2">
                {waffleFlagOptions.map((flag) => (
                  <label key={flag} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={selectedWaffleFlags.includes(flag)}
                      onChange={() => handleWaffleFlagToggle(flag)}
                      className="rounded"
                      disabled={isSubmitting}
                    />
                    <span
                      className={`badge ${
                        flag === "Advanced"
                          ? "badge-success"
                          : flag === "Beta"
                          ? "text-purple-800"
                          : flag === "Premium"
                          ? "text-blue-800"
                          : flag === "Standard"
                          ? "badge-secondary"
                          : "text-gray-800"
                      }`}
                      style={{
                        backgroundColor:
                          flag === "Advanced"
                            ? "hsl(142, 76%, 90%)"
                            : flag === "Beta"
                            ? "hsl(262, 83%, 95%)"
                            : flag === "Premium"
                            ? "hsl(221, 83%, 95%)"
                            : flag === "Standard"
                            ? "var(--secondary)"
                            : "hsl(0, 0%, 95%)",
                      }}
                    >
                      {flag}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Status Field */}
            <div className="item-custom">
              <label className="label-custom">Status</label>
              <Combobox
                value={formData.status}
                options={[
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                ]}
                onChange={(val) => handleFormChange("status", val)}
                label="Estado"
              />
            </div>
          </div>

          {/* Modal Footer */}
          <div className="actions-footer">
            <button
              type="button"
              onClick={onClose}
              className="button-cancel"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="button-save"
              disabled={isSubmitting || !formData.name || !formData.email}
            >
              <span>
                {isSubmitting
                  ? "Saving..."
                  : user
                  ? "Save Changes"
                  : "Create User"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
