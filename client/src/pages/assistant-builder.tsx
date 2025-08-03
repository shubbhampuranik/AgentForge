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
import { Save, MessageSquare, Share, Wand2, Plus, Trash2 } from "lucide-react";
import type { Assistant } from "@shared/schema";

interface Intent {
  intent: string;
  patterns: string[];
  responses: string[];
}

export default function AssistantBuilder() {
  const params = useParams();
  const assistantId = params.id;
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    status: "draft" as const,
    systemPrompt: "",
    intents: [] as Intent[],
    tags: [] as string[],
    workspaceId: "",
  });

  const [textPrompt, setTextPrompt] = useState("");
  const [activeTab, setActiveTab] = useState("basic");
  const [newIntent, setNewIntent] = useState<Intent>({
    intent: "",
    patterns: [""],
    responses: [""],
  });

  // Get user workspaces
  const { data: workspaces } = useQuery({
    queryKey: ['/api/workspaces'],
    enabled: isAuthenticated,
  });

  // Get assistant data if editing
  const { data: assistant, isLoading: assistantLoading } = useQuery({
    queryKey: ['/api/assistants', assistantId],
    enabled: isAuthenticated && !!assistantId,
  });

  // Set default workspace
  useEffect(() => {
    if (workspaces && workspaces.length > 0 && !formData.workspaceId) {
      setFormData(prev => ({ ...prev, workspaceId: workspaces[0].id }));
    }
  }, [workspaces, formData.workspaceId]);

  // Load assistant data when editing
  useEffect(() => {
    if (assistant) {
      setFormData({
        name: assistant.name,
        description: assistant.description || "",
        status: assistant.status,
        systemPrompt: assistant.systemPrompt || "",
        intents: assistant.intents || [],
        tags: assistant.tags || [],
        workspaceId: assistant.workspaceId,
      });
    }
  }, [assistant]);

  const generateFromTextMutation = useMutation({
    mutationFn: async (description: string) => {
      const response = await apiRequest("POST", "/api/assistants/generate-from-text", { description });
      return response.json();
    },
    onSuccess: (data) => {
      setFormData(prev => ({ 
        ...prev, 
        systemPrompt: data.systemPrompt,
        intents: data.intents || [],
      }));
      setActiveTab("configuration");
      toast({
        title: "Success",
        description: "Assistant configuration generated from text description",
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
        description: "Failed to generate assistant from text",
        variant: "destructive",
      });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (assistantId) {
        await apiRequest("PUT", `/api/assistants/${assistantId}`, data);
      } else {
        await apiRequest("POST", "/api/assistants", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/assistants'] });
      toast({
        title: "Success",
        description: `Assistant ${assistantId ? 'updated' : 'created'} successfully`,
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
        description: `Failed to ${assistantId ? 'update' : 'create'} assistant`,
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    if (!formData.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Assistant name is required",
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

  const addIntent = () => {
    if (newIntent.intent && newIntent.patterns[0] && newIntent.responses[0]) {
      setFormData(prev => ({
        ...prev,
        intents: [...prev.intents, { ...newIntent }],
      }));
      setNewIntent({
        intent: "",
        patterns: [""],
        responses: [""],
      });
    }
  };

  const removeIntent = (index: number) => {
    setFormData(prev => ({
      ...prev,
      intents: prev.intents.filter((_, i) => i !== index),
    }));
  };

  if (authLoading || assistantLoading) {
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
          title={assistantId ? "Edit Assistant" : "Create Assistant"}
          subtitle="Build conversational AI assistants with intents and responses"
          action={
            <div className="flex space-x-2">
              <Button variant="outline" disabled={!formData.systemPrompt}>
                <MessageSquare className="h-4 w-4 mr-2" />
                Test Chat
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
              <TabsTrigger value="text-to-assistant">Text to Assistant</TabsTrigger>
              <TabsTrigger value="configuration">Configuration</TabsTrigger>
              <TabsTrigger value="intents">Intents</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Assistant Name</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Enter assistant name"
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
                      placeholder="Describe what your assistant does"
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

            <TabsContent value="text-to-assistant" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Text to Assistant</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="textPrompt">Describe your assistant</Label>
                    <Textarea
                      id="textPrompt"
                      value={textPrompt}
                      onChange={(e) => setTextPrompt(e.target.value)}
                      placeholder="Example: Create a helpful AI tutor that can answer questions about mathematics, provide step-by-step solutions, and encourage students..."
                      rows={6}
                    />
                  </div>
                  <Button 
                    onClick={handleGenerateFromText} 
                    disabled={generateFromTextMutation.isPending}
                    className="w-full"
                  >
                    <Wand2 className="h-4 w-4 mr-2" />
                    {generateFromTextMutation.isPending ? "Generating..." : "Generate Assistant Config"}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="configuration" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>System Configuration</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="systemPrompt">System Prompt</Label>
                    <Textarea
                      id="systemPrompt"
                      value={formData.systemPrompt}
                      onChange={(e) => setFormData(prev => ({ ...prev, systemPrompt: e.target.value }))}
                      placeholder="You are a helpful AI assistant that..."
                      rows={6}
                    />
                  </div>
                  <div>
                    <Label>Tags (comma-separated)</Label>
                    <Input
                      value={formData.tags.join(", ")}
                      onChange={(e) => {
                        const tags = e.target.value.split(",").map(tag => tag.trim()).filter(Boolean);
                        setFormData(prev => ({ ...prev, tags }));
                      }}
                      placeholder="support, education, productivity"
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="intents" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Intent Management</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Existing Intents */}
                  {formData.intents.map((intent, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium">{intent.intent}</h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeIntent(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-sm font-medium">Patterns</Label>
                          <div className="space-y-1">
                            {intent.patterns.map((pattern, pIndex) => (
                              <div key={pIndex} className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
                                {pattern}
                              </div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <Label className="text-sm font-medium">Responses</Label>
                          <div className="space-y-1">
                            {intent.responses.map((response, rIndex) => (
                              <div key={rIndex} className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
                                {response}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Add New Intent */}
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                    <h4 className="font-medium mb-3">Add New Intent</h4>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="intentName">Intent Name</Label>
                        <Input
                          id="intentName"
                          value={newIntent.intent}
                          onChange={(e) => setNewIntent(prev => ({ ...prev, intent: e.target.value }))}
                          placeholder="greeting, help, price_inquiry"
                        />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label>Pattern Examples</Label>
                          <Textarea
                            value={newIntent.patterns[0]}
                            onChange={(e) => setNewIntent(prev => ({ 
                              ...prev, 
                              patterns: [e.target.value] 
                            }))}
                            placeholder="hello, hi there, good morning"
                            rows={3}
                          />
                        </div>
                        <div>
                          <Label>Response Templates</Label>
                          <Textarea
                            value={newIntent.responses[0]}
                            onChange={(e) => setNewIntent(prev => ({ 
                              ...prev, 
                              responses: [e.target.value] 
                            }))}
                            placeholder="Hello! How can I help you today?"
                            rows={3}
                          />
                        </div>
                      </div>
                      <Button onClick={addIntent} disabled={!newIntent.intent || !newIntent.patterns[0] || !newIntent.responses[0]}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Intent
                      </Button>
                    </div>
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
