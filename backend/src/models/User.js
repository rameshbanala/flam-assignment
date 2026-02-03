/**
 * User Model
 * Represents a connected user in a room
 */
export class User {
  constructor(userId, socketId, username, color) {
    this.userId = userId;
    this.socketId = socketId;
    this.username = username;
    this.color = color;
    this.cursor = { x: 0, y: 0 };
    this.joinedAt = Date.now();
  }

  /**
   * Update cursor position
   */
  updateCursor(x, y) {
    this.cursor = { x, y };
  }

  /**
   * Convert to plain object for transmission
   */
  toJSON() {
    return {
      userId: this.userId,
      socketId: this.socketId,
      username: this.username,
      color: this.color,
      cursor: this.cursor,
      joinedAt: this.joinedAt
    };
  }
}
