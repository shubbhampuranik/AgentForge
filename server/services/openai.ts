import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key" 
});

export interface AgentFlowNode {
  id: string;
  type: 'llm' | 'tool' | 'condition' | 'memory' | 'start' | 'end';
  data: any;
  position: { x: number; y: number };
}

export interface AgentFlowEdge {
  id: string;
  source: string;
  target: string;
  condition?: string;
}

export interface AgentFlowConfig {
  nodes: AgentFlowNode[];
  edges: AgentFlowEdge[];
}

export interface AssistantConfig {
  systemPrompt: string;
  intents: {
    intent: string;
    patterns: string[];
    responses: string[];
  }[];
  dynamicComponents: {
    buttons?: { text: string; action: string }[];
    carousels?: { title: string; description: string; image?: string }[];
    richCards?: { title: string; subtitle: string; image?: string; actions: string[] }[];
  };
}

export class OpenAIService {
  
  // Agent execution
  async executeAgent(flowConfig: AgentFlowConfig, input: any): Promise<any> {
    try {
      // Start from the start node
      const startNode = flowConfig.nodes.find(node => node.type === 'start');
      if (!startNode) {
        throw new Error('No start node found in flow');
      }

      let currentNodeId = startNode.id;
      let context = { ...input };
      let result = null;

      // Execute flow
      while (currentNodeId) {
        const currentNode = flowConfig.nodes.find(node => node.id === currentNodeId);
        if (!currentNode) break;

        if (currentNode.type === 'end') {
          break;
        }

        // Execute current node
        result = await this.executeNode(currentNode, context);
        context = { ...context, ...result };

        // Find next node
        const nextEdge = flowConfig.edges.find(edge => edge.source === currentNodeId);
        if (!nextEdge) break;

        // Handle conditional edges
        if (nextEdge.condition && !this.evaluateCondition(nextEdge.condition, context)) {
          // Find alternative path or end
          const alternativeEdge = flowConfig.edges.find(edge => 
            edge.source === currentNodeId && edge.id !== nextEdge.id
          );
          currentNodeId = alternativeEdge?.target || null;
        } else {
          currentNodeId = nextEdge.target;
        }
      }

      return { success: true, result: context };
    } catch (error) {
      throw new Error(`Agent execution failed: ${error.message}`);
    }
  }

  private async executeNode(node: AgentFlowNode, context: any): Promise<any> {
    switch (node.type) {
      case 'llm':
        return await this.executeLLMNode(node.data, context);
      case 'tool':
        return await this.executeToolNode(node.data, context);
      case 'memory':
        return await this.executeMemoryNode(node.data, context);
      case 'condition':
        return this.executeConditionNode(node.data, context);
      default:
        return {};
    }
  }

  private async executeLLMNode(nodeData: any, context: any): Promise<any> {
    const prompt = this.interpolatePrompt(nodeData.prompt, context);
    
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: nodeData.systemPrompt || "You are a helpful AI assistant." },
        { role: "user", content: prompt }
      ],
      response_format: nodeData.responseFormat ? { type: "json_object" } : undefined,
    });

    const result = response.choices[0].message.content;
    
    if (nodeData.responseFormat === 'json') {
      try {
        return JSON.parse(result);
      } catch {
        return { response: result };
      }
    }
    
    return { response: result };
  }

  private async executeToolNode(nodeData: any, context: any): Promise<any> {
    // Execute tool based on type
    switch (nodeData.toolType) {
      case 'api':
        return await this.executeAPICall(nodeData, context);
      case 'webhook':
        return await this.executeWebhook(nodeData, context);
      case 'database':
        return await this.executeDatabaseQuery(nodeData, context);
      default:
        throw new Error(`Unknown tool type: ${nodeData.toolType}`);
    }
  }

  private async executeAPICall(nodeData: any, context: any): Promise<any> {
    const url = this.interpolatePrompt(nodeData.url, context);
    const method = nodeData.method || 'GET';
    const headers = nodeData.headers || {};
    const body = nodeData.body ? this.interpolatePrompt(JSON.stringify(nodeData.body), context) : undefined;

    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: body ? JSON.parse(body) : undefined,
    });

    if (!response.ok) {
      throw new Error(`API call failed: ${response.statusText}`);
    }

    return await response.json();
  }

  private async executeWebhook(nodeData: any, context: any): Promise<any> {
    const payload = {
      ...nodeData.payload,
      context,
      timestamp: new Date().toISOString(),
    };

    const response = await fetch(nodeData.webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...nodeData.headers,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Webhook failed: ${response.statusText}`);
    }

    return await response.json();
  }

  private async executeDatabaseQuery(nodeData: any, context: any): Promise<any> {
    // This would integrate with your database
    // For now, return mock data
    return { data: `Database query executed: ${nodeData.query}` };
  }

  private executeMemoryNode(nodeData: any, context: any): any {
    // Handle memory operations
    const operation = nodeData.operation || 'store';
    
    if (operation === 'store') {
      // Store data in memory
      return {
        memory: {
          ...context.memory,
          [nodeData.key]: context[nodeData.value] || nodeData.defaultValue,
        }
      };
    } else if (operation === 'retrieve') {
      // Retrieve from memory
      return {
        [nodeData.outputKey]: context.memory?.[nodeData.key] || nodeData.defaultValue,
      };
    }
    
    return {};
  }

  private executeConditionNode(nodeData: any, context: any): any {
    const result = this.evaluateCondition(nodeData.condition, context);
    return { conditionResult: result };
  }

  private evaluateCondition(condition: string, context: any): boolean {
    // Simple condition evaluation
    // In production, you'd want a more robust expression parser
    try {
      const func = new Function('context', `return ${condition}`);
      return !!func(context);
    } catch {
      return false;
    }
  }

  private interpolatePrompt(prompt: string, context: any): string {
    return prompt.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return context[key] || match;
    });
  }

  // Assistant conversation handling
  async processAssistantMessage(config: AssistantConfig, message: string, conversationHistory: any[] = []): Promise<any> {
    try {
      // Check for intent matching first
      const matchedIntent = this.matchIntent(message, config.intents);
      
      if (matchedIntent) {
        const response = matchedIntent.responses[Math.floor(Math.random() * matchedIntent.responses.length)];
        return {
          response,
          intent: matchedIntent.intent,
          dynamicComponents: config.dynamicComponents,
        };
      }

      // Fall back to LLM if no intent matched
      const messages = [
        { role: "system", content: config.systemPrompt },
        ...conversationHistory,
        { role: "user", content: message }
      ];

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages,
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content);
      
      return {
        response: result.response || result.message || "I'm sorry, I couldn't process that request.",
        intent: "general",
        dynamicComponents: config.dynamicComponents,
      };
    } catch (error) {
      throw new Error(`Assistant processing failed: ${error.message}`);
    }
  }

  private matchIntent(message: string, intents: any[]): any {
    const normalizedMessage = message.toLowerCase();
    
    for (const intent of intents) {
      for (const pattern of intent.patterns) {
        if (normalizedMessage.includes(pattern.toLowerCase())) {
          return intent;
        }
      }
    }
    
    return null;
  }

  // Text-to-Agent conversion
  async generateAgentFromText(description: string): Promise<AgentFlowConfig> {
    try {
      const prompt = `
        Convert the following description into an AI agent flow configuration.
        Create a JSON structure with nodes and edges representing the agent workflow.
        
        Description: ${description}
        
        Return a JSON object with:
        {
          "nodes": [
            {
              "id": "unique_id",
              "type": "start|llm|tool|condition|memory|end",
              "data": { relevant configuration },
              "position": { "x": number, "y": number }
            }
          ],
          "edges": [
            {
              "id": "unique_id", 
              "source": "node_id",
              "target": "node_id",
              "condition": "optional condition"
            }
          ]
        }
        
        Make it practical and executable. Include start and end nodes.
      `;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: "You are an expert AI agent designer. Generate practical, executable agent flows." },
          { role: "user", content: prompt }
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content);
      return result as AgentFlowConfig;
    } catch (error) {
      throw new Error(`Failed to generate agent from text: ${error.message}`);
    }
  }

  // Assistant configuration generation
  async generateAssistantFromText(description: string): Promise<AssistantConfig> {
    try {
      const prompt = `
        Create an AI assistant configuration from the following description.
        
        Description: ${description}
        
        Return a JSON object with:
        {
          "systemPrompt": "System prompt for the assistant",
          "intents": [
            {
              "intent": "intent_name",
              "patterns": ["pattern1", "pattern2"],
              "responses": ["response1", "response2"]
            }
          ],
          "dynamicComponents": {
            "buttons": [{"text": "Button Text", "action": "action_name"}],
            "carousels": [{"title": "Title", "description": "Description"}],
            "richCards": [{"title": "Title", "subtitle": "Subtitle", "actions": ["action1"]}]
          }
        }
        
        Make it practical and conversational.
      `;

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: "You are an expert conversational AI designer." },
          { role: "user", content: prompt }
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content);
      return result as AssistantConfig;
    } catch (error) {
      throw new Error(`Failed to generate assistant from text: ${error.message}`);
    }
  }
}

export const openaiService = new OpenAIService();
