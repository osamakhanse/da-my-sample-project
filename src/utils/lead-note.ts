/** Normalized source checks (API may return "EMAIL", "EMAIL_WEBHOOK", "WEBSITE", etc.) */
export function isEmailSource(source: string | null | undefined): boolean {
    const normalized = (source || '').toUpperCase();
    if (!normalized) return false;
    if (normalized.includes('WEBSITE')) return false;
    return normalized.includes('EMAIL');
}

export function isWebsiteSource(source: string | null | undefined): boolean {
    return (source || '').toUpperCase().includes('WEBSITE');
}

export function isEmailWebhookSource(source: string | null | undefined): boolean {
    return (source || '').toUpperCase() === 'EMAIL_WEBHOOK';
}

/**
 * Split stored note into subject + body for email-sourced leads.
 * Supports leading `Subject: ...` line; otherwise first short paragraph vs rest; else whole text is body.
 */
export function parseEmailNote(raw: string): { subject: string; body: string } {
    const trimmed = raw.trim();
    if (!trimmed) {
        return { subject: '', body: '' };
    }

    const lines = trimmed.split(/\r?\n/);
    const first = lines[0] ?? '';
    if (/^subject:\s*/i.test(first)) {
        const subject = first.replace(/^subject:\s*/i, '').trim() || '(No subject)';
        const body = lines
            .slice(1)
            .join('\n')
            .replace(/^\s+/, '')
            .trim();
        return { subject, body };
    }

    const blocks = trimmed.split(/\r?\n\r?\n/);
    if (blocks.length >= 2) {
        const head = blocks[0].trim();
        const tail = blocks.slice(1).join('\n\n').trim();
        if (head.length > 0 && head.length <= 220 && !head.includes('\n')) {
            return { subject: head, body: tail };
        }
    }

    return { subject: '(No subject)', body: trimmed };
}
