import { v4 as uuidv4 } from 'uuid';

/**
 * Generate a unique ID using UUID v4
 * @returns {string} UUID string
 */
export function generateId() {
  return uuidv4();
}

/**
 * Generate a short ID (first 8 characters of UUID)
 * @returns {string} Short ID
 */
export function generateShortId() {
  return uuidv4().substring(0, 8);
}
