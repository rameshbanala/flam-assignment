import { useEffect, useState } from 'react';
import socketService from '../services/socket.js';

/**
 * Hook for managing Socket.io connection
 */
export function useSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Connect to server
    socketService.connect();

    // Setup listeners
    const handleConnect = () => {
      setIsConnected(true);
      setError(null);
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    const handleError = (err) => {
      setError(err);
      console.error('Socket error:', err);
    };

    socketService.on('connect', handleConnect);
    socketService.on('disconnect', handleDisconnect);
    socketService.on('error', handleError);
    socketService.on('connect_error', handleError);

    // Cleanup
    return () => {
      socketService.off('connect', handleConnect);
      socketService.off('disconnect', handleDisconnect);
      socketService.off('error', handleError);
      socketService.off('connect_error', handleError);
    };
  }, []);

  return {
    isConnected,
    error,
    socket: socketService
  };
}
