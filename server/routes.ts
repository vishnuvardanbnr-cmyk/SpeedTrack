import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";

const execAsync = promisify(exec);

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get(api.greeting.get.path, async (req, res) => {
    const greeting = await storage.getGreeting();
    res.json(greeting);
  });

  // Endpoint to download full source code as zip
  app.get('/api/download-source', async (req, res) => {
    try {
      const projectRoot = process.cwd();
      const zipPath = '/tmp/speedtrack-source.zip';
      
      // Create zip excluding node_modules, .git, and other unnecessary files
      const excludePatterns = [
        'node_modules/*',
        '.git/*',
        'dist/*',
        '.cache/*',
        '*.log',
        '.replit',
        'replit.nix',
        '.config/*',
        'attached_assets/*',
        '/tmp/*'
      ].map(p => `-x "${p}"`).join(' ');
      
      // Remove old zip if exists
      if (fs.existsSync(zipPath)) {
        fs.unlinkSync(zipPath);
      }
      
      // Create zip file
      await execAsync(`cd "${projectRoot}" && zip -r "${zipPath}" . ${excludePatterns}`);
      
      // Send the zip file
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename=speedtrack-source.zip');
      
      const fileStream = fs.createReadStream(zipPath);
      fileStream.pipe(res);
      
      fileStream.on('end', () => {
        // Clean up zip file after sending
        fs.unlink(zipPath, () => {});
      });
    } catch (error: any) {
      console.error('Error creating source zip:', error);
      res.status(500).json({ error: 'Failed to create source archive', details: error.message });
    }
  });

  return httpServer;
}
