import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Bot, DollarSign, MessageSquare, Clock } from "lucide-react";

export default function RecentActivity() {
  const { isAuthenticated } = useAuth();

  const { data: agents, isLoading: agentsLoading } = useQuery({
    queryKey: ['/api/agents'],
    enabled: isAuthenticated,
  });

  const { data: assistants, isLoading: assistantsLoading } = useQuery({
    queryKey: ['/api/assistants'],
    enabled: isAuthenticated,
  });

  const isLoading = agentsLoading || assistantsLoading;

  // Create activity items from recent agents and assistants
  const activities = [];
  
  if (agents?.length > 0) {
    const recentAgent = agents[0];
    activities.push({
      id: 1,
      type: "agent",
      title: `${recentAgent.name} was ${recentAgent.status === 'published' ? 'deployed' : 'updated'}`,
      time: new Date(recentAgent.updatedAt).toLocaleString(),
      icon: Bot,
      iconColor: "text-blue-600",
      bgColor: "bg-blue-100",
    });
  }

  if (assistants?.length > 0) {
    const recentAssistant = assistants[0];
    activities.push({
      id: 2,
      type: "assistant",
      title: `${recentAssistant.name} assistant updated`,
      time: new Date(recentAssistant.updatedAt).toLocaleString(),
      icon: MessageSquare,
      iconColor: "text-purple-600",
      bgColor: "bg-purple-100",
    });
  }

  // Add some default activities if no recent data
  if (activities.length === 0) {
    activities.push(
      {
        id: 3,
        type: "earning",
        title: "Welcome to AgentFlow!",
        time: "Just now",
        icon: DollarSign,
        iconColor: "text-green-600",
        bgColor: "bg-green-100",
      }
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {isLoading ? (
            [...Array(3)].map((_, i) => (
              <div key={i} className="flex items-start space-x-3">
                <Skeleton className="w-8 h-8 rounded-full" />
                <div className="flex-1 min-w-0">
                  <Skeleton className="h-4 w-3/4 mb-1" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))
          ) : activities.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="h-12 w-12 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-500">No recent activity</p>
            </div>
          ) : (
            activities.map((activity) => (
              <div key={activity.id} className="flex items-start space-x-3">
                <div className={`w-8 h-8 ${activity.bgColor} rounded-full flex items-center justify-center flex-shrink-0`}>
                  <activity.icon className={`${activity.iconColor} text-xs h-4 w-4`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900">{activity.title}</p>
                  <p className="text-xs text-gray-500">{activity.time}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
