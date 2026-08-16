/**
 * Backend often serializes UTC instants as ISO strings without `Z` (e.g. LocalDateTime).
 * Parse as UTC when there is no offset, then format in the user's local timezone — display only.
 */

export function parseBackendUtcInstant(iso: string): Date {
    const s = iso.trim();
    if (!s) return new Date(NaN);
    if (/Z|[+-]\d{2}:?\d{2}$/.test(s)) return new Date(s);
    if (s.includes('T')) return new Date(`${s}Z`);
    return new Date(s);
}

const DEFAULT_DATETIME_OPTIONS: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
};

/** Full date+time in local TZ (for timer / log timestamps from GET APIs). */
export function formatUtcIsoForLocalDisplay(
    iso: string | undefined | null,
    options: Intl.DateTimeFormatOptions = DEFAULT_DATETIME_OPTIONS,
    locale = 'en-US',
): string {
    if (iso == null || iso === '') return 'N/A';
    const d = parseBackendUtcInstant(iso);
    if (Number.isNaN(d.getTime())) return 'N/A';
    return d.toLocaleString(locale, options);
}

/** Same as `new Date(iso).toLocaleString()` but UTC-correct when `Z` is missing. */
export function formatUtcIsoToLocaleString(iso: string | undefined | null): string {
    if (iso == null || iso === '') return '';
    const d = parseBackendUtcInstant(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
}

/** Date-only line in local TZ. */
export function formatUtcIsoForLocalDateOnly(iso: string | undefined | null): string {
    if (iso == null || iso === '') return 'N/A';
    const d = parseBackendUtcInstant(iso);
    if (Number.isNaN(d.getTime())) return 'N/A';
    return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}
