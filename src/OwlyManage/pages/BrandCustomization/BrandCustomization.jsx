import React, { useState } from "react";
import "./BrandCustomization.css";
import { Palette, Upload, Save, RotateCcw, Eye } from "lucide-react";

const colorPresets = [
  { name: "Violet (Actual)", primary: "#8B5CF6", secondary: "#F3F4F6" },
  { name: "Blue Corporate", primary: "#3B82F6", secondary: "#EFF6FF" },
  { name: "Educative Green", primary: "#10B981", secondary: "#ECFDF5" },
  { name: "Vibrant Orange", primary: "#F59E0B", secondary: "#FFFBEB" },
  { name: "Modern Pink", primary: "#EC4899", secondary: "#FDF2F8" },
];

const avatarStyles = [
  { id: "friendly", name: "Friendly", description: "Warm and welcoming" },
  {
    id: "professional",
    name: "Professional",
    description: "Formal and academic",
  },
  { id: "playful", name: "Playful", description: "Colorful and dynamic" },
  { id: "minimalist", name: "Minimalist", description: "Clean and simple" },
];

export default function BrandCustomization() {
  const [settings, setSettings] = useState({
    primaryColor: "#8B5CF6",
    secondaryColor: "#F3F4F6",
    organizationName: "Universidad Ejemplo",
    logoUrl: "",
    welcomeMessage:
      "Hello! I am Owly, your AI educational assistant. How can I help you today?",
    avatarStyle: "friendly",
    showBranding: true,
    customDomain: "",
    chatBubbleColor: "#8B5CF6",
    fontFamily: "Inter",
  });

  const [previewMode, setPreviewMode] = useState(false);

  const handleSettingChange = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const applyColorPreset = (preset) => {
    setSettings((prev) => ({
      ...prev,
      primaryColor: preset.primary,
      secondaryColor: preset.secondary,
      chatBubbleColor: preset.primary,
    }));
  };

  const handleSave = () => {
    // Simular guardado
    alert("Configuración guardada exitosamente");
  };

  const handleReset = () => {
    setSettings({
      primaryColor: "#8B5CF6",
      secondaryColor: "#F3F4F6",
      organizationName: "Universidad Ejemplo",
      logoUrl: "",
      welcomeMessage:
        "Hello! I am Owly, your AI educational assistant. How can I help you today?",
      avatarStyle: "friendly",
      showBranding: true,
      customDomain: "",
      chatBubbleColor: "#8B5CF6",
      fontFamily: "Inter",
    });
  };

  return (
    <div className="brand-customization-root space-y-6">
      {/* Page Header */}
      <div className="brand-customization-header">
        <div>
          <h1 className="brand-customization-title">Brand Customization</h1>
          <p className="brand-customization-subtitle">
            Configure the appearance and personality of Owly
          </p>
        </div>
        <div className="brand-customization-actions">
          <button
            onClick={() => setPreviewMode(!previewMode)}
            className="brand-customization-btn"
          >
            <Eye size={16} />
            <span>{previewMode ? "Exit Preview" : "Preview"}</span>
          </button>
          <button onClick={handleReset} className="brand-customization-btn">
            <RotateCcw size={16} />
            <span>Reset</span>
          </button>
          <button
            onClick={handleSave}
            className="brand-customization-btn brand-customization-btn-primary"
          >
            <Save size={16} />
            <span>Save Changes</span>
          </button>
        </div>
      </div>

      <div className="brand-customization-main grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Configuration Panel */}
        <div className="brand-customization-panel space-y-6">
          {/* Brand Colors */}
          <div className="brand-customization-card">
            <div className="brand-customization-card-title">
              <Palette style={{ marginRight: 8 }} size={20} />
              Brand Colors
            </div>
            <div className="brand-customization-card-content space-y-4">
              {/* Color Presets */}
              <div>
                <label className="text-sm font-medium text-gray-900 mb-2 block">
                  Color Presets
                </label>
                <div className="brand-customization-color-presets grid grid-cols-1 gap-2">
                  {colorPresets.map((preset) => (
                    <button
                      key={preset.name}
                      onClick={() => applyColorPreset(preset)}
                      className="brand-customization-color-preset"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <span className="text-sm font-medium">{preset.name}</span>
                      <div className="flex space-x-2">
                        <div
                          className="brand-customization-color-swatch"
                          style={{ backgroundColor: preset.primary }}
                        ></div>
                        <div
                          className="brand-customization-color-swatch"
                          style={{ backgroundColor: preset.secondary }}
                        ></div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Colors */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-900 mb-2 block">
                    Primary Color
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="color"
                      value={settings.primaryColor}
                      onChange={(e) =>
                        handleSettingChange("primaryColor", e.target.value)
                      }
                      className="brand-customization-color-input"
                    />
                    <input
                      type="text"
                      value={settings.primaryColor}
                      onChange={(e) =>
                        handleSettingChange("primaryColor", e.target.value)
                      }
                      className="brand-customization-input flex-1"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-900 mb-2 block">
                    Secondary Color
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="color"
                      value={settings.secondaryColor}
                      onChange={(e) =>
                        handleSettingChange("secondaryColor", e.target.value)
                      }
                      className="brand-customization-color-input"
                    />
                    <input
                      type="text"
                      value={settings.secondaryColor}
                      onChange={(e) =>
                        handleSettingChange("secondaryColor", e.target.value)
                      }
                      className="brand-customization-input flex-1"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Organization Branding */}
          <div className="brand-customization-card">
            <div className="brand-customization-card-title">
              Organization Branding
            </div>
            <div className="brand-customization-card-content space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-900 mb-2 block">
                  Organization Name
                </label>
                <input
                  type="text"
                  value={settings.organizationName}
                  onChange={(e) =>
                    handleSettingChange("organizationName", e.target.value)
                  }
                  className="brand-customization-input"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-900 mb-2 block">
                  Organization Logo
                </label>
                <div className="flex space-x-4">
                  <input
                    type="text"
                    value={settings.logoUrl}
                    onChange={(e) =>
                      handleSettingChange("logoUrl", e.target.value)
                    }
                    className="brand-customization-input flex-1"
                    placeholder="URL del logo"
                  />
                  <button className="brand-customization-btn">
                    <Upload size={16} />
                  </button>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-900 mb-2 block">
                  Custom Domain
                </label>
                <input
                  type="text"
                  value={settings.customDomain}
                  onChange={(e) =>
                    handleSettingChange("customDomain", e.target.value)
                  }
                  className="brand-customization-input"
                  placeholder="chat.universidad.edu"
                />
              </div>
            </div>
          </div>

          {/* Chat Customization */}
          <div className="brand-customization-card">
            <div className="brand-customization-card-title">
              Chat Customization
            </div>
            <div className="brand-customization-card-content space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-900 mb-2 block">
                  Welcome Message
                </label>
                <textarea
                  value={settings.welcomeMessage}
                  onChange={(e) =>
                    handleSettingChange("welcomeMessage", e.target.value)
                  }
                  className="brand-customization-input"
                  rows={3}
                  placeholder="Personaliza el mensaje que verán los usuarios al iniciar una conversación"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-900 mb-2 block">
                  Avatar Style
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {avatarStyles.map((style) => (
                    <button
                      key={style.id}
                      onClick={() =>
                        handleSettingChange("avatarStyle", style.id)
                      }
                      className={`p-3 border rounded-lg text-left transition-colors ${
                        settings.avatarStyle === style.id
                          ? "border-purple-500 bg-purple-50"
                          : "border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <p className="font-medium text-sm">{style.name}</p>
                      <p className="text-xs text-gray-600">
                        {style.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={settings.showBranding}
                    onChange={(e) =>
                      handleSettingChange("showBranding", e.target.checked)
                    }
                    className="rounded"
                  />
                  <span className="text-sm font-medium text-gray-900">
                    Show "Powered by Owly" branding
                  </span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Preview Panel */}
        <div className="brand-customization-card">
          <div className="brand-customization-card-title">Preview</div>
          <div className="brand-customization-card-content">
            <div
              className="border-2 border-dashed border-gray-300 rounded-lg p-6"
              style={{
                backgroundColor: settings.secondaryColor,
                borderColor: settings.primaryColor + "40",
              }}
            >
              {/* Chat Interface Preview */}
              <div className="space-y-4">
                {/* Header */}
                <div
                  className="flex items-center justify-between p-4 rounded-lg"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  <div className="flex items-center space-x-3">
                    {settings.logoUrl && (
                      <img
                        src={settings.logoUrl}
                        alt="Logo"
                        className="w-8 h-8 rounded"
                        onError={(e) => (e.target.style.display = "none")}
                      />
                    )}
                    <div>
                      <h4 className="text-white font-medium">Chat con Owly</h4>
                      <p className="text-white text-xs opacity-90">
                        {settings.organizationName}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Welcome Message */}
                <div className="flex space-x-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    O
                  </div>
                  <div
                    className="max-w-xs p-3 rounded-lg text-sm"
                    style={{ backgroundColor: "white", color: "#374151" }}
                  >
                    {settings.welcomeMessage}
                  </div>
                </div>

                {/* Sample User Message */}
                <div className="flex justify-end">
                  <div
                    className="max-w-xs p-3 rounded-lg text-sm text-white"
                    style={{ backgroundColor: settings.chatBubbleColor }}
                  >
                    Can you help me with my math homework?
                  </div>
                </div>

                {/* Sample Assistant Response */}
                <div className="flex space-x-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    O
                  </div>
                  <div
                    className="max-w-xs p-3 rounded-lg text-sm"
                    style={{ backgroundColor: "white", color: "#374151" }}
                  >
                    Of course! I would be happy to help you with math. What
                    specific topic do you need to review?
                  </div>
                </div>

                {/* Branding */}
                {settings.showBranding && (
                  <div className="text-center">
                    <p className="text-xs text-gray-500">Powered by Owly</p>
                  </div>
                )}
              </div>
            </div>

            {/* Style Guide */}
            <div className="mt-6 space-y-4">
              <h4 className="font-medium text-gray-900">Guía de Estilo</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium text-gray-700">Color Primario</p>
                  <div className="flex items-center space-x-2 mt-1">
                    <div
                      className="w-4 h-4 rounded border"
                      style={{ backgroundColor: settings.primaryColor }}
                    ></div>
                    <span className="text-gray-600">
                      {settings.primaryColor}
                    </span>
                  </div>
                </div>
                <div>
                  <p className="font-medium text-gray-700">Color Secundario</p>
                  <div className="flex items-center space-x-2 mt-1">
                    <div
                      className="w-4 h-4 rounded border"
                      style={{ backgroundColor: settings.secondaryColor }}
                    ></div>
                    <span className="text-gray-600">
                      {settings.secondaryColor}
                    </span>
                  </div>
                </div>
                <div>
                  <p className="font-medium text-gray-700">Estilo Avatar</p>
                  <span className="text-gray-600">
                    {
                      avatarStyles.find((s) => s.id === settings.avatarStyle)
                        ?.name
                    }
                  </span>
                </div>
                <div>
                  <p className="font-medium text-gray-700">Organización</p>
                  <span className="text-gray-600">
                    {settings.organizationName}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
