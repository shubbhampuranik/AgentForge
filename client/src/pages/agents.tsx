import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/top-bar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Plus, Bot, MoreVertical, Edit, Trash2, Share, Settings, Store, Wand2, Eye } from "lucide-react";
import type { Agent } from "@shared/schema";
import PublishDialog from "@/components/marketplace/publish-dialog";
import CopilotDialog from "@/components/copilot/copilot-dialog";

export default function Agents() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [selectedWorkspace, setSelectedWorkspace] = useState<string | undefined>();

  const { data: agents, isLoading, error } = useQuery({
    queryKey: ['/api/agents', selectedWorkspace],
    enabled: isAuthenticated,
  });

  const deleteMutation = useMutation({
    mutationFn: async (agentId: string) => {
      await apiRequest("DELETE", `/api/agents/${agentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/agents'] });
      toast({
        title: "Success",
        description: "Agent deleted successfully",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to delete agent",
        variant: "destructive",
      });
    },
  });

  const publishMutation = useMutation({
    mutationFn: async ({ agentId, status }: { agentId: string; status: string }) => {
      await apiRequest("PUT", `/api/agents/${agentId}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/agents'] });
      toast({
        title: "Success",
        description: "Agent status updated successfully",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to update agent status",
        variant: "destructive",
      });
    },
  });

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'published': return 'bg-green-100 text-green-800';
      case 'private': return 'bg-blue-100 text-blue-800';
      case 'draft': return 'bg-gray-100 text-gray-800';
      case 'archived': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 ml-64">
        <TopBar 
          title="AI Agents"
          subtitle="Create and manage your intelligent AI agents"
          action={
            <div className="flex gap-3">
              <CopilotDialog 
                defaultType="agent"
                trigger={
                  <Button variant="outline">
                    <Wand2 className="h-4 w-4 mr-2" />
                    AI Co-pilot
                  </Button>
                }
                onSuggestionAccept={(agent) => {
                  queryClient.invalidateQueries({ queryKey: ['/api/agents'] });
                  toast({
                    title: "Agent Created",
                    description: `${agent.name} has been created successfully`,
                  });
                }}
              />
              <Link href="/agents/builder">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Agent
                </Button>
              </Link>
            </div>
          }
        />
        
        <main className="p-6">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-gray-500">Failed to load agents</p>
            </div>
          ) : !agents || agents.length === 0 ? (
            <div className="text-center py-12">
              <Bot className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No agents yet</h3>
              <p className="text-gray-500 mb-6">Create your first AI agent to get started</p>
              <div className="flex gap-3 justify-center">
                <CopilotDialog 
                  defaultType="agent"
                  trigger={
                    <Button variant="outline">
                      <Wand2 className="h-4 w-4 mr-2" />
                      Generate with AI
                    </Button>
                  }
                  onSuggestionAccept={(agent) => {
                    queryClient.invalidateQueries({ queryKey: ['/api/agents'] });
                    toast({
                      title: "Agent Created",  
                      description: `${agent.name} has been created successfully`,
                    });
                  }}
                />
                <Link href="/agents/builder">
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Agent
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(agents as Agent[]).map((agent) => (
                <Card key={agent.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{agent.name}</CardTitle>
                        <CardDescription className="mt-1">
                          {agent.description || "No description provided"}
                        </CardDescription>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/agents/${agent.id}`}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Flow
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/agents/builder/${agent.id}`}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit Config
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => publishMutation.mutate({ 
                              agentId: agent.id, 
                              status: agent.status === 'published' ? 'private' : 'published' 
                            })}
                          >
                            <Share className="h-4 w-4 mr-2" />
                            {agent.status === 'published' ? 'Make Private' : 'Publish'}
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <PublishDialog 
                              itemId={agent.id}
                              itemType="agent"
                              itemName={agent.name}
                              trigger={
                                <span className="flex items-center w-full">
                                  <Store className="h-4 w-4 mr-2" />
                                  Sell on Marketplace
                                </span>
                              }
                            />
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Settings className="h-4 w-4 mr-2" />
                            Deploy
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => deleteMutation.mutate(agent.id)}
                            className="text-red-600"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between mb-4">
                      <Badge className={getStatusColor(agent.status)} variant="secondary">
                        {agent.status}
                      </Badge>
                      <span className="text-sm text-gray-500">v{agent.version}</span>
                    </div>
                    
                    {agent.tags && agent.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-4">
                        {agent.tags.slice(0, 3).map((tag, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                        {agent.tags.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{agent.tags.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}
                    
                    <div className="text-sm text-gray-500">
                      Created {new Date(agent.createdAt!).toLocaleDateString()}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
