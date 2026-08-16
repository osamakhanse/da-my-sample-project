/**
 * Normalize media URLs for authenticated API download.
 * Converts legacy GCS signed/public URLs into `/api/v1/files/download?path=...`
 * so private-bucket files keep loading after signed URLs would have expired.
 */
export function toApiFileRequestUrl(url: string | null | undefined): string | null {
    if (!url) return null;
    const raw = String(url).trim();
    if (!raw) return null;

    if (raw.startsWith('/api/v1/files/download')) {
        return raw;
    }

    if (raw.startsWith('http://') || raw.startsWith('https://')) {
        try {
            const parsed = new URL(raw);
            if (parsed.pathname.includes('/api/v1/files/download')) {
                return `${parsed.pathname}${parsed.search}`;
            }
            const host = parsed.hostname.toLowerCase();
            if (host === 'storage.googleapis.com' || host === 'storage.cloud.google.com') {
                const parts = parsed.pathname.replace(/^\/+/, '').split('/');
                if (parts.length >= 2) {
                    const objectName = decodeURIComponent(parts.slice(1).join('/'));
                    if (objectName) {
                        return `/api/v1/files/download?path=${encodeURIComponent(objectName)}`;
                    }
                }
            }
        } catch {
            return raw;
        }
        // External non-GCS absolute URL — caller may open directly.
        return raw;
    }

    // Bare object path from DB
    if (!raw.startsWith('/') && !raw.startsWith('data:')) {
        return `/api/v1/files/download?path=${encodeURIComponent(raw)}`;
    }

    return raw;
}

export function isApiProxiedFileUrl(url: string | null | undefined): boolean {
    if (!url) return false;
    const normalized = toApiFileRequestUrl(url) || '';
    return normalized.startsWith('/api/v1/files/download');
}
