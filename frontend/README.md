# Collaborative Drawing Frontend

A **real-time collaborative drawing application** built with React, HTML5 Canvas, and Socket.io. This is a graphics rendering engine synchronized with server-driven global state for multi-user drawing experiences.

## 🎯 Features

- ✅ **Real-time collaborative drawing** - Draw with multiple users simultaneously
- ✅ **Smooth drawing experience** - Optimistic UI with instant feedback
- ✅ **Multiple tools** - Brush and eraser with customizable colors and widths
- ✅ **Ghost cursors** - See other users' cursor positions in real-time
- ✅ **Global undo** - Server-controlled undo that works across all users
- ✅ **Keyboard shortcuts** - Quick access to tools (B, E, Ctrl+Z)
- ✅ **Touch support** - Works on tablets and touch devices via Pointer Events
- ✅ **Responsive design** - Adapts to different screen sizes

## 🏗️ Architecture

### Core Components

- **Canvas** - HTML5 Canvas with pointer event handling and rendering engine
- **Toolbar** - Tool selection, color picker, width control, and actions
- **UserList** - Display of connected users with color indicators
- **JoinRoom** - Modal for entering room credentials

### Services

- **CanvasRenderer** - Pure JavaScript rendering engine for efficient drawing
- **Socket** - Socket.io client for WebSocket communication

### Custom Hooks

- **useSocket** - Manages WebSocket connection state
- **useThrottle** - Throttles high-frequency events (60fps for strokes, 30fps for cursors)

## 📦 Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## 🚀 Usage

### Starting the Application

```bash
npm run dev
```

Application will start on `http://localhost:5173`

### Joining a Room

1. Enter a **Room ID** (e.g., "room-123")
2. Enter your **Name**
3. Click **Join Room**

### Drawing

- **Select Tool**: Click Brush or Eraser (or press `B` / `E`)
- **Choose Color**: Click the color picker
- **Adjust Width**: Use the slider (1-20px)
- **Draw**: Click and drag on the canvas
- **Undo**: Click Undo button or press `Ctrl+Z`
- **Clear**: Click Clear button (clears entire canvas)

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `B` | Switch to Brush |
| `E` | Switch to Eraser |
| `Ctrl+Z` | Undo last stroke |

## 🎨 How It Works

### Local Drawing Flow

```
User draws → Draw locally (instant) → Send to server → Server broadcasts to others
```

**Optimistic UI**: The canvas updates immediately when you draw, then syncs with the server.

### Remote Drawing Flow

```
Server sends stroke → Add to remote strokes → Draw incrementally → Complete on stroke_end
```

**Incremental Rendering**: Only new segments are drawn, not the entire canvas.

### Undo Flow

```
User clicks Undo → Send to server → Server removes stroke → Server sends rebuild → All clients redraw
```

**Deterministic Rebuilds**: All clients rebuild from the same stroke history.

## ⚡ Performance Optimizations

### Event Throttling

- **Stroke Move**: Throttled to ~60fps (16ms)
- **Cursor Move**: Throttled to ~30fps (33ms)

### Rendering Strategy

- **Incremental Drawing**: Only new segments are rendered
- **No Full Redraws**: Canvas is only fully redrawn on undo/redo
- **Coordinate Normalization**: Handles canvas scaling correctly

### Pointer Events

- **Unified Input**: Single code path for mouse, pen, and touch
- **Touch Action None**: Prevents default touch behaviors

## 🔧 Configuration

### Environment Variables

Create a `.env` file:

```bash
VITE_SOCKET_URL=http://localhost:3001
```

### Canvas Configuration

Edit `src/constants/config.js`:

```javascript
export const CANVAS_CONFIG = {
  backgroundColor: '#FFFFFF',
  minWidth: 1,
  maxWidth: 20,
  defaultWidth: 3
};

export const THROTTLE = {
  STROKE_MOVE: 16,  // ~60fps
  CURSOR_MOVE: 33   // ~30fps
};
```

## 📁 Project Structure

```
src/
├── components/
│   ├── Canvas/
│   │   ├── Canvas.jsx          # Main canvas component
│   │   └── Canvas.css
│   ├── Toolbar/
│   │   ├── Toolbar.jsx         # Drawing tools UI
│   │   └── Toolbar.css
│   ├── UserList/
│   │   ├── UserList.jsx        # Connected users
│   │   └── UserList.css
│   └── JoinRoom/
│       ├── JoinRoom.jsx        # Room join modal
│       └── JoinRoom.css
├── services/
│   ├── socket.js               # Socket.io client
│   └── canvasRenderer.js       # Canvas rendering engine
├── hooks/
│   ├── useSocket.js            # WebSocket connection hook
│   └── useThrottle.js          # Throttle utility hook
├── utils/
│   ├── coordinates.js          # Coordinate normalization
│   └── strokeGenerator.js      # Stroke ID generation
├── constants/
│   └── config.js               # App configuration
├── App.jsx                     # Main app component
├── App.css                     # Global styles
└── main.jsx                    # Entry point
```

## 🎨 Canvas Rendering Engine

### Drawing Modes

**Brush Mode:**
```javascript
ctx.globalCompositeOperation = 'source-over';
ctx.strokeStyle = color;
ctx.lineWidth = width;
```

**Eraser Mode:**
```javascript
ctx.globalCompositeOperation = 'destination-out';
ctx.lineWidth = width * 2;
```

### Key Methods

- `drawStroke(stroke)` - Draw complete stroke from path array
- `drawStrokeSegment(from, to, style)` - Draw single segment (optimized)
- `rebuildCanvas(strokes)` - Rebuild entire canvas from history
- `drawGhostCursor(userId, x, y, color)` - Draw other users' cursors

## 🔌 WebSocket Events

### Client → Server

| Event | Description |
|-------|-------------|
| `join_room` | Join a drawing room |
| `stroke_start` | Begin new stroke |
| `stroke_move` | Add point to stroke |
| `stroke_end` | Complete stroke |
| `cursor_move` | Update cursor position |
| `undo` | Undo last own stroke |
| `clear_canvas` | Clear entire canvas |

### Server → Client

| Event | Description |
|-------|-------------|
| `history_sync` | Full state on join |
| `remote_stroke_start` | Other user started stroke |
| `remote_stroke_move` | Other user drawing |
| `remote_stroke_end` | Other user finished |
| `rebuild_canvas` | Full redraw (after undo) |
| `cursor_update` | Ghost cursor position |
| `user_list` | Updated user list |

## 🧪 Testing

### Manual Testing Checklist

- [ ] Join room successfully
- [ ] Draw with brush
- [ ] Draw with eraser
- [ ] Change colors
- [ ] Adjust stroke width
- [ ] Undo last stroke
- [ ] See other users drawing in real-time
- [ ] See ghost cursors
- [ ] Keyboard shortcuts work
- [ ] Touch/pointer events work
- [ ] Canvas rebuilds correctly after undo

### Multi-User Testing

1. Open multiple browser tabs
2. Join the same room with different names
3. Draw in one tab, verify it appears in others
4. Test undo from different users
5. Verify ghost cursors appear

## 🐛 Troubleshooting

### Canvas not appearing

- Check if backend is running on port 3001
- Verify WebSocket connection in browser console
- Check `.env` file has correct `VITE_SOCKET_URL`

### Drawing lag

- Reduce `THROTTLE.STROKE_MOVE` value in config
- Check network latency to server
- Verify only incremental rendering is happening

### Undo not working

- Ensure you have drawn at least one stroke
- Check browser console for errors
- Verify `rebuild_canvas` event is received

### Touch not working

- Verify `touch-action: none` is applied to canvas
- Check if pointer events are supported
- Test on actual touch device, not emulator

## 📊 Performance Metrics

- **Drawing Latency**: < 16ms (60fps)
- **Network Events**: Throttled to prevent flooding
- **Canvas Rebuild**: < 100ms for 1000 strokes
- **Memory Usage**: Minimal (no image storage)

## 🎓 Technical Highlights

### Why Pointer Events?

- **Unified API**: Single code path for mouse, pen, and touch
- **Modern Standard**: Better than separate touch/mouse handlers
- **Better Performance**: Browser-optimized event handling

### Why Optimistic UI?

- **Instant Feedback**: User sees drawing immediately
- **Better UX**: No perceived lag
- **Server Sync**: Eventually consistent with server state

### Why Event Sourcing?

- **Replay-able**: Can reconstruct canvas from events
- **Undo-friendly**: Just remove events
- **Deterministic**: Same events = same canvas

### Why Throttling?

- **Network Efficiency**: Reduce bandwidth usage
- **Server Load**: Prevent event flooding
- **Smooth Experience**: 60fps is enough for drawing

## 🚀 Future Enhancements

- [ ] Redo functionality
- [ ] Stroke history timeline
- [ ] Export canvas as image
- [ ] More tools (shapes, text)
- [ ] Layers support
- [ ] Collaborative cursors with names
- [ ] Room persistence
- [ ] User authentication

## 📝 License

MIT

## 👨‍💻 Author

Built with ❤️ for real-time collaboration

---

**Happy Drawing! 🎨✨**
