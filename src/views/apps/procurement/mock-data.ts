// Mock data for the Procurement Workspace (Module 2)
// This stays purely on the FE for design / prototyping.

import api from '@/services/request-interceptor';

// A "Source Project" is an existing project (created via /apps/invoice/add)
// that has been attached to this procurement workspace as a source of rooms
// and allowance items.
export interface SourceProject {
    id: string;
    name: string;
    clientName: string;
    addedAt: string;
}

/** Matches BE additional cost on a procurement candidate */
export interface AdditionalCost {
    id: string;
    name: string;
    cost: number;
}

/** Matches BE ProcurementCandidateResponse */
export interface Candidate {
    id: string;
    brandName: string;
    brandProductName: string;
    status: string;
    price: number;
    quantity: number;
    discount: number;
    tax: number;
    totalCost: number | null;
    variance: number | null;
    /** Retail line − discounted line (price × qty × discount%/100). Not part of totalCost. */
    margin: number | null;
    additionalCosts: AdditionalCost[];
    sku: string;
    vendorUrl: string;
    shippingClass: string;
    leadTime: number | null;
    vendor: string;
    isApproved: boolean;
    /** Shortlist — multiple candidates may be selected per line. */
    isSelected: boolean;
    imageUrls: string[];
    inventoryId: number | null;
}

/** Matches BE CandidateRequest (add/update payload) */
export interface CandidateRequest {
    brandName?: string;
    brandProductName?: string;
    status?: string;
    price?: number;
    quantity?: number;
    discount?: number;
    tax?: number;
    sku?: string;
    vendorUrl?: string;
    shippingClass?: string;
    leadTime?: number | null;
    vendor?: string;
    syncWithCatalogue?: boolean;
    inventoryId?: number | null;
}

export const MAX_CANDIDATE_IMAGES = 5;

export type LineStatus =
    | 'Not Started'
    | 'Sourcing'
    | 'Client Review Needed'
    | 'Client Selected'
    | 'Revision Requested'
    | 'Approved'
    | 'Ready to Order'
    | 'Ordered'
    | 'Finalized';

export type ExceptionFlag =
    | 'Over Budget'
    | 'Long Lead Time'
    | 'Approval Pending'
    | 'Missing Spec'
    | 'Duplicate SKU';

/** Prefer customName when set; otherwise catalogue / original name. */
export const lineDisplayName = (line: { itemName?: string | null; customName?: string | null; name?: string | null }) => {
    const custom = String(line.customName || '').trim();
    if (custom) return custom;
    return String(line.itemName || line.name || '').trim() || '—';
};

export interface ProcurementLine {
    id: string;
    uuid?: string;
    drawingTag: string;
    /** Original / catalogue name from BE `name` */
    itemName: string;
    /** Optional internal override from BE `customName` */
    customName?: string | null;
    category: string;
    subCategory?: string;
    quantity: number;
    /** Original item unit price (item.price) */
    price: number;
    /** Allowance delta % from project (same formula as invoice allowances tab) */
    delta?: number | null;
    /** Extended allowance ((price × qty) + delta %) — used by room budget KPIs */
    allowance: number;
    /** Stored total item cost from BE ((price × qty) adjusted by delta %) */
    totalItemCost?: number;
    /** Approved candidate quantity when present */
    approvedCandidateQuantity?: number | null;
    /** Approved candidate base price; 0 when none approved */
    selectedPrice: number;
    /** Approved candidate variance (item_price - candidate_price); null when none approved */
    approvedVariance: number | null;
    /** Approved candidate totalCost; null when none approved */
    approvedTotalCost: number | null;
    /** Approved candidate margin (retail − discounted); null when none approved */
    approvedMargin: number | null;
    completion: number; // percent; may exceed 100 when approved qty > item qty
    status: LineStatus;
    exceptions: ExceptionFlag[];
    notes?: string;
    serviceType?: string;
    candidates: Candidate[];
    candidateCount?: number;
    approvedCandidateId?: string;
    commentsCount: number;
    attachmentsCount: number;
    lastUpdated: string;
    locked?: boolean;
    // Raw procurement-item fields kept for item-detail display (not present on mock lines)
    sku?: string;
    unit?: string;
    brandName?: string;
    brandProductName?: string;
    categoryId?: number;
    subcategoryId?: number;
    inventoryId?: number;
}

export interface Room {
    id: string;
    uuid?: string;
    name: string;
    type: string;
    serviceType: string;
    sourceProjectId: string;
    sourceProjectName: string;
    linesCount: number;
    completion: number;
    budget: number;
    spent: number;
    exceptions: number;
    status: 'Active' | 'On Hold' | 'Completed';
    includeInBudget?: boolean;
    lines?: ProcurementLine[];
    coverImage?: string;
}

export interface Workspace {
    id: string;
    name: string;
    code: string;
    clientName: string;
    leadDesigner: string;
    procurementAssistant: string;
    sourceProjects: SourceProject[];
    rooms: Room[];
    status: 'Draft' | 'Active' | 'On Hold' | 'Completed' | 'Archived';
    createdAt: string;
    updatedAt: string;
    totalBudget: number;
    /** Backend: sum of approved/selected spend for the workspace */
    spentSelected: number;
    completion: number;
    /** Backend: count of items lacking an approved candidate */
    openExceptions: number;
    pendingApprovals: number;
    /** Client / Safe Mode field visibility settings from BE */
    clientFieldVisibility?: {
        showAllFields: boolean;
        hiddenItemFields: string[];
        hiddenCandidateFields: string[];
    };
}

const mkLine = (
    id: string,
    drawingTag: string,
    itemName: string,
    category: string,
    quantity: number,
    allowance: number,
    selectedPrice: number,
    completion: number,
    status: LineStatus,
    exceptions: ExceptionFlag[],
    candidatesCount = 2,
): ProcurementLine => {
    const unitPrice = quantity > 0 ? allowance / quantity : allowance;
    const hasApproved = status !== 'Sourcing' && status !== 'Not Started';
    const approvedVariance = hasApproved ? unitPrice - selectedPrice : null;
    return {
        id,
        drawingTag,
        itemName,
        category,
        subCategory: undefined,
        quantity,
        price: unitPrice,
        allowance,
        selectedPrice: hasApproved ? selectedPrice : 0,
        approvedVariance,
        approvedTotalCost: hasApproved ? selectedPrice : null,
        approvedMargin: hasApproved ? 0 : null,
        completion,
        status,
        exceptions,
        serviceType: 'Full Service',
        candidates: Array.from({ length: candidatesCount }).map((_, i) => {
            const price = Math.round(selectedPrice * (0.85 + i * 0.04));
            const qty = 1;
            const discount = 0;
            const tax = 0;
            return {
                id: `${id}-c${i + 1}`,
                brandName: ['Visual Comfort', 'Restoration Hardware', 'Crate & Barrel', 'West Elm', 'Hinkley'][i % 5],
                brandProductName: `${itemName} Option ${i + 1}`,
                status: 'Not Started',
                price,
                quantity: qty,
                discount,
                tax,
                totalCost: price * qty,
                variance: unitPrice - price,
                margin: 0,
                additionalCosts: [],
                sku: `SKU-${id.toUpperCase()}-${i + 1}`,
                vendorUrl: 'https://vendor.example.com/product',
                shippingClass: ['Parcel', 'LTL', 'Freight', 'White Glove'][i % 4],
                leadTime: [14, 28, 45, 60][i % 4],
                vendor: ['Visual Comfort', 'Restoration Hardware', 'Crate & Barrel', 'West Elm', 'Hinkley'][i % 5],
                isApproved: i === 0 && hasApproved,
                isSelected: i === 0 && hasApproved,
                imageUrls: [],
                inventoryId: null,
            };
        }),
        candidateCount: candidatesCount,
        approvedCandidateId: hasApproved ? `${id}-c1` : undefined,
        commentsCount: Math.floor(Math.random() * 12),
        attachmentsCount: Math.floor(Math.random() * 5),
        lastUpdated: new Date(Date.now() - Math.floor(Math.random() * 1000 * 60 * 60 * 24 * 14)).toISOString(),
        locked: false,
    };
};

const mkRoom = (
    id: string,
    name: string,
    type: string,
    sourceProjectId: string,
    sourceProjectName: string,
    budget: number,
    spent: number,
    completion: number,
    exceptions: number,
    lines: ProcurementLine[],
    status: Room['status'] = 'Active',
): Room => ({
    id,
    name,
    type,
    serviceType: 'Full Service',
    sourceProjectId,
    sourceProjectName,
    linesCount: lines.length,
    completion,
    budget,
    spent,
    exceptions,
    status,
    lines,
});

export const workspaces: Workspace[] = [
    {
        id: 'ws-001',
        name: 'Hampton Residence – Procurement',
        code: 'PW-2026-001',
        clientName: 'Reynolds Family',
        leadDesigner: 'Maya Patel',
        procurementAssistant: 'Liam Carter',
        sourceProjects: [
            { id: 'p-101', name: 'Hampton Main House', clientName: 'Reynolds Family', addedAt: '2026-04-02' },
            { id: 'p-102', name: 'Hampton Pool House Add-on', clientName: 'Reynolds Family', addedAt: '2026-04-12' },
        ],
        rooms: [
            mkRoom('rm-001', 'Primary Living Room', 'Living Room', 'p-101', 'Hampton Main House', 48000, 31200, 65, 2, [
                mkLine('l-001', 'A-101', 'Sectional Sofa', 'Furniture', 1, 9500, 9450, 100, 'Approved', []),
                mkLine('l-002', 'A-102', 'Lounge Chair', 'Furniture', 2, 4200, 4480, 80, 'Client Selected', ['Long Lead Time']),
                mkLine('l-003', 'A-103', 'Coffee Table', 'Furniture', 1, 2800, 3650, 50, 'Revision Requested', ['Over Budget']),
                mkLine('l-004', 'L-110', 'Floor Lamp', 'Lighting', 2, 1100, 980, 30, 'Sourcing', []),
                mkLine('l-005', 'L-111', 'Pendant Light', 'Lighting', 1, 1800, 0, 10, 'Not Started', ['Missing Spec']),
                mkLine('l-006', 'T-130', 'Area Rug 9x12', 'Textiles', 1, 5400, 5200, 100, 'Approved', []),
            ]),
            mkRoom('rm-002', 'Primary Bedroom', 'Bedroom', 'p-101', 'Hampton Main House', 36000, 12400, 35, 1, [
                mkLine('l-010', 'B-201', 'King Bed Frame', 'Furniture', 1, 7200, 6900, 75, 'Client Selected', []),
                mkLine('l-011', 'B-202', 'Nightstand', 'Furniture', 2, 1800, 1950, 60, 'Client Review Needed', ['Approval Pending']),
                mkLine('l-012', 'L-210', 'Bedside Lamp', 'Lighting', 2, 650, 720, 40, 'Sourcing', []),
                mkLine('l-013', 'T-230', 'Bedroom Rug', 'Textiles', 1, 3800, 0, 5, 'Not Started', []),
            ]),
            mkRoom('rm-003', 'Pool House Lounge', 'Living Room', 'p-102', 'Hampton Pool House Add-on', 22000, 4500, 15, 0, [
                mkLine('l-020', 'PH-301', 'Outdoor Sectional', 'Outdoor', 1, 8400, 0, 0, 'Not Started', []),
                mkLine('l-021', 'PH-302', 'Side Table', 'Outdoor', 2, 600, 580, 50, 'Sourcing', []),
                mkLine('l-022', 'PH-303', 'Outdoor Pendant', 'Lighting', 2, 1400, 0, 10, 'Sourcing', []),
            ]),
            mkRoom('rm-004', 'Powder Room', 'Bath', 'p-101', 'Hampton Main House', 8400, 6900, 90, 0, [
                mkLine('l-030', 'PR-401', 'Wall Mirror', 'Decor', 1, 1400, 1480, 100, 'Ready to Order', []),
                mkLine('l-031', 'PR-402', 'Wall Sconces', 'Lighting', 2, 980, 920, 100, 'Approved', []),
                mkLine('l-032', 'PR-403', 'Vanity Hardware', 'Hardware', 1, 540, 520, 100, 'Approved', []),
            ]),
        ],
        status: 'Active',
        createdAt: '2026-04-01',
        updatedAt: '2026-04-26',
        totalBudget: 114400,
        spentSelected: 55000,
        completion: 51,
        openExceptions: 3,
        pendingApprovals: 4,
    },
    {
        id: 'ws-002',
        name: 'SoHo Loft – Full Build Procurement',
        code: 'PW-2026-002',
        clientName: 'Carter Holdings',
        leadDesigner: 'Daniel Roy',
        procurementAssistant: 'Aisha Khan',
        sourceProjects: [{ id: 'p-201', name: 'SoHo Loft Phase 1', clientName: 'Carter Holdings', addedAt: '2026-03-22' }],
        rooms: [
            mkRoom('rm-101', 'Open Kitchen', 'Kitchen', 'p-201', 'SoHo Loft Phase 1', 64000, 41000, 70, 1, [
                mkLine('l-101', 'K-501', 'Range Hood', 'Appliances', 1, 4800, 5400, 80, 'Client Selected', ['Over Budget']),
                mkLine('l-102', 'K-502', 'Counter Stools', 'Furniture', 4, 720, 680, 100, 'Approved', []),
                mkLine('l-103', 'K-503', 'Pendant Trio', 'Lighting', 3, 4200, 4100, 90, 'Approved', []),
            ]),
            mkRoom('rm-102', 'Office', 'Office', 'p-201', 'SoHo Loft Phase 1', 18000, 9200, 50, 0, [
                mkLine('l-110', 'O-601', 'Executive Desk', 'Furniture', 1, 5200, 4980, 70, 'Client Review Needed', []),
                mkLine('l-111', 'O-602', 'Task Chair', 'Furniture', 1, 1400, 1320, 100, 'Approved', []),
            ]),
        ],
        status: 'Active',
        createdAt: '2026-03-15',
        updatedAt: '2026-04-25',
        totalBudget: 82000,
        spentSelected: 50200,
        completion: 62,
        openExceptions: 1,
        pendingApprovals: 2,
    },
    {
        id: 'ws-003',
        name: 'Aspen Chalet – Phase 2 Procurement',
        code: 'PW-2026-003',
        clientName: 'Whitmore Estate',
        leadDesigner: 'Maya Patel',
        procurementAssistant: 'Liam Carter',
        sourceProjects: [
            { id: 'p-301', name: 'Aspen Chalet Phase 2', clientName: 'Whitmore Estate', addedAt: '2026-02-10' },
            { id: 'p-302', name: 'Aspen Outdoor Furniture Add-on', clientName: 'Whitmore Estate', addedAt: '2026-03-05' },
            { id: 'p-303', name: 'Aspen Bath Renovation', clientName: 'Whitmore Estate', addedAt: '2026-04-15' },
        ],
        rooms: [
            mkRoom('rm-201', 'Great Room', 'Living Room', 'p-301', 'Aspen Chalet Phase 2', 95000, 88200, 92, 0, [], 'Active'),
            mkRoom('rm-202', 'Master Suite', 'Bedroom', 'p-301', 'Aspen Chalet Phase 2', 52000, 49800, 95, 0, [], 'Active'),
            mkRoom('rm-203', 'Outdoor Patio', 'Outdoor', 'p-302', 'Aspen Outdoor Furniture Add-on', 38000, 12100, 35, 1, [], 'Active'),
        ],
        status: 'Active',
        createdAt: '2026-02-10',
        updatedAt: '2026-04-22',
        totalBudget: 185000,
        spentSelected: 150100,
        completion: 80,
        openExceptions: 1,
        pendingApprovals: 1,
    },
    {
        id: 'ws-004',
        name: 'Beverly Hills Estate – Procurement',
        code: 'PW-2026-004',
        clientName: 'Aldridge Family',
        leadDesigner: 'Daniel Roy',
        procurementAssistant: 'Aisha Khan',
        sourceProjects: [{ id: 'p-401', name: 'Beverly Hills Estate', clientName: 'Aldridge Family', addedAt: '2026-01-10' }],
        rooms: [],
        status: 'Draft',
        createdAt: '2026-01-10',
        updatedAt: '2026-01-20',
        totalBudget: 0,
        spentSelected: 0,
        completion: 0,
        openExceptions: 0,
        pendingApprovals: 0,
    },
];

export const findWorkspace = (id: string): Workspace | undefined => workspaces.find((w) => w.id === id);

export const findRoom = (workspaceId: string, roomId: string): { workspace?: Workspace; room?: Room } => {
    const workspace = findWorkspace(workspaceId);
    const room = workspace?.rooms.find((r) => r.id === roomId);
    return { workspace, room };
};

export const findLine = (
    workspaceId: string,
    roomId: string,
    lineId: string,
): { workspace?: Workspace; room?: Room; line?: ProcurementLine } => {
    const { workspace, room } = findRoom(workspaceId, roomId);
    const line = room?.lines?.find((l) => l.id === lineId);
    return { workspace, room, line };
};

export const lineStatusOptions: LineStatus[] = [
    'Not Started',
    'Sourcing',
    'Client Review Needed',
    'Client Selected',
    'Revision Requested',
    'Approved',
    'Ready to Order',
    'Ordered',
    'Finalized',
];

export const statusBadgeClass = (status: string) => {
    const map: Record<string, string> = {
        'Not Started': 'bg-gray-100 text-gray-700 ring-1 ring-gray-200',
        Sourcing: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
        'Client Review Needed': 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
        'Client Selected': 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200',
        'Revision Requested': 'bg-orange-50 text-orange-700 ring-1 ring-orange-200',
        Approved: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
        'Ready to Order': 'bg-teal-50 text-teal-700 ring-1 ring-teal-200',
        Ordered: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200',
        Finalized: 'bg-green-100 text-green-800 ring-1 ring-green-300',
        Active: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
        Draft: 'bg-gray-100 text-gray-700 ring-1 ring-gray-200',
        'On Hold': 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
        Completed: 'bg-green-100 text-green-800 ring-1 ring-green-300',
        Archived: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
    };
    return map[status] || 'bg-gray-100 text-gray-700 ring-1 ring-gray-200';
};

export const exceptionBadgeClass = (flag: ExceptionFlag) => {
    const map: Record<ExceptionFlag, string> = {
        'Over Budget': 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
        'Long Lead Time': 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
        'Approval Pending': 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
        'Missing Spec': 'bg-orange-50 text-orange-700 ring-1 ring-orange-200',
        'Duplicate SKU': 'bg-purple-50 text-purple-700 ring-1 ring-purple-200',
    };
    return map[flag];
};

export const formatMoney = (amount: number): string =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount || 0);

/** Currency with decimal precision (no whole-dollar rounding). */
export const formatMoneyExact = (amount: number): string =>
    new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 6,
    }).format(amount || 0);

/** (price × qty) + delta % adjustment — matches project allowances tab. */
export const calcLineTotalWithDelta = (price: number, quantity: number, delta?: number | null): number => {
    const base = (Number(price) || 0) * (Number(quantity) || 1);
    const d = delta == null || delta === ('' as unknown as number) ? 0 : Number(delta);
    const deltaPct = Number.isFinite(d) ? d : 0;
    return base + base * (deltaPct / 100);
};

/** Format allowance delta % for display (matches invoice allowances tab). */
export const formatAllowanceDelta = (delta?: number | null): string => {
    const d = delta == null || delta === ('' as unknown as number) ? 0 : Number(delta);
    const deltaPct = Number.isFinite(d) ? d : 0;
    if (deltaPct === 0) return '0%';
    const rounded = Math.round(deltaPct * 10) / 10;
    const sign = rounded > 0 ? '+' : '';
    return `${sign}${rounded}%`;
};

/** Named additional cost used for default shipping (stored as a per-unit amount). */
export const SHIPPING_COST_NAME = 'Shipping Cost';
export const DEFAULT_SHIPPING_COST_PERCENT = 10;

export const isShippingCostName = (name?: string | null) =>
    String(name || '').trim().toLowerCase() === SHIPPING_COST_NAME.toLowerCase();

/** Shipping Cost amount per unit = unit price × percent (default 10%). */
export const computeShippingCostPerUnit = (
    price: number | null | undefined,
    percent: number | null | undefined = DEFAULT_SHIPPING_COST_PERCENT
) => {
    const p = Number(price) || 0;
    const pct = Number(percent);
    const safePct = Number.isFinite(pct) ? Math.max(0, pct) : 0;
    return Math.round(p * (safePct / 100) * 100) / 100;
};

export const deriveShippingPercentFromPerUnit = (
    cost: number | null | undefined,
    price: number | null | undefined
) => {
    const p = Number(price) || 0;
    if (p <= 0) return DEFAULT_SHIPPING_COST_PERCENT;
    return Math.round(((Number(cost) || 0) / p) * 10000) / 100;
};

/**
 * Total shipping cost per unit.
 * Default mode uses one "Shipping Cost" row (10% of price); override mode may have multiple per-unit rows.
 */
export const getShippingCostPerUnit = (costs?: AdditionalCost[] | null) =>
    (costs || []).reduce((sum, ac) => sum + (Number(ac.cost) || 0), 0);

/**
 * Per-unit contribution of all shipping / additional costs (all stored per-unit).
 * `qty` kept for call-site compatibility; unused.
 */
export const additionalCostPerUnitFromList = (costs: AdditionalCost[] | null | undefined, _qty?: number) =>
    getShippingCostPerUnit(costs);

/** True when candidate uses the default single 10% Shipping Cost (not a custom override list). */
export const usesDefaultShippingPercent = (costs?: AdditionalCost[] | null) => {
    const list = costs || [];
    if (list.length === 0) return true;
    return list.length === 1 && isShippingCostName(list[0].name);
};

export const DEFAULT_CANDIDATE_TAX = 10.55;

/** Upsert Shipping Cost (per-unit) on a candidate's additionalCosts list. */
export const setShippingCostPerUnit = (candidate: Candidate, amount: number) => {
    const cost = Math.max(0, Math.round((Number(amount) || 0) * 100) / 100);
    const list = Array.isArray(candidate.additionalCosts) ? [...candidate.additionalCosts] : [];
    const idx = list.findIndex((ac) => isShippingCostName(ac.name));
    if (idx >= 0) {
        list[idx] = { ...list[idx], name: SHIPPING_COST_NAME, cost };
    } else {
        list.unshift({ id: `temp-shipping-${Date.now()}`, name: SHIPPING_COST_NAME, cost });
    }
    candidate.additionalCosts = list;
    return cost;
};

/**
 * Canonical candidate pricing (aligned FE + BE):
 * totalCost = (price + tax_on_retail + shippingPerUnit) × qty  — discount NOT applied
 * margin    = (price × qty) − discounted line  — separate from totalCost
 */
export const calcCandidatePricing = (candidate: {
    price?: number | null;
    quantity?: number | null;
    discount?: number | null;
    tax?: number | null;
    additionalCosts?: AdditionalCost[] | null;
}) => {
    const unitPrice = Number(candidate.price) || 0;
    const qty = Math.max(0, Number(candidate.quantity) || 0);
    const qtyForUnit = Math.max(1, qty || 1);
    const discountPct = Math.max(0, Number(candidate.discount) || 0);
    const taxPct =
        candidate.tax != null && candidate.tax !== ('' as unknown as number)
            ? Number(candidate.tax)
            : DEFAULT_CANDIDATE_TAX;
    const discountPerUnit = (unitPrice * discountPct) / 100;
    const priceAfterDiscount = unitPrice - discountPerUnit;
    // Tax on full retail (Scotty: Total Cost does not use discounted price).
    const taxPerUnit = (unitPrice * taxPct) / 100;
    const shippingCostPerUnit = getShippingCostPerUnit(candidate.additionalCosts);
    const costPerUnit = unitPrice + taxPerUnit + shippingCostPerUnit;
    const totalCost = Math.round(costPerUnit * qty * 100) / 100;
    const retailLineAmount = unitPrice * qty;
    const discountedLineAmount = retailLineAmount * (1 - discountPct / 100);
    const margin = Math.round((retailLineAmount - discountedLineAmount) * 100) / 100;
    return {
        unitPrice,
        qty,
        qtyForUnit,
        discountPct,
        taxPct,
        discountPerUnit,
        priceAfterDiscount,
        taxPerUnit,
        shippingCostPerUnit,
        additionalCostPerUnit: shippingCostPerUnit,
        costPerUnit,
        totalCost,
        margin,
        retailLineAmount,
        discountedLineAmount,
    };
};

/**
 * Recalculate candidate totalCost / margin / variance and sync line summary fields
 * (same formula as BE: tax on retail; discount feeds margin only; shipping per-unit × qty).
 */
export const syncLinePricingFromApproved = (line: ProcurementLine, approved: Candidate) => {
    const pricing = calcCandidatePricing(approved);
    approved.tax = pricing.taxPct;
    approved.totalCost = pricing.totalCost;
    approved.margin = pricing.margin;
    approved.variance = Math.round(((Number(line.price) || 0) - pricing.unitPrice) * 100) / 100;

    line.selectedPrice = pricing.unitPrice;
    line.approvedTotalCost = approved.totalCost;
    line.approvedMargin = approved.margin;
    line.approvedVariance = approved.variance;
    line.approvedCandidateQuantity = pricing.qty;
    line.approvedCandidateId = approved.id;
    line.completion = calcLineCompletion(line.quantity || 0, pricing.qty);
};

/** Qty-fulfilled completion from approved candidate vs line item quantity (can exceed 100%). */
export const calcLineCompletion = (itemQuantity: number, approvedCandidateQuantity?: number | null): number => {
    if (!itemQuantity || itemQuantity <= 0) return 0;
    if (approvedCandidateQuantity == null || approvedCandidateQuantity <= 0) return 0;
    return Math.round((approvedCandidateQuantity / itemQuantity) * 100);
};

/** Room completion = average line completion (each line may exceed 100%). */
export const calcRoomCompletionFromLines = (lines: Pick<ProcurementLine, 'completion'>[]): number => {
    if (!lines?.length) return 0;
    return Math.round(lines.reduce((sum, l) => sum + (l.completion || 0), 0) / lines.length);
};

/** Room completion from raw procurement item payloads (same rule as BE room average). */
export const calcRoomCompletionFromItems = (items: any[]): number => {
    if (!items?.length) return 0;
    const total = items.reduce((sum, item) => sum + calcItemCompletionFromRaw(item), 0);
    return Math.round(total / items.length);
};

export const calcItemCompletionFromRaw = (item: any): number => {
    const quantity = item.quantity || 0;
    if (!quantity) return 0;
    const rawCandidates = item.candidates ?? item.procurementCandidates ?? [];
    let approved = Array.isArray(rawCandidates)
        ? rawCandidates.find((c: any) => c.isApproved || String(c.id) === String(item.approvedCandidateId))
        : undefined;
    if (!approved && item.approvedCandidate) {
        approved = { ...item.approvedCandidate, isApproved: true };
    }
    const approvedQty =
        approved?.quantity ??
        (item.approvedCandidateQuantity != null ? Number(item.approvedCandidateQuantity) : null) ??
        (item.approvedQuantity != null ? Number(item.approvedQuantity) : null);
    return calcLineCompletion(quantity, approvedQty);
};

export const getApprovedCandidate = (
    line: Pick<ProcurementLine, 'candidates' | 'approvedCandidateId'> | null | undefined,
): Candidate | undefined => {
    if (!line?.candidates?.length) return undefined;
    return line.candidates.find((c) => c.isApproved || (!!line.approvedCandidateId && c.id === line.approvedCandidateId));
};

/** True when an approved candidate only partially fulfills the line quantity. */
export const canSplitLine = (line: ProcurementLine | null | undefined): boolean => {
    const approved = getApprovedCandidate(line);
    if (!approved || !line) return false;
    const itemQty = line.quantity || 0;
    const candQty = approved.quantity ?? 0;
    return candQty > 0 && candQty < itemQty && calcLineCompletion(itemQty, candQty) < 100;
};

// Service types the category tree is organized under (there's no single
// "get all categories" endpoint, so we fetch each tree and flatten it).
const PROCUREMENT_SERVICE_TYPES = ['Construction Service', 'Furnishing Service', 'Finish Details', 'Design Project Management'];

// Resolves ProcurementItem.categoryId / subcategoryId -> display name, since
// GET /api/v1/procurements/{id} only returns the raw ids.
export const fetchCategoryNameMap = async (): Promise<Record<number, string>> => {
    const map: Record<number, string> = {};
    try {
        const qs = PROCUREMENT_SERVICE_TYPES.map((s) => `serviceType=${encodeURIComponent(s)}`).join('&');
        const response = await api.get(`/api/v1/service-category?${qs}`);
        for (const category of response.data || []) {
            map[category.categoryId] = category.name;
            for (const sub of category.subcategories || []) {
                map[sub.subcategoryId] = sub.name;
            }
        }
    } catch (e) {
        console.error(e);
    }
    return map;
};

/** Map BE ProcurementCandidateResponse → FE Candidate */
export const mapProcurementCandidate = (c: any): Candidate => {
    const price = typeof c.price === 'number' ? c.price : Number(c.price) || 0;
    const quantity = c.quantity == null || c.quantity === '' ? 1 : Number(c.quantity) || 1;
    const discount = c.discount == null || c.discount === '' ? 0 : Number(c.discount) || 0;
    const tax = c.tax == null || c.tax === '' ? 0 : Number(c.tax) || 0;
    const additionalCosts: AdditionalCost[] = Array.isArray(c.additionalCosts)
        ? c.additionalCosts.map((ac: any) => ({
              id: String(ac.id),
              name: ac.name || '',
              cost: typeof ac.cost === 'number' ? ac.cost : Number(ac.cost) || 0,
          }))
        : [];

    const variance =
        c.variance == null || c.variance === ''
            ? null
            : typeof c.variance === 'number'
              ? c.variance
              : Number(c.variance);

    // Always derive totalCost / margin from price/tax/shipping so FE stays consistent
    // even when BE totalCost is stale (e.g. after shipping-cost formula changes).
    const computed = calcCandidatePricing({
        price,
        quantity,
        discount,
        tax: tax || DEFAULT_CANDIDATE_TAX,
        additionalCosts,
    });

    return {
        id: String(c.id),
        brandName: c.brandName || '',
        brandProductName: c.brandProductName || '',
        status: c.status || 'Not Started',
        price,
        quantity,
        discount,
        tax,
        totalCost: computed.totalCost,
        variance: variance != null && !Number.isNaN(variance) ? variance : null,
        margin: computed.margin,
        additionalCosts,
        sku: c.sku || '',
        vendorUrl: c.vendorUrl || '',
        shippingClass: c.shippingClass || '',
        leadTime: c.leadTime == null || c.leadTime === '' ? null : Number(c.leadTime),
        vendor: c.vendor || '',
        isApproved: !!c.isApproved,
        isSelected: !!c.isSelected,
        imageUrls: Array.isArray(c.imageUrls) ? c.imageUrls.filter(Boolean) : [],
        inventoryId: c.inventoryId || null,
    };
};

// Maps a raw ProcurementItemsResponse (from GET /api/v1/procurements/{id}) to the
// ProcurementLine shape the room/line detail pages render.
export const mapProcurementItemToLine = (item: any, categoryNames: Record<number, string>, lastUpdated: string): ProcurementLine => {
    const id = String(item.id);
    const quantity = item.quantity || 0;
    const referencePrice = item.price || 0;
    const delta =
        item.delta != null && item.delta !== ''
            ? Number(item.delta)
            : null;
    const computedTotal = calcLineTotalWithDelta(referencePrice, quantity, delta);
    const totalItemCost = item.totalItemCost != null ? Number(item.totalItemCost) : computedTotal;
    // Item detail loads candidates via GET /items/{id}/candidates; keep any embedded list as a
    // lightweight fallback (e.g. room list counts) until that dedicated fetch runs.
    const rawCandidates = item.candidates ?? item.procurementCandidates ?? [];
    let candidates = Array.isArray(rawCandidates) ? rawCandidates.map(mapProcurementCandidate) : [];
    // Some list payloads nest the approved candidate separately
    if (item.approvedCandidate && !candidates.some((c) => c.isApproved)) {
        const nested = mapProcurementCandidate({ ...item.approvedCandidate, isApproved: true });
        if (!candidates.some((c) => c.id === nested.id)) candidates = [...candidates, nested];
        else candidates = candidates.map((c) => (c.id === nested.id ? { ...c, ...nested, isApproved: true } : c));
    }
    const approved = candidates.find((c) => c.isApproved);
    const approvedQty =
        approved?.quantity ??
        (item.approvedCandidateQuantity != null ? Number(item.approvedCandidateQuantity) : null) ??
        (item.approvedQuantity != null ? Number(item.approvedQuantity) : null);
    const candidateCount =
        typeof item.candidateCount === 'number' ? item.candidateCount : candidates.length;

    return {
        id,
        uuid: item.uuid ? String(item.uuid) : '',
        drawingTag: item.drawingTag || '',
        itemName: item.name,
        customName: item.customName != null && String(item.customName).trim() ? String(item.customName) : null,
        category: item.categoryName || categoryNames[item.categoryId] || (item.categoryId ? `Category ${item.categoryId}` : '—'),
        subCategory: item.subcategoryName || categoryNames[item.subcategoryId],
        quantity,
        price: referencePrice,
        delta,
        allowance: totalItemCost,
        totalItemCost,
        approvedCandidateQuantity: approvedQty,
        // Table "Selected" / metrics only from approved candidate; $0 empty state when none
        selectedPrice: approved ? approved.price || 0 : 0,
        approvedVariance: approved ? (approved.variance ?? null) : null,
        approvedTotalCost: approved ? (approved.totalCost ?? null) : null,
        approvedMargin: approved ? (approved.margin ?? null) : null,
        completion: calcLineCompletion(quantity, approvedQty),
        status: 'Not Started',
        exceptions: [],
        candidates,
        candidateCount,
        approvedCandidateId: approved?.id != null ? String(approved.id) : item.approvedCandidateId != null ? String(item.approvedCandidateId) : undefined,
        // Prefer BE-provided count when present (commentsCount / messageCount on ProcurementItemsResponse)
        commentsCount: Number(item.commentsCount ?? item.messageCount ?? 0) || 0,
        attachmentsCount: 0,
        lastUpdated,
        sku: item.sku,
        unit: item.unit,
        brandName: item.brandName,
        brandProductName: item.brandProductName,
        categoryId: item.categoryId,
        subcategoryId: item.subcategoryId,
        inventoryId: item.inventoryId,
    };
};
