import { CLIENT_EVENTS, SERVER_EVENTS } from '../config/constants.js';
import logger from '../utils/logger.js';

/**
 * Cursor Handler
 * Handles cursor position updates for ghost cursors
 */
export function setupCursorHandler(io, socket, managers) {
  const { userManager } = managers;

  /**
   * Handle cursor move
   */
  socket.on(CLIENT_EVENTS.CURSOR_MOVE, (data) => {
    try {
      const { roomId, x, y } = data;
      const userId = socket.userId;

      // Update user cursor position
      userManager.updateCursor(socket.id, x, y);

      // Broadcast to others only (NOT sender)
      // This is ephemeral data, not stored in state
      socket.to(roomId).emit(SERVER_EVENTS.CURSOR_UPDATE, {
        userId,
        x,
        y
      });

    } catch (error) {
      logger.error('Error in cursor_move', {
        error: error.message,
        stack: error.stack
      });
      // Don't emit error for cursor updates (non-critical)
    }
  });
}
