import OpenAI from "openai";

if (!process.env.OPENAI_API_KEY) {
  throw new Error('Missing required OpenAI API key: OPENAI_API_KEY');
}

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface AgentSuggestion {
  name: string;
  description: string;
  type: 'flow' | 'prompt';
  tags: string[];
  flowConfig?: {
    nodes: Array<{
      id: string;
      type: string;
      position: { x: number; y: number };
      data: any;
    }>;
    edges: Array<{
      id: string;
      source: string;
      target: string;
      type?: string;
    }>;
  };
  promptConfig?: {
    systemPrompt: string;
    intents: Array<{
      intent: string;
      patterns: string[];
      responses: string[];
    }>;
    dynamicComponents: Record<string, any>;
  };
  estimatedComplexity: 'simple' | 'medium' | 'complex';
  suggestedWorkspace?: string;
}

export interface AssistantSuggestion {
  name: string;
  description: string;
  systemPrompt: string;
  intents: Array<{
    intent: string;
    patterns: string[];
    responses: string[];
  }>;
  tags: string[];
  dynamicComponents: Record<string, any>;
  estimatedComplexity: 'simple' | 'medium' | 'complex';
  suggestedWorkspace?: string;
}

export class CopilotService {
  async generateAgentFromDescription(description: string, userWorkspaces?: string[]): Promise<AgentSuggestion> {
    try {
      const workspaceContext = userWorkspaces?.length 
        ? `Available workspaces: ${userWorkspaces.join(', ')}`
        : '';

      const prompt = `You are an AI agent architect. Based on the user's description, create a detailed agent configuration.

User Description: "${description}"
${workspaceContext}

Create an agent that best fits this description. Choose between:
1. Flow-based agent (for complex multi-step processes, workflows, integrations)
2. Prompt-based agent (for conversational AI, customer support, content creation)

Respond with JSON in this exact format:
{
  "name": "Agent Name",
  "description": "Detailed description of what this agent does",
  "type": "flow" or "prompt",
  "tags": ["tag1", "tag2", "tag3"],
  "flowConfig": {
    "nodes": [
      {
        "id": "start",
        "type": "trigger",
        "position": {"x": 100, "y": 100},
        "data": {"label": "Start", "triggerType": "manual"}
      },
      {
        "id": "process",
        "type": "action",
        "position": {"x": 300, "y": 100},
        "data": {"label": "Process Input", "actionType": "transform"}
      },
      {
        "id": "end",
        "type": "output",
        "position": {"x": 500, "y": 100},
        "data": {"label": "Output Result", "outputType": "response"}
      }
    ],
    "edges": [
      {"id": "e1", "source": "start", "target": "process"},
      {"id": "e2", "source": "process", "target": "end"}
    ]
  },
  "promptConfig": {
    "systemPrompt": "You are a helpful AI assistant...",
    "intents": [
      {
        "intent": "greeting",
        "patterns": ["hello", "hi", "hey"],
        "responses": ["Hello! How can I help you?"]
      }
    ],
    "dynamicComponents": {}
  },
  "estimatedComplexity": "simple/medium/complex",
  "suggestedWorkspace": "workspace name if applicable"
}

Only include flowConfig if type is "flow", only include promptConfig if type is "prompt".`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        temperature: 0.7,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return result as AgentSuggestion;
    } catch (error: any) {
      throw new Error(`Failed to generate agent: ${error.message}`);
    }
  }

  async generateAssistantFromDescription(description: string, userWorkspaces?: string[]): Promise<AssistantSuggestion> {
    try {
      const workspaceContext = userWorkspaces?.length 
        ? `Available workspaces: ${userWorkspaces.join(', ')}`
        : '';

      const prompt = `You are an AI assistant architect. Based on the user's description, create a detailed conversational assistant configuration.

User Description: "${description}"
${workspaceContext}

Create a conversational assistant that best fits this description. Focus on:
- Natural conversation flow
- Understanding user intents
- Providing helpful responses
- Dynamic components for interactive features

Respond with JSON in this exact format:
{
  "name": "Assistant Name",
  "description": "Detailed description of what this assistant does",
  "systemPrompt": "You are a helpful AI assistant specialized in... [detailed system prompt]",
  "intents": [
    {
      "intent": "intent_name",
      "patterns": ["pattern1", "pattern2", "pattern3"],
      "responses": ["response1", "response2", "response3"]
    }
  ],
  "tags": ["tag1", "tag2", "tag3"],
  "dynamicComponents": {
    "forms": [],
    "buttons": [],
    "charts": []
  },
  "estimatedComplexity": "simple/medium/complex",
  "suggestedWorkspace": "workspace name if applicable"
}

Include at least 3-5 intents that cover the main use cases for this assistant.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        temperature: 0.7,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return result as AssistantSuggestion;
    } catch (error: any) {
      throw new Error(`Failed to generate assistant: ${error.message}`);
    }
  }

  async improveAgentFromFeedback(
    currentConfig: any, 
    userFeedback: string, 
    agentType: 'agent' | 'assistant'
  ): Promise<any> {
    try {
      const prompt = `You are an AI ${agentType} improvement specialist. The user has provided feedback about their current ${agentType} configuration.

Current Configuration:
${JSON.stringify(currentConfig, null, 2)}

User Feedback: "${userFeedback}"

Based on this feedback, improve the configuration. Make specific changes that address the user's concerns or requests.

Respond with the improved configuration in the same JSON format as the original.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        temperature: 0.5,
      });

      return JSON.parse(response.choices[0].message.content || '{}');
    } catch (error: any) {
      throw new Error(`Failed to improve ${agentType}: ${error.message}`);
    }
  }

  async suggestOptimizations(config: any, agentType: 'agent' | 'assistant'): Promise<string[]> {
    try {
      const prompt = `You are an AI ${agentType} optimization expert. Analyze this ${agentType} configuration and suggest specific improvements.

Configuration:
${JSON.stringify(config, null, 2)}

Provide 3-5 specific optimization suggestions that would improve:
- Performance
- User experience
- Functionality
- Maintainability

Respond with a JSON array of suggestion strings.`;

      const response = await openai.chat.completions.create({
        model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" },
        temperature: 0.6,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return result.suggestions || [];
    } catch (error: any) {
      throw new Error(`Failed to generate optimizations: ${error.message}`);
    }
  }
}

export const copilotService = new CopilotService();