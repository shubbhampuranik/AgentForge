import { sql, relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  decimal,
  boolean,
  pgEnum,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role", { enum: ["admin", "creator", "buyer"] }).notNull().default("creator"),
  plan: varchar("plan", { enum: ["free", "pro", "enterprise"] }).notNull().default("free"),
  tokenBalance: integer("token_balance").notNull().default(0),
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const workspaces = pgTable("workspaces", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  ownerId: varchar("owner_id").references(() => users.id).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const agentStatusEnum = pgEnum("agent_status", ["draft", "published", "private", "archived"]);

export const agents = pgTable("agents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  creatorId: varchar("creator_id").references(() => users.id).notNull(),
  workspaceId: varchar("workspace_id").references(() => workspaces.id).notNull(),
  status: agentStatusEnum("status").notNull().default("draft"),
  flowConfig: jsonb("flow_config"), // Visual flow configuration
  promptConfig: jsonb("prompt_config"), // Text-to-agent configuration
  toolsConfig: jsonb("tools_config"), // Tool integrations
  memoryConfig: jsonb("memory_config"), // Memory settings
  inputVariables: jsonb("input_variables"), // Input schema
  outputVariables: jsonb("output_variables"), // Output schema
  deploymentUrl: varchar("deployment_url"),
  price: decimal("price", { precision: 10, scale: 2 }).default("0"),
  tokenCost: integer("token_cost").default(0),
  tags: text("tags").array(),
  version: varchar("version").notNull().default("1.0.0"),
  isTemplate: boolean("is_template").default(false),
  templateCategory: varchar("template_category"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const assistants = pgTable("assistants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  creatorId: varchar("creator_id").references(() => users.id).notNull(),
  workspaceId: varchar("workspace_id").references(() => workspaces.id).notNull(),
  status: agentStatusEnum("status").notNull().default("draft"),
  systemPrompt: text("system_prompt"),
  intents: jsonb("intents"), // Predefined intents and responses
  dynamicComponents: jsonb("dynamic_components"), // Buttons, carousels, rich cards
  knowledgeBase: jsonb("knowledge_base"), // PDF, website crawl, custom input
  channels: jsonb("channels"), // Web widget, URL, WhatsApp
  price: decimal("price", { precision: 10, scale: 2 }).default("0"),
  tokenCost: integer("token_cost").default(0),
  tags: text("tags").array(),
  version: varchar("version").notNull().default("1.0.0"),
  isTemplate: boolean("is_template").default(false),
  templateCategory: varchar("template_category"),
  publicUrl: varchar("public_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const marketplaceItems = pgTable("marketplace_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  itemType: varchar("item_type", { enum: ["agent", "assistant"] }).notNull(),
  itemId: varchar("item_id").notNull(), // References agents.id or assistants.id
  name: varchar("name").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  tokenCost: integer("token_cost").default(0),
  creatorId: varchar("creator_id").references(() => users.id).notNull(),
  tags: text("tags").array(),
  rating: decimal("rating", { precision: 3, scale: 2 }).default("0"),
  totalSales: integer("total_sales").default(0),
  demoUrl: varchar("demo_url"),
  isApproved: boolean("is_approved").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const purchases = pgTable("purchases", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  buyerId: varchar("buyer_id").references(() => users.id).notNull(),
  marketplaceItemId: varchar("marketplace_item_id").references(() => marketplaceItems.id).notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  tokensCost: integer("tokens_cost").default(0),
  paymentMethod: varchar("payment_method", { enum: ["tokens", "subscription", "stripe"] }).notNull(),
  transactionId: varchar("transaction_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const tokenTransactions = pgTable("token_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  amount: integer("amount").notNull(), // Positive for credit, negative for debit
  type: varchar("type", { enum: ["purchase", "usage", "earning", "refund"] }).notNull(),
  description: text("description"),
  relatedId: varchar("related_id"), // Related transaction/purchase ID
  balanceAfter: integer("balance_after").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const templates = pgTable("templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  category: varchar("category").notNull(), // lead gen, support bot, AI tutor, etc.
  type: varchar("type", { enum: ["agent", "assistant"] }).notNull(),
  config: jsonb("config").notNull(), // Template configuration
  creatorId: varchar("creator_id").references(() => users.id).notNull(),
  isOfficial: boolean("is_official").default(false),
  usageCount: integer("usage_count").default(0),
  tags: text("tags").array(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const deployments = pgTable("deployments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  itemType: varchar("item_type", { enum: ["agent", "assistant"] }).notNull(),
  itemId: varchar("item_id").notNull(),
  ownerId: varchar("owner_id").references(() => users.id).notNull(),
  deploymentType: varchar("deployment_type", { enum: ["iframe", "api", "whatsapp"] }).notNull(),
  apiKey: varchar("api_key"),
  endpointUrl: varchar("endpoint_url"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const analytics = pgTable("analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  itemType: varchar("item_type", { enum: ["agent", "assistant"] }).notNull(),
  itemId: varchar("item_id").notNull(),
  ownerId: varchar("owner_id").references(() => users.id).notNull(),
  date: timestamp("date").notNull(),
  usageCount: integer("usage_count").default(0),
  tokenUsage: integer("token_usage").default(0),
  revenue: decimal("revenue", { precision: 10, scale: 2 }).default("0"),
  uniqueUsers: integer("unique_users").default(0),
});

// Relations
export const userRelations = relations(users, ({ many }) => ({
  workspaces: many(workspaces),
  agents: many(agents),
  assistants: many(assistants),
  marketplaceItems: many(marketplaceItems),
  purchases: many(purchases),
  tokenTransactions: many(tokenTransactions),
  templates: many(templates),
  deployments: many(deployments),
}));

export const workspaceRelations = relations(workspaces, ({ one, many }) => ({
  owner: one(users, {
    fields: [workspaces.ownerId],
    references: [users.id],
  }),
  agents: many(agents),
  assistants: many(assistants),
}));

export const agentRelations = relations(agents, ({ one }) => ({
  creator: one(users, {
    fields: [agents.creatorId],
    references: [users.id],
  }),
  workspace: one(workspaces, {
    fields: [agents.workspaceId],
    references: [workspaces.id],
  }),
}));

export const assistantRelations = relations(assistants, ({ one }) => ({
  creator: one(users, {
    fields: [assistants.creatorId],
    references: [users.id],
  }),
  workspace: one(workspaces, {
    fields: [assistants.workspaceId],
    references: [workspaces.id],
  }),
}));

export const marketplaceItemRelations = relations(marketplaceItems, ({ one }) => ({
  creator: one(users, {
    fields: [marketplaceItems.creatorId],
    references: [users.id],
  }),
}));

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export type InsertWorkspace = typeof workspaces.$inferInsert;
export type Workspace = typeof workspaces.$inferSelect;

export type InsertAgent = typeof agents.$inferInsert;
export type Agent = typeof agents.$inferSelect;

export type InsertAssistant = typeof assistants.$inferInsert;
export type Assistant = typeof assistants.$inferSelect;

export type InsertMarketplaceItem = typeof marketplaceItems.$inferInsert;
export type MarketplaceItem = typeof marketplaceItems.$inferSelect;

export type InsertPurchase = typeof purchases.$inferInsert;
export type Purchase = typeof purchases.$inferSelect;

export type InsertTokenTransaction = typeof tokenTransactions.$inferInsert;
export type TokenTransaction = typeof tokenTransactions.$inferSelect;

export type InsertTemplate = typeof templates.$inferInsert;
export type Template = typeof templates.$inferSelect;

export type InsertDeployment = typeof deployments.$inferInsert;
export type Deployment = typeof deployments.$inferSelect;

export type InsertAnalytics = typeof analytics.$inferInsert;
export type Analytics = typeof analytics.$inferSelect;

// Zod schemas
export const insertWorkspaceSchema = createInsertSchema(workspaces).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAgentSchema = createInsertSchema(agents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAssistantSchema = createInsertSchema(assistants).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMarketplaceItemSchema = createInsertSchema(marketplaceItems).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTemplateSchema = createInsertSchema(templates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
