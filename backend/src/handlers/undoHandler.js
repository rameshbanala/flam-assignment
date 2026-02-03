import { CLIENT_EVENTS, SERVER_EVENTS, ERROR_CODES } from '../config/constants.js';
import logger from '../utils/logger.js';

/**
 * Undo Handler
 * Handles undo operations with global canvas rebuild
 */
export function setupUndoHandler(io, socket, managers) {
  const { roomManager, stateManager } = managers;

  /**
   * Handle undo
   */
  socket.on(CLIENT_EVENTS.UNDO, (data) => {
    try {
      const { roomId } = data;
      const userId = socket.userId;

      // Validate room exists
      const room = roomManager.getRoom(roomId);
      if (!room) {
        socket.emit(SERVER_EVENTS.ERROR, {
          code: ERROR_CODES.ROOM_NOT_FOUND,
          message: 'Room not found'
        });
        return;
      }

      // Perform undo
      const result = stateManager.undoLastUserStroke(roomId, userId);

      if (!result.success) {
        socket.emit(SERVER_EVENTS.ERROR, result.error);
        return;
      }

      // Trigger full rebuild for ALL users (including sender)
      // This ensures deterministic state across all clients
      io.to(roomId).emit(SERVER_EVENTS.REBUILD_CANVAS, {
        strokes: result.updatedHistory.map(s => s.toJSON()),
        removedStrokeId: result.removedStroke.strokeId
      });

      logger.info('Undo performed', {
        userId,
        roomId,
        removedStrokeId: result.removedStroke.strokeId,
        remainingStrokes: result.updatedHistory.length
      });

    } catch (error) {
      logger.error('Error in undo', {
        error: error.message,
        stack: error.stack
      });
      socket.emit(SERVER_EVENTS.ERROR, {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: 'Failed to undo'
      });
    }
  });

  /**
   * Handle clear canvas (optional admin feature)
   */
  socket.on(CLIENT_EVENTS.CLEAR_CANVAS, (data) => {
    try {
      const { roomId } = data;

      // Validate room exists
      const room = roomManager.getRoom(roomId);
      if (!room) {
        socket.emit(SERVER_EVENTS.ERROR, {
          code: ERROR_CODES.ROOM_NOT_FOUND,
          message: 'Room not found'
        });
        return;
      }

      // Clear history
      const result = stateManager.clearHistory(roomId);

      if (!result.success) {
        socket.emit(SERVER_EVENTS.ERROR, result.error);
        return;
      }

      // Trigger rebuild with empty history
      io.to(roomId).emit(SERVER_EVENTS.REBUILD_CANVAS, {
        strokes: [],
        cleared: true
      });

      logger.info('Canvas cleared', {
        userId: socket.userId,
        roomId,
        clearedStrokes: result.clearedStrokes
      });

    } catch (error) {
      logger.error('Error in clear_canvas', {
        error: error.message,
        stack: error.stack
      });
      socket.emit(SERVER_EVENTS.ERROR, {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: 'Failed to clear canvas'
      });
    }
  });
}
