import { useState, useEffect, useCallback } from 'react';
import { useSocket } from './hooks/useSocket.js';
import { JoinRoom } from './components/JoinRoom/JoinRoom.jsx';
import { Toolbar } from './components/Toolbar/Toolbar.jsx';
import { Canvas } from './components/Canvas/Canvas.jsx';
import { UserList } from './components/UserList/UserList.jsx';
import { TOOLS, COLORS, KEYBOARD_SHORTCUTS } from './constants/config.js';
import './App.css';

function App() {
  const { isConnected, socket } = useSocket();
  
  // Room state
  const [isInRoom, setIsInRoom] = useState(false);
  const [roomId, setRoomId] = useState(null);
  const [username, setUsername] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(null);
  
  // Users
  const [users, setUsers] = useState([]);
  
  // Drawing state
  const [tool, setTool] = useState(TOOLS.BRUSH);
  const [color, setColor] = useState(COLORS[0]);
  const [width, setWidth] = useState(3);

  // Join room handler
  const handleJoinRoom = useCallback((newRoomId, newUsername) => {
    if (!socket || !isConnected) return;

    socket.joinRoom(newRoomId, newUsername);
    setRoomId(newRoomId);
    setUsername(newUsername);
    setIsInRoom(true);
  }, [socket, isConnected]);

  // Undo handler
  const handleUndo = useCallback(() => {
    if (!socket || !roomId) return;
    socket.undo(roomId);
  }, [socket, roomId]);

  // Clear canvas handler
  const handleClear = useCallback(() => {
    if (!socket || !roomId) return;
    if (confirm('Clear the entire canvas? This cannot be undone.')) {
      socket.clearCanvas(roomId);
    }
  }, [socket, roomId]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore if typing in input
      if (e.target.tagName === 'INPUT') return;

      const key = e.key.toLowerCase();

      // Tool shortcuts
      if (key === KEYBOARD_SHORTCUTS.BRUSH) {
        setTool(TOOLS.BRUSH);
        e.preventDefault();
      } else if (key === KEYBOARD_SHORTCUTS.ERASER) {
        setTool(TOOLS.ERASER);
        e.preventDefault();
      }

      // Undo shortcut (Ctrl+Z or Cmd+Z)
      if ((e.ctrlKey || e.metaKey) && key === KEYBOARD_SHORTCUTS.UNDO) {
        handleUndo();
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo]);

  // Socket event listeners
  useEffect(() => {
    if (!socket) return;

    // History sync - extract current user ID
    const handleHistorySync = ({ strokes, users: syncedUsers }) => {
      console.log('📥 Received history sync');
      setUsers(syncedUsers);
      
      // Find current user (last one in the list is usually the one who just joined)
      const currentUser = syncedUsers.find(u => u.username === username);
      if (currentUser) {
        setCurrentUserId(currentUser.userId);
      }
    };

    // User joined
    const handleUserJoined = ({ user }) => {
      console.log('👋 User joined:', user.username);
    };

    // User left
    const handleUserLeft = ({ userId }) => {
      console.log('👋 User left:', userId);
    };

    // User list update
    const handleUserList = ({ users: updatedUsers }) => {
      setUsers(updatedUsers);
    };

    // Error handling
    const handleError = ({ code, message }) => {
      console.error('❌ Server error:', code, message);
      alert(`Error: ${message}`);
    };

    // Register listeners
    socket.on('history_sync', handleHistorySync);
    socket.on('user_joined', handleUserJoined);
    socket.on('user_left', handleUserLeft);
    socket.on('user_list', handleUserList);
    socket.on('error', handleError);

    // Cleanup
    return () => {
      socket.off('history_sync', handleHistorySync);
      socket.off('user_joined', handleUserJoined);
      socket.off('user_left', handleUserLeft);
      socket.off('user_list', handleUserList);
      socket.off('error', handleError);
    };
  }, [socket, username]);

  return (
    <div className="app">
      {!isInRoom ? (
        <JoinRoom 
          isConnected={isConnected} 
          onJoin={handleJoinRoom} 
        />
      ) : (
        <>
          <Toolbar
            tool={tool}
            setTool={setTool}
            color={color}
            setColor={setColor}
            width={width}
            setWidth={setWidth}
            onUndo={handleUndo}
            onClear={handleClear}
            roomId={roomId}
          />
          
          <Canvas
            tool={tool}
            color={color}
            width={width}
            socket={socket}
            roomId={roomId}
            users={users}
          />
          
          <UserList 
            users={users} 
            currentUserId={currentUserId}
          />
        </>
      )}
    </div>
  );
}

export default App;
