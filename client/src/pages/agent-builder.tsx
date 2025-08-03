import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/top-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Save, Play, Share, Wand2 } from "lucide-react";
import type { Agent } from "@shared/schema";

export default function AgentBuilder() {
  const params = useParams();
  const agentId = params.id;
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    status: "draft" as const,
    flowConfig: null,
    promptConfig: null,
    toolsConfig: null,
    tags: [] as string[],
    workspaceId: "",
  });

  const [textPrompt, setTextPrompt] = useState("");
  const [activeTab, setActiveTab] = useState("basic");

  // Get user workspaces
  const { data: workspaces } = useQuery({
    queryKey: ['/api/workspaces'],
    enabled: isAuthenticated,
  });

  // Get agent data if editing
  const { data: agent, isLoading: agentLoading } = useQuery({
    queryKey: ['/api/agents', agentId],
    enabled: isAuthenticated && !!agentId,
  });

  // Set default workspace
  useEffect(() => {
    if (workspaces && workspaces.length > 0 && !formData.workspaceId) {
      setFormData(prev => ({ ...prev, workspaceId: workspaces[0].id }));
    }
  }, [workspaces, formData.workspaceId]);

  // Load agent data when editing
  useEffect(() => {
    if (agent) {
      setFormData({
        name: agent.name,
        description: agent.description || "",
        status: agent.status,
        flowConfig: agent.flowConfig,
        promptConfig: agent.promptConfig,
        toolsConfig: agent.toolsConfig,
        tags: agent.tags || [],
        workspaceId: agent.workspaceId,
      });
    }
  }, [agent]);

  const generateFromTextMutation = useMutation({
    mutationFn: async (description: string) => {
      const response = await apiRequest("POST", "/api/agents/generate-from-text", { description });
      return response.json();
    },
    onSuccess: (data) => {
      setFormData(prev => ({ ...prev, flowConfig: data.flowConfig }));
      setActiveTab("flow");
      toast({
        title: "Success",
        description: "Agent flow generated from text description",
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
        description: "Failed to generate agent from text",
        variant: "destructive",
      });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (agentId) {
        await apiRequest("PUT", `/api/agents/${agentId}`, data);
      } else {
        await apiRequest("POST", "/api/agents", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/agents'] });
      toast({
        title: "Success",
        description: `Agent ${agentId ? 'updated' : 'created'} successfully`,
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
        description: `Failed to ${agentId ? 'update' : 'create'} agent`,
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    if (!formData.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Agent name is required",
        variant: "destructive",
      });
      return;
    }

    if (!formData.workspaceId) {
      toast({
        title: "Validation Error",
        description: "Please select a workspace",
        variant: "destructive",
      });
      return;
    }

    saveMutation.mutate(formData);
  };

  const handleGenerateFromText = () => {
    if (!textPrompt.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a description",
        variant: "destructive",
      });
      return;
    }

    generateFromTextMutation.mutate(textPrompt);
  };

  if (authLoading || agentLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 ml-64">
        <TopBar 
          title={agentId ? "Edit Agent" : "Create Agent"}
          subtitle="Build intelligent AI agents with visual flows or text descriptions"
          action={
            <div className="flex space-x-2">
              <Button variant="outline" disabled={!formData.flowConfig}>
                <Play className="h-4 w-4 mr-2" />
                Test
              </Button>
              <Button onClick={handleSave} disabled={saveMutation.isPending}>
                <Save className="h-4 w-4 mr-2" />
                {saveMutation.isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          }
        />
        
        <main className="p-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="basic">Basic Info</TabsTrigger>
              <TabsTrigger value="text-to-agent">Text to Agent</TabsTrigger>
              <TabsTrigger value="flow">Flow Builder</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Agent Name</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Enter agent name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="workspace">Workspace</Label>
                      <Select 
                        value={formData.workspaceId} 
                        onValueChange={(value) => setFormData(prev => ({ ...prev, workspaceId: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select workspace" />
                        </SelectTrigger>
                        <SelectContent>
                          {workspaces?.map((workspace: any) => (
                            <SelectItem key={workspace.id} value={workspace.id}>
                              {workspace.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Describe what your agent does"
                      rows={3}
                    />
                  </div>
                  <div>
                    <Label htmlFor="status">Status</Label>
                    <Select 
                      value={formData.status} 
                      onValueChange={(value: any) => setFormData(prev => ({ ...prev, status: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="private">Private</SelectItem>
                        <SelectItem value="published">Published</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="text-to-agent" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Text to Agent</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="textPrompt">Describe your agent</Label>
                    <Textarea
                      id="textPrompt"
                      value={textPrompt}
                      onChange={(e) => setTextPrompt(e.target.value)}
                      placeholder="Example: Create a customer support agent that can handle refund requests, check order status, and escalate complex issues to human agents..."
                      rows={6}
                    />
                  </div>
                  <Button 
                    onClick={handleGenerateFromText} 
                    disabled={generateFromTextMutation.isPending}
                    className="w-full"
                  >
                    <Wand2 className="h-4 w-4 mr-2" />
                    {generateFromTextMutation.isPending ? "Generating..." : "Generate Agent Flow"}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="flow" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Visual Flow Builder</CardTitle>
                </CardHeader>
                <CardContent>
                  {formData.flowConfig ? (
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                      <div className="mb-4">
                        <div className="inline-flex space-x-4 items-center">
                          {formData.flowConfig.nodes?.map((node: any, index: number) => (
                            <div key={node.id} className="flex items-center">
                              <div className={`flow-node ${node.type === 'start' ? 'start-node' : node.type === 'end' ? 'end-node' : ''}`}>
                                <span className="capitalize">{node.type}</span>
                              </div>
                              {index < formData.flowConfig.nodes.length - 1 && (
                                <div className="flow-arrow mx-2">→</div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                      <p className="text-gray-600">Agent flow has been generated and configured</p>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                      <p className="text-gray-600 mb-4">No flow configuration yet</p>
                      <p className="text-sm text-gray-500">Use the "Text to Agent" tab to generate a flow from description</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="settings" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Agent Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Tags (comma-separated)</Label>
                    <Input
                      value={formData.tags.join(", ")}
                      onChange={(e) => {
                        const tags = e.target.value.split(",").map(tag => tag.trim()).filter(Boolean);
                        setFormData(prev => ({ ...prev, tags }));
                      }}
                      placeholder="customer-support, automation, chatbot"
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </div>
  );
}
