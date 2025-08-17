import express from "express";
import cors from "cors";
import { createServer as createHttpServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Database
import { initializeDatabase } from "./db.js";

// Services
import { initializeWebSocketService } from "./services/websocketService.js";

// Routes
import { getUsers, getUserById, createUser, updateUser, deleteUser, loginUser, getUserStats, verifyUserToken } from "./routes/users.js";
import { getStreams, getStreamById, createStream, updateStream, deleteStream, toggleStreamStatus, recordStreamAnalytics, getStreamStats, getStreamAnalytics, bulkUpdateStreams } from "./routes/streams.js";
import { startStreamIngest, stopStreamIngest, restartStreamIngest, getStreamMetrics, getActiveStreams, healthCheckStreams, autoStartStreams, getIngestStatus } from "./routes/ingest.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors({
    origin: ["http://localhost:8080", "http://localhost:3000"],
    credentials: true
  }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Serve static files (for HLS/DASH streams)
  app.use('/streams', express.static(path.join(process.cwd(), 'public', 'streams')));
  
  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ 
      status: 'healthy', 
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memoryUsage: process.memoryUsage()
    });
  });

  // Authentication routes
  app.post('/api/auth/login', loginUser);
  app.post('/api/auth/verify', verifyUserToken);

  // User management routes
  app.get('/api/users', getUsers);
  app.get('/api/users/stats', getUserStats);
  app.get('/api/users/:id', getUserById);
  app.post('/api/users', createUser);
  app.put('/api/users/:id', updateUser);
  app.delete('/api/users/:id', deleteUser);

  // Stream management routes
  app.get('/api/streams', getStreams);
  app.get('/api/streams/stats', getStreamStats);
  app.get('/api/streams/:id', getStreamById);
  app.get('/api/streams/:id/analytics', getStreamAnalytics);
  app.post('/api/streams', createStream);
  app.put('/api/streams/:id', updateStream);
  app.delete('/api/streams/:id', deleteStream);
  app.post('/api/streams/:id/toggle', toggleStreamStatus);
  app.post('/api/streams/:id/analytics', recordStreamAnalytics);
  app.put('/api/streams/bulk', bulkUpdateStreams);

  // Ingest service routes
  app.post('/api/ingest/start', startStreamIngest);
  app.post('/api/ingest/stop', stopStreamIngest);
  app.post('/api/ingest/restart', restartStreamIngest);
  app.get('/api/ingest/status', getIngestStatus);
  app.get('/api/ingest/active', getActiveStreams);
  app.get('/api/ingest/health', healthCheckStreams);
  app.post('/api/ingest/auto-start', autoStartStreams);
  app.get('/api/ingest/metrics/:streamId', getStreamMetrics);

  // Legacy ping endpoint
  app.get("/api/ping", (req, res) => {
    res.json({ message: "pong" });
  });

  // Error handling middleware
  app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Server error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  });

  return app;
}

async function startServer() {
  try {
    console.log('🚀 Starting StreamManager Pro Server...');

    // Initialize database connection
    await initializeDatabase();

    // Create Express app
    const app = createServer();

    // Create HTTP server
    const httpServer = createHttpServer(app);

    // Initialize WebSocket service
    const websocketService = initializeWebSocketService(httpServer);
    console.log('🔌 WebSocket service initialized');

    // Get port from environment or default to 8080
    const PORT = process.env.PORT || 8080;

    // Start server
    httpServer.listen(PORT, () => {
      console.log(`
🎉 StreamManager Pro Server is running!

📍 Server URL: http://localhost:${PORT}
🔌 WebSocket: ws://localhost:${PORT}
📊 Health Check: http://localhost:${PORT}/api/health
📺 Stream Files: http://localhost:${PORT}/streams/

🛠️ API Endpoints:
   Auth: /api/auth/login, /api/auth/verify
   Users: /api/users (GET, POST, PUT, DELETE)
   Streams: /api/streams (GET, POST, PUT, DELETE)
   Ingest: /api/ingest/* (stream control)
   
���� Real-time Features:
   ✅ WebSocket connections
   ✅ Live stream monitoring
   ✅ Real-time analytics
   ✅ System alerts
   ✅ User notifications

🎯 Environment: ${process.env.NODE_ENV || 'development'}
      `);
    });

    // Graceful shutdown
    process.on('SIGTERM', async () => {
      console.log('🛑 Received SIGTERM, shutting down gracefully...');
      
      // Close HTTP server
      httpServer.close(() => {
        console.log('✅ HTTP server closed');
        process.exit(0);
      });
      
      // Force close after 10 seconds
      setTimeout(() => {
        console.log('❌ Force closing server');
        process.exit(1);
      }, 10000);
    });

    process.on('SIGINT', async () => {
      console.log('🛑 Received SIGINT, shutting down gracefully...');
      
      httpServer.close(() => {
        console.log('✅ HTTP server closed');
        process.exit(0);
      });
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      console.error('💥 Uncaught Exception:', error);
      process.exit(1);
    });

    process.on('unhandledRejection', (reason, promise) => {
      console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
      process.exit(1);
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Only start the server when running directly (not when imported)
if (import.meta.url === `file://${process.argv[1]}`) {
  startServer();
}
