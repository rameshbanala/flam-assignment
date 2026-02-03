import io from 'socket.io-client';
import { SOCKET_URL } from '../constants/config.js';

/**
 * Socket.io Client Service
 * Singleton for managing WebSocket connection
 */
class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
  }

  /**
   * Connect to server
   */
  connect() {
    if (this.socket) {
      console.warn('Socket already connected');
      return;
    }

    this.socket = io(SOCKET_URL, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    this.setupDefaultListeners();
  }

  /**
   * Setup default connection listeners
   */
  setupDefaultListeners() {
    this.socket.on('connect', () => {
      console.log('✅ Connected to server');
      this.isConnected = true;
    });

    this.socket.on('disconnect', () => {
      console.log('❌ Disconnected from server');
      this.isConnected = false;
    });

    this.socket.on('connect_error', (error) => {
      console.error('Connection error:', error);
    });
  }

  /**
   * Join a room
   */
  joinRoom(roomId, username) {
    if (!this.socket) {
      console.error('Socket not connected');
      return;
    }

    this.socket.emit('join_room', { roomId, username });
  }

  /**
   * Leave a room
   */
  leaveRoom(roomId) {
    if (!this.socket) return;
    this.socket.emit('leave_room', { roomId });
  }

  /**
   * Send stroke start event
   */
  strokeStart(roomId, x, y, style) {
    if (!this.socket) return;
    this.socket.emit('stroke_start', { roomId, x, y, style });
  }

  /**
   * Send stroke move event
   */
  strokeMove(roomId, strokeId, x, y) {
    if (!this.socket) return;
    this.socket.emit('stroke_move', { roomId, strokeId, x, y });
  }

  /**
   * Send stroke end event
   */
  strokeEnd(roomId, strokeId) {
    if (!this.socket) return;
    this.socket.emit('stroke_end', { roomId, strokeId });
  }

  /**
   * Send cursor move event
   */
  cursorMove(roomId, x, y) {
    if (!this.socket) return;
    this.socket.emit('cursor_move', { roomId, x, y });
  }

  /**
   * Send undo event
   */
  undo(roomId) {
    if (!this.socket) return;
    this.socket.emit('undo', { roomId });
  }

  /**
   * Send clear canvas event
   */
  clearCanvas(roomId) {
    if (!this.socket) return;
    this.socket.emit('clear_canvas', { roomId });
  }

  /**
   * Register event listener
   */
  on(event, callback) {
    if (!this.socket) return;
    this.socket.on(event, callback);
  }

  /**
   * Unregister event listener
   */
  off(event, callback) {
    if (!this.socket) return;
    this.socket.off(event, callback);
  }

  /**
   * Disconnect from server
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  /**
   * Get connection status
   */
  getConnectionStatus() {
    return this.isConnected;
  }
}

// Export singleton instance
export default new SocketService();
