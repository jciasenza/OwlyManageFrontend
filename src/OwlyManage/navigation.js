import {
  LayoutDashboard,
  Users,
  BarChart3,
  Plug,
  MessageSquare,
  User as UserIcon,
  LogOut
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "User Management", href: "/users", icon: Users },
  { name: "Usage", href: "/usage", icon: BarChart3 },
  { name: "Integrations", href: "/integrations", icon: Plug },
  { name: "Chat with Owly", href: "/chat", icon: MessageSquare },
  { name: "My Profile", href: "/profile", icon: UserIcon },
  { name: "Logout", type: "logout", icon: LogOut },
];

export default navigation;
