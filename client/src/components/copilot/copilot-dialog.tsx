import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Wand2, Bot, MessageSquare, Lightbulb, CheckCircle } from "lucide-react";

const copilotFormSchema = z.object({
  description: z.string().min(10, "Please provide a detailed description (at least 10 characters)"),
  type: z.enum(["agent", "assistant"]).optional(),
});

type CopilotFormData = z.infer<typeof copilotFormSchema>;

interface CopilotDialogProps {
  trigger?: React.ReactNode;
  defaultType?: "agent" | "assistant";
  onSuggestionAccept?: (suggestion: any) => void;
}

export default function CopilotDialog({ 
  trigger, 
  defaultType = "agent",
  onSuggestionAccept 
}: CopilotDialogProps) {
  const [open, setOpen] = useState(false);
  const [suggestion, setSuggestion] = useState<any>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: workspaces = [] } = useQuery({
    queryKey: ['/api/workspaces'],
    enabled: !!user,
  });

  const form = useForm<CopilotFormData>({
    resolver: zodResolver(copilotFormSchema),
    defaultValues: {
      description: "",
      type: defaultType,
    },
  });

  const generateMutation = useMutation({
    mutationFn: async (data: CopilotFormData) => {
      const workspaceNames = (workspaces as any[])?.map((w: any) => w.name) || [];
      const endpoint = data.type === "assistant" 
        ? "/api/copilot/generate-assistant"
        : "/api/copilot/generate-agent";
      
      const response = await apiRequest("POST", endpoint, {
        description: data.description,
        workspaces: workspaceNames,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setSuggestion(data);
      toast({
        title: "AI Suggestion Generated",
        description: `Created a ${data.type || defaultType} suggestion based on your description`,
      });
    },
    onError: (error) => {
      toast({
        title: "Generation Failed",
        description: "Failed to generate AI suggestion. Please try again.",
        variant: "destructive",
      });
    },
  });

  const createFromSuggestionMutation = useMutation({
    mutationFn: async () => {
      if (!suggestion) return;
      
      // Get the first available workspace, or use a default workspace ID if none exist
      const defaultWorkspaceId = (workspaces as any[])?.length > 0 ? (workspaces as any[])[0].id : null;
      
      if (!defaultWorkspaceId) {
        throw new Error("No workspace available. Please create a workspace first.");
      }
      
      const endpoint = suggestion.type === "assistant" || defaultType === "assistant"
        ? "/api/assistants"
        : "/api/agents";
      
      const payload = suggestion.type === "assistant" || defaultType === "assistant"
        ? {
            name: suggestion.name,
            description: suggestion.description,
            systemPrompt: suggestion.systemPrompt || "",
            intents: suggestion.intents || [],
            dynamicComponents: suggestion.dynamicComponents || {},
            tags: suggestion.tags || [],
            workspaceId: defaultWorkspaceId,
          }
        : {
            name: suggestion.name,
            description: suggestion.description,
            flowConfig: suggestion.flowConfig || {},
            promptConfig: suggestion.promptConfig || {},
            toolsConfig: {},
            memoryConfig: {},
            inputVariables: {},
            outputVariables: {},
            tags: suggestion.tags || [],
            workspaceId: defaultWorkspaceId,
          };

      const response = await apiRequest("POST", endpoint, payload);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Success",
        description: `${defaultType === "assistant" ? "Assistant" : "Agent"} created successfully`,
      });
      
      if (onSuggestionAccept) {
        onSuggestionAccept(data);
      }
      
      setOpen(false);
      setSuggestion(null);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Creation Failed",
        description: `Failed to create ${defaultType}. Please try again.`,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CopilotFormData) => {
    generateMutation.mutate(data);
  };

  const handleAcceptSuggestion = () => {
    createFromSuggestionMutation.mutate();
  };

  const handleRegenerate = () => {
    const formData = form.getValues();
    generateMutation.mutate(formData);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline">
            <Wand2 className="h-4 w-4 mr-2" />
            AI Co-pilot
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5" />
            AI Co-pilot
          </DialogTitle>
          <DialogDescription>
            Describe what you want to build in natural language, and I'll generate a complete {defaultType} for you.
          </DialogDescription>
        </DialogHeader>

        {!suggestion ? (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Describe Your {defaultType === "assistant" ? "Assistant" : "Agent"}</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={`Example: I want a ${defaultType} that helps customers with their orders, can look up order status, process returns, and escalate complex issues to human agents.`}
                        className="resize-none min-h-[120px]"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Be as specific as possible about what you want your {defaultType} to do.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={generateMutation.isPending}
                >
                  {generateMutation.isPending ? (
                    <>
                      <Wand2 className="h-4 w-4 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-4 w-4 mr-2" />
                      Generate {defaultType === "assistant" ? "Assistant" : "Agent"}
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        ) : (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    {suggestion.type === "assistant" || defaultType === "assistant" ? (
                      <MessageSquare className="h-5 w-5 text-purple-600" />
                    ) : (
                      <Bot className="h-5 w-5 text-blue-600" />
                    )}
                    {suggestion.name}
                  </CardTitle>
                  <Badge variant="outline">
                    {suggestion.estimatedComplexity}
                  </Badge>
                </div>
                <CardDescription>{suggestion.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {suggestion.tags && suggestion.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {suggestion.tags.map((tag: string, index: number) => (
                      <Badge key={index} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}

                {suggestion.suggestedWorkspace && (
                  <div className="text-sm text-gray-600">
                    <strong>Suggested Workspace:</strong> {suggestion.suggestedWorkspace}
                  </div>
                )}

                {suggestion.systemPrompt && (
                  <div>
                    <h4 className="font-medium mb-2">System Prompt</h4>
                    <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                      {suggestion.systemPrompt.substring(0, 200)}
                      {suggestion.systemPrompt.length > 200 && "..."}
                    </p>
                  </div>
                )}

                {suggestion.intents && suggestion.intents.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2">Intents ({suggestion.intents.length})</h4>
                    <div className="space-y-2">
                      {suggestion.intents.slice(0, 3).map((intent: any, index: number) => (
                        <div key={index} className="text-sm bg-gray-50 p-2 rounded">
                          <strong>{intent.intent}:</strong> {intent.patterns.join(", ")}
                        </div>
                      ))}
                      {suggestion.intents.length > 3 && (
                        <div className="text-xs text-gray-500">
                          +{suggestion.intents.length - 3} more intents
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {suggestion.flowConfig && (
                  <div>
                    <h4 className="font-medium mb-2">Flow Structure</h4>
                    <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                      {suggestion.flowConfig.nodes?.length || 0} nodes, {suggestion.flowConfig.edges?.length || 0} connections
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex justify-between">
              <Button
                variant="outline"
                onClick={handleRegenerate}
                disabled={generateMutation.isPending}
              >
                <Lightbulb className="h-4 w-4 mr-2" />
                Regenerate
              </Button>
              <div className="space-x-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSuggestion(null);
                    form.reset();
                  }}
                >
                  Start Over
                </Button>
                <Button
                  onClick={handleAcceptSuggestion}
                  disabled={createFromSuggestionMutation.isPending}
                >
                  {createFromSuggestionMutation.isPending ? (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Create {defaultType === "assistant" ? "Assistant" : "Agent"}
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}