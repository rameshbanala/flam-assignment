import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { CONFIG } from './src/config/constants.js';
import RoomManager from './src/managers/RoomManager.js';
import StateManager from './src/managers/StateManager.js';
import UserManager from './src/managers/UserManager.js';
import { setupConnectionHandler } from './src/handlers/connectionHandler.js';
import { setupDrawingHandler } from './src/handlers/drawingHandler.js';
import { setupUndoHandler } from './src/handlers/undoHandler.js';
import { setupCursorHandler } from './src/handlers/cursorHandler.js';
import logger from './src/utils/logger.js';

// Initialize Express app
const app = express();
const httpServer = createServer(app);

// Initialize Socket.io with CORS
const io = new Server(httpServer, {
  cors: {
    origin: '*', // Configure this for production
    methods: ['GET', 'POST']
  }
});

// Initialize managers
const roomManager = new RoomManager();
const stateManager = new StateManager(roomManager);
const userManager = new UserManager();

const managers = {
  roomManager,
  stateManager,
  userManager
};

// Health check endpoint
app.get('/health', (req, res) => {
  const stats = roomManager.getStats();
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: Date.now(),
    stats: {
      rooms: stats.totalRooms,
      users: stats.totalUsers,
      strokes: stats.totalStrokes
    },
    memory: {
      heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + ' MB',
      heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + ' MB'
    }
  });
});

// Stats endpoint
app.get('/stats', (req, res) => {
  const stats = roomManager.getStats();
  res.json(stats);
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Collaborative Drawing Backend',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/health',
      stats: '/stats'
    }
  });
});

// Socket.io connection handling
io.on('connection', (socket) => {
  // Setup all event handlers
  setupConnectionHandler(io, socket, managers);
  setupDrawingHandler(io, socket, managers);
  setupUndoHandler(io, socket, managers);
  setupCursorHandler(io, socket, managers);
});

// Start server
httpServer.listen(CONFIG.PORT, () => {
  logger.info('Server started', {
    port: CONFIG.PORT,
    env: CONFIG.NODE_ENV,
    config: {
      maxUsersPerRoom: CONFIG.MAX_USERS_PER_ROOM,
      maxStrokesPerRoom: CONFIG.MAX_STROKES_PER_ROOM,
      maxPathPointsPerStroke: CONFIG.MAX_PATH_POINTS_PER_STROKE,
      roomCleanupInterval: CONFIG.ROOM_CLEANUP_INTERVAL,
      roomInactivityTimeout: CONFIG.ROOM_INACTIVITY_TIMEOUT
    }
  });
  console.log(`\n🚀 Server running on http://localhost:${CONFIG.PORT}`);
  console.log(`📊 Health check: http://localhost:${CONFIG.PORT}/health`);
  console.log(`📈 Stats: http://localhost:${CONFIG.PORT}/stats\n`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  httpServer.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  httpServer.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', {
    error: error.message,
    stack: error.stack
  });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled rejection', {
    reason,
    promise
  });
});

export default httpServer;
