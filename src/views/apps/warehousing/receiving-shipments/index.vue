<template>
    <div>
        <div class="mb-5">
            <h5 class="font-semibold text-lg dark:text-white-light">Receiving Shipments</h5>
            <p class="text-sm text-white-dark mt-0.5">Overview of inbound shipments and their status.</p>
        </div>

        <!-- Metric Cards -->
        <div class="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
            <div class="panel stat-summary-card stat-summary-card-matching border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none !py-4">
                <div class="flex items-center justify-between">
                    <p class="text-xs font-semibold uppercase text-white-dark">Total Shipments</p>
                    <span class="badge badge-outline-primary text-xs">This Month</span>
                </div>
                <div class="mt-1 text-3xl font-bold stat-summary-value">{{ totalShipments }}</div>
                <p class="text-xs text-white-dark mt-0.5">All tracked shipments</p>
            </div>
            <div class="panel stat-summary-card stat-summary-card-website border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none !py-4">
                <div class="flex items-center justify-between">
                    <p class="text-xs font-semibold uppercase text-white-dark">In Transit</p>
                    <span class="badge badge-outline-info text-xs">Active</span>
                </div>
                <div class="mt-1 text-3xl font-bold stat-summary-value">{{ inTransitCount }}</div>
                <p class="text-xs text-white-dark mt-0.5">On the way to warehouse</p>
            </div>
            <div class="panel stat-summary-card stat-summary-card-email border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none !py-4">
                <div class="flex items-center justify-between">
                    <p class="text-xs font-semibold uppercase text-white-dark">Receiving</p>
                    <span class="badge badge-outline-success text-xs">Processing</span>
                </div>
                <div class="mt-1 text-3xl font-bold stat-summary-value">{{ receivingCount }}</div>
                <p class="text-xs text-white-dark mt-0.5">Currently being unloaded</p>
            </div>
            <div class="panel stat-summary-card stat-summary-card-unread border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none !py-4">
                <div class="flex items-center justify-between">
                    <p class="text-xs font-semibold uppercase text-white-dark">Completed</p>
                    <span class="badge badge-outline-warning text-xs">YTD</span>
                </div>
                <div class="mt-1 text-3xl font-bold stat-summary-value">{{ completedCount }}</div>
                <p class="text-xs text-white-dark mt-0.5">Successfully stored</p>
            </div>
        </div>

        <div class="panel px-0 pb-1.5 border-[#e0e6ed] dark:border-[#1b2e4b]">
            <div class="datatable invoice-table">
                <div class="mb-4.5 px-5 flex md:items-center md:flex-row flex-col gap-5">
                    <div class="ltr:ml-auto rtl:mr-auto">
                        <input v-model="search" type="text" class="form-input" placeholder="Search shipments..." />
                    </div>
                </div>

                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>Shipment ID</th>
                                <th>Supplier</th>
                                <th>Date</th>
                                <th>Status</th>
                                <th>Items</th>
                                <th>Pallets</th>
                                <th class="text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-if="paginatedItems.length === 0">
                                <td colspan="7" class="text-center py-10 text-white-dark">No shipments found.</td>
                            </tr>
                            <template v-else v-for="data in paginatedItems" :key="data.id">
                                <tr>
                                    <td class="whitespace-nowrap">
                                        <router-link :to="`/apps/warehousing/receiving-shipments/${data.id}`" class="text-primary underline font-semibold hover:no-underline">
                                            #{{ data.shipmentId }}
                                        </router-link>
                                    </td>
                                    <td class="whitespace-nowrap font-semibold">
                                        {{ data.supplier }}
                                    </td>
                                    <td class="whitespace-nowrap">{{ data.date }}</td>
                                    <td class="whitespace-nowrap">
                                        <span class="badge" :class="statusClass(data.status)">
                                            {{ data.status }}
                                        </span>
                                    </td>
                                    <td class="whitespace-nowrap">{{ data.itemsCount }}</td>
                                    <td class="whitespace-nowrap">{{ data.pallets }}</td>
                                    <td class="p-3 border-b border-[#ebedf2] dark:border-[#191e3a] text-center text-white-dark">
                                        <div class="flex items-center justify-center gap-4">
                                            <router-link :to="`/apps/warehousing/receiving-shipments/${data.id}`" class="btn btn-sm btn-outline-primary">
                                                View Details
                                            </router-link>
                                        </div>
                                    </td>
                                </tr>
                            </template>
                        </tbody>
                    </table>
                </div>

                <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mt-4 px-5 pb-5">
                    <div class="text-sm text-white-dark">
                        Showing {{ rangeStart }} to {{ rangeEnd }} of {{ totalItems }} entries
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <button
                            type="button"
                            class="btn btn-outline-primary px-3 py-1.5"
                            :disabled="pageNumber <= 0"
                            @click="goToPage(pageNumber - 1)"
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            class="btn btn-outline-primary px-3 py-1.5"
                            :disabled="!canGoNext"
                            @click="goToPage(pageNumber + 1)"
                        >
                            Next
                        </button>
                    </div>
                </div>

            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch } from 'vue';
import { useMeta } from '@/composables/use-meta';

useMeta({ title: 'Receiving Shipments' });

const search = ref('');

// Mock Metrics
const totalShipments = ref(124);
const inTransitCount = ref(15);
const receivingCount = ref(8);
const completedCount = ref(101);

interface ShipmentItem {
    id: string;
    shipmentId: string;
    supplier: string;
    date: string;
    status: string;
    itemsCount: number;
    pallets: number;
}

const items = ref<ShipmentItem[]>([
    {
        id: '1',
        shipmentId: 'SHP-2023-001',
        supplier: 'Zenith Tiles & Ceramics',
        date: '2023-10-25',
        status: 'In Transit',
        itemsCount: 150,
        pallets: 3,
    },
    {
        id: '2',
        shipmentId: 'SHP-2023-002',
        supplier: 'Lumina Lighting Co.',
        date: '2023-10-26',
        status: 'Receiving',
        itemsCount: 45,
        pallets: 5,
    },
    {
        id: '3',
        shipmentId: 'SHP-2023-003',
        supplier: 'Comfort Living Furniture',
        date: '2023-10-28',
        status: 'Completed',
        itemsCount: 300,
        pallets: 2,
    },
    {
        id: '4',
        shipmentId: 'SHP-2023-004',
        supplier: 'Oasis Decor Imports',
        date: '2023-11-02',
        status: 'In Transit',
        itemsCount: 220,
        pallets: 6,
    },
    {
        id: '5',
        shipmentId: 'SHP-2023-005',
        supplier: 'Heritage Rugs & Carpets',
        date: '2023-11-05',
        status: 'Receiving',
        itemsCount: 88,
        pallets: 4,
    },
    {
        id: '6',
        shipmentId: 'SHP-2023-006',
        supplier: 'MarbleWorks International',
        date: '2023-11-08',
        status: 'Completed',
        itemsCount: 412,
        pallets: 9,
    },
    {
        id: '7',
        shipmentId: 'SHP-2023-007',
        supplier: 'Modern Edge Furnishings',
        date: '2023-11-12',
        status: 'In Transit',
        itemsCount: 175,
        pallets: 7,
    },
]);

const statusClass = (status: string) => {
    if (status === 'Completed') return 'badge-outline-success';
    if (status === 'Receiving') return 'badge-outline-warning';
    return 'badge-outline-info';
};

// Pagination and Search Logic
const pageNumber = ref(0);
const pageSize = ref(10);

watch(search, () => {
    pageNumber.value = 0;
});

const filteredItems = computed(() => {
    let result = items.value;
    if (search.value) {
        const s = search.value.toLowerCase();
        result = result.filter(item => 
            item.shipmentId.toLowerCase().includes(s) || 
            item.supplier.toLowerCase().includes(s) || 
            item.status.toLowerCase().includes(s)
        );
    }
    return result;
});

const paginatedItems = computed(() => {
    const start = pageNumber.value * pageSize.value;
    return filteredItems.value.slice(start, start + pageSize.value);
});

const totalItems = computed(() => filteredItems.value.length);
const rangeStart = computed(() => totalItems.value === 0 ? 0 : pageNumber.value * pageSize.value + 1);
const rangeEnd = computed(() => Math.min((pageNumber.value + 1) * pageSize.value, totalItems.value));
const canGoNext = computed(() => (pageNumber.value + 1) * pageSize.value < totalItems.value);

const goToPage = (page: number) => {
    pageNumber.value = page;
};
</script>

<style scoped>
.stat-summary-card {
    @apply relative overflow-hidden;
}

.stat-summary-card::before {
    content: '';
    @apply absolute inset-0 pointer-events-none opacity-90;
}

.stat-summary-card-matching::before {
    background: linear-gradient(135deg, rgba(67, 97, 238, 0.12), rgba(67, 97, 238, 0.02));
}

.stat-summary-card-matching .stat-summary-value {
    @apply text-primary;
}

.stat-summary-card-website::before {
    background: linear-gradient(135deg, rgba(14, 165, 233, 0.13), rgba(14, 165, 233, 0.02));
}

.stat-summary-card-website .stat-summary-value {
    @apply text-info;
}

.stat-summary-card-email::before {
    background: linear-gradient(135deg, rgba(16, 185, 129, 0.14), rgba(16, 185, 129, 0.02));
}

.stat-summary-card-email .stat-summary-value {
    @apply text-success;
}

.stat-summary-card-unread::before {
    background: linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(245, 158, 11, 0.02));
}

.stat-summary-card-unread .stat-summary-value {
    @apply text-warning;
}

.dark .stat-summary-card-matching::before {
    background: linear-gradient(135deg, rgba(67, 97, 238, 0.24), rgba(67, 97, 238, 0.04));
}

.dark .stat-summary-card-website::before {
    background: linear-gradient(135deg, rgba(14, 165, 233, 0.26), rgba(14, 165, 233, 0.04));
}

.dark .stat-summary-card-email::before {
    background: linear-gradient(135deg, rgba(16, 185, 129, 0.28), rgba(16, 185, 129, 0.05));
}

.dark .stat-summary-card-unread::before {
    background: linear-gradient(135deg, rgba(245, 158, 11, 0.3), rgba(245, 158, 11, 0.05));
}
</style>
