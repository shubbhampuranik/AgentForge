import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Bot, MessageSquare, Coins, TrendingUp } from "lucide-react";

export default function StatsGrid() {
  const { isAuthenticated } = useAuth();

  const { data: agents, isLoading: agentsLoading } = useQuery({
    queryKey: ['/api/agents'],
    enabled: isAuthenticated,
  });

  const { data: assistants, isLoading: assistantsLoading } = useQuery({
    queryKey: ['/api/assistants'],
    enabled: isAuthenticated,
  });

  const { data: user, isLoading: userLoading } = useQuery({
    queryKey: ['/api/auth/user'],
    enabled: isAuthenticated,
  });

  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['/api/analytics'],
    enabled: isAuthenticated,
  });

  const isLoading = agentsLoading || assistantsLoading || userLoading || analyticsLoading;

  const stats = [
    {
      title: "Active Agents",
      value: agents?.filter((a: any) => a.status === 'published')?.length || 0,
      icon: Bot,
      iconColor: "text-blue-600",
      bgColor: "bg-blue-100",
      change: "+2.5%",
      changeColor: "text-green-600",
    },
    {
      title: "Assistants",
      value: assistants?.filter((a: any) => a.status === 'published')?.length || 0,
      icon: MessageSquare,
      iconColor: "text-purple-600",
      bgColor: "bg-purple-100",
      change: "+1.2%",
      changeColor: "text-green-600",
    },
    {
      title: "Token Balance",
      value: user?.tokenBalance || 0,
      icon: Coins,
      iconColor: "text-yellow-600",
      bgColor: "bg-yellow-100",
      change: `₹${Math.round((user?.tokenBalance || 0) * 1.5)} value`,
      changeColor: "text-gray-600",
    },
    {
      title: "Revenue",
      value: "₹12,340",
      icon: TrendingUp,
      iconColor: "text-green-600",
      bgColor: "bg-green-100",
      change: "+15.3%",
      changeColor: "text-green-600",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {stats.map((stat, index) => (
        <Card key={stat.title} className="stat-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                {isLoading ? (
                  <Skeleton className="h-8 w-16 mt-2" />
                ) : (
                  <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                )}
              </div>
              <div className={`w-12 h-12 ${stat.bgColor} rounded-lg flex items-center justify-center`}>
                <stat.icon className={`h-6 w-6 ${stat.iconColor}`} />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className={`font-medium ${stat.changeColor}`}>{stat.change}</span>
              {stat.changeColor === "text-green-600" && (
                <span className="text-gray-600 ml-2">from last month</span>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
