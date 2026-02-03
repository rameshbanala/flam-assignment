import { CLIENT_EVENTS, SERVER_EVENTS, ERROR_CODES } from '../config/constants.js';
import logger from '../utils/logger.js';

/**
 * Connection Handler
 * Handles socket connection, disconnection, and room join/leave
 */
export function setupConnectionHandler(io, socket, managers) {
  const { roomManager, userManager, stateManager } = managers;

  logger.info('Client connected', { socketId: socket.id });

  /**
   * Handle room join
   */
  socket.on(CLIENT_EVENTS.JOIN_ROOM, (data) => {
    try {
      const { roomId, username } = data;

      if (!roomId || !username) {
        socket.emit(SERVER_EVENTS.ERROR, {
          code: ERROR_CODES.INVALID_REQUEST,
          message: 'roomId and username are required'
        });
        return;
      }

      // Create user
      const user = userManager.createUser(socket.id, username);
      
      // Store userId on socket for later use
      socket.userId = user.userId;
      socket.currentRoomId = roomId;

      // Join Socket.io room
      socket.join(roomId);

      // Add user to room
      const result = roomManager.addUserToRoom(roomId, user);

      if (!result.success) {
        socket.emit(SERVER_EVENTS.ERROR, result.error);
        return;
      }

      const room = result.room;

      // Send full state to new user
      const history = stateManager.getHistory(roomId);
      const users = room.getUsers();

      socket.emit(SERVER_EVENTS.HISTORY_SYNC, {
        strokes: history.map(s => s.toJSON()),
        users: users.map(u => u.toJSON())
      });

      // Notify others about new user
      socket.to(roomId).emit(SERVER_EVENTS.USER_JOINED, {
        user: user.toJSON()
      });

      // Send updated user list to all
      io.to(roomId).emit(SERVER_EVENTS.USER_LIST, {
        users: users.map(u => u.toJSON())
      });

      logger.info('User joined room', {
        userId: user.userId,
        username,
        roomId,
        userCount: room.getUserCount(),
        strokeCount: history.length
      });

    } catch (error) {
      logger.error('Error in join_room', {
        error: error.message,
        stack: error.stack
      });
      socket.emit(SERVER_EVENTS.ERROR, {
        code: ERROR_CODES.INTERNAL_ERROR,
        message: 'Failed to join room'
      });
    }
  });

  /**
   * Handle room leave
   */
  socket.on(CLIENT_EVENTS.LEAVE_ROOM, (data) => {
    try {
      const { roomId } = data;
      handleUserLeaveRoom(io, socket, roomId, managers);
    } catch (error) {
      logger.error('Error in leave_room', {
        error: error.message,
        stack: error.stack
      });
    }
  });

  /**
   * Handle disconnect
   */
  socket.on('disconnect', () => {
    try {
      logger.info('Client disconnected', {
        socketId: socket.id,
        userId: socket.userId
      });

      // Remove from current room if any
      if (socket.currentRoomId) {
        handleUserLeaveRoom(io, socket, socket.currentRoomId, managers);
      }

      // Remove user from user manager
      userManager.removeUser(socket.id);

    } catch (error) {
      logger.error('Error in disconnect', {
        error: error.message,
        stack: error.stack
      });
    }
  });
}

/**
 * Helper function to handle user leaving a room
 */
function handleUserLeaveRoom(io, socket, roomId, managers) {
  const { roomManager, stateManager } = managers;

  // Remove user from room
  const user = roomManager.removeUserFromRoom(roomId, socket.id);

  if (user) {
    // Leave Socket.io room
    socket.leave(roomId);

    // Notify others
    socket.to(roomId).emit(SERVER_EVENTS.USER_LEFT, {
      userId: user.userId
    });

    // Send updated user list
    const room = roomManager.getRoom(roomId);
    if (room) {
      io.to(roomId).emit(SERVER_EVENTS.USER_LIST, {
        users: room.getUsers().map(u => u.toJSON())
      });
    }

    logger.info('User left room', {
      userId: user.userId,
      username: user.username,
      roomId
    });
  }

  // Clear room reference
  if (socket.currentRoomId === roomId) {
    socket.currentRoomId = null;
  }
}
