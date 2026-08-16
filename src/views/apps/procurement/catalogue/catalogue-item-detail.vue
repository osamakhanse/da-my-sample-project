<template>
    <div v-if="item" class="space-y-5">
        <div class="text-sm text-gray-500 flex flex-wrap gap-1 items-center">
            <router-link to="/apps/procurement/catalogue" class="hover:text-primary">Item Catalogue</router-link>
            <span>/</span>
            <span class="font-mono">{{ item.sku }}</span>
        </div>

        <div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div>
                <h1 class="text-2xl font-bold">{{ item.title }}</h1>
                <div class="flex flex-wrap gap-2 mt-2">
                    <span class="badge" :class="statusBadge(item.status)">{{ item.status }}</span>
                    <span class="badge" :class="statusBadge(item.syncStatus)">Sync: {{ item.syncStatus }}</span>
                </div>
                <p class="text-sm text-gray-500 mt-2">Last updated {{ item.updatedAt }} by {{ item.updatedBy || '—' }}</p>
            </div>
            <div class="flex flex-wrap gap-2">
                <router-link v-if="canManage" :to="`/apps/procurement/catalogue/items/${item.id}/edit`" class="btn btn-primary">Edit</router-link>
                <button v-if="canManage" type="button" class="btn btn-outline-danger" @click="requestDelete">Request delete</button>
            </div>
        </div>

        <div class="panel p-0">
            <div class="border-b border-gray-200 px-4">
                <nav class="-mb-px flex space-x-6">
                    <button
                        v-for="t in tabs"
                        :key="t"
                        class="py-3 px-1 border-b-2 font-medium text-sm"
                        :class="tab === t ? 'border-primary text-primary' : 'border-transparent text-gray-500'"
                        @click="tab = t"
                    >
                        {{ t }}
                    </button>
                </nav>
            </div>
            <div class="p-5">
                <div v-if="tab === 'Overview'" class="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                    <div>
                        <div class="text-xs uppercase text-gray-500 font-semibold mb-2">Identification</div>
                        <dl class="space-y-2">
                            <div class="flex justify-between gap-4"><dt class="text-gray-500">SKU</dt><dd class="font-mono">{{ item.sku }}</dd></div>
                            <div class="flex justify-between gap-4"><dt class="text-gray-500">Vendor</dt><dd>{{ vendorName(item.vendorId) }}</dd></div>
                            <div class="flex justify-between gap-4"><dt class="text-gray-500">Category</dt><dd>{{ categoryName(item.categoryId) }}</dd></div>
                            <div class="flex justify-between gap-4"><dt class="text-gray-500">Vendor URL</dt><dd><a v-if="item.vendorUrl" :href="item.vendorUrl" class="text-primary hover:underline" target="_blank" rel="noopener">Open</a><span v-else>—</span></dd></div>
                        </dl>
                    </div>
                    <div>
                        <div class="text-xs uppercase text-gray-500 font-semibold mb-2">Pricing & logistics</div>
                        <dl class="space-y-2">
                            <div class="flex justify-between gap-4"><dt class="text-gray-500">Vendor cost</dt><dd>{{ formatMoney(item.vendorCost) }}</dd></div>
                            <div class="flex justify-between gap-4"><dt class="text-gray-500">Tax</dt><dd>{{ item.tax != null ? `${item.tax}%` : '—' }}</dd></div>
                            <div class="flex justify-between gap-4"><dt class="text-gray-500">Discount</dt><dd>{{ item.discount != null ? `${item.discount}%` : '—' }}</dd></div>
                            <div class="flex justify-between gap-4"><dt class="text-gray-500">Lead time</dt><dd>{{ item.leadTimeDays !== undefined ? item.leadTimeDays + ' days' : '—' }}</dd></div>
                            <div class="flex justify-between gap-4"><dt class="text-gray-500">Shipping</dt><dd>{{ item.shippingClass || '—' }}</dd></div>
                            <div class="flex justify-between gap-4"><dt class="text-gray-500">Finish</dt><dd>{{ item.finish || '—' }}</dd></div>
                            <div class="flex justify-between gap-4"><dt class="text-gray-500">Size</dt><dd>{{ item.size || '—' }}</dd></div>
                        </dl>
                    </div>
                </div>

                <div v-if="tab === 'Procurement sync'" class="space-y-4 text-sm">
                    <p class="text-gray-600">
                        Shows how this SKU lines up with procurement sheets and line-level candidates. Backend will drive actual sync.
                    </p>
                    <div class="rounded-lg border p-4 bg-gray-50">
                        <div class="font-semibold mb-2">Sync status: <span :class="statusBadge(item.syncStatus)">{{ item.syncStatus }}</span></div>
                        <p v-if="item.syncStatus === 'Conflict'" class="text-rose-700 text-sm">
                            Vendor cost on an open procurement line differs from catalogue. Resolve in workspace or accept push.
                        </p>
                        <p v-else-if="item.syncStatus === 'Pending Push'" class="text-blue-700 text-sm">Approved catalogue change is waiting to propagate to procurement lines.</p>
                        <p v-else class="text-emerald-700 text-sm">Last sync: {{ item.lastSyncedAt || '—' }}</p>
                    </div>
                    <button type="button" class="btn btn-outline-primary btn-sm" disabled title="Coming with API">Queue full re-sync</button>
                </div>

                <div v-if="tab === 'History'" class="space-y-3 text-sm">
                    <div v-for="(h, i) in history" :key="i" class="border-b border-gray-100 pb-3 last:border-0">
                        <div class="font-medium">{{ h.action }}</div>
                        <div class="text-xs text-gray-500">{{ h.when }} · {{ h.user }}</div>
                    </div>
                </div>
            </div>
        </div>
    </div>
    <div v-else class="p-10 text-center text-gray-500">Item not found.</div>
</template>

<script lang="ts" setup>
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import Swal from 'sweetalert2';
import { useMeta } from '@/composables/use-meta';
import { findCatalogueItem, vendorName, categoryName, formatMoney, statusBadge } from './mock-data';
import { canManageCatalogue } from '@/utils/permissions';

const route = useRoute();
const itemId = String(route.params.itemId);
const item = computed(() => findCatalogueItem(itemId));

const canManage = computed(() => canManageCatalogue());

const tabs = ['Overview', 'Procurement sync', 'History'] as const;
const tab = ref<(typeof tabs)[number]>('Overview');

const history = [
    { action: 'Vendor cost updated', when: '2026-04-26 14:20', user: 'Liam Carter' },
    { action: 'Item published to catalogue', when: '2026-04-10 09:00', user: 'Maya Patel' },
];

useMeta({ title: 'Catalogue item' });

const requestDelete = () => {
    Swal.fire({
        title: 'Request deletion?',
        text: 'A delete approval will be created; linked procurement lines may need review.',
        showCancelButton: true,
        confirmButtonText: 'Submit request',
        width: 400,
    });
};
</script>

<style scoped>
.badge {
    @apply inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full;
}
</style>
