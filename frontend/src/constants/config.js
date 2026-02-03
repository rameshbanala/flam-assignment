// Application Configuration

export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

export const CANVAS_CONFIG = {
  backgroundColor: '#FFFFFF',
  minWidth: 1,
  maxWidth: 20,
  defaultWidth: 3
};

export const TOOLS = {
  BRUSH: 'brush',
  ERASER: 'eraser'
};

export const COLORS = [
  '#000000', // Black
  '#FF0000', // Red
  '#00FF00', // Green
  '#0000FF', // Blue
  '#FFFF00', // Yellow
  '#FF00FF', // Magenta
  '#00FFFF', // Cyan
  '#FFA500', // Orange
  '#800080', // Purple
  '#FFC0CB'  // Pink
];

export const THROTTLE = {
  STROKE_MOVE: 16,  // ~60fps
  CURSOR_MOVE: 33   // ~30fps
};

export const KEYBOARD_SHORTCUTS = {
  BRUSH: 'b',
  ERASER: 'e',
  UNDO: 'z'
};
