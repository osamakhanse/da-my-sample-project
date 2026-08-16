import api from './request-interceptor';

/**
 * @typedef {Object} SaveSmtpCredentialsPayload
 * @property {string} email
 * @property {string} appPassword
 * @property {string} host
 * @property {number} port
 */

/**
 * @typedef {Object} SmtpCredentialResponse
 * @property {string} email
 * @property {string} host
 * @property {number} port
 */

export const SMTP_CREDENTIALS_MISSING_CODE = 'SMTP_CREDENTIALS_MISSING';
export const SMTP_EMAIL_ALREADY_IN_USE_CODE = 'SMTP_EMAIL_ALREADY_IN_USE';

/** @deprecated Use SMTP_CREDENTIALS_MISSING_CODE checks via isSmtpCredentialsMissingCode */
export const SMTP_CREDENTIALS_MISSING_LEGACY_CODE = 'JN-063';

/** @deprecated Use SMTP_EMAIL_ALREADY_IN_USE_CODE checks via isSmtpEmailAlreadyInUseCode */
export const SMTP_EMAIL_CONFLICT_LEGACY_CODE = 'JN-064';

const SMTP_CREDENTIALS_MISSING_CODES = new Set([
    SMTP_CREDENTIALS_MISSING_CODE,
    SMTP_CREDENTIALS_MISSING_LEGACY_CODE,
]);

const SMTP_EMAIL_ALREADY_IN_USE_CODES = new Set([
    SMTP_EMAIL_ALREADY_IN_USE_CODE,
    SMTP_EMAIL_CONFLICT_LEGACY_CODE,
]);

/**
 * @param {string | null | undefined} code
 * @returns {boolean}
 */
export function isSmtpCredentialsMissingCode(code) {
    return !!code && SMTP_CREDENTIALS_MISSING_CODES.has(code);
}

/**
 * @param {string | null | undefined} code
 * @returns {boolean}
 */
export function isSmtpEmailAlreadyInUseCode(code) {
    return !!code && SMTP_EMAIL_ALREADY_IN_USE_CODES.has(code);
}

/**
 * @param {unknown} error
 * @returns {string | null}
 */
export function getApiMessageCode(error) {
    const data = error?.response?.data;
    if (!data) return null;

    if (typeof data === 'string') {
        for (const code of [...SMTP_CREDENTIALS_MISSING_CODES, ...SMTP_EMAIL_ALREADY_IN_USE_CODES]) {
            if (data.includes(code)) return code;
        }
        return null;
    }

    const code = data.messageCode ?? data.code ?? data.errorCode ?? data.error_code;
    if (code) return String(code);

    const message = String(data.message ?? data.description ?? '');
    for (const knownCode of [...SMTP_CREDENTIALS_MISSING_CODES, ...SMTP_EMAIL_ALREADY_IN_USE_CODES]) {
        if (message.includes(knownCode)) return knownCode;
    }

    return null;
}

/** @deprecated Use getApiMessageCode */
export function getSmtpApiErrorCode(error) {
    return getApiMessageCode(error);
}

/**
 * @param {unknown} error
 * @returns {string | null}
 */
export function getApiErrorDescription(error) {
    const data = error?.response?.data;
    if (!data || typeof data === 'string') return null;
    const description = data.description ?? data.message;
    return description ? String(description) : null;
}

/**
 * @param {unknown} data
 * @returns {SmtpCredentialResponse | null}
 */
export function parseSmtpCredentialResponse(data) {
    if (!data || typeof data !== 'object') return null;
    const record = /** @type {Record<string, unknown>} */ (data);
    const email = String(record.email ?? '').trim();
    if (!email) return null;
    return {
        email,
        host: String(record.host ?? '').trim() || 'smtp.gmail.com',
        port: Number(record.port) || 587,
    };
}

export const SmtpSettingsService = {
  async getCredentials() {
        return api.get('/api/v1/settings/smtp');
    },

    /**
     * @param {SaveSmtpCredentialsPayload} payload
     */
    async saveCredentials(payload) {
        return api.post('/api/v1/settings/smtp', {
            email: payload.email,
            appPassword: payload.appPassword,
            host: payload.host,
            port: Number(payload.port),
        });
    },
};
