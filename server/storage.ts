import {
  users,
  workspaces,
  agents,
  assistants,
  marketplaceItems,
  purchases,
  tokenTransactions,
  templates,
  deployments,
  analytics,
  type User,
  type UpsertUser,
  type Workspace,
  type InsertWorkspace,
  type Agent,
  type InsertAgent,
  type Assistant,
  type InsertAssistant,
  type MarketplaceItem,
  type InsertMarketplaceItem,
  type Purchase,
  type InsertPurchase,
  type TokenTransaction,
  type InsertTokenTransaction,
  type Template,
  type InsertTemplate,
  type Deployment,
  type InsertDeployment,
  type Analytics,
  type InsertAnalytics,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, like, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserTokenBalance(userId: string, amount: number): Promise<User>;
  updateUserStripeInfo(userId: string, customerId: string, subscriptionId: string): Promise<User>;

  // Workspace operations
  getUserWorkspaces(userId: string): Promise<Workspace[]>;
  createWorkspace(workspace: InsertWorkspace): Promise<Workspace>;
  getWorkspace(id: string): Promise<Workspace | undefined>;

  // Agent operations
  getUserAgents(userId: string, workspaceId?: string): Promise<Agent[]>;
  createAgent(agent: InsertAgent): Promise<Agent>;
  updateAgent(id: string, agent: Partial<InsertAgent>): Promise<Agent>;
  getAgent(id: string): Promise<Agent | undefined>;
  deleteAgent(id: string): Promise<void>;
  getPublishedAgents(): Promise<Agent[]>;

  // Assistant operations
  getUserAssistants(userId: string, workspaceId?: string): Promise<Assistant[]>;
  createAssistant(assistant: InsertAssistant): Promise<Assistant>;
  updateAssistant(id: string, assistant: Partial<InsertAssistant>): Promise<Assistant>;
  getAssistant(id: string): Promise<Assistant | undefined>;
  deleteAssistant(id: string): Promise<void>;
  getPublishedAssistants(): Promise<Assistant[]>;

  // Marketplace operations
  getMarketplaceItems(filters?: { category?: string; type?: string; search?: string }): Promise<MarketplaceItem[]>;
  createMarketplaceItem(item: InsertMarketplaceItem): Promise<MarketplaceItem>;
  updateMarketplaceItem(id: string, item: Partial<InsertMarketplaceItem>): Promise<MarketplaceItem>;
  getMarketplaceItem(id: string): Promise<MarketplaceItem | undefined>;
  getUserMarketplaceItems(userId: string): Promise<MarketplaceItem[]>;

  // Purchase operations
  createPurchase(purchase: InsertPurchase): Promise<Purchase>;
  getUserPurchases(userId: string): Promise<Purchase[]>;

  // Token operations
  createTokenTransaction(transaction: InsertTokenTransaction): Promise<TokenTransaction>;
  getUserTokenTransactions(userId: string): Promise<TokenTransaction[]>;

  // Template operations
  getTemplates(category?: string): Promise<Template[]>;
  createTemplate(template: InsertTemplate): Promise<Template>;
  getTemplate(id: string): Promise<Template | undefined>;
  updateTemplateUsageCount(id: string): Promise<void>;

  // Deployment operations
  createDeployment(deployment: InsertDeployment): Promise<Deployment>;
  getUserDeployments(userId: string): Promise<Deployment[]>;
  getDeployment(id: string): Promise<Deployment | undefined>;

  // Analytics operations
  createAnalyticsEntry(analytics: InsertAnalytics): Promise<Analytics>;
  getUserAnalytics(userId: string, itemId?: string): Promise<Analytics[]>;

  // Admin operations
  getAllUsers(): Promise<User[]>;
  getPendingMarketplaceItems(): Promise<MarketplaceItem[]>;
  getTotalRevenue(): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserTokenBalance(userId: string, amount: number): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ 
        tokenBalance: sql`${users.tokenBalance} + ${amount}`,
        updatedAt: new Date() 
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async updateUserStripeInfo(userId: string, customerId: string, subscriptionId: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Workspace operations
  async getUserWorkspaces(userId: string): Promise<Workspace[]> {
    return db.select().from(workspaces).where(eq(workspaces.ownerId, userId));
  }

  async createWorkspace(workspace: InsertWorkspace): Promise<Workspace> {
    const [created] = await db.insert(workspaces).values(workspace).returning();
    return created;
  }

  async getWorkspace(id: string): Promise<Workspace | undefined> {
    const [workspace] = await db.select().from(workspaces).where(eq(workspaces.id, id));
    return workspace;
  }

  // Agent operations
  async getUserAgents(userId: string, workspaceId?: string): Promise<Agent[]> {
    const conditions = [eq(agents.creatorId, userId)];
    if (workspaceId) {
      conditions.push(eq(agents.workspaceId, workspaceId));
    }
    return db.select().from(agents).where(and(...conditions)).orderBy(desc(agents.updatedAt));
  }

  async createAgent(agent: InsertAgent): Promise<Agent> {
    const [created] = await db.insert(agents).values(agent).returning();
    return created;
  }

  async updateAgent(id: string, agent: Partial<InsertAgent>): Promise<Agent> {
    const [updated] = await db
      .update(agents)
      .set({ ...agent, updatedAt: new Date() })
      .where(eq(agents.id, id))
      .returning();
    return updated;
  }

  async getAgent(id: string): Promise<Agent | undefined> {
    const [agent] = await db.select().from(agents).where(eq(agents.id, id));
    return agent;
  }

  async deleteAgent(id: string): Promise<void> {
    await db.delete(agents).where(eq(agents.id, id));
  }

  async getPublishedAgents(): Promise<Agent[]> {
    return db.select().from(agents).where(eq(agents.status, "published"));
  }

  // Assistant operations
  async getUserAssistants(userId: string, workspaceId?: string): Promise<Assistant[]> {
    const conditions = [eq(assistants.creatorId, userId)];
    if (workspaceId) {
      conditions.push(eq(assistants.workspaceId, workspaceId));
    }
    return db.select().from(assistants).where(and(...conditions)).orderBy(desc(assistants.updatedAt));
  }

  async createAssistant(assistant: InsertAssistant): Promise<Assistant> {
    const [created] = await db.insert(assistants).values(assistant).returning();
    return created;
  }

  async updateAssistant(id: string, assistant: Partial<InsertAssistant>): Promise<Assistant> {
    const [updated] = await db
      .update(assistants)
      .set({ ...assistant, updatedAt: new Date() })
      .where(eq(assistants.id, id))
      .returning();
    return updated;
  }

  async getAssistant(id: string): Promise<Assistant | undefined> {
    const [assistant] = await db.select().from(assistants).where(eq(assistants.id, id));
    return assistant;
  }

  async deleteAssistant(id: string): Promise<void> {
    await db.delete(assistants).where(eq(assistants.id, id));
  }

  async getPublishedAssistants(): Promise<Assistant[]> {
    return db.select().from(assistants).where(eq(assistants.status, "published"));
  }

  // Marketplace operations
  async getMarketplaceItems(filters?: { category?: string; type?: string; search?: string }): Promise<MarketplaceItem[]> {
    let query = db.select().from(marketplaceItems).where(eq(marketplaceItems.isApproved, true));
    
    const conditions = [eq(marketplaceItems.isApproved, true)];
    
    if (filters?.type) {
      conditions.push(eq(marketplaceItems.itemType, filters.type as any));
    }
    
    if (filters?.search) {
      conditions.push(
        or(
          like(marketplaceItems.name, `%${filters.search}%`),
          like(marketplaceItems.description, `%${filters.search}%`)
        )!
      );
    }
    
    return db.select().from(marketplaceItems).where(and(...conditions)).orderBy(desc(marketplaceItems.totalSales));
  }

  async createMarketplaceItem(item: InsertMarketplaceItem): Promise<MarketplaceItem> {
    const [created] = await db.insert(marketplaceItems).values(item).returning();
    return created;
  }

  async updateMarketplaceItem(id: string, item: Partial<InsertMarketplaceItem>): Promise<MarketplaceItem> {
    const [updated] = await db
      .update(marketplaceItems)
      .set({ ...item, updatedAt: new Date() })
      .where(eq(marketplaceItems.id, id))
      .returning();
    return updated;
  }

  async getMarketplaceItem(id: string): Promise<MarketplaceItem | undefined> {
    const [item] = await db.select().from(marketplaceItems).where(eq(marketplaceItems.id, id));
    return item;
  }

  async getUserMarketplaceItems(userId: string): Promise<MarketplaceItem[]> {
    return db.select().from(marketplaceItems).where(eq(marketplaceItems.creatorId, userId));
  }

  // Purchase operations
  async createPurchase(purchase: InsertPurchase): Promise<Purchase> {
    const [created] = await db.insert(purchases).values(purchase).returning();
    return created;
  }

  async getUserPurchases(userId: string): Promise<Purchase[]> {
    return db.select().from(purchases).where(eq(purchases.buyerId, userId)).orderBy(desc(purchases.createdAt));
  }

  // Token operations
  async createTokenTransaction(transaction: InsertTokenTransaction): Promise<TokenTransaction> {
    const [created] = await db.insert(tokenTransactions).values(transaction).returning();
    return created;
  }

  async getUserTokenTransactions(userId: string): Promise<TokenTransaction[]> {
    return db.select().from(tokenTransactions).where(eq(tokenTransactions.userId, userId)).orderBy(desc(tokenTransactions.createdAt));
  }

  // Template operations
  async getTemplates(category?: string): Promise<Template[]> {
    const query = db.select().from(templates);
    if (category) {
      return query.where(eq(templates.category, category));
    }
    return query.execute();
  }

  async createTemplate(template: InsertTemplate): Promise<Template> {
    const [created] = await db.insert(templates).values(template).returning();
    return created;
  }

  async getTemplate(id: string): Promise<Template | undefined> {
    const [template] = await db.select().from(templates).where(eq(templates.id, id));
    return template;
  }

  async updateTemplateUsageCount(id: string): Promise<void> {
    await db
      .update(templates)
      .set({ usageCount: sql`${templates.usageCount} + 1` })
      .where(eq(templates.id, id));
  }

  // Deployment operations
  async createDeployment(deployment: InsertDeployment): Promise<Deployment> {
    const [created] = await db.insert(deployments).values(deployment).returning();
    return created;
  }

  async getUserDeployments(userId: string): Promise<Deployment[]> {
    return db.select().from(deployments).where(eq(deployments.ownerId, userId));
  }

  async getDeployment(id: string): Promise<Deployment | undefined> {
    const [deployment] = await db.select().from(deployments).where(eq(deployments.id, id));
    return deployment;
  }

  // Analytics operations
  async createAnalyticsEntry(analyticsData: InsertAnalytics): Promise<Analytics> {
    const [created] = await db.insert(analytics).values(analyticsData).returning();
    return created;
  }

  async getUserAnalytics(userId: string, itemId?: string): Promise<Analytics[]> {
    const conditions = [eq(analytics.ownerId, userId)];
    if (itemId) {
      conditions.push(eq(analytics.itemId, itemId));
    }
    return db.select().from(analytics).where(and(...conditions)).orderBy(desc(analytics.date));
  }

  // Admin operations
  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async getPendingMarketplaceItems(): Promise<MarketplaceItem[]> {
    return db.select().from(marketplaceItems).where(eq(marketplaceItems.isApproved, false));
  }

  async getTotalRevenue(): Promise<number> {
    const result = await db
      .select({ total: sql<number>`sum(${purchases.price})` })
      .from(purchases);
    return Number(result[0]?.total || 0);
  }
}

export const storage = new DatabaseStorage();
