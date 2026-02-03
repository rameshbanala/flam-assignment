import { Room } from '../models/Room.js';
import { CONFIG, ERROR_CODES } from '../config/constants.js';
import logger from '../utils/logger.js';

/**
 * RoomManager
 * Manages room lifecycle, user membership, and cleanup
 */
class RoomManager {
  constructor() {
    this.rooms = new Map(); // roomId -> Room
    this.startCleanupInterval();
  }

  /**
   * Get or create a room
   * @param {string} roomId
   * @returns {Room}
   */
  getOrCreateRoom(roomId) {
    if (!this.rooms.has(roomId)) {
      const room = new Room(roomId);
      this.rooms.set(roomId, room);
      
      logger.info('Room created', {
        roomId,
        timestamp: room.createdAt
      });
    }
    return this.rooms.get(roomId);
  }

  /**
   * Get a room by ID
   * @param {string} roomId
   * @returns {Room|undefined}
   */
  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  /**
   * Add user to room
   * @param {string} roomId
   * @param {User} user
   * @returns {Object} Result with success status and optional error
   */
  addUserToRoom(roomId, user) {
    const room = this.getOrCreateRoom(roomId);
    
    // Check room capacity
    if (room.getUserCount() >= CONFIG.MAX_USERS_PER_ROOM) {
      logger.warn('Room full', {
        roomId,
        currentUsers: room.getUserCount(),
        maxUsers: CONFIG.MAX_USERS_PER_ROOM
      });
      
      return {
        success: false,
        error: {
          code: ERROR_CODES.ROOM_FULL,
          message: `Room is full (max ${CONFIG.MAX_USERS_PER_ROOM} users)`
        }
      };
    }
    
    room.addUser(user);
    
    logger.info('User joined room', {
      roomId,
      userId: user.userId,
      username: user.username,
      userCount: room.getUserCount()
    });
    
    return { success: true, room };
  }

  /**
   * Remove user from room
   * @param {string} roomId
   * @param {string} socketId
   * @returns {User|undefined} Removed user
   */
  removeUserFromRoom(roomId, socketId) {
    const room = this.rooms.get(roomId);
    if (!room) return undefined;
    
    const user = room.removeUser(socketId);
    
    if (user) {
      logger.info('User left room', {
        roomId,
        userId: user.userId,
        username: user.username,
        remainingUsers: room.getUserCount()
      });
    }
    
    return user;
  }

  /**
   * Get all users in a room
   * @param {string} roomId
   * @returns {User[]}
   */
  getRoomUsers(roomId) {
    const room = this.rooms.get(roomId);
    return room ? room.getUsers() : [];
  }

  /**
   * Get room count
   * @returns {number}
   */
  getRoomCount() {
    return this.rooms.size;
  }

  /**
   * Get all rooms
   * @returns {Room[]}
   */
  getAllRooms() {
    return Array.from(this.rooms.values());
  }

  /**
   * Delete a room
   * @param {string} roomId
   */
  deleteRoom(roomId) {
    const room = this.rooms.get(roomId);
    if (room) {
      this.rooms.delete(roomId);
      
      logger.info('Room deleted', {
        roomId,
        strokeCount: room.getStrokeCount(),
        lifespan: Date.now() - room.createdAt
      });
    }
  }

  /**
   * Cleanup empty and inactive rooms
   */
  cleanupEmptyRooms() {
    const now = Date.now();
    let cleanedCount = 0;
    
    for (const [roomId, room] of this.rooms) {
      // Remove if empty and inactive
      if (room.isEmpty() && room.isInactive(CONFIG.ROOM_INACTIVITY_TIMEOUT)) {
        this.deleteRoom(roomId);
        cleanedCount++;
      }
    }
    
    if (cleanedCount > 0) {
      logger.info('Room cleanup completed', {
        cleanedRooms: cleanedCount,
        remainingRooms: this.rooms.size
      });
    }
  }

  /**
   * Start periodic cleanup interval
   */
  startCleanupInterval() {
    setInterval(() => {
      this.cleanupEmptyRooms();
    }, CONFIG.ROOM_CLEANUP_INTERVAL);
    
    logger.info('Room cleanup interval started', {
      interval: CONFIG.ROOM_CLEANUP_INTERVAL,
      timeout: CONFIG.ROOM_INACTIVITY_TIMEOUT
    });
  }

  /**
   * Get room statistics
   * @returns {Object}
   */
  getStats() {
    const rooms = Array.from(this.rooms.values());
    return {
      totalRooms: rooms.length,
      totalUsers: rooms.reduce((sum, room) => sum + room.getUserCount(), 0),
      totalStrokes: rooms.reduce((sum, room) => sum + room.getStrokeCount(), 0),
      rooms: rooms.map(room => room.toJSON())
    };
  }
}

export default RoomManager;
