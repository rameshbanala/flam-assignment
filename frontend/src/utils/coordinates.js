/**
 * Normalize pointer coordinates to canvas coordinates
 * Handles canvas scaling (CSS size vs pixel size)
 */
export function getCanvasCoordinates(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height)
  };
}
