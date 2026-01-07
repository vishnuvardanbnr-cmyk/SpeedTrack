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

  // Endpoint to download full source code as tar.gz
  app.get('/api/download-source', async (req, res) => {
    try {
      const projectRoot = process.cwd();
      const tarPath = '/tmp/speedtrack-source.tar.gz';
      
      // Remove old tar if exists
      if (fs.existsSync(tarPath)) {
        fs.unlinkSync(tarPath);
      }
      
      // Create tar.gz file excluding unnecessary files
      const excludePatterns = [
        '--exclude=node_modules',
        '--exclude=.git',
        '--exclude=dist',
        '--exclude=.cache',
        '--exclude=*.log',
        '--exclude=.replit',
        '--exclude=replit.nix',
        '--exclude=.config',
        '--exclude=attached_assets',
        '--exclude=.upm'
      ].join(' ');
      
      await execAsync(`cd "${projectRoot}" && tar ${excludePatterns} -czf "${tarPath}" .`);
      
      // Send the tar.gz file
      res.setHeader('Content-Type', 'application/gzip');
      res.setHeader('Content-Disposition', 'attachment; filename=speedtrack-source.tar.gz');
      
      const fileStream = fs.createReadStream(tarPath);
      fileStream.pipe(res);
      
      fileStream.on('end', () => {
        // Clean up tar file after sending
        fs.unlink(tarPath, () => {});
      });
    } catch (error: any) {
      console.error('Error creating source archive:', error);
      res.status(500).json({ error: 'Failed to create source archive', details: error.message });
    }
  });

  return httpServer;
}
