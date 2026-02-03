import { CONFIG } from '../config/constants.js';

/**
 * Simple logger with log levels
 */
class Logger {
  constructor() {
    this.levels = {
      error: 0,
      warn: 1,
      info: 2,
      debug: 3
    };
    this.currentLevel = this.levels[CONFIG.LOG_LEVEL] || this.levels.info;
  }

  /**
   * Format log message with timestamp and metadata
   */
  format(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const metaStr = Object.keys(meta).length > 0 ? JSON.stringify(meta) : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${message} ${metaStr}`;
  }

  /**
   * Log error message
   */
  error(message, meta = {}) {
    if (this.currentLevel >= this.levels.error) {
      console.error(this.format('error', message, meta));
    }
  }

  /**
   * Log warning message
   */
  warn(message, meta = {}) {
    if (this.currentLevel >= this.levels.warn) {
      console.warn(this.format('warn', message, meta));
    }
  }

  /**
   * Log info message
   */
  info(message, meta = {}) {
    if (this.currentLevel >= this.levels.info) {
      console.log(this.format('info', message, meta));
    }
  }

  /**
   * Log debug message
   */
  debug(message, meta = {}) {
    if (this.currentLevel >= this.levels.debug) {
      console.log(this.format('debug', message, meta));
    }
  }
}

// Export singleton instance
export default new Logger();
