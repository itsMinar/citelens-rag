/**
 * Joins conditional class names while skipping falsy values.
 */
export function cn(...values) {
  return values.flat(Infinity).filter(Boolean).join(" ");
}
