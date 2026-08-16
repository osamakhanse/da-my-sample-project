export type FieldKind = 'item' | 'candidate';

export interface FieldVisibilitySettings {
    showAllFields: boolean;
    hiddenItemFields: string[];
    hiddenCandidateFields: string[];
}

export interface FieldOption {
    key: string;
    label: string;
}

export const DEFAULT_FIELD_VISIBILITY: FieldVisibilitySettings = {
    showAllFields: true,
    hiddenItemFields: [],
    hiddenCandidateFields: [],
};

/**
 * Item-only fields (line/item entity). Do NOT list approved-candidate mirrors here ?
 * those are controlled via CANDIDATE_FIELD_OPTIONS + ROOM_APPROVED_COLUMN_TO_CANDIDATE_KEY.
 * Item name is always visible.
 */
export const ITEM_FIELD_OPTIONS: FieldOption[] = [
    { key: 'drawingTag', label: 'Drawing Tag' },
    { key: 'category', label: 'Category' },
    { key: 'subcategory', label: 'Subcategory' },
    { key: 'price', label: 'Item Allowance' },
    { key: 'unit', label: 'Unit' },
    { key: 'quantity', label: 'Quantity' },
    { key: 'delta', label: 'Delta' },
    { key: 'totalItemCost', label: 'Allowance Total' },
    { key: 'sku', label: 'SKU' },
    { key: 'brandName', label: 'Brand Name' },
    { key: 'brandProductName', label: 'Brand Product Name' },
    { key: 'status', label: 'Status' },
    { key: 'completion', label: 'Completion' },
];

/** Keys formerly on item options that actually belong to candidate visibility. */
const LEGACY_ITEM_KEYS_MOVED_TO_CANDIDATE = new Set([
    'selectedPrice',
    'approvedTotalCost',
    'approvedVariance',
    'approvedCandidateQuantity',
    'approvedMargin',
]);

/** Candidate fields (brandProductName / candidate name always visible). */
export const CANDIDATE_FIELD_OPTIONS: FieldOption[] = [
    { key: 'brandName', label: 'Brand Name' },
    { key: 'status', label: 'Status' },
    { key: 'price', label: 'Item Price' },
    { key: 'quantity', label: 'Candidate Qty' },
    { key: 'discount', label: 'Discount' },
    { key: 'tax', label: 'Tax' },
    { key: 'totalCost', label: 'Total Cost' },
    { key: 'variance', label: 'Variance' },
    { key: 'margin', label: 'Margin' },
    { key: 'additionalCosts', label: 'Shipping Cost' },
    { key: 'sku', label: 'SKU' },
    { key: 'vendorUrl', label: 'Vendor URL' },
    { key: 'shippingClass', label: 'Shipping Class' },
    { key: 'leadTime', label: 'Lead Time' },
    { key: 'vendor', label: 'Vendor' },
    { key: 'imageUrls', label: 'Images' },
    { key: 'isApproved', label: 'Selected' },
];

/** Room-table approved-candidate columns mapped to candidate field keys. */
export const ROOM_APPROVED_COLUMN_TO_CANDIDATE_KEY: Record<string, string> = {
    selectedPrice: 'price',
    tax: 'tax',
    discount: 'discount',
    additionalCosts: 'additionalCosts',
    approvedCandidateQuantity: 'quantity',
    approvedTotalCost: 'totalCost',
    approvedVariance: 'variance',
    approvedMargin: 'margin',
};

const ITEM_OPTION_KEYS = new Set(ITEM_FIELD_OPTIONS.map((o) => o.key));
const CANDIDATE_OPTION_KEYS = new Set(CANDIDATE_FIELD_OPTIONS.map((o) => o.key));

/** Map legacy item hide keys to candidate keys when normalizing saved settings. */
const LEGACY_ITEM_TO_CANDIDATE_KEY: Record<string, string> = {
    selectedPrice: 'price',
    approvedTotalCost: 'totalCost',
    approvedVariance: 'variance',
    approvedCandidateQuantity: 'quantity',
    approvedMargin: 'margin',
};

export function normalizeFieldVisibility(raw: any): FieldVisibilitySettings {
    if (!raw || typeof raw !== 'object') {
        return { ...DEFAULT_FIELD_VISIBILITY, hiddenItemFields: [], hiddenCandidateFields: [] };
    }

    const rawItem = Array.isArray(raw.hiddenItemFields) ? raw.hiddenItemFields : [];
    const rawCandidate = Array.isArray(raw.hiddenCandidateFields) ? raw.hiddenCandidateFields : [];

    const hiddenCandidateFields = new Set<string>(
        rawCandidate.filter((k: unknown) => typeof k === 'string' && CANDIDATE_OPTION_KEYS.has(k))
    );
    const hiddenItemFields: string[] = [];

    for (const key of rawItem) {
        if (typeof key !== 'string') continue;
        if (LEGACY_ITEM_KEYS_MOVED_TO_CANDIDATE.has(key)) {
            const mapped = LEGACY_ITEM_TO_CANDIDATE_KEY[key];
            if (mapped) hiddenCandidateFields.add(mapped);
            continue;
        }
        if (ITEM_OPTION_KEYS.has(key)) hiddenItemFields.push(key);
    }

    return {
        showAllFields: raw.showAllFields !== false,
        hiddenItemFields,
        hiddenCandidateFields: Array.from(hiddenCandidateFields),
    };
}

export function shouldRestrictFields(opts: { isClient?: boolean; safeMode?: boolean }): boolean {
    return !!opts.isClient || !!opts.safeMode;
}

export function isFieldHidden(
    settings: FieldVisibilitySettings | null | undefined,
    kind: FieldKind,
    key: string
): boolean {
    const s = settings || DEFAULT_FIELD_VISIBILITY;
    if (s.showAllFields) return false;
    const list = kind === 'item' ? s.hiddenItemFields : s.hiddenCandidateFields;
    return Array.isArray(list) && list.includes(key);
}

export function isItemFieldHidden(settings: FieldVisibilitySettings | null | undefined, key: string): boolean {
    return isFieldHidden(settings, 'item', key);
}

export function isCandidateFieldHidden(settings: FieldVisibilitySettings | null | undefined, key: string): boolean {
    return isFieldHidden(settings, 'candidate', key);
}

/** For room approved columns that mirror candidate fields. */
export function isApprovedColumnHidden(settings: FieldVisibilitySettings | null | undefined, columnKey: string): boolean {
    const candidateKey = ROOM_APPROVED_COLUMN_TO_CANDIDATE_KEY[columnKey] || columnKey;
    return isCandidateFieldHidden(settings, candidateKey);
}

export function safeModeStorageKey(workspaceId: string | number): string {
    return `procurementSafeMode:${workspaceId}`;
}

export function readSafeMode(workspaceId: string | number | null | undefined): boolean {
    if (workspaceId == null || workspaceId === '') return false;
    try {
        return sessionStorage.getItem(safeModeStorageKey(workspaceId)) === '1';
    } catch {
        return false;
    }
}

export function writeSafeMode(workspaceId: string | number | null | undefined, on: boolean): void {
    if (workspaceId == null || workspaceId === '') return;
    try {
        if (on) sessionStorage.setItem(safeModeStorageKey(workspaceId), '1');
        else sessionStorage.removeItem(safeModeStorageKey(workspaceId));
    } catch {
        /* ignore */
    }
}
