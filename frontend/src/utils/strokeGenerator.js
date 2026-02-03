/**
 * Generate a unique stroke ID
 */
export function generateStrokeId() {
  return `stroke-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
