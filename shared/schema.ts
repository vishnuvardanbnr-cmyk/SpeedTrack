import { pgTable, text, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Minimal schema since we just need a welcome page
export const content = pgTable("content", {
  id: serial("id").primaryKey(),
  text: text("text").notNull(),
});

export const insertContentSchema = createInsertSchema(content).pick({
  text: true,
});

export type InsertContent = z.infer<typeof insertContentSchema>;
export type Content = typeof content.$inferSelect;
