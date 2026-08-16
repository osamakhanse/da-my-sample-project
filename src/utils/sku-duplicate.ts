/** Backend rejects duplicate SKUs on catalogue (inventory) create/update only. Candidates may reuse a catalogue SKU. */
export const SKU_DUPLICATE_MESSAGE_CODE = 'JN-113';
export const SKU_DUPLICATE_MESSAGE = 'This SKU already exists in the catalogue. Please use a unique catalogue SKU.';

export function isSkuDuplicateError(error: unknown): boolean {
    const data = (error as { response?: { data?: Record<string, unknown> } })?.response?.data;
    if (!data || typeof data !== 'object') return false;
    const code = String(data.messageCode ?? data.code ?? data.errorCode ?? data.error_code ?? '');
    return code === SKU_DUPLICATE_MESSAGE_CODE;
}
