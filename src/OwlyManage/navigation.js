import {
  LayoutDashboard,
  Users,
  BarChart3,
  Plug,
  MessageSquare,
  User as UserIcon,
  Shield,
  Star,
  LogOut
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "User Management", href: "users", icon: Users },
  { name: "User Levels", href: "user-levels", icon: Star },
  { name: "Access Tools Permissions", href: "access-tools-permissions", icon: Shield },
  { name: "Usage", href: "usage", icon: BarChart3 },
  { name: "Integrations", href: "integrations", icon: Plug },
  { name: "My Profile", href: "profile", icon: UserIcon },
  { name: "Chat with Owly", href: "chat", icon: MessageSquare },
  { name: "Logout", type: "logout", icon: LogOut },
];

export default navigation;
