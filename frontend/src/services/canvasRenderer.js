import { CANVAS_CONFIG, TOOLS } from '../constants/config.js';

/**
 * Canvas Rendering Engine
 * Handles all canvas drawing operations efficiently
 */
export class CanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ghostCursors = new Map(); // userId -> {x, y, color}
    this.setupCanvas();
  }

  setupCanvas() {
    // Set canvas size to match container
    this.resizeCanvas();
    
    // Configure context for smooth rendering
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    
    // Fill with background color
    this.clearCanvas();
  }

  resizeCanvas() {
    const container = this.canvas.parentElement;
    if (!container) return;

    // Set canvas pixel dimensions
    this.canvas.width = container.clientWidth;
    this.canvas.height = container.clientHeight;
  }

  clearCanvas() {
    this.ctx.fillStyle = CANVAS_CONFIG.backgroundColor;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /**
   * Draw a complete stroke from path array
   */
  drawStroke(stroke) {
    if (!stroke || !stroke.path || stroke.path.length === 0) return;

    const { path, style } = stroke;
    
    this.ctx.save();
    
    // Set style
    this.setDrawingStyle(style);
    
    // Draw path
    this.ctx.beginPath();
    this.ctx.moveTo(path[0].x, path[0].y);
    
    for (let i = 1; i < path.length; i++) {
      this.ctx.lineTo(path[i].x, path[i].y);
    }
    
    this.ctx.stroke();
    this.ctx.restore();
  }

  /**
   * Draw a stroke segment (for real-time updates)
   * More efficient than redrawing entire stroke
   */
  drawStrokeSegment(fromPoint, toPoint, style) {
    if (!fromPoint || !toPoint) return;

    this.ctx.save();
    this.setDrawingStyle(style);
    
    this.ctx.beginPath();
    this.ctx.moveTo(fromPoint.x, fromPoint.y);
    this.ctx.lineTo(toPoint.x, toPoint.y);
    this.ctx.stroke();
    
    this.ctx.restore();
  }

  /**
   * Set drawing style based on tool and options
   */
  setDrawingStyle(style) {
    const { color, width, tool } = style;

    if (tool === TOOLS.ERASER) {
      this.ctx.globalCompositeOperation = 'destination-out';
      this.ctx.lineWidth = width * 2; // Larger eraser
    } else {
      this.ctx.globalCompositeOperation = 'source-over';
      this.ctx.strokeStyle = color;
      this.ctx.lineWidth = width;
    }
  }

  /**
   * Rebuild entire canvas from stroke history
   * Used after undo/redo or initial sync
   */
  rebuildCanvas(strokes) {
    this.clearCanvas();
    
    if (!strokes || strokes.length === 0) return;

    strokes.forEach(stroke => {
      this.drawStroke(stroke);
    });
  }

  /**
   * Store ghost cursor position (don't draw on main canvas)
   */
  updateGhostCursor(userId, x, y, color, username) {
    this.ghostCursors.set(userId, { x, y, color, username });
  }

  /**
   * Remove a ghost cursor
   */
  removeGhostCursor(userId) {
    this.ghostCursors.delete(userId);
  }

  /**
   * Get all ghost cursors for rendering in overlay
   */
  getGhostCursors() {
    return Array.from(this.ghostCursors.entries()).map(([userId, data]) => ({
      userId,
      ...data
    }));
  }

  /**
   * Clear all ghost cursors
   */
  clearGhostCursors() {
    this.ghostCursors.clear();
  }
}
