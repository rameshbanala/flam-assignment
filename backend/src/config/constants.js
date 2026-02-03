// Environment Configuration
export const CONFIG = {
  PORT: process.env.PORT || 3001,
  NODE_ENV: process.env.NODE_ENV || 'development',
  
  // Room limits
  MAX_USERS_PER_ROOM: parseInt(process.env.MAX_USERS_PER_ROOM) || 50,
  MAX_STROKES_PER_ROOM: parseInt(process.env.MAX_STROKES_PER_ROOM) || 10000,
  MAX_PATH_POINTS_PER_STROKE: parseInt(process.env.MAX_PATH_POINTS_PER_STROKE) || 5000,
  
  // Cleanup
  ROOM_CLEANUP_INTERVAL: parseInt(process.env.ROOM_CLEANUP_INTERVAL) || 60000, // 1 minute
  ROOM_INACTIVITY_TIMEOUT: parseInt(process.env.ROOM_INACTIVITY_TIMEOUT) || 300000, // 5 minutes
  
  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || 'info'
};

// Event Names - Client to Server
export const CLIENT_EVENTS = {
  JOIN_ROOM: 'join_room',
  LEAVE_ROOM: 'leave_room',
  STROKE_START: 'stroke_start',
  STROKE_MOVE: 'stroke_move',
  STROKE_END: 'stroke_end',
  CURSOR_MOVE: 'cursor_move',
  UNDO: 'undo',
  CLEAR_CANVAS: 'clear_canvas'
};

// Event Names - Server to Client
export const SERVER_EVENTS = {
  HISTORY_SYNC: 'history_sync',
  USER_JOINED: 'user_joined',
  USER_LEFT: 'user_left',
  USER_LIST: 'user_list',
  REMOTE_STROKE_START: 'remote_stroke_start',
  REMOTE_STROKE_MOVE: 'remote_stroke_move',
  REMOTE_STROKE_END: 'remote_stroke_end',
  REBUILD_CANVAS: 'rebuild_canvas',
  CURSOR_UPDATE: 'cursor_update',
  ERROR: 'error'
};

// Error Codes
export const ERROR_CODES = {
  ROOM_NOT_FOUND: 'ROOM_NOT_FOUND',
  ROOM_FULL: 'ROOM_FULL',
  NO_STROKES: 'NO_STROKES',
  INVALID_STROKE: 'INVALID_STROKE',
  UNAUTHORIZED: 'UNAUTHORIZED',
  STROKE_TOO_LONG: 'STROKE_TOO_LONG'
};

// Drawing Tools
export const TOOLS = {
  PEN: 'pen',
  ERASER: 'eraser',
  HIGHLIGHTER: 'highlighter'
};
