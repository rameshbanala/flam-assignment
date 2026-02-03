import { useEffect, useRef, useState, useCallback } from 'react';
import { CanvasRenderer } from '../../services/canvasRenderer.js';
import { getCanvasCoordinates } from '../../utils/coordinates.js';
import { generateStrokeId } from '../../utils/strokeGenerator.js';
import { useThrottle } from '../../hooks/useThrottle.js';
import { THROTTLE, TOOLS } from '../../constants/config.js';
import './Canvas.css';

export function Canvas({ tool, color, width, socket, roomId, users }) {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentStroke, setCurrentStroke] = useState(null);
  const remoteStrokesRef = useRef(new Map());

  // Initialize canvas renderer
  useEffect(() => {
    if (!canvasRef.current) return;

    rendererRef.current = new CanvasRenderer(canvasRef.current);

    // Handle window resize
    const handleResize = () => {
      if (rendererRef.current) {
        rendererRef.current.resizeCanvas();
        // Request history rebuild after resize
        // (In production, you'd store history in state and rebuild)
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Throttled functions
  const throttledStrokeMove = useThrottle((strokeId, x, y) => {
    socket.strokeMove(roomId, strokeId, x, y);
  }, THROTTLE.STROKE_MOVE);

  const throttledCursorMove = useThrottle((x, y) => {
    socket.cursorMove(roomId, x, y);
  }, THROTTLE.CURSOR_MOVE);

  // Pointer Down - Start drawing
  const handlePointerDown = useCallback((e) => {
    if (!canvasRef.current || !rendererRef.current) return;

    const coords = getCanvasCoordinates(e, canvasRef.current);

    const style = {
      color,
      width,
      tool
    };

    // Create temporary local stroke (we'll get the real strokeId from server)
    const tempStroke = {
      strokeId: null, // Will be set by server response
      path: [coords],
      style
    };

    setCurrentStroke(tempStroke);
    setIsDrawing(true);

    // Draw locally immediately (optimistic UI)
    rendererRef.current.drawStrokeSegment(coords, coords, style);

    // Send to server (server will generate strokeId and send it back)
    socket.strokeStart(roomId, coords.x, coords.y, style);
  }, [color, width, tool, socket, roomId]);

  // Pointer Move - Continue drawing
  const handlePointerMove = useCallback((e) => {
    if (!isDrawing || !currentStroke || !canvasRef.current || !rendererRef.current) {
      // Send cursor position even when not drawing
      if (canvasRef.current) {
        const coords = getCanvasCoordinates(e, canvasRef.current);
        throttledCursorMove(coords.x, coords.y);
      }
      return;
    }

    const coords = getCanvasCoordinates(e, canvasRef.current);

    // Get last point
    const lastPoint = currentStroke.path[currentStroke.path.length - 1];

    // Draw segment locally
    rendererRef.current.drawStrokeSegment(lastPoint, coords, currentStroke.style);

    // Update local stroke
    const updatedStroke = {
      ...currentStroke,
      path: [...currentStroke.path, coords]
    };
    setCurrentStroke(updatedStroke);

    // Send to server (throttled)
    throttledStrokeMove(currentStroke.strokeId, coords.x, coords.y);
  }, [isDrawing, currentStroke, throttledStrokeMove, throttledCursorMove]);

  // Pointer Up - End drawing
  const handlePointerUp = useCallback(() => {
    if (!isDrawing || !currentStroke) return;

    // Send stroke end to server
    socket.strokeEnd(roomId, currentStroke.strokeId);

    // Clean up
    setIsDrawing(false);
    setCurrentStroke(null);
  }, [isDrawing, currentStroke, socket, roomId]);

  // Server event handlers
  useEffect(() => {
    if (!socket || !rendererRef.current) return;

    // Stroke started confirmation from server with strokeId
    const handleStrokeStarted = ({ strokeId }) => {
      setCurrentStroke(prev => {
        if (prev) {
          return { ...prev, strokeId };
        }
        return prev;
      });
    };

    // History sync (on join)
    const handleHistorySync = ({ strokes, users: syncedUsers }) => {
      console.log('📥 History sync:', strokes.length, 'strokes');
      rendererRef.current.rebuildCanvas(strokes);
    };

    // Remote stroke start
    const handleRemoteStrokeStart = ({ stroke }) => {
      console.log('🎨 Remote stroke start:', stroke.strokeId);
      remoteStrokesRef.current.set(stroke.strokeId, stroke);
      
      // Draw initial point
      if (stroke.path.length > 0) {
        const point = stroke.path[0];
        rendererRef.current.drawStrokeSegment(point, point, stroke.style);
      }
    };

    // Remote stroke move
    const handleRemoteStrokeMove = ({ strokeId, x, y }) => {
      const stroke = remoteStrokesRef.current.get(strokeId);
      if (!stroke) return;

      const lastPoint = stroke.path[stroke.path.length - 1];
      const newPoint = { x, y };

      // Draw segment
      rendererRef.current.drawStrokeSegment(lastPoint, newPoint, stroke.style);

      // Update stroke
      stroke.path.push(newPoint);
    };

    // Remote stroke end
    const handleRemoteStrokeEnd = ({ strokeId }) => {
      console.log('✅ Remote stroke end:', strokeId);
      const stroke = remoteStrokesRef.current.get(strokeId);
      if (stroke) {
        stroke.isComplete = true;
      }
    };

    // Rebuild canvas (after undo)
    const handleRebuildCanvas = ({ strokes }) => {
      console.log('🔄 Rebuilding canvas:', strokes.length, 'strokes');
      rendererRef.current.rebuildCanvas(strokes);
      remoteStrokesRef.current.clear();
    };

    // Cursor update (ghost cursors)
    const handleCursorUpdate = ({ userId, x, y }) => {
      const user = users.find(u => u.userId === userId);
      if (user && rendererRef.current) {
        // Just update position, don't draw on canvas
        rendererRef.current.updateGhostCursor(userId, x, y, user.color, user.username);
      }
    };

    // User left (remove ghost cursor)
    const handleUserLeft = ({ userId }) => {
      if (rendererRef.current) {
        rendererRef.current.removeGhostCursor(userId);
      }
    };

    // Register listeners
    socket.on('stroke_started', handleStrokeStarted);
    socket.on('history_sync', handleHistorySync);
    socket.on('remote_stroke_start', handleRemoteStrokeStart);
    socket.on('remote_stroke_move', handleRemoteStrokeMove);
    socket.on('remote_stroke_end', handleRemoteStrokeEnd);
    socket.on('rebuild_canvas', handleRebuildCanvas);
    socket.on('cursor_update', handleCursorUpdate);
    socket.on('user_left', handleUserLeft);

    // Cleanup
    return () => {
      socket.off('stroke_started', handleStrokeStarted);
      socket.off('history_sync', handleHistorySync);
      socket.off('remote_stroke_start', handleRemoteStrokeStart);
      socket.off('remote_stroke_move', handleRemoteStrokeMove);
      socket.off('remote_stroke_end', handleRemoteStrokeEnd);
      socket.off('rebuild_canvas', handleRebuildCanvas);
      socket.off('cursor_update', handleCursorUpdate);
      socket.off('user_left', handleUserLeft);
    };
  }, [socket, users]);

  return (
    <div className="canvas-container">
      <canvas
        ref={canvasRef}
        className={`canvas ${tool === TOOLS.ERASER ? 'eraser' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />
    </div>
  );
}
