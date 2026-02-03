# API Documentation

## WebSocket Protocol

All WebSocket messages follow this envelope structure:

```javascript
{
  type: string,        // Event type
  roomId: string,      // Target room
  userId: string,      // Sender (optional for server events)
  payload: object,     // Event-specific data
  timestamp: number    // Server timestamp
}
```

---

## Client → Server Events

### `join_room`

Join a drawing room. Creates room if it doesn't exist.

**Payload:**
```javascript
{
  roomId: string,     // Room identifier
  username: string    // Display name
}
```

**Response Events:**
- `history_sync` - Full canvas state
- `user_joined` - Broadcast to others
- `user_list` - Updated user list to all
- `error` - If room is full

**Example:**
```javascript
socket.emit('join_room', {
  roomId: 'room-123',
  username: 'Alice'
});
```

---

### `leave_room`

Leave a drawing room.

**Payload:**
```javascript
{
  roomId: string
}
```

**Response Events:**
- `user_left` - Broadcast to others
- `user_list` - Updated user list

**Example:**
```javascript
socket.emit('leave_room', {
  roomId: 'room-123'
});
```

---

### `stroke_start`

Begin a new drawing stroke.

**Payload:**
```javascript
{
  roomId: string,
  x: number,          // Starting X coordinate
  y: number,          // Starting Y coordinate
  style: {
    color: string,    // Hex color (e.g., '#FF0000')
    width: number,    // Line width (e.g., 2)
    tool: string      // 'pen' | 'eraser' | 'highlighter'
  }
}
```

**Response Events:**
- `remote_stroke_start` - Broadcast to others
- `error` - If room not found or stroke limit reached

**Example:**
```javascript
socket.emit('stroke_start', {
  roomId: 'room-123',
  x: 100,
  y: 150,
  style: {
    color: '#FF0000',
    width: 3,
    tool: 'pen'
  }
});
```

---

### `stroke_move`

Add a point to an ongoing stroke.

**Payload:**
```javascript
{
  roomId: string,
  strokeId: string,   // ID from stroke_start
  x: number,
  y: number
}
```

**Response Events:**
- `remote_stroke_move` - Broadcast to others
- `remote_stroke_end` - If auto-completed due to length
- `error` - If unauthorized or stroke not found

**Security:**
- Validates stroke ownership
- Auto-completes if path exceeds `MAX_PATH_POINTS_PER_STROKE`

**Example:**
```javascript
socket.emit('stroke_move', {
  roomId: 'room-123',
  strokeId: 'stroke-abc-123',
  x: 105,
  y: 155
});
```

---

### `stroke_end`

Complete a stroke.

**Payload:**
```javascript
{
  roomId: string,
  strokeId: string
}
```

**Response Events:**
- `remote_stroke_end` - Broadcast to others
- `error` - If unauthorized or stroke not found

**Security:**
- Validates stroke ownership

**Example:**
```javascript
socket.emit('stroke_end', {
  roomId: 'room-123',
  strokeId: 'stroke-abc-123'
});
```

---

### `cursor_move`

Update cursor position (for ghost cursors).

**Payload:**
```javascript
{
  roomId: string,
  x: number,
  y: number
}
```

**Response Events:**
- `cursor_update` - Broadcast to others (NOT sender)

**Note:** This is ephemeral data, not stored in state.

**Example:**
```javascript
socket.emit('cursor_move', {
  roomId: 'room-123',
  x: 250,
  y: 300
});
```

---

### `undo`

Undo the last stroke created by this user.

**Payload:**
```javascript
{
  roomId: string
}
```

**Response Events:**
- `rebuild_canvas` - To ALL users (including sender)
- `error` - If no strokes to undo

**Important:** Triggers full canvas rebuild for consistency.

**Example:**
```javascript
socket.emit('undo', {
  roomId: 'room-123'
});
```

---

### `clear_canvas`

Clear all strokes in the room (admin feature).

**Payload:**
```javascript
{
  roomId: string
}
```

**Response Events:**
- `rebuild_canvas` - To ALL users with empty strokes array
- `error` - If room not found

**Example:**
```javascript
socket.emit('clear_canvas', {
  roomId: 'room-123'
});
```

---

## Server → Client Events

### `history_sync`

Full canvas state sent to newly joined user.

**Payload:**
```javascript
{
  strokes: Stroke[],  // Array of all strokes
  users: User[]       // Array of all users
}
```

**Stroke Object:**
```javascript
{
  strokeId: string,
  userId: string,
  roomId: string,
  path: [{x: number, y: number}],
  style: {
    color: string,
    width: number,
    tool: string
  },
  startedAt: number,
  completedAt: number,
  isComplete: boolean
}
```

**User Object:**
```javascript
{
  userId: string,
  socketId: string,
  username: string,
  color: string,
  cursor: {x: number, y: number},
  joinedAt: number
}
```

---

### `user_joined`

Notification when a new user joins the room.

**Payload:**
```javascript
{
  user: User  // User object (see above)
}
```

---

### `user_left`

Notification when a user leaves the room.

**Payload:**
```javascript
{
  userId: string
}
```

---

### `user_list`

Updated list of all users in the room.

**Payload:**
```javascript
{
  users: User[]
}
```

---

### `remote_stroke_start`

Another user started a stroke.

**Payload:**
```javascript
{
  stroke: Stroke  // Complete stroke object
}
```

---

### `remote_stroke_move`

Another user added a point to their stroke.

**Payload:**
```javascript
{
  strokeId: string,
  x: number,
  y: number
}
```

---

### `remote_stroke_end`

Another user completed their stroke.

**Payload:**
```javascript
{
  strokeId: string
}
```

---

### `rebuild_canvas`

Full canvas rebuild required (after undo or clear).

**Payload:**
```javascript
{
  strokes: Stroke[],           // Complete stroke array
  removedStrokeId?: string,    // ID of removed stroke (undo)
  cleared?: boolean            // True if canvas was cleared
}
```

**Client Action:** Clear canvas and redraw all strokes.

---

### `cursor_update`

Another user moved their cursor.

**Payload:**
```javascript
{
  userId: string,
  x: number,
  y: number
}
```

---

### `error`

Error notification.

**Payload:**
```javascript
{
  code: string,      // Error code
  message: string    // Human-readable message
}
```

**Error Codes:**
- `ROOM_NOT_FOUND` - Room doesn't exist
- `ROOM_FULL` - Room has reached max users
- `NO_STROKES` - No strokes to undo
- `INVALID_STROKE` - Stroke not found
- `UNAUTHORIZED` - Not authorized to modify stroke
- `STROKE_TOO_LONG` - Path length limit reached
- `INTERNAL_ERROR` - Server error

---

## HTTP Endpoints

### `GET /`

Server information.

**Response:**
```javascript
{
  name: "Collaborative Drawing Backend",
  version: "1.0.0",
  status: "running",
  endpoints: {
    health: "/health",
    stats: "/stats"
  }
}
```

---

### `GET /health`

Health check with basic stats.

**Response:**
```javascript
{
  status: "ok",
  uptime: 123.456,        // Seconds
  timestamp: 1234567890,
  stats: {
    rooms: 5,
    users: 12,
    strokes: 234
  },
  memory: {
    heapUsed: "10 MB",
    heapTotal: "12 MB"
  }
}
```

---

### `GET /stats`

Detailed room statistics.

**Response:**
```javascript
{
  totalRooms: 5,
  totalUsers: 12,
  totalStrokes: 234,
  rooms: [
    {
      roomId: "room-123",
      users: [...],
      strokeCount: 45,
      createdAt: 1234567890,
      lastActivity: 1234567900
    }
  ]
}
```

---

## Complete Client Example

```javascript
import io from 'socket.io-client';

// Connect to server
const socket = io('http://localhost:3001');

// Connection events
socket.on('connect', () => {
  console.log('Connected!');
  
  // Join room
  socket.emit('join_room', {
    roomId: 'my-room',
    username: 'Alice'
  });
});

// Receive full state
socket.on('history_sync', ({ strokes, users }) => {
  console.log(`Received ${strokes.length} strokes`);
  console.log(`${users.length} users in room`);
  
  // Render all strokes
  strokes.forEach(stroke => drawStroke(stroke));
  
  // Display users
  users.forEach(user => addUserToList(user));
});

// User events
socket.on('user_joined', ({ user }) => {
  console.log(`${user.username} joined`);
  addUserToList(user);
});

socket.on('user_left', ({ userId }) => {
  console.log(`User ${userId} left`);
  removeUserFromList(userId);
});

// Drawing events
let currentStroke = null;

canvas.addEventListener('mousedown', (e) => {
  const { x, y } = getCanvasCoordinates(e);
  
  socket.emit('stroke_start', {
    roomId: 'my-room',
    x,
    y,
    style: {
      color: '#FF0000',
      width: 2,
      tool: 'pen'
    }
  });
  
  currentStroke = {
    strokeId: generateId(),
    path: [{ x, y }]
  };
});

canvas.addEventListener('mousemove', (e) => {
  if (!currentStroke) return;
  
  const { x, y } = getCanvasCoordinates(e);
  
  socket.emit('stroke_move', {
    roomId: 'my-room',
    strokeId: currentStroke.strokeId,
    x,
    y
  });
  
  currentStroke.path.push({ x, y });
  drawPath(currentStroke.path);
});

canvas.addEventListener('mouseup', () => {
  if (!currentStroke) return;
  
  socket.emit('stroke_end', {
    roomId: 'my-room',
    strokeId: currentStroke.strokeId
  });
  
  currentStroke = null;
});

// Receive remote strokes
socket.on('remote_stroke_start', ({ stroke }) => {
  remoteStrokes.set(stroke.strokeId, stroke);
  drawStroke(stroke);
});

socket.on('remote_stroke_move', ({ strokeId, x, y }) => {
  const stroke = remoteStrokes.get(strokeId);
  if (stroke) {
    stroke.path.push({ x, y });
    drawPath(stroke.path);
  }
});

socket.on('remote_stroke_end', ({ strokeId }) => {
  const stroke = remoteStrokes.get(strokeId);
  if (stroke) {
    stroke.isComplete = true;
  }
});

// Canvas rebuild
socket.on('rebuild_canvas', ({ strokes }) => {
  clearCanvas();
  strokes.forEach(stroke => drawStroke(stroke));
});

// Undo
undoButton.addEventListener('click', () => {
  socket.emit('undo', { roomId: 'my-room' });
});

// Cursor tracking
canvas.addEventListener('mousemove', throttle((e) => {
  const { x, y } = getCanvasCoordinates(e);
  
  socket.emit('cursor_move', {
    roomId: 'my-room',
    x,
    y
  });
}, 33)); // 30fps

socket.on('cursor_update', ({ userId, x, y }) => {
  updateGhostCursor(userId, x, y);
});

// Error handling
socket.on('error', ({ code, message }) => {
  console.error(`Error ${code}: ${message}`);
  showErrorNotification(message);
});
```

---

## Rate Limiting Recommendations

### Client-Side Throttling

```javascript
// Throttle stroke_move to 60fps
const throttledStrokeMove = throttle((data) => {
  socket.emit('stroke_move', data);
}, 16); // 16ms = ~60fps

// Throttle cursor_move to 30fps
const throttledCursorMove = throttle((data) => {
  socket.emit('cursor_move', data);
}, 33); // 33ms = ~30fps
```

### Server-Side (Future Enhancement)

Consider adding rate limiting for:
- `stroke_start`: Max 10/second per user
- `undo`: Max 5/second per user
- `clear_canvas`: Max 1/second per user

---

## Security Best Practices

1. **Validate Room Existence**
   ```javascript
   if (!roomManager.getRoom(roomId)) {
     socket.emit("error", { code: "ROOM_NOT_FOUND" });
     return;
   }
   ```

2. **Validate Stroke Ownership**
   ```javascript
   if (stroke.userId !== socket.userId) {
     socket.emit("error", { code: "UNAUTHORIZED" });
     return;
   }
   ```

3. **Limit Path Length**
   ```javascript
   if (stroke.path.length > MAX_PATH_POINTS_PER_STROKE) {
     completeStroke();
   }
   ```

4. **CORS Configuration** (Production)
   ```javascript
   const io = new Server(httpServer, {
     cors: {
       origin: 'https://yourdomain.com',
       methods: ['GET', 'POST']
     }
   });
   ```

---

## Performance Tips

1. **Batch Updates**: Group multiple `stroke_move` events if needed
2. **Throttle Client Events**: Limit event frequency on client side
3. **Optimize Broadcasts**: Use `socket.to(room)` to exclude sender
4. **Minimize Payloads**: Send only necessary data
5. **Canvas Optimization**: Use requestAnimationFrame for rendering

---

## Troubleshooting

### Events Not Received

- Check room ID matches
- Verify socket is connected
- Check browser console for errors

### Undo Not Working

- Ensure user has created strokes
- Check `rebuild_canvas` event is handled
- Verify canvas clearing logic

### Memory Issues

- Reduce `MAX_STROKES_PER_ROOM`
- Reduce `MAX_PATH_POINTS_PER_STROKE`
- Implement stroke cleanup for old rooms

---

**Happy Drawing! 🎨**
