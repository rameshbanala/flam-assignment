/**
 * Room Model
 * Represents a collaborative drawing room
 */
export class Room {
  constructor(roomId) {
    this.roomId = roomId;
    this.users = new Map(); // socketId -> User
    this.history = []; // Array of Stroke objects
    this.createdAt = Date.now();
    this.lastActivity = Date.now();
  }

  /**
   * Add a user to the room
   */
  addUser(user) {
    this.users.set(user.socketId, user);
    this.updateActivity();
  }

  /**
   * Remove a user from the room
   */
  removeUser(socketId) {
    const user = this.users.get(socketId);
    this.users.delete(socketId);
    this.updateActivity();
    return user;
  }

  /**
   * Get a user by socket ID
   */
  getUser(socketId) {
    return this.users.get(socketId);
  }

  /**
   * Get all users
   */
  getUsers() {
    return Array.from(this.users.values());
  }

  /**
   * Get user count
   */
  getUserCount() {
    return this.users.size;
  }

  /**
   * Add a stroke to history
   */
  addStroke(stroke) {
    this.history.push(stroke);
    this.updateActivity();
  }

  /**
   * Get stroke by ID
   */
  getStroke(strokeId) {
    return this.history.find(s => s.strokeId === strokeId);
  }

  /**
   * Remove a stroke from history
   */
  removeStroke(strokeId) {
    const index = this.history.findIndex(s => s.strokeId === strokeId);
    if (index !== -1) {
      const removed = this.history.splice(index, 1)[0];
      this.updateActivity();
      return removed;
    }
    return null;
  }

  /**
   * Get all strokes
   */
  getHistory() {
    return this.history;
  }

  /**
   * Clear all strokes
   */
  clearHistory() {
    this.history = [];
    this.updateActivity();
  }

  /**
   * Get stroke count
   */
  getStrokeCount() {
    return this.history.length;
  }

  /**
   * Update last activity timestamp
   */
  updateActivity() {
    this.lastActivity = Date.now();
  }

  /**
   * Check if room is empty
   */
  isEmpty() {
    return this.users.size === 0;
  }

  /**
   * Check if room is inactive
   */
  isInactive(timeout) {
    return Date.now() - this.lastActivity > timeout;
  }

  /**
   * Convert to plain object for transmission
   */
  toJSON() {
    return {
      roomId: this.roomId,
      users: this.getUsers().map(u => u.toJSON()),
      strokeCount: this.history.length,
      createdAt: this.createdAt,
      lastActivity: this.lastActivity
    };
  }
}
