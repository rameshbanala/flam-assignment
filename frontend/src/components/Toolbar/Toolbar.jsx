import { TOOLS } from '../../constants/config.js';
import './Toolbar.css';

export function Toolbar({
  tool,
  setTool,
  color,
  setColor,
  width,
  setWidth,
  onUndo,
  onClear,
  roomId
}) {
  return (
    <div className="toolbar">
      {/* Tools */}
      <div className="toolbar-section tools">
        <button
          className={`tool-button ${tool === TOOLS.BRUSH ? 'active' : ''}`}
          onClick={() => setTool(TOOLS.BRUSH)}
          title="Brush (B)"
        >
          🖌️ Brush
        </button>
        
        <button
          className={`tool-button ${tool === TOOLS.ERASER ? 'active' : ''}`}
          onClick={() => setTool(TOOLS.ERASER)}
          title="Eraser (E)"
        >
          🧹 Eraser
        </button>
      </div>

      <div className="toolbar-divider" />

      {/* Color Picker */}
      <div className="toolbar-section">
        <div className="color-picker-wrapper">
          <div
            className="color-preview"
            style={{ backgroundColor: color }}
            title="Current color"
          />
          <input
            type="color"
            className="color-picker"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            title="Pick color"
          />
        </div>
      </div>

      {/* Width Control */}
      <div className="toolbar-section">
        <div className="width-control">
          <span>Width:</span>
          <input
            type="range"
            className="width-slider"
            min="1"
            max="20"
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
            title="Stroke width"
          />
          <span className="width-value">{width}px</span>
        </div>
      </div>

      <div className="toolbar-divider" />

      {/* Actions */}
      <div className="toolbar-section">
        <button
          className="action-button"
          onClick={onUndo}
          title="Undo last stroke (Ctrl+Z)"
        >
          ↶ Undo
        </button>
        
        <button
          className="action-button danger"
          onClick={onClear}
          title="Clear canvas"
        >
          🗑️ Clear
        </button>
      </div>

      {/* Room Info */}
      <div className="room-info">
        <span>Room:</span>
        <span className="room-id">{roomId}</span>
      </div>
    </div>
  );
}
