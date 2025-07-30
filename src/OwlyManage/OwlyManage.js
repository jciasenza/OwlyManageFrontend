import React, { useState } from "react";
import { Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard/Dashboard";
import UserManagement from "./pages/UserManagement/UserManagement";
import Usage from "./pages/Usage/Usage";
import BrandCustomization from "./pages/BrandCustomization/BrandCustomization";
import Integrations from "./pages/Integrations/Integrations";
import Chat from "./pages/Chat/Chat";
import Sidebar from "./components/Sidebar/Sidebar";
import Header from "./components/Header/Header";
import { LayoutDashboard, Users, BarChart3, Palette, Plug, MessageSquare } from "lucide-react";
import "./index.css";
import "./OwlyManage.css";

const navigation = [
  { name: "Dashboard", href: "dashboard", icon: LayoutDashboard },
  { name: "User Management", href: "users", icon: Users },
  { name: "Usage", href: "usage", icon: BarChart3 },
  { name: "Brand Customization", href: "brand", icon: Palette },
  { name: "Integrations", href: "integrations", icon: Plug },
  { name: "Chat", href: "chat", icon: MessageSquare },
  { name: "Chat with Owly", href: "/" },
];

function OwlyManage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Leer usuario y mensajes de chat desde localStorage
  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("authenticated_user"));
    } catch {
      return null;
    }
  });
//   const [chatMessages, setChatMessages] = useState(() => {
//     try {
//       return JSON.parse(localStorage.getItem("owly_chat_messages")) || [];
//     } catch {
//       return [];
//     }
//   });

  return (
    <div className="owly-manage-root">
      <div className="flex h-screen">
        {/* Sidebar (solo visible en desktop) */}
        <div className="hidden lg:block">
          <Sidebar isOpen={true} onClose={() => {}} user={user} />
        </div>
        {/* Sidebar tipo drawer en mobile */}
        <div className="lg:hidden">
          <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} user={user} />
        </div>

        {/* Main content */}
        <div className="owly-manage-main">
          <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} user={user} navigation={navigation} sidebarOpen={sidebarOpen} />

          <main className="flex-1 overflow-auto">
            <Routes>
              <Route path="dashboard" element={<Dashboard user={user} />} />
              <Route path="users" element={<UserManagement user={user} />} />
              <Route path="usage" element={<Usage user={user} />} />
              <Route path="brand" element={<BrandCustomization user={user} />} />
              <Route path="integrations" element={<Integrations user={user} />} />
              <Route path="chat" element={<Chat user={user} />} />
              <Route
                path="*"
                element={
                  <div className="text-center py-8">
                    <h2 className="text-2xl font-semibold text-gray-900">
                      Page not found
                    </h2>
                    <p className="text-gray-600">
                      The page you are looking for does not exist.
                    </p>
                  </div>
                }
              />
            </Routes>
          </main>
        </div>
      </div>
    </div>
  );
}

export default OwlyManage;
