import { db } from "./db";
import { workspaces, users } from "@shared/schema";

const sampleWorkspaces = [
  {
    name: "Personal Projects",
    description: "My personal AI agents and assistants for productivity and learning",
  },
  {
    name: "Business Solutions",
    description: "Customer support and sales automation tools for my business",
  },
  {
    name: "Creative Studio",
    description: "Content creation and marketing assistance workspace",
  },
];

export async function seedWorkspaces() {
  try {
    console.log("Seeding workspaces...");
    
    // Get the first user to use as workspace owner
    const [firstUser] = await db.select().from(users).limit(1);
    
    if (!firstUser) {
      console.log("No users found, skipping workspace seeding");
      return;
    }
    
    for (const workspace of sampleWorkspaces) {
      await db.insert(workspaces).values({
        ...workspace,
        ownerId: firstUser.id
      }).onConflictDoNothing();
    }
    
    console.log("Workspaces seeded successfully!");
  } catch (error) {
    console.error("Error seeding workspaces:", error);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedWorkspaces().then(() => process.exit(0));
}