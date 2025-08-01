import React, { useState, useContext } from "react";
import { UserContext } from "../UserContext";
import { Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard/Dashboard";
import UserManagement from "./pages/UserManagement/UserManagement";
import Usage from "./pages/Usage/Usage";
import Integrations from "./pages/Integrations/Integrations";
import Chat from "./pages/Chat/Chat";
import Sidebar from "./components/Sidebar/Sidebar";
import Header from "./components/Header/Header";
import {
  LayoutDashboard,
  Users,
  BarChart3,
  Plug,
  MessageSquare,
} from "lucide-react";
import "./index.css";
import "./OwlyManage.css";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "User Management", href: "/users", icon: Users },
  { name: "Usage", href: "/usage", icon: BarChart3 },
  { name: "Integrations", href: "/integrations", icon: Plug },
  { name: "Chat with Owly", href: "/chat", icon: MessageSquare },
];

function OwlyManage() {
  const user = useContext(UserContext);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="owly-manage-root">
      <div className="flex h-screen">
        {/* Sidebar (solo visible en desktop) */}
        <div className="hidden lg:block">
          <Sidebar isOpen={true} onClose={() => {}} user={user} />
        </div>
        {/* Sidebar tipo drawer en mobile */}
        <div className="lg:hidden">
          <Sidebar
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            user={user}
          />
        </div>

        {/* Main content */}
        <div className="owly-manage-main">
          <Header
            onMenuClick={() => setSidebarOpen(!sidebarOpen)}
            navigation={navigation}
            sidebarOpen={sidebarOpen}
          />

          <main className="flex-1 overflow-auto">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/users" element={<UserManagement />} />
              <Route path="/usage" element={<Usage />} />
              <Route path="/integrations" element={<Integrations />} />
              <Route path="/chat" element={<Chat />} />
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
