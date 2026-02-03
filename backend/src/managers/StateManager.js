import { Stroke } from '../models/Stroke.js';
import { CONFIG, ERROR_CODES } from '../config/constants.js';
import logger from '../utils/logger.js';

/**
 * StateManager
 * Manages stroke history and state operations (event sourcing)
 */
class StateManager {
  constructor(roomManager) {
    this.roomManager = roomManager;
  }

  /**
   * Add a new stroke to room history
   * @param {string} roomId
   * @param {Stroke} stroke
   * @returns {Object} Result with success status
   */
  addStroke(roomId, stroke) {
    const room = this.roomManager.getRoom(roomId);
    
    if (!room) {
      return {
        success: false,
        error: {
          code: ERROR_CODES.ROOM_NOT_FOUND,
          message: 'Room not found'
        }
      };
    }
    
    // Check stroke limit
    if (room.getStrokeCount() >= CONFIG.MAX_STROKES_PER_ROOM) {
      logger.warn('Stroke limit reached', {
        roomId,
        currentStrokes: room.getStrokeCount(),
        maxStrokes: CONFIG.MAX_STROKES_PER_ROOM
      });
      
      return {
        success: false,
        error: {
          code: ERROR_CODES.STROKE_TOO_LONG,
          message: `Room has reached maximum stroke limit (${CONFIG.MAX_STROKES_PER_ROOM})`
        }
      };
    }
    
    room.addStroke(stroke);
    
    logger.debug('Stroke added', {
      roomId,
      strokeId: stroke.strokeId,
      userId: stroke.userId,
      strokeCount: room.getStrokeCount()
    });
    
    return { success: true, stroke };
  }

  /**
   * Update stroke by adding a path point
   * @param {string} roomId
   * @param {string} strokeId
   * @param {Object} point - {x, y}
   * @returns {Object} Result with success status
   */
  updateStroke(roomId, strokeId, point) {
    const room = this.roomManager.getRoom(roomId);
    
    if (!room) {
      return {
        success: false,
        error: {
          code: ERROR_CODES.ROOM_NOT_FOUND,
          message: 'Room not found'
        }
      };
    }
    
    const stroke = room.getStroke(strokeId);
    
    if (!stroke) {
      return {
        success: false,
        error: {
          code: ERROR_CODES.INVALID_STROKE,
          message: 'Stroke not found'
        }
      };
    }
    
    // Check path length limit (SECURITY: prevent memory exhaustion)
    if (stroke.getPathLength() >= CONFIG.MAX_PATH_POINTS_PER_STROKE) {
      logger.warn('Stroke path too long, auto-completing', {
        roomId,
        strokeId,
        pathLength: stroke.getPathLength()
      });
      
      // Auto-complete the stroke
      stroke.complete();
      
      return {
        success: false,
        error: {
          code: ERROR_CODES.STROKE_TOO_LONG,
          message: 'Stroke path limit reached, stroke auto-completed'
        },
        autoCompleted: true
      };
    }
    
    stroke.addPoint(point.x, point.y);
    room.updateActivity();
    
    return { success: true, stroke };
  }

  /**
   * Mark stroke as complete
   * @param {string} roomId
   * @param {string} strokeId
   * @returns {Object} Result with success status
   */
  completeStroke(roomId, strokeId) {
    const room = this.roomManager.getRoom(roomId);
    
    if (!room) {
      return {
        success: false,
        error: {
          code: ERROR_CODES.ROOM_NOT_FOUND,
          message: 'Room not found'
        }
      };
    }
    
    const stroke = room.getStroke(strokeId);
    
    if (!stroke) {
      return {
        success: false,
        error: {
          code: ERROR_CODES.INVALID_STROKE,
          message: 'Stroke not found'
        }
      };
    }
    
    stroke.complete();
    room.updateActivity();
    
    logger.debug('Stroke completed', {
      roomId,
      strokeId,
      pathLength: stroke.getPathLength(),
      duration: stroke.completedAt - stroke.startedAt
    });
    
    return { success: true, stroke };
  }

  /**
   * Undo last stroke by a specific user
   * @param {string} roomId
   * @param {string} userId
   * @returns {Object} Result with removed stroke and updated history
   */
  undoLastUserStroke(roomId, userId) {
    const room = this.roomManager.getRoom(roomId);
    
    if (!room) {
      return {
        success: false,
        error: {
          code: ERROR_CODES.ROOM_NOT_FOUND,
          message: 'Room not found'
        }
      };
    }
    
    const history = room.getHistory();
    
    // Find last stroke by this user (reverse search)
    let lastStrokeIndex = -1;
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].userId === userId) {
        lastStrokeIndex = i;
        break;
      }
    }
    
    if (lastStrokeIndex === -1) {
      logger.debug('No strokes to undo', {
        roomId,
        userId
      });
      
      return {
        success: false,
        error: {
          code: ERROR_CODES.NO_STROKES,
          message: 'No strokes to undo'
        }
      };
    }
    
    // Remove the stroke
    const removedStroke = history.splice(lastStrokeIndex, 1)[0];
    room.updateActivity();
    
    logger.info('Stroke undone', {
      roomId,
      userId,
      strokeId: removedStroke.strokeId,
      remainingStrokes: history.length
    });
    
    return {
      success: true,
      removedStroke,
      updatedHistory: history
    };
  }

  /**
   * Get stroke history for a room
   * @param {string} roomId
   * @returns {Stroke[]}
   */
  getHistory(roomId) {
    const room = this.roomManager.getRoom(roomId);
    return room ? room.getHistory() : [];
  }

  /**
   * Clear all strokes in a room
   * @param {string} roomId
   * @returns {Object} Result with success status
   */
  clearHistory(roomId) {
    const room = this.roomManager.getRoom(roomId);
    
    if (!room) {
      return {
        success: false,
        error: {
          code: ERROR_CODES.ROOM_NOT_FOUND,
          message: 'Room not found'
        }
      };
    }
    
    const previousCount = room.getStrokeCount();
    room.clearHistory();
    
    logger.info('Canvas cleared', {
      roomId,
      clearedStrokes: previousCount
    });
    
    return { success: true, clearedStrokes: previousCount };
  }

  /**
   * Get stroke count for a room
   * @param {string} roomId
   * @returns {number}
   */
  getStrokeCount(roomId) {
    const room = this.roomManager.getRoom(roomId);
    return room ? room.getStrokeCount() : 0;
  }

  /**
   * Get a specific stroke
   * @param {string} roomId
   * @param {string} strokeId
   * @returns {Stroke|undefined}
   */
  getStroke(roomId, strokeId) {
    const room = this.roomManager.getRoom(roomId);
    return room ? room.getStroke(strokeId) : undefined;
  }
}

export default StateManager;
