import { useState } from 'react';
import './JoinRoom.css';

export function JoinRoom({ isConnected, onJoin }) {
  const [roomId, setRoomId] = useState('');
  const [username, setUsername] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (roomId.trim() && username.trim()) {
      onJoin(roomId.trim(), username.trim());
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>🎨 Join Drawing Room</h2>
        
        <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
          {isConnected ? '✅ Connected to server' : '⏳ Connecting to server...'}
        </div>

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Room ID (e.g., room-123)"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            autoFocus
            required
          />
          
          <input
            type="text"
            placeholder="Your Name"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          
          <button 
            type="submit" 
            disabled={!isConnected || !roomId.trim() || !username.trim()}
          >
            Join Room
          </button>
        </form>
      </div>
    </div>
  );
}
