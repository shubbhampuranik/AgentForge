import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bot, MessageSquare, Ungroup, Store, Building2 } from "lucide-react";
import CreateWorkspaceDialog from "@/components/workspace/create-workspace-dialog";

const actions = [
  {
    title: "Create AI Agent",
    description: "Build intelligent agents with flows and tools",
    icon: Bot,
    iconColor: "text-blue-600",
    bgColor: "bg-blue-100",
    href: "/agents/builder",
  },
  {
    title: "Create Assistant",
    description: "Build conversational AI assistants",
    icon: MessageSquare,
    iconColor: "text-purple-600",
    bgColor: "bg-purple-100",
    href: "/assistants/builder",
  },
  {
    title: "Browse Templates",
    description: "Start from pre-built templates",
    icon: Ungroup,
    iconColor: "text-green-600",
    bgColor: "bg-green-100",
    href: "/templates",
  },
  {
    title: "Explore Marketplace",
    description: "Discover and purchase AI solutions",
    icon: Store,
    iconColor: "text-orange-600",
    bgColor: "bg-orange-100",
    href: "/marketplace",
  },
];

export default function QuickActions() {
  const [, setLocation] = useLocation();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Quick Actions
          <CreateWorkspaceDialog 
            trigger={
              <button className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1">
                <Building2 className="h-4 w-4" />
                New Workspace
              </button>
            }
          />
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {actions.map((action) => (
            <button
              key={action.title}
              className="quick-action-card"
              onClick={() => setLocation(action.href)}
            >
              <div className={`w-12 h-12 ${action.bgColor} rounded-lg flex items-center justify-center mb-4`}>
                <action.icon className={`${action.iconColor} text-xl h-6 w-6`} />
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">{action.title}</h4>
              <p className="text-sm text-gray-600">{action.description}</p>
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
