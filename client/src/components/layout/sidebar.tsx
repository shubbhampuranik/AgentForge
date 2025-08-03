import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Home, 
  Bot, 
  MessageSquare, 
  Store, 
  Ungroup, 
  Coins, 
  BarChart3, 
  Settings, 
  Users, 
  Shield, 
  DollarSign,
  MoreHorizontal,
  Building2
} from "lucide-react";
import { cn } from "@/lib/utils";

const mainNavItems = [
  { href: "/", icon: Home, label: "Dashboard" },
  { href: "/workspaces", icon: Building2, label: "Workspaces" },
  { href: "/agents", icon: Bot, label: "AI Agents" },
  { href: "/assistants", icon: MessageSquare, label: "Assistants" },
  { href: "/marketplace", icon: Store, label: "Marketplace" },
  { href: "/templates", icon: Ungroup, label: "Templates" },
];

const accountNavItems = [
  { href: "/tokens", icon: Coins, label: "Tokens & Billing" },
  { href: "/analytics", icon: BarChart3, label: "Analytics" },
  { href: "/settings", icon: Settings, label: "Settings" },
];

const adminNavItems = [
  { href: "/admin/users", icon: Users, label: "User Management" },
  { href: "/admin/content", icon: Shield, label: "Content Moderation" },
  { href: "/admin/revenue", icon: DollarSign, label: "Revenue Dashboard" },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { user } = useAuth();

  const isActive = (href: string) => {
    if (href === "/") {
      return location === "/";
    }
    return location.startsWith(href);
  };

  return (
    <div className="w-64 bg-white border-r border-gray-200 fixed h-full overflow-y-auto">
      {/* Logo */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold text-gray-900">AgentFlow</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="p-4 space-y-2">
        <div className="mb-6">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">Main</div>
          <ul className="space-y-1">
            {mainNavItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>
                  <span className={cn("nav-item", isActive(item.href) && "active")}>
                    <item.icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="mb-6">
          <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">Account</div>
          <ul className="space-y-1">
            {accountNavItems.map((item) => (
              <li key={item.href}>
                <Link href={item.href}>
                  <span className={cn("nav-item", isActive(item.href) && "active")}>
                    <item.icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {user?.role === "admin" && (
          <div className="mb-6">
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">Admin</div>
            <ul className="space-y-1">
              {adminNavItems.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>
                    <span className={cn("nav-item", isActive(item.href) && "active")}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </nav>

      {/* User Info */}
      <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 bg-white">
        <div className="flex items-center space-x-3">
          <Avatar className="w-8 h-8">
            <AvatarImage src={user?.profileImageUrl || ""} alt="User avatar" />
            <AvatarFallback>
              {user?.firstName?.[0] || user?.email?.[0] || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-gray-900 truncate">
              {user?.firstName && user?.lastName 
                ? `${user.firstName} ${user.lastName}` 
                : user?.email?.split("@")[0] || "User"}
            </div>
            <div className="text-xs text-gray-500 capitalize">{user?.plan || "Free"} Plan</div>
          </div>
          <Button variant="ghost" size="sm" onClick={() => window.location.href = "/api/logout"}>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
