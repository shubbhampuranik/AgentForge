import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { openaiService } from "./services/openai";
import { insertAgentSchema, insertAssistantSchema, insertMarketplaceItemSchema, insertTemplateSchema } from "@shared/schema";
import { randomUUID } from "crypto";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Workspace routes
  app.get('/api/workspaces', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      console.log('Fetching workspaces for user:', userId);
      const workspaces = await storage.getUserWorkspaces(userId);
      console.log('Found workspaces:', workspaces);
      res.json(workspaces);
    } catch (error: any) {
      console.error('Workspace fetch error:', error);
      res.status(500).json({ message: "Failed to fetch workspaces", error: error.message });
    }
  });

  app.post('/api/workspaces', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      console.log('Creating workspace:', req.body, 'for user:', userId);
      
      const workspace = await storage.createWorkspace({
        ...req.body,
        ownerId: userId,
      });
      
      console.log('Workspace created:', workspace);
      res.json(workspace);
    } catch (error: any) {
      console.error('Workspace creation error:', error);
      res.status(500).json({ message: "Failed to create workspace", error: error.message });
    }
  });

  // Agent routes
  app.get('/api/agents', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const workspaceId = req.query.workspaceId as string;
      const agents = await storage.getUserAgents(userId, workspaceId);
      res.json(agents);
    } catch (error: any) {
      console.error('Agent fetch error:', error);
      res.status(500).json({ message: "Failed to fetch agents", error: error.message });
    }
  });

  app.post('/api/agents', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      console.log('Creating agent with data:', req.body);
      
      const validatedData = insertAgentSchema.parse({
        ...req.body,
        creatorId: userId,
      });
      
      console.log('Validated agent data:', validatedData);
      const agent = await storage.createAgent(validatedData);
      console.log('Agent created successfully:', agent);
      res.json(agent);
    } catch (error: any) {
      console.error('Agent creation error:', error);
      res.status(500).json({ message: "Failed to create agent", error: error.message });
    }
  });

  app.get('/api/agents/:id', isAuthenticated, async (req, res) => {
    try {
      const agent = await storage.getAgent(req.params.id);
      if (!agent) {
        return res.status(404).json({ message: "Agent not found" });
      }
      res.json(agent);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch agent" });
    }
  });

  app.put('/api/agents/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const agent = await storage.getAgent(req.params.id);
      
      if (!agent || agent.creatorId !== userId) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      const updated = await storage.updateAgent(req.params.id, req.body);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update agent" });
    }
  });

  app.delete('/api/agents/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const agent = await storage.getAgent(req.params.id);
      
      if (!agent || agent.creatorId !== userId) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      await storage.deleteAgent(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      console.error('Agent delete error:', error);
      res.status(500).json({ message: "Failed to delete agent", error: error.message });
    }
  });

  // Agent execution endpoint
  app.post('/api/agents/:id/run', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const agent = await storage.getAgent(req.params.id);
      
      if (!agent) {
        return res.status(404).json({ message: "Agent not found" });
      }

      // For demo purposes, simulate agent execution
      const { input } = req.body;
      
      let output;
      if (agent.promptConfig?.systemPrompt) {
        // Execute prompt-based agent
        output = {
          type: 'text',
          content: `Agent "${agent.name}" processed your input: "${input.message || 'test input'}". This is a simulated response based on the system prompt: ${agent.promptConfig.systemPrompt.substring(0, 100)}...`,
          timestamp: new Date().toISOString(),
        };
      } else if (agent.flowConfig?.nodes) {
        // Execute flow-based agent
        output = {
          type: 'flow_result',
          steps: agent.flowConfig.nodes.map((node: any) => ({
            nodeId: node.id,
            type: node.type,
            result: `Processed by ${node.data.label}`,
          })),
          finalOutput: 'Flow execution completed successfully',
          timestamp: new Date().toISOString(),
        };
      } else {
        output = {
          type: 'error',
          content: 'Agent configuration is incomplete',
          timestamp: new Date().toISOString(),
        };
      }

      res.json({ 
        success: true, 
        output,
        executionId: `exec_${Date.now()}`,
        agentId: agent.id,
      });
    } catch (error: any) {
      console.error('Agent execution error:', error);
      res.status(500).json({ message: "Failed to execute agent", error: error.message });
    }
  });

  // Agent execution
  app.post('/api/agents/:id/execute', async (req, res) => {
    try {
      const agent = await storage.getAgent(req.params.id);
      if (!agent || agent.status !== 'published') {
        return res.status(404).json({ message: "Agent not found or not published" });
      }

      const result = await openaiService.executeAgent(agent.flowConfig as any, req.body);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Agent execution failed: " + error.message });
    }
  });

  // Text-to-Agent generation
  app.post('/api/agents/generate-from-text', isAuthenticated, async (req, res) => {
    try {
      const { description } = req.body;
      const flowConfig = await openaiService.generateAgentFromText(description);
      res.json({ flowConfig });
    } catch (error) {
      res.status(500).json({ message: "Failed to generate agent: " + error.message });
    }
  });

  // Assistant routes
  app.get('/api/assistants', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const workspaceId = req.query.workspaceId as string;
      const assistants = await storage.getUserAssistants(userId, workspaceId);
      res.json(assistants);
    } catch (error: any) {
      console.error('Assistant fetch error:', error);
      res.status(500).json({ message: "Failed to fetch assistants", error: error.message });
    }
  });

  app.post('/api/assistants', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      console.log('Creating assistant with data:', req.body);
      
      const validatedData = insertAssistantSchema.parse({
        ...req.body,
        creatorId: userId,
      });
      
      console.log('Validated assistant data:', validatedData);
      const assistant = await storage.createAssistant(validatedData);
      console.log('Assistant created successfully:', assistant);
      res.json(assistant);
    } catch (error: any) {
      console.error('Assistant creation error:', error);
      res.status(500).json({ message: "Failed to create assistant", error: error.message });
    }
  });

  app.get('/api/assistants/:id', isAuthenticated, async (req, res) => {
    try {
      const assistant = await storage.getAssistant(req.params.id);
      if (!assistant) {
        return res.status(404).json({ message: "Assistant not found" });
      }
      res.json(assistant);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch assistant" });
    }
  });

  app.put('/api/assistants/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const assistant = await storage.getAssistant(req.params.id);
      
      if (!assistant || assistant.creatorId !== userId) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      const updated = await storage.updateAssistant(req.params.id, req.body);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ message: "Failed to update assistant" });
    }
  });

  // Assistant conversation
  app.post('/api/assistants/:id/chat', async (req, res) => {
    try {
      const assistant = await storage.getAssistant(req.params.id);
      if (!assistant || assistant.status !== 'published') {
        return res.status(404).json({ message: "Assistant not found or not published" });
      }

      const { message, conversationHistory } = req.body;
      const config = {
        systemPrompt: assistant.systemPrompt || "You are a helpful AI assistant.",
        intents: assistant.intents || [],
        dynamicComponents: assistant.dynamicComponents || {},
      };

      const result = await openaiService.processAssistantMessage(config, message, conversationHistory);
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Assistant chat failed: " + error.message });
    }
  });

  // Assistant generation from text
  app.post('/api/assistants/generate-from-text', isAuthenticated, async (req, res) => {
    try {
      const { description } = req.body;
      const config = await openaiService.generateAssistantFromText(description);
      res.json(config);
    } catch (error) {
      res.status(500).json({ message: "Failed to generate assistant: " + error.message });
    }
  });

  // Marketplace routes
  app.get('/api/marketplace', async (req, res) => {
    try {
      const filters = {
        category: req.query.category as string,
        type: req.query.type as string,
        search: req.query.search as string,
      };
      console.log('Marketplace filters:', filters);
      const items = await storage.getMarketplaceItems(filters);
      console.log('Marketplace items:', items);
      res.json(items);
    } catch (error: any) {
      console.error('Marketplace fetch error:', error);
      res.status(500).json({ message: "Failed to fetch marketplace items", error: error.message });
    }
  });

  app.post('/api/marketplace', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      console.log('Creating marketplace item:', req.body, 'for user:', userId);
      
      const validatedData = insertMarketplaceItemSchema.parse({
        ...req.body,
        creatorId: userId,
      });
      
      const item = await storage.createMarketplaceItem(validatedData);
      console.log('Marketplace item created:', item);
      res.json(item);
    } catch (error: any) {
      console.error('Marketplace creation error:', error);
      res.status(500).json({ message: "Failed to create marketplace item", error: error.message });
    }
  });

  // Route for creators to list their own marketplace items
  app.get('/api/marketplace/my-listings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const items = await storage.getUserMarketplaceItems(userId);
      res.json(items);
    } catch (error: any) {
      console.error('User marketplace items fetch error:', error);
      res.status(500).json({ message: "Failed to fetch your marketplace items", error: error.message });
    }
  });

  // Route to publish an agent/assistant to marketplace
  app.post('/api/agents/:id/publish', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const agentId = req.params.id;
      const { price, tokenCost, description } = req.body;
      
      const agent = await storage.getAgent(agentId);
      if (!agent || agent.creatorId !== userId) {
        return res.status(404).json({ message: "Agent not found or not owned by user" });
      }

      // Create marketplace listing
      const marketplaceItem = await storage.createMarketplaceItem({
        itemType: "agent",
        itemId: agentId,
        name: agent.name,
        description: description || agent.description,
        price: price.toString(),
        tokenCost: tokenCost || 0,
        creatorId: userId,
        tags: agent.tags,
      });

      // Update agent status to published
      await storage.updateAgent(agentId, { status: "published" });

      res.json(marketplaceItem);
    } catch (error: any) {
      console.error('Agent publish error:', error);
      res.status(500).json({ message: "Failed to publish agent", error: error.message });
    }
  });

  app.post('/api/assistants/:id/publish', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const assistantId = req.params.id;
      const { price, tokenCost, description } = req.body;
      
      const assistant = await storage.getAssistant(assistantId);
      if (!assistant || assistant.creatorId !== userId) {
        return res.status(404).json({ message: "Assistant not found or not owned by user" });
      }

      // Create marketplace listing
      const marketplaceItem = await storage.createMarketplaceItem({
        itemType: "assistant",
        itemId: assistantId,
        name: assistant.name,
        description: description || assistant.description,
        price: price.toString(),
        tokenCost: tokenCost || 0,
        creatorId: userId,
        tags: assistant.tags,
      });

      // Update assistant status to published
      await storage.updateAssistant(assistantId, { status: "published" });

      res.json(marketplaceItem);
    } catch (error: any) {
      console.error('Assistant publish error:', error);
      res.status(500).json({ message: "Failed to publish assistant", error: error.message });
    }
  });

  app.get('/api/marketplace/:id', async (req, res) => {
    try {
      const item = await storage.getMarketplaceItem(req.params.id);
      if (!item) {
        return res.status(404).json({ message: "Marketplace item not found" });
      }
      res.json(item);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch marketplace item" });
    }
  });

  // Purchase routes
  app.post('/api/marketplace/:id/purchase', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const item = await storage.getMarketplaceItem(req.params.id);
      
      if (!item) {
        return res.status(404).json({ message: "Item not found" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      // Check if user has enough tokens
      if (item.tokenCost && user.tokenBalance < item.tokenCost) {
        return res.status(400).json({ message: "Insufficient token balance" });
      }

      // Create purchase
      const purchase = await storage.createPurchase({
        buyerId: userId,
        marketplaceItemId: item.id,
        price: item.price,
        tokensCost: item.tokenCost || 0,
        paymentMethod: item.tokenCost ? 'tokens' : 'stripe',
        transactionId: randomUUID(),
      });

      // Deduct tokens if applicable
      if (item.tokenCost) {
        await storage.updateUserTokenBalance(userId, -item.tokenCost);
        
        // Create token transaction
        await storage.createTokenTransaction({
          userId,
          amount: -item.tokenCost,
          type: 'usage',
          description: `Purchase: ${item.name}`,
          relatedId: purchase.id,
          balanceAfter: user.tokenBalance - item.tokenCost,
        });
      }

      res.json({ success: true, purchase });
    } catch (error) {
      res.status(500).json({ message: "Purchase failed: " + error.message });
    }
  });

  // Template routes
  app.get('/api/templates', async (req, res) => {
    try {
      const category = req.query.category as string;
      const templates = await storage.getTemplates(category);
      res.json(templates);
    } catch (error: any) {
      console.error('Template fetch error:', error);
      res.status(500).json({ message: "Failed to fetch templates", error: error.message });
    }
  });

  app.get('/api/templates/', async (req, res) => {
    try {
      const category = req.query.category as string;
      const templates = await storage.getTemplates(category);
      res.json(templates);
    } catch (error: any) {
      console.error('Template fetch error:', error);
      res.status(500).json({ message: "Failed to fetch templates", error: error.message });
    }
  });

  app.post('/api/templates/:id/use', isAuthenticated, async (req: any, res) => {
    try {
      const templateId = req.params.id;
      await storage.updateTemplateUsageCount(templateId);
      const template = await storage.getTemplate(templateId);
      res.json({ success: true, template });
    } catch (error: any) {
      console.error('Template use error:', error);
      res.status(500).json({ message: "Failed to use template", error: error.message });
    }
  });

  app.post('/api/templates', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertTemplateSchema.parse({
        ...req.body,
        creatorId: userId,
      });
      
      const template = await storage.createTemplate(validatedData);
      res.json(template);
    } catch (error) {
      res.status(500).json({ message: "Failed to create template" });
    }
  });

  app.post('/api/templates/:id/use', isAuthenticated, async (req, res) => {
    try {
      const template = await storage.getTemplate(req.params.id);
      if (!template) {
        return res.status(404).json({ message: "Template not found" });
      }

      await storage.updateTemplateUsageCount(req.params.id);
      res.json({ success: true, config: template.config });
    } catch (error) {
      res.status(500).json({ message: "Failed to use template" });
    }
  });

  // Token routes
  app.get('/api/tokens/transactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const transactions = await storage.getUserTokenTransactions(userId);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch token transactions" });
    }
  });

  app.post('/api/tokens/purchase', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { amount, paymentMethod } = req.body;

      // In a real implementation, you'd integrate with Stripe here
      const user = await storage.updateUserTokenBalance(userId, amount);
      
      await storage.createTokenTransaction({
        userId,
        amount,
        type: 'purchase',
        description: `Purchased ${amount} tokens`,
        relatedId: randomUUID(),
        balanceAfter: user.tokenBalance,
      });

      res.json({ success: true, newBalance: user.tokenBalance });
    } catch (error) {
      res.status(500).json({ message: "Token purchase failed" });
    }
  });

  // Analytics routes
  app.get('/api/analytics', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const itemId = req.query.itemId as string;
      const analytics = await storage.getUserAnalytics(userId, itemId);
      res.json(analytics);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch analytics", error: error.message });
    }
  });

  // AI Co-pilot routes
  app.post('/api/copilot/generate-agent', isAuthenticated, async (req: any, res) => {
    try {
      const { copilotService } = await import('./services/copilot');
      const { description, workspaces } = req.body;
      const suggestion = await copilotService.generateAgentFromDescription(description, workspaces);
      res.json(suggestion);
    } catch (error: any) {
      console.error('Agent generation error:', error);
      res.status(500).json({ message: "Failed to generate agent", error: error.message });
    }
  });

  app.post('/api/copilot/generate-assistant', isAuthenticated, async (req: any, res) => {
    try {
      const { copilotService } = await import('./services/copilot');
      const { description, workspaces } = req.body;
      const suggestion = await copilotService.generateAssistantFromDescription(description, workspaces);
      res.json(suggestion);
    } catch (error: any) {
      console.error('Assistant generation error:', error);
      res.status(500).json({ message: "Failed to generate assistant", error: error.message });
    }
  });

  app.post('/api/copilot/improve', isAuthenticated, async (req: any, res) => {
    try {
      const { copilotService } = await import('./services/copilot');
      const { config, feedback, type } = req.body;
      const improvedConfig = await copilotService.improveAgentFromFeedback(config, feedback, type);
      res.json(improvedConfig);
    } catch (error: any) {
      console.error('Config improvement error:', error);
      res.status(500).json({ message: "Failed to improve configuration", error: error.message });
    }
  });

  app.post('/api/copilot/optimize', isAuthenticated, async (req: any, res) => {
    try {
      const { copilotService } = await import('./services/copilot');
      const { config, type } = req.body;
      const suggestions = await copilotService.suggestOptimizations(config, type);
      res.json({ suggestions });
    } catch (error: any) {
      console.error('Optimization suggestions error:', error);
      res.status(500).json({ message: "Failed to generate optimization suggestions", error: error.message });
    }
  });

  // Deployment routes
  app.get('/api/deployments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const deployments = await storage.getUserDeployments(userId);
      res.json(deployments);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch deployments" });
    }
  });

  app.post('/api/deployments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const deployment = await storage.createDeployment({
        ...req.body,
        ownerId: userId,
        apiKey: randomUUID(),
      });
      res.json(deployment);
    } catch (error) {
      res.status(500).json({ message: "Failed to create deployment" });
    }
  });

  // Admin routes
  app.get('/api/admin/users', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.get('/api/admin/marketplace/pending', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const items = await storage.getPendingMarketplaceItems();
      res.json(items);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch pending items" });
    }
  });

  app.put('/api/admin/marketplace/:id/approve', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const item = await storage.updateMarketplaceItem(req.params.id, { isApproved: true });
      res.json(item);
    } catch (error) {
      res.status(500).json({ message: "Failed to approve item" });
    }
  });

  app.get('/api/admin/revenue', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (user?.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const totalRevenue = await storage.getTotalRevenue();
      res.json({ totalRevenue });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch revenue" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
