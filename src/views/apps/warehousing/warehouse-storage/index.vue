<template>
    <div class="flex flex-col gap-5">

        <!-- Page Heading -->
        <div>
            <h5 class="font-semibold text-lg dark:text-white-light">Warehouse Storage</h5>
            <p class="text-sm text-white-dark mt-0.5">Overview of all items stored across warehouse zones and shelves.</p>
        </div>

        <!-- Summary Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="panel stat-summary-card stat-summary-card-matching border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none !py-4">
                <div class="flex items-center justify-between">
                    <p class="text-xs font-semibold uppercase text-white-dark">Total Items</p>
                    <span class="badge badge-outline-primary text-xs">Stored</span>
                </div>
                <div class="mt-1 text-3xl font-bold stat-summary-value">{{ totalItems }}</div>
                <p class="text-xs text-white-dark mt-0.5">Unique product lines in storage</p>
            </div>
            <div class="panel stat-summary-card stat-summary-card-website border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none !py-4">
                <div class="flex items-center justify-between">
                    <p class="text-xs font-semibold uppercase text-white-dark">Active Zones</p>
                    <span class="badge badge-outline-info text-xs">Zones</span>
                </div>
                <div class="mt-1 text-3xl font-bold stat-summary-value">{{ activeZones }}</div>
                <p class="text-xs text-white-dark mt-0.5">Zones with stored items</p>
            </div>
            <div class="panel stat-summary-card stat-summary-card-email border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none !py-4">
                <div class="flex items-center justify-between">
                    <p class="text-xs font-semibold uppercase text-white-dark">Total Qty</p>
                    <span class="badge badge-outline-success text-xs">Units</span>
                </div>
                <div class="mt-1 text-3xl font-bold stat-summary-value">{{ totalQty }}</div>
                <p class="text-xs text-white-dark mt-0.5">Total units across all storage</p>
            </div>
        </div>

        <!-- Table Card -->
        <div class="panel px-0 pb-1.5 border-[#e0e6ed] dark:border-[#1b2e4b]">

            <!-- Table Header + Search -->
            <div class="px-5 py-4 border-b border-[#e0e6ed] dark:border-[#1b2e4b] flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h5 class="font-semibold text-base dark:text-white-light">Storage Inventory</h5>
                    <p class="text-white-dark text-xs mt-0.5">{{ filteredItems.length }} records</p>
                </div>
                <input
                    v-model="search"
                    type="text"
                    class="form-input w-56 !mb-0"
                    placeholder="Search shipment, product, zone…"
                />
            </div>

            <!-- Table -->
            <div class="table-responsive">
                <table class="min-w-[700px]">
                    <thead>
                        <tr>
                            <th>Shipment ID</th>
                            <th>Product Name</th>
                            <th>Zone</th>
                            <th>Shelf</th>
                            <th>Qty in Storage</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-if="paginatedItems.length === 0">
                            <td colspan="6" class="text-center py-10 text-white-dark">No items found.</td>
                        </tr>
                        <tr v-for="item in paginatedItems" :key="item.id">
                            <td class="font-semibold whitespace-nowrap text-primary">{{ item.shipmentId }}</td>
                            <td class="whitespace-nowrap">{{ item.productName }}</td>
                            <td class="whitespace-nowrap">
                                <span v-if="item.zone" class="badge badge-outline-info">{{ item.zone }}</span>
                                <span v-else class="text-white-dark text-sm italic">—</span>
                            </td>
                            <td class="whitespace-nowrap">
                                <span v-if="item.shelf" class="text-sm">{{ item.shelf }}</span>
                                <span v-else class="text-white-dark text-sm italic">—</span>
                            </td>
                            <td class="whitespace-nowrap font-semibold">{{ item.qty }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <!-- Pagination -->
            <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mt-4 px-5 pb-5">
                <div class="text-sm text-white-dark">
                    Showing {{ rangeStart }} to {{ rangeEnd }} of {{ filteredItems.length }} entries
                </div>
                <div class="flex flex-wrap gap-2">
                    <button
                        type="button"
                        class="btn btn-outline-primary px-3 py-1.5"
                        :disabled="pageNumber <= 0"
                        @click="pageNumber--"
                    >Previous</button>
                    <button
                        type="button"
                        class="btn btn-outline-primary px-3 py-1.5"
                        :disabled="!canGoNext"
                        @click="pageNumber++"
                    >Next</button>
                </div>
            </div>
        </div>

    </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch } from 'vue';
import { useMeta } from '@/composables/use-meta';

useMeta({ title: 'Warehouse Storage' });

const search = ref('');
const pageNumber = ref(0);
const pageSize = 10;

watch(search, () => { pageNumber.value = 0; });

interface StorageRecord {
    id: number;
    shipmentId: string;
    productName: string;
    zone: string;
    shelf: string;
    qty: number;
    status: string;
}

const items = ref<StorageRecord[]>([
    { id: 1,  shipmentId: 'SHP-2023-001', productName: 'Ceramic Floor Tiles (Box)', zone: 'A', shelf: 'S1', qty: 25,  status: 'Stored' },
    { id: 2,  shipmentId: 'SHP-2023-001', productName: 'Pendant Lamp Brass',      zone: 'A', shelf: 'S2', qty: 100, status: 'Stored' },
    { id: 3,  shipmentId: 'SHP-2023-001', productName: 'Velvet Sofa Cushion',           zone: 'B', shelf: 'S1', qty: 50,  status: 'Stored' },
    { id: 4,  shipmentId: 'SHP-2023-002', productName: 'Marble Coffee Table',           zone: 'C', shelf: 'S3', qty: 20,  status: 'Stored' },
    { id: 5,  shipmentId: 'SHP-2023-002', productName: 'LED Table Lamp',          zone: 'C', shelf: 'S4', qty: 15,  status: 'Partial' },
    { id: 6,  shipmentId: 'SHP-2023-003', productName: 'Woven Area Rug (5x7)',              zone: 'A', shelf: 'S3', qty: 200, status: 'Stored' },
    { id: 7,  shipmentId: 'SHP-2023-003', productName: 'Geometric Wall Mirror',           zone: 'B', shelf: 'S2', qty: 80,  status: 'Stored' },
    { id: 8,  shipmentId: 'SHP-2023-004', productName: 'Oak Dining Chair',    zone: 'D', shelf: 'S1', qty: 60,  status: 'Stored' },
    { id: 9,  shipmentId: 'SHP-2023-004', productName: 'Matte Black Faucet',           zone: 'D', shelf: 'S2', qty: 90,  status: 'Partial' },
    { id: 10, shipmentId: 'SHP-2023-005', productName: 'Tufted Ottoman',          zone: 'B', shelf: 'S3', qty: 40,  status: 'Stored' },
    { id: 11, shipmentId: 'SHP-2023-005', productName: 'Decorative Bookends',   zone: '',  shelf: '',   qty: 10,  status: 'Pending' },
    { id: 12, shipmentId: 'SHP-2023-006', productName: 'Faux Plant in Pot',     zone: 'A', shelf: 'S4', qty: 150, status: 'Stored' },
]);

const filteredItems = computed(() => {
    if (!search.value.trim()) return items.value;
    const s = search.value.toLowerCase();
    return items.value.filter(item =>
        item.shipmentId.toLowerCase().includes(s) ||
        item.productName.toLowerCase().includes(s) ||
        item.zone.toLowerCase().includes(s) ||
        item.shelf.toLowerCase().includes(s) ||
        item.status.toLowerCase().includes(s)
    );
});

const paginatedItems = computed(() => {
    const start = pageNumber.value * pageSize;
    return filteredItems.value.slice(start, start + pageSize);
});

const totalItems = computed(() => items.value.length);
const activeZones = computed(() => new Set(items.value.filter(i => i.zone).map(i => i.zone)).size);
const totalQty = computed(() => items.value.reduce((sum, i) => sum + i.qty, 0));

const rangeStart = computed(() => filteredItems.value.length === 0 ? 0 : pageNumber.value * pageSize + 1);
const rangeEnd = computed(() => Math.min((pageNumber.value + 1) * pageSize, filteredItems.value.length));
const canGoNext = computed(() => (pageNumber.value + 1) * pageSize < filteredItems.value.length);

const statusClass = (status: string) => {
    if (status === 'Stored')  return 'badge-outline-success';
    if (status === 'Partial') return 'badge-outline-warning';
    if (status === 'Pending') return 'badge-outline-secondary';
    return 'badge-outline-info';
};
</script>

<style scoped>
.stat-summary-card { @apply relative overflow-hidden; }
.stat-summary-card::before { content: ''; @apply absolute inset-0 pointer-events-none opacity-90; }
.stat-summary-card-matching::before { background: linear-gradient(135deg, rgba(67,97,238,0.12), rgba(67,97,238,0.02)); }
.stat-summary-card-matching .stat-summary-value { @apply text-primary; }
.stat-summary-card-website::before { background: linear-gradient(135deg, rgba(14,165,233,0.13), rgba(14,165,233,0.02)); }
.stat-summary-card-website .stat-summary-value { @apply text-info; }
.stat-summary-card-email::before { background: linear-gradient(135deg, rgba(16,185,129,0.14), rgba(16,185,129,0.02)); }
.stat-summary-card-email .stat-summary-value { @apply text-success; }
.dark .stat-summary-card-matching::before { background: linear-gradient(135deg, rgba(67,97,238,0.24), rgba(67,97,238,0.04)); }
.dark .stat-summary-card-website::before { background: linear-gradient(135deg, rgba(14,165,233,0.26), rgba(14,165,233,0.04)); }
.dark .stat-summary-card-email::before { background: linear-gradient(135deg, rgba(16,185,129,0.28), rgba(16,185,129,0.05)); }

table { width: 100%; text-align: left; border-collapse: collapse; }
th {
    padding: 0.625rem 0.875rem;
    font-size: 0.75rem; font-weight: 700;
    text-transform: uppercase; letter-spacing: 0.05em;
    color: #888ea8; background: #f9fafb;
    border-bottom: 2px solid #e0e6ed;
}
.dark th { background: #1a2232; border-bottom: 2px solid #1b2e4b; }
td { padding: 0.75rem 0.875rem; border-bottom: 1px solid #e0e6ed; font-size: 0.875rem; vertical-align: middle; }
.dark td { border-bottom: 1px solid #1b2e4b; }
tbody tr:hover td { background: rgba(67,97,238,0.04); }
.dark tbody tr:hover td { background: rgba(67,97,238,0.08); }
tbody tr:last-child td { border-bottom: none; }
</style>
