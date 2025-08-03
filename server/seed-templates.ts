import { db } from "./db";
import { templates, users } from "@shared/schema";

const sampleTemplates = [
  {
    name: "Customer Support Bot",
    description: "A friendly customer support assistant that can handle common inquiries, escalate complex issues, and maintain conversation context.",
    category: "customer-support",
    type: "assistant",
    tags: ["support", "chat", "automation"],
    isOfficial: true,
    config: {
      systemPrompt: "You are a helpful customer support assistant. Always be polite, empathetic, and solution-oriented. If you cannot resolve an issue, offer to escalate to a human agent.",
      intents: [
        { name: "order_status", description: "Check order status" },
        { name: "return_policy", description: "Explain return policy" },
        { name: "technical_support", description: "Provide technical help" }
      ],
      dynamicComponents: {
        greeting: "Hello! How can I help you today?",
        escalationMessage: "Let me connect you with a human agent who can better assist you."
      }
    },
    usageCount: 245,
    creatorId: "system",
  },
  {
    name: "Sales Lead Qualifier",
    description: "An intelligent agent that qualifies potential leads through natural conversation and scores them based on predefined criteria.",
    category: "sales",
    type: "agent",
    tags: ["sales", "leads", "qualification"],
    isOfficial: true,
    config: {
      nodes: [
        { id: "start", type: "trigger", data: { event: "new_conversation" } },
        { id: "qualify", type: "llm", data: { prompt: "Ask qualifying questions about budget, timeline, and needs" } },
        { id: "score", type: "function", data: { script: "calculateLeadScore(responses)" } },
        { id: "route", type: "condition", data: { condition: "score > 70" } }
      ],
      connections: [
        { from: "start", to: "qualify" },
        { from: "qualify", to: "score" },
        { from: "score", to: "route" }
      ]
    },
    usageCount: 189,
    creatorId: "system",
  },
  {
    name: "Content Writer Assistant",
    description: "A creative writing assistant that helps generate blog posts, marketing copy, and social media content with your brand voice.",
    category: "content",
    type: "assistant",
    tags: ["writing", "content", "marketing"],
    isOfficial: true,
    config: {
      systemPrompt: "You are a professional content writer. Create engaging, SEO-friendly content that matches the user's brand voice and target audience. Always ask for clarification on tone, audience, and key messages.",
      intents: [
        { name: "blog_post", description: "Write blog posts" },
        { name: "social_media", description: "Create social media content" },
        { name: "email_copy", description: "Write email marketing copy" }
      ],
      dynamicComponents: {
        toneOptions: ["professional", "casual", "friendly", "authoritative"],
        audienceTypes: ["B2B", "B2C", "technical", "general"]
      }
    },
    usageCount: 167,
    creatorId: "system",
  },
  {
    name: "Meeting Scheduler",
    description: "An intelligent scheduling agent that can coordinate meetings, check availability, and send calendar invites automatically.",
    category: "productivity",
    type: "agent",
    tags: ["scheduling", "calendar", "automation"],
    isOfficial: true,
    config: {
      nodes: [
        { id: "start", type: "trigger", data: { event: "schedule_request" } },
        { id: "check_availability", type: "api", data: { endpoint: "/api/calendar/check" } },
        { id: "propose_times", type: "llm", data: { prompt: "Suggest 3 available time slots" } },
        { id: "confirm", type: "human", data: { message: "Please confirm your preferred time" } },
        { id: "create_event", type: "api", data: { endpoint: "/api/calendar/create" } }
      ],
      connections: [
        { from: "start", to: "check_availability" },
        { from: "check_availability", to: "propose_times" },
        { from: "propose_times", to: "confirm" },
        { from: "confirm", to: "create_event" }
      ]
    },
    usageCount: 134,
    creatorId: "system",
  },
  {
    name: "Education Tutor",
    description: "A patient and knowledgeable tutor that adapts to different learning styles and provides personalized explanations.",
    category: "education",
    type: "assistant",
    tags: ["education", "tutor", "learning"],
    isOfficial: true,
    config: {
      systemPrompt: "You are a patient and encouraging tutor. Adapt your teaching style to the student's learning preferences. Break down complex topics into digestible chunks and provide examples.",
      intents: [
        { name: "explain_concept", description: "Explain difficult concepts" },
        { name: "practice_problems", description: "Generate practice exercises" },
        { name: "study_plan", description: "Create study schedules" }
      ],
      dynamicComponents: {
        learningStyles: ["visual", "auditory", "kinesthetic"],
        subjects: ["math", "science", "language", "history"]
      }
    },
    usageCount: 98,
    creatorId: "system",
  },
  {
    name: "Data Analysis Assistant",
    description: "A powerful assistant that can analyze datasets, generate insights, and create visualizations from your data.",
    category: "productivity",
    type: "agent",
    tags: ["data", "analytics", "insights"],
    isOfficial: true,
    config: {
      nodes: [
        { id: "start", type: "trigger", data: { event: "data_upload" } },
        { id: "validate", type: "function", data: { script: "validateDataFormat(data)" } },
        { id: "analyze", type: "llm", data: { prompt: "Identify patterns and insights in the data" } },
        { id: "visualize", type: "function", data: { script: "generateCharts(insights)" } },
        { id: "report", type: "llm", data: { prompt: "Create a summary report with recommendations" } }
      ],
      connections: [
        { from: "start", to: "validate" },
        { from: "validate", to: "analyze" },
        { from: "analyze", to: "visualize" },
        { from: "visualize", to: "report" }
      ]
    },
    usageCount: 76,
    creatorId: "system",
  },
];

export async function seedTemplates() {
  try {
    console.log("Seeding templates...");
    
    // Get the first user to use as creator
    const [firstUser] = await db.select().from(users).limit(1);
    
    if (!firstUser) {
      console.log("No users found, skipping template seeding");
      return;
    }
    
    for (const template of sampleTemplates) {
      await db.insert(templates).values({
        ...template,
        creatorId: firstUser.id
      }).onConflictDoNothing();
    }
    
    console.log("Templates seeded successfully!");
  } catch (error) {
    console.error("Error seeding templates:", error);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedTemplates().then(() => process.exit(0));
}