import { useState, useCallback, useRef } from 'react';
import { useParams } from 'wouter';
import { useQuery, useMutation } from '@tanstack/react-query';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Save, Play, Settings, Eye, Share } from 'lucide-react';

interface FlowNode {
  id: string;
  type: 'trigger' | 'action' | 'condition' | 'output';
  position: { x: number; y: number };
  data: {
    label: string;
    config: any;
  };
}

interface FlowEdge {
  id: string;
  source: string;
  target: string;
  type?: string;
}

export default function FlowBuilder() {
  const { id } = useParams();
  const { toast } = useToast();
  const [nodes, setNodes] = useState<FlowNode[]>([]);
  const [edges, setEdges] = useState<FlowEdge[]>([]);
  const [selectedNode, setSelectedNode] = useState<FlowNode | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const { data: agent, isLoading } = useQuery({
    queryKey: ['/api/agents', id],
    enabled: !!id,
  });

  const saveAgentMutation = useMutation({
    mutationFn: async (updates: any) => {
      const response = await apiRequest('PUT', `/api/agents/${id}`, updates);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/agents', id] });
      toast({
        title: 'Success',
        description: 'Agent saved successfully',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to save agent',
        variant: 'destructive',
      });
    },
  });

  const runAgentMutation = useMutation({
    mutationFn: async (input: any) => {
      const response = await apiRequest('POST', `/api/agents/${id}/run`, { input });
      return response.json();
    },
    onSuccess: (result) => {
      toast({
        title: 'Execution Complete',
        description: `Agent executed successfully. Output: ${JSON.stringify(result.output)}`,
      });
      setIsRunning(false);
    },
    onError: () => {
      toast({
        title: 'Execution Failed',
        description: 'Agent execution failed',
        variant: 'destructive',
      });
      setIsRunning(false);
    },
  });

  const publishAgentMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('PUT', `/api/agents/${id}`, {
        status: 'published',
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/agents', id] });
      toast({
        title: 'Published',
        description: 'Agent published successfully and is now available to users',
      });
    },
    onError: () => {
      toast({
        title: 'Publish Failed',
        description: 'Failed to publish agent',
        variant: 'destructive',
      });
    },
  });

  // Initialize nodes and edges from agent config
  const initializeFlow = useCallback(() => {
    if (agent?.flowConfig?.nodes) {
      setNodes(agent.flowConfig.nodes);
      setEdges(agent.flowConfig.edges || []);
    } else if (agent?.promptConfig) {
      // Convert prompt config to visual flow
      const promptNodes: FlowNode[] = [
        {
          id: 'start',
          type: 'trigger',
          position: { x: 100, y: 100 },
          data: { label: 'User Input', config: { type: 'user_message' } },
        },
        {
          id: 'process',
          type: 'action',
          position: { x: 300, y: 100 },
          data: { 
            label: 'AI Processing', 
            config: { 
              type: 'ai_prompt',
              systemPrompt: agent.promptConfig.systemPrompt,
              intents: agent.promptConfig.intents 
            } 
          },
        },
        {
          id: 'output',
          type: 'output',
          position: { x: 500, y: 100 },
          data: { label: 'Response', config: { type: 'text_response' } },
        },
      ];
      
      const promptEdges: FlowEdge[] = [
        { id: 'e1', source: 'start', target: 'process' },
        { id: 'e2', source: 'process', target: 'output' },
      ];
      
      setNodes(promptNodes);
      setEdges(promptEdges);
    }
  }, [agent]);

  const handleSave = () => {
    const flowConfig = { nodes, edges };
    saveAgentMutation.mutate({ flowConfig });
  };

  const handleRun = () => {
    setIsRunning(true);
    runAgentMutation.mutate({ message: 'Test message' });
  };

  const handlePublish = () => {
    publishAgentMutation.mutate();
  };

  const addNode = (type: FlowNode['type']) => {
    const newNode: FlowNode = {
      id: `node-${Date.now()}`,
      type,
      position: { x: Math.random() * 400 + 100, y: Math.random() * 300 + 100 },
      data: {
        label: type.charAt(0).toUpperCase() + type.slice(1),
        config: {},
      },
    };
    setNodes([...nodes, newNode]);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!agent) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-500">Agent not found</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="border-b bg-white p-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">{agent.name}</h1>
            <p className="text-gray-600">{agent.description}</p>
            <div className="mt-2">
              <Badge variant={agent.status === 'published' ? 'default' : 'secondary'}>
                {agent.status}
              </Badge>
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={handleSave} disabled={saveAgentMutation.isPending}>
              <Save className="h-4 w-4 mr-2" />
              Save
            </Button>
            <Button variant="outline" onClick={handleRun} disabled={isRunning}>
              <Play className="h-4 w-4 mr-2" />
              {isRunning ? 'Running...' : 'Test Run'}
            </Button>
            <Button onClick={handlePublish} disabled={publishAgentMutation.isPending}>
              <Share className="h-4 w-4 mr-2" />
              Publish
            </Button>
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Node Palette */}
        <div className="w-64 bg-white border-r p-4">
          <h3 className="font-semibold mb-4">Add Nodes</h3>
          <div className="space-y-2">
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => addNode('trigger')}
            >
              Trigger
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => addNode('action')}
            >
              Action
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => addNode('condition')}
            >
              Condition
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => addNode('output')}
            >
              Output
            </Button>
          </div>
        </div>

        {/* Flow Canvas */}
        <div className="flex-1 p-4">
          <Tabs defaultValue="flow" className="h-full">
            <TabsList>
              <TabsTrigger value="flow">Visual Flow</TabsTrigger>
              <TabsTrigger value="config">Configuration</TabsTrigger>
              <TabsTrigger value="test">Test & Debug</TabsTrigger>
            </TabsList>
            
            <TabsContent value="flow" className="h-full">
              <div 
                className="bg-white border rounded-lg p-4 min-h-[600px] relative"
                onClick={() => initializeFlow()}
              >
                <div className="grid grid-cols-3 gap-8 h-full">
                  {nodes.map((node) => (
                    <Card 
                      key={node.id}
                      className={`cursor-pointer transition-colors ${
                        selectedNode?.id === node.id ? 'ring-2 ring-blue-500' : ''
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedNode(node);
                      }}
                    >
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">{node.data.label}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <Badge variant="outline">{node.type}</Badge>
                        {node.data.config.systemPrompt && (
                          <p className="text-xs text-gray-600 mt-2">
                            {node.data.config.systemPrompt.substring(0, 100)}...
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
                
                {nodes.length === 0 && (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <p className="text-gray-500 mb-4">Click to initialize flow from agent configuration</p>
                      <Button onClick={initializeFlow}>
                        <Eye className="h-4 w-4 mr-2" />
                        View Agent Flow
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="config">
              <Card>
                <CardHeader>
                  <CardTitle>Agent Configuration</CardTitle>
                </CardHeader>
                <CardContent>
                  <pre className="bg-gray-50 p-4 rounded text-sm overflow-auto">
                    {JSON.stringify(agent, null, 2)}
                  </pre>
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="test">
              <Card>
                <CardHeader>
                  <CardTitle>Test Your Agent</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <Button onClick={handleRun} disabled={isRunning} className="w-full">
                      <Play className="h-4 w-4 mr-2" />
                      {isRunning ? 'Running Test...' : 'Run Test'}
                    </Button>
                    <div className="bg-gray-50 p-4 rounded">
                      <p className="text-sm text-gray-600">
                        Test your agent with sample inputs to ensure it works correctly before publishing.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}