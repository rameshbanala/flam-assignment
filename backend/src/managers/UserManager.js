import { User } from '../models/User.js';
import ColorPalette from '../utils/colorPalette.js';
import { generateId } from '../utils/idGenerator.js';
import logger from '../utils/logger.js';

/**
 * UserManager
 * Manages user creation, tracking, and color assignment
 */
class UserManager {
  constructor() {
    this.users = new Map(); // socketId -> User
    this.colorPalette = new ColorPalette();
  }

  /**
   * Create a new user
   * @param {string} socketId - Socket connection ID
   * @param {string} username - Display name
   * @returns {User} Created user
   */
  createUser(socketId, username) {
    const userId = generateId();
    const color = this.colorPalette.assignColor();
    const user = new User(userId, socketId, username, color);
    
    this.users.set(socketId, user);
    
    logger.info('User created', {
      userId,
      socketId,
      username,
      color
    });
    
    return user;
  }

  /**
   * Get user by socket ID
   * @param {string} socketId
   * @returns {User|undefined}
   */
  getUser(socketId) {
    return this.users.get(socketId);
  }

  /**
   * Get user by user ID
   * @param {string} userId
   * @returns {User|undefined}
   */
  getUserById(userId) {
    return Array.from(this.users.values()).find(u => u.userId === userId);
  }

  /**
   * Remove user and release their color
   * @param {string} socketId
   * @returns {User|undefined} Removed user
   */
  removeUser(socketId) {
    const user = this.users.get(socketId);
    if (user) {
      this.colorPalette.releaseColor(user.color);
      this.users.delete(socketId);
      
      logger.info('User removed', {
        userId: user.userId,
        socketId,
        username: user.username
      });
    }
    return user;
  }

  /**
   * Update user cursor position
   * @param {string} socketId
   * @param {number} x
   * @param {number} y
   */
  updateCursor(socketId, x, y) {
    const user = this.users.get(socketId);
    if (user) {
      user.updateCursor(x, y);
    }
  }

  /**
   * Get total user count
   * @returns {number}
   */
  getUserCount() {
    return this.users.size;
  }

  /**
   * Get all users
   * @returns {User[]}
   */
  getAllUsers() {
    return Array.from(this.users.values());
  }
}

export default UserManager;
