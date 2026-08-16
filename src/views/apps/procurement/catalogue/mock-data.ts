// Module 4: Item Catalogue — mock data for FE design (wire to API later)

export interface CatalogueVendor {
    id: string;
    name: string;
    contactEmail?: string;
    phone?: string;
    phoneNumber?: string;
    website?: string;
    details?: string;
    discount?: number | null;
    discountCode?: string;
    notes?: string;
    itemCount: number;
    active: boolean;
}

export interface CatalogueCategory {
    id: string;
    name: string;
    parentId?: string;
    itemCount: number;
}

export type CatalogueItemStatus = 'Active' | 'Draft' | 'Archived' | 'Pending Approval';
export type SyncStatus = 'Synced' | 'Pending Push' | 'Conflict' | 'Not Linked';

export interface CatalogueItem {
    id: string;
    sku: string;
    title: string;
    vendorId: string;
    categoryId: string;
    canonicalProductUrl?: string;
    vendorUrl?: string;
    discount?: number | null;
    tax?: number | null;
    vendorCost: number;
    leadTimeDays?: number;
    shippingClass?: 'Parcel' | 'LTL' | 'Freight' | 'White Glove' | 'Oversized';
    finish?: string;
    size?: string;
    status: CatalogueItemStatus;
    syncStatus: SyncStatus;
    lastSyncedAt?: string;
    updatedAt: string;
    updatedBy?: string;
}

export type ApprovalType = 'Insert' | 'Update' | 'Delete';

export interface CatalogueApproval {
    id: string;
    type: ApprovalType;
    itemSku: string;
    itemTitle: string;
    requestedBy: string;
    requestedAt: string;
    summary: string;
    status: 'Pending' | 'Approved' | 'Rejected';
}

export const vendors: CatalogueVendor[] = [
    { id: 'v-1', name: 'Visual Comfort', contactEmail: 'trade@visualcomfort.com', phone: '(800) 555-0101', website: 'https://visualcomfort.com', itemCount: 4, active: true },
    { id: 'v-2', name: 'Restoration Hardware', contactEmail: 'b2b@rh.com', itemCount: 3, active: true },
    { id: 'v-3', name: 'West Elm', contactEmail: 'trade@westelm.com', itemCount: 2, active: true },
    { id: 'v-4', name: 'Crate & Barrel', contactEmail: 'contract@crateandbarrel.com', itemCount: 2, active: true },
    { id: 'v-5', name: 'Hinkley Lighting', contactEmail: 'sales@hinkley.com', itemCount: 2, active: true },
    { id: 'v-6', name: 'Lee Industries', contactEmail: 'orders@leeindustries.com', notes: 'Custom upholstery lead times vary.', itemCount: 1, active: true },
];

export const categories: CatalogueCategory[] = [
    { id: 'cat-1', name: 'Furniture', itemCount: 5 },
    { id: 'cat-2', name: 'Lighting', itemCount: 4 },
    { id: 'cat-3', name: 'Textiles', itemCount: 2 },
    { id: 'cat-4', name: 'Decor', itemCount: 2 },
    { id: 'cat-5', name: 'Outdoor', parentId: undefined, itemCount: 1 },
    { id: 'cat-6', name: 'Hardware', itemCount: 1 },
];

export const catalogueItems: CatalogueItem[] = [
    {
        id: 'ci-001',
        sku: 'VC-KELLY-48-BB',
        title: 'Kelly Wearstler 48" Pendant — Brushed Brass',
        vendorId: 'v-1',
        categoryId: 'cat-2',
        canonicalProductUrl: 'https://visualcomfort.com/example',
        discount: 10,
        tax: 5,
        vendorCost: 1880,
        leadTimeDays: 28,
        shippingClass: 'Parcel',
        finish: 'Brushed Brass',
        size: '48"',
        status: 'Active',
        syncStatus: 'Synced',
        lastSyncedAt: '2026-04-26T14:00:00Z',
        updatedAt: '2026-04-26',
        updatedBy: 'Liam Carter',
    },
    {
        id: 'ci-002',
        sku: 'RH-CLOUD-SOFA-96',
        title: 'Cloud Modular Sofa — 96"',
        vendorId: 'v-2',
        categoryId: 'cat-1',
        discount: 15,
        tax: 8,
        vendorCost: 5200,
        leadTimeDays: 56,
        shippingClass: 'White Glove',
        finish: 'Natural Linen',
        status: 'Active',
        syncStatus: 'Pending Push',
        lastSyncedAt: '2026-04-20T09:00:00Z',
        updatedAt: '2026-04-27',
        updatedBy: 'Maya Patel',
    },
    {
        id: 'ci-003',
        sku: 'WE-DINING-CHAIR-PAIR',
        title: 'Mid-Century Dining Chair (pair)',
        vendorId: 'v-3',
        categoryId: 'cat-1',
        discount: 0,
        tax: 5,
        vendorCost: 410,
        leadTimeDays: 21,
        shippingClass: 'Parcel',
        status: 'Draft',
        syncStatus: 'Not Linked',
        updatedAt: '2026-04-25',
        updatedBy: 'Aisha Khan',
    },
    {
        id: 'ci-004',
        sku: 'CB-RUG-9x12-WOOL',
        title: 'Handwoven Wool Rug 9×12',
        vendorId: 'v-4',
        categoryId: 'cat-3',
        discount: 5,
        tax: 5,
        vendorCost: 2800,
        leadTimeDays: 45,
        shippingClass: 'Freight',
        status: 'Active',
        syncStatus: 'Synced',
        updatedAt: '2026-04-22',
        updatedBy: 'Liam Carter',
    },
    {
        id: 'ci-005',
        sku: 'HK-WALL-SCONCE-PAIR',
        title: 'Milo Wall Sconce (pair)',
        vendorId: 'v-5',
        categoryId: 'cat-2',
        discount: 20,
        tax: 10,
        vendorCost: 612,
        leadTimeDays: 14,
        shippingClass: 'Parcel',
        status: 'Pending Approval',
        syncStatus: 'Pending Push',
        updatedAt: '2026-04-28',
        updatedBy: 'system',
    },
    {
        id: 'ci-006',
        sku: 'LEE-CUSTOM-SOFA',
        title: 'Custom Track Arm Sofa — COM',
        vendorId: 'v-6',
        categoryId: 'cat-1',
        discount: null,
        tax: null,
        vendorCost: 4100,
        leadTimeDays: 90,
        shippingClass: 'White Glove',
        finish: 'Customer\'s Own Material',
        status: 'Active',
        syncStatus: 'Conflict',
        lastSyncedAt: '2026-04-10T12:00:00Z',
        updatedAt: '2026-04-27',
        updatedBy: 'Maya Patel',
    },
];

export const pendingApprovals: CatalogueApproval[] = [
    {
        id: 'ca-1',
        type: 'Insert',
        itemSku: 'HK-WALL-SCONCE-PAIR',
        itemTitle: 'Milo Wall Sconce (pair)',
        requestedBy: 'Liam Carter',
        requestedAt: '2026-04-28 10:22',
        summary: 'New SKU added from vendor quote VC-2026-044.',
        status: 'Pending',
    },
    {
        id: 'ca-2',
        type: 'Update',
        itemSku: 'RH-CLOUD-SOFA-96',
        itemTitle: 'Cloud Modular Sofa — 96"',
        requestedBy: 'Maya Patel',
        requestedAt: '2026-04-27 16:05',
        summary: 'Vendor cost updated +15% per RH April pricing letter.',
        status: 'Pending',
    },
    {
        id: 'ca-3',
        type: 'Delete',
        itemSku: 'LEGACY-TABLE-LAMP',
        itemTitle: 'Legacy Table Lamp (EOL)',
        requestedBy: 'Aisha Khan',
        requestedAt: '2026-04-24 11:40',
        summary: 'SKU discontinued — remove from catalogue and unlink procurement lines.',
        status: 'Pending',
    },
];

export const vendorName = (id: string) => vendors.find((v) => v.id === id)?.name || '—';
export const categoryName = (id: string) => categories.find((c) => c.id === id)?.name || '—';

export const formatMoney = (n: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n || 0);

export const statusBadge = (status: CatalogueItemStatus | SyncStatus | string) => {
    const map: Record<string, string> = {
        Active: 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200',
        Draft: 'bg-gray-100 text-gray-700 ring-1 ring-gray-200',
        Archived: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200',
        'Pending Approval': 'bg-amber-50 text-amber-800 ring-1 ring-amber-200',
        Synced: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
        'Pending Push': 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
        Conflict: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
        'Not Linked': 'bg-gray-100 text-gray-600 ring-1 ring-gray-200',
        Pending: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
        Approved: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
        Rejected: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200',
    };
    return map[status] || 'bg-gray-100 text-gray-700 ring-1 ring-gray-200';
};

export const findCatalogueItem = (id: string): CatalogueItem | undefined => catalogueItems.find((i) => i.id === id);
