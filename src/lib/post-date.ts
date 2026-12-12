/**
 * A post's date is a calendar day, so it is read as text and never goes through
 * a Date. new Date("2024-06-20") is UTC midnight, and formatting that in the
 * reader's timezone shows the day before anywhere west of UTC. Frontmatter
 * dates must be YYYY-MM-DD; anything else fails the build.
 */
export function postDate(value: unknown): string {
  // A YAML parser that reads timestamps hands back UTC midnight.
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const text = String(value ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    throw new Error(`Post date must be YYYY-MM-DD, got "${text}"`);
  }
  return text;
}
