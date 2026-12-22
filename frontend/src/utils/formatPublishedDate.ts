const FORMATTER = new Intl.DateTimeFormat('en-AU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Australia/Sydney',
});

/**
 * Formats an ISO timestamp as a consistent, human-readable date (e.g. "1 May 2024").
 * Returns the raw value if it cannot be parsed.
 */
export function formatPublishedDate(iso: string): string {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) {
    return iso;
  }
  return FORMATTER.format(new Date(time));
}
