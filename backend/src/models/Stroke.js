/**
 * Stroke Model
 * Represents a drawing stroke on the canvas
 */
export class Stroke {
  constructor(strokeId, userId, roomId, style) {
    this.strokeId = strokeId;
    this.userId = userId;
    this.roomId = roomId;
    this.path = [];
    this.style = {
      color: style.color || '#000000',
      width: style.width || 2,
      tool: style.tool || 'pen'
    };
    this.startedAt = Date.now();
    this.completedAt = null;
    this.isComplete = false;
  }

  /**
   * Add a point to the stroke path
   */
  addPoint(x, y) {
    this.path.push({ x, y });
  }

  /**
   * Mark stroke as complete
   */
  complete() {
    this.isComplete = true;
    this.completedAt = Date.now();
  }

  /**
   * Get path length
   */
  getPathLength() {
    return this.path.length;
  }

  /**
   * Convert to plain object for transmission
   */
  toJSON() {
    return {
      strokeId: this.strokeId,
      userId: this.userId,
      roomId: this.roomId,
      path: this.path,
      style: this.style,
      startedAt: this.startedAt,
      completedAt: this.completedAt,
      isComplete: this.isComplete
    };
  }
}
