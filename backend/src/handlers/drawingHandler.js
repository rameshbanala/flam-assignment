import { Stroke } from '../models/Stroke.js';
import { CLIENT_EVENTS, SERVER_EVENTS, ERROR_CODES } from '../config/constants.js';
import { generateId } from '../utils/idGenerator.js';
import logger from '../utils/logger.js';

/**
 * Drawing Handler
 * Handles stroke start, move, and end events
 */
export function setupDrawingHandler(io, socket, managers) {
  const { roomManager, stateManager } = managers;

  /**
   * Handle stroke start
   */
  socket.on(CLIENT_EVENTS.STROKE_START, (data) => {
    try {
      const { roomId, x, y, style } = data;

      // Validate room exists
      const room = roomManager.getRoom(roomId);
      if (!room) {
        socket.emit(SERVER_EVENTS.ERROR, {
          code: ERROR_CODES.ROOM_NOT_FOUND,
          message: 'Room not found'
        });
        return;
      }

      // Create new stroke
      const strokeId = generateId();
      const stroke = new Stroke(strokeId, socket.userId, roomId, style);
      
      // Add initial point
      stroke.addPoint(x, y);

      // Add to state
      const result = stateManager.addStroke(roomId, stroke);

      if (!result.success) {
        socket.emit(SERVER_EVENTS.ERROR, result.error);
        return;
      }

      // Send strokeId back to sender so they can use it for stroke_move/stroke_end
      socket.emit('stroke_started', {
        strokeId: strokeId
      });

      // Broadcast to others (NOT sender)
      socket.to(roomId).emit(SERVER_EVENTS.REMOTE_STROKE_START, {
        stroke: stroke.toJSON()
      });

      logger.debug('Stroke started', {
        strokeId,
        userId: socket.userId,
        roomId,
        style
      });

    } catch (error) {
      logger.error('Error in stroke_start', {
        error: error.message,
        stack: error.stack
      });
      socket.emit(SERVER_EVENTS.ERROR, {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: 'Failed to start stroke'
      });
    }
  });

  /**
   * Handle stroke move
   */
  socket.on(CLIENT_EVENTS.STROKE_MOVE, (data) => {
    try {
      const { roomId, strokeId, x, y } = data;

      // Validate room exists
      const room = roomManager.getRoom(roomId);
      if (!room) {
        socket.emit(SERVER_EVENTS.ERROR, {
          code: ERROR_CODES.ROOM_NOT_FOUND,
          message: 'Room not found'
        });
        return;
      }

      // Get the stroke
      const stroke = stateManager.getStroke(roomId, strokeId);
      
      if (!stroke) {
        socket.emit(SERVER_EVENTS.ERROR, {
          code: ERROR_CODES.INVALID_STROKE,
          message: 'Stroke not found'
        });
        return;
      }

      // SECURITY: Validate stroke ownership
      if (stroke.userId !== socket.userId) {
        logger.warn('Unauthorized stroke modification attempt', {
          strokeId,
          strokeOwner: stroke.userId,
          attacker: socket.userId
        });
        socket.emit(SERVER_EVENTS.ERROR, {
          code: ERROR_CODES.UNAUTHORIZED,
          message: 'You can only modify your own strokes'
        });
        return;
      }

      // Update stroke
      const result = stateManager.updateStroke(roomId, strokeId, { x, y });

      if (!result.success) {
        // If auto-completed due to length, notify sender
        if (result.autoCompleted) {
          socket.emit(SERVER_EVENTS.REMOTE_STROKE_END, { strokeId });
        }
        return;
      }

      // Broadcast to others (NOT sender)
      socket.to(roomId).emit(SERVER_EVENTS.REMOTE_STROKE_MOVE, {
        strokeId,
        x,
        y
      });

    } catch (error) {
      logger.error('Error in stroke_move', {
        error: error.message,
        stack: error.stack
      });
    }
  });

  /**
   * Handle stroke end
   */
  socket.on(CLIENT_EVENTS.STROKE_END, (data) => {
    try {
      const { roomId, strokeId } = data;

      // Validate room exists
      const room = roomManager.getRoom(roomId);
      if (!room) {
        socket.emit(SERVER_EVENTS.ERROR, {
          code: ERROR_CODES.ROOM_NOT_FOUND,
          message: 'Room not found'
        });
        return;
      }

      // Get the stroke
      const stroke = stateManager.getStroke(roomId, strokeId);
      
      if (!stroke) {
        socket.emit(SERVER_EVENTS.ERROR, {
          code: ERROR_CODES.INVALID_STROKE,
          message: 'Stroke not found'
        });
        return;
      }

      // SECURITY: Validate stroke ownership
      if (stroke.userId !== socket.userId) {
        logger.warn('Unauthorized stroke completion attempt', {
          strokeId,
          strokeOwner: stroke.userId,
          attacker: socket.userId
        });
        socket.emit(SERVER_EVENTS.ERROR, {
          code: ERROR_CODES.UNAUTHORIZED,
          message: 'You can only complete your own strokes'
        });
        return;
      }

      // Complete stroke
      const result = stateManager.completeStroke(roomId, strokeId);

      if (!result.success) {
        socket.emit(SERVER_EVENTS.ERROR, result.error);
        return;
      }

      // Broadcast to others (NOT sender)
      socket.to(roomId).emit(SERVER_EVENTS.REMOTE_STROKE_END, {
        strokeId
      });

      logger.debug('Stroke completed', {
        strokeId,
        userId: socket.userId,
        roomId,
        pathLength: stroke.getPathLength()
      });

    } catch (error) {
      logger.error('Error in stroke_end', {
        error: error.message,
        stack: error.stack
      });
      socket.emit(SERVER_EVENTS.ERROR, {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: 'Failed to complete stroke'
      });
    }
  });
}
