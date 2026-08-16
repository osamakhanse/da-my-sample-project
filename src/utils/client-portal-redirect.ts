/** sessionStorage key for restoring a client-portal deep link after re-auth */
export const CLIENT_PORTAL_REDIRECT_KEY = 'redirectAfterLogin';

/** localStorage key for the client's designated portal home (no employee sidebar). */
export const CLIENT_PORTAL_HOME_KEY = 'clientPortalHome';

const isClientPortalPath = (path: string) => path.startsWith('/client/procurement/');

/** Normalize to `/client/procurement/:uuid` (strip nested rooms/lines + query). */
export const toClientPortalHomePath = (fullPathOrUuid: string): string | null => {
    if (!fullPathOrUuid) return null;
    if (fullPathOrUuid.startsWith('/client/procurement/')) {
        const match = fullPathOrUuid.match(/^(\/client\/procurement\/[^/?#]+)/);
        return match ? match[1] : null;
    }
    // bare uuid
    if (/^[0-9a-f-]{36}$/i.test(fullPathOrUuid.trim())) {
        return `/client/procurement/${fullPathOrUuid.trim()}`;
    }
    return null;
};

export const saveClientPortalRedirect = (fullPath: string) => {
    if (!fullPath || !isClientPortalPath(fullPath)) return;
    try {
        sessionStorage.setItem(CLIENT_PORTAL_REDIRECT_KEY, fullPath);
        // Also remember the sheet home so CLIENT users never fall into /apps/*
        const home = toClientPortalHomePath(fullPath);
        if (home) saveClientPortalHome(home);
    } catch {
        // ignore quota / private-mode failures
    }
};

export const peekClientPortalRedirect = (): string | null => {
    try {
        const path = sessionStorage.getItem(CLIENT_PORTAL_REDIRECT_KEY);
        if (path && isClientPortalPath(path)) return path;
    } catch {
        // ignore
    }
    return null;
};

export const consumeClientPortalRedirect = (): string | null => {
    try {
        const path = sessionStorage.getItem(CLIENT_PORTAL_REDIRECT_KEY);
        sessionStorage.removeItem(CLIENT_PORTAL_REDIRECT_KEY);
        if (path && isClientPortalPath(path)) return path;
    } catch {
        // ignore
    }
    return null;
};

export const saveClientPortalHome = (uuidOrPath: string) => {
    const home = toClientPortalHomePath(uuidOrPath);
    if (!home) return;
    try {
        localStorage.setItem(CLIENT_PORTAL_HOME_KEY, home);
    } catch {
        // ignore
    }
};

export const getClientPortalHome = (): string | null => {
    try {
        const home = localStorage.getItem(CLIENT_PORTAL_HOME_KEY);
        if (home && isClientPortalPath(home)) return home;
    } catch {
        // ignore
    }
    return null;
};

export const clearClientPortalHome = () => {
    try {
        localStorage.removeItem(CLIENT_PORTAL_HOME_KEY);
    } catch {
        // ignore
    }
};

/** Best target for a CLIENT user who must leave the employee app shell. */
export const resolveClientPortalDestination = (): string | null => {
    return peekClientPortalRedirect() || getClientPortalHome();
};
