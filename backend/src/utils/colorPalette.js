// Predefined color palette for user assignment
const COLOR_PALETTE = [
  '#FF6B6B', // Red
  '#4ECDC4', // Teal
  '#45B7D1', // Blue
  '#FFA07A', // Light Salmon
  '#98D8C8', // Mint
  '#F7DC6F', // Yellow
  '#BB8FCE', // Purple
  '#85C1E2', // Sky Blue
  '#F8B739', // Orange
  '#52C41A', // Green
  '#FF85A2', // Pink
  '#5DADE2', // Light Blue
  '#F39C12', // Dark Orange
  '#9B59B6', // Violet
  '#1ABC9C', // Turquoise
  '#E74C3C', // Crimson
  '#3498DB', // Dodger Blue
  '#2ECC71', // Emerald
  '#E67E22', // Carrot
  '#95A5A6'  // Gray
];

/**
 * Color Palette Manager
 * Assigns unique colors to users and recycles them when users leave
 */
class ColorPalette {
  constructor() {
    this.availableColors = [...COLOR_PALETTE];
    this.assignedColors = new Map(); // userId -> color
    this.currentIndex = 0;
  }

  /**
   * Assign a color to a user
   * @returns {string} Hex color code
   */
  assignColor() {
    // If we have available colors, use them
    if (this.availableColors.length > 0) {
      const color = this.availableColors.shift();
      return color;
    }
    
    // Otherwise, cycle through palette
    const color = COLOR_PALETTE[this.currentIndex % COLOR_PALETTE.length];
    this.currentIndex++;
    return color;
  }

  /**
   * Release a color back to the pool
   * @param {string} color - Color to release
   */
  releaseColor(color) {
    if (COLOR_PALETTE.includes(color) && !this.availableColors.includes(color)) {
      this.availableColors.push(color);
    }
  }

  /**
   * Get a random color from palette
   * @returns {string} Hex color code
   */
  getRandomColor() {
    return COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)];
  }
}

export default ColorPalette;
export { COLOR_PALETTE };
