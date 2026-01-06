import { type Content, type InsertContent } from "@shared/schema";

export interface IStorage {
  getGreeting(): Promise<{ message: string }>;
}

export class MemStorage implements IStorage {
  async getGreeting(): Promise<{ message: string }> {
    return { message: "Welcome to the application!" };
  }
}

export const storage = new MemStorage();
