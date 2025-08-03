import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/top-bar";
import CreateWorkspaceDialog from "@/components/workspace/create-workspace-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, Bot, MessageSquare, Users, Settings, Plus } from "lucide-react";
import type { Workspace } from "@shared/schema";

export default function Workspaces() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  const { data: workspaces, isLoading, error } = useQuery({
    queryKey: ['/api/workspaces'],
  });

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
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
  }, [isAuthenticated, authLoading, toast]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 ml-64">
        <TopBar 
          title="Workspaces"
          subtitle="Organize your AI agents and assistants into focused workspaces"
        />
        
        <main className="p-6">
          {/* Header with Create Button */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Your Workspaces</h2>
              <p className="text-gray-600">Create and manage workspaces to organize your projects</p>
            </div>
            <CreateWorkspaceDialog />
          </div>

          {/* Workspaces Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-20 w-full mb-4" />
                    <div className="flex justify-between">
                      <Skeleton className="h-6 w-16" />
                      <Skeleton className="h-8 w-20" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <Building2 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to load workspaces</h3>
              <p className="text-gray-500">Please try again or contact support if the problem persists</p>
            </div>
          ) : !workspaces || (workspaces as Workspace[]).length === 0 ? (
            <div className="text-center py-12">
              <Building2 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No workspaces yet</h3>
              <p className="text-gray-500 mb-6">Create your first workspace to start organizing your AI projects</p>
              <CreateWorkspaceDialog 
                trigger={
                  <Button size="lg">
                    <Plus className="h-5 w-5 mr-2" />
                    Create Your First Workspace
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(workspaces as Workspace[]).map((workspace) => (
                <Card key={workspace.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Building2 className="h-5 w-5 text-blue-600" />
                        <CardTitle className="text-lg">{workspace.name}</CardTitle>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        Active
                      </Badge>
                    </div>
                    <CardDescription>
                      {workspace.description || "No description provided"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {/* Workspace Stats */}
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="flex items-center space-x-2">
                          <Bot className="h-4 w-4 text-blue-500" />
                          <span className="text-gray-600">0 Agents</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <MessageSquare className="h-4 w-4 text-purple-500" />
                          <span className="text-gray-600">0 Assistants</span>
                        </div>
                      </div>

                      {/* Workspace Actions */}
                      <div className="flex justify-between items-center pt-2">
                        <div className="flex space-x-2">
                          <Link href={`/agents?workspace=${workspace.id}`}>
                            <Button variant="outline" size="sm">
                              <Bot className="h-4 w-4 mr-1" />
                              Agents
                            </Button>
                          </Link>
                          <Link href={`/assistants?workspace=${workspace.id}`}>
                            <Button variant="outline" size="sm">
                              <MessageSquare className="h-4 w-4 mr-1" />
                              Assistants
                            </Button>
                          </Link>
                        </div>
                        <Button variant="ghost" size="sm">
                          <Settings className="h-4 w-4" />
                        </Button>
                      </div>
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