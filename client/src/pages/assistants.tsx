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
import { Plus, MessageSquare, MoreVertical, Edit, Trash2, Share, Settings, ExternalLink, Store, Wand2 } from "lucide-react";
import type { Assistant } from "@shared/schema";
import PublishDialog from "@/components/marketplace/publish-dialog";
import CopilotDialog from "@/components/copilot/copilot-dialog";

export default function Assistants() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  const [selectedWorkspace, setSelectedWorkspace] = useState<string | undefined>();

  const { data: assistants, isLoading, error } = useQuery({
    queryKey: ['/api/assistants', selectedWorkspace],
    enabled: isAuthenticated,
  });

  const deleteMutation = useMutation({
    mutationFn: async (assistantId: string) => {
      await apiRequest("DELETE", `/api/assistants/${assistantId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/assistants'] });
      toast({
        title: "Success",
        description: "Assistant deleted successfully",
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
        description: "Failed to delete assistant",
        variant: "destructive",
      });
    },
  });

  const publishMutation = useMutation({
    mutationFn: async ({ assistantId, status }: { assistantId: string; status: string }) => {
      await apiRequest("PUT", `/api/assistants/${assistantId}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/assistants'] });
      toast({
        title: "Success",
        description: "Assistant status updated successfully",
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
        description: "Failed to update assistant status",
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
          title="AI Assistants"
          subtitle="Create and manage your conversational AI assistants"
          action={
            <div className="flex gap-3">
              <CopilotDialog 
                defaultType="assistant"
                trigger={
                  <Button variant="outline">
                    <Wand2 className="h-4 w-4 mr-2" />
                    AI Co-pilot
                  </Button>
                }
                onSuggestionAccept={(assistant) => {
                  queryClient.invalidateQueries({ queryKey: ['/api/assistants'] });
                  toast({
                    title: "Assistant Created",
                    description: `${assistant.name} has been created successfully`,
                  });
                }}
              />
              <Link href="/assistants/builder">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Assistant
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
              <p className="text-gray-500">Failed to load assistants</p>
            </div>
          ) : !assistants || assistants.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No assistants yet</h3>
              <p className="text-gray-500 mb-6">Create your first AI assistant to get started</p>
              <div className="flex gap-3 justify-center">
                <CopilotDialog 
                  defaultType="assistant"
                  trigger={
                    <Button variant="outline">
                      <Wand2 className="h-4 w-4 mr-2" />
                      Generate with AI
                    </Button>
                  }
                  onSuggestionAccept={(assistant) => {
                    queryClient.invalidateQueries({ queryKey: ['/api/assistants'] });
                    toast({
                      title: "Assistant Created",  
                      description: `${assistant.name} has been created successfully`,
                    });
                  }}
                />
                <Link href="/assistants/builder">
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Your First Assistant
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(assistants as Assistant[]).map((assistant) => (
                <Card key={assistant.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{assistant.name}</CardTitle>
                        <CardDescription className="mt-1">
                          {assistant.description || "No description provided"}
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
                            <Link href={`/assistants/builder/${assistant.id}`}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </Link>
                          </DropdownMenuItem>
                          {assistant.publicUrl && (
                            <DropdownMenuItem asChild>
                              <a href={assistant.publicUrl} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-4 w-4 mr-2" />
                                Open Public URL
                              </a>
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem 
                            onClick={() => publishMutation.mutate({ 
                              assistantId: assistant.id, 
                              status: assistant.status === 'published' ? 'private' : 'published' 
                            })}
                          >
                            <Share className="h-4 w-4 mr-2" />
                            {assistant.status === 'published' ? 'Make Private' : 'Publish'}
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <PublishDialog 
                              itemId={assistant.id}
                              itemType="assistant"
                              itemName={assistant.name}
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
                            onClick={() => deleteMutation.mutate(assistant.id)}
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
                      <Badge className={getStatusColor(assistant.status)} variant="secondary">
                        {assistant.status}
                      </Badge>
                      <span className="text-sm text-gray-500">v{assistant.version}</span>
                    </div>
                    
                    {assistant.tags && assistant.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-4">
                        {assistant.tags.slice(0, 3).map((tag, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                        {assistant.tags.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{assistant.tags.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}
                    
                    <div className="text-sm text-gray-500">
                      Created {new Date(assistant.createdAt!).toLocaleDateString()}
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
