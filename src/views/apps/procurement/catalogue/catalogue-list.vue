<template>
    <div class="space-y-5">
        <div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div class="min-w-0 flex-1">
                <div class="text-sm text-gray-500 flex items-center gap-2 mb-1">
                    <router-link to="/apps/procurement/workspaces" class="hover:text-primary">Procurement</router-link>
                    <span>/</span>
                    <span>Item Catalogue</span>
                </div>
                <h1 class="text-2xl font-bold text-gray-800 dark:text-white-light">Item Catalogue</h1>
                <p class="text-sm text-gray-500 mt-1 max-w-2xl">
                    Master list of vendors, categories, and items. Filter and manage catalogue data; changes can require approval before they sync to procurement sheets.
                </p>
            </div>
            <div class="flex flex-wrap sm:flex-nowrap items-center justify-start lg:justify-end gap-2 shrink-0">
                <router-link to="/apps/procurement/catalogue/vendors" class="btn btn-outline-primary whitespace-nowrap">Vendors</router-link>
                <router-link to="/apps/procurement/catalogue/categories" class="btn btn-outline-primary whitespace-nowrap">Categories</router-link>
                <router-link to="/apps/procurement/catalogue/approvals" class="btn btn-outline-warning whitespace-nowrap">
                    Pending Approvals
                </router-link>
                <router-link v-if="canManage" to="/apps/procurement/catalogue/items/new" class="btn btn-primary gap-2 whitespace-nowrap">
                    <icon-plus class="w-4 h-4" /> Add Item
                </router-link>
            </div>
        </div>

        <!-- KPI -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div class="rounded-lg p-4 bg-gradient-to-br from-blue-50 to-blue-100 ring-1 ring-blue-200">
                <div class="text-xs uppercase tracking-wider text-blue-700 font-semibold">Catalogue Items</div>
                <div class="text-2xl font-bold text-blue-900">
                    {{ items.length }}
                    <span class="text-sm font-normal text-blue-600">/ {{ totalItems }}</span>
                </div>
                <div class="text-xs text-blue-700 mt-1">On this page / total</div>
            </div>
            <div class="rounded-lg p-4 bg-gradient-to-br from-emerald-50 to-emerald-100 ring-1 ring-emerald-200">
                <div class="text-xs uppercase tracking-wider text-emerald-700 font-semibold">Vendors</div>
                <div class="text-2xl font-bold text-emerald-900">{{ vendors.length }}</div>
                <div class="text-xs text-emerald-700 mt-1">Active catalogue vendors</div>
            </div>
            <div class="rounded-lg p-4 bg-gradient-to-br from-amber-50 to-amber-100 ring-1 ring-amber-200">
                <div class="text-xs uppercase tracking-wider text-amber-700 font-semibold">Pending Approvals</div>
                <div class="text-2xl font-bold text-amber-900">—</div>
                <div class="text-xs text-amber-700 mt-1">Awaiting catalogue review</div>
            </div>
            <div class="rounded-lg p-4 bg-gradient-to-br from-rose-50 to-rose-100 ring-1 ring-rose-200">
                <div class="text-xs uppercase tracking-wider text-rose-700 font-semibold">Sync Needs Attention</div>
                <div class="text-2xl font-bold text-rose-900">—</div>
                <div class="text-xs text-rose-700 mt-1">Conflicts or pending push</div>
            </div>
        </div>

        <!-- Filters -->
        <div class="panel p-4">
            <div class="catalogue-filters">
                <div class="catalogue-filter-field catalogue-filter-search">
                    <label class="catalogue-filter-label">Search</label>
                    <input
                        v-model="search"
                        type="text"
                        class="form-input"
                        placeholder="SKU or title..."
                    />
                </div>

                <div class="catalogue-filter-field">
                    <label class="catalogue-filter-label">Vendor</label>
                    <SelectDropdown
                        :modelValue="filterVendorId"
                        :options="vendorSelectOptions"
                        placeholder="All vendors"
                        :allow-clear="true"
                        empty-label="All vendors"
                        @update:modelValue="filterVendorId = $event"
                    />
                </div>

                <div class="catalogue-filter-field">
                    <label class="catalogue-filter-label">Category</label>
                    <SelectDropdown
                        :modelValue="filterCategory"
                        :options="categorySelectOptions"
                        placeholder="All categories"
                        :allow-clear="true"
                        empty-label="All categories"
                        @update:modelValue="filterCategory = $event"
                    />
                </div>

                <div class="catalogue-filter-field catalogue-filter-price">
                    <label class="catalogue-filter-label">Min ($)</label>
                    <input v-model.number="priceMin" type="number" min="0" class="form-input" placeholder="0" />
                </div>

                <div class="catalogue-filter-field catalogue-filter-price">
                    <label class="catalogue-filter-label">Max ($)</label>
                    <input v-model.number="priceMax" type="number" min="0" class="form-input" placeholder="Any" />
                </div>

                <div class="catalogue-filter-field">
                    <label class="catalogue-filter-label">Sync</label>
                    <SelectDropdown
                        :modelValue="filterSync"
                        :options="syncSelectOptions"
                        placeholder="All sync"
                        :allow-clear="true"
                        empty-label="All sync"
                        @update:modelValue="filterSync = $event"
                    />
                </div>

                <div class="catalogue-filter-actions">
                    <button type="button" class="btn btn-outline-primary whitespace-nowrap" @click="resetFilters">
                        Reset
                    </button>
                    <button type="button" class="btn btn-primary whitespace-nowrap" @click="applySearch">
                        Search
                    </button>
                </div>
            </div>
        </div>

        <!-- Table -->
        <div class="panel px-0 pb-1.5">
            <div v-if="loading" class="text-center py-10">
                <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
            </div>
            <div v-else class="table-responsive">
                <table>
                    <thead>
                        <tr>
                            <th>SKU</th>
                            <th>Title</th>
                            <th>Vendor</th>
                            <th>Category</th>
                            <th>Vendor Cost</th>
                            <th>Tax</th>
                            <th>Discount</th>
                            <th>Lead</th>
                            <th>Sync</th>
                            <th>Updated</th>
                            <th class="text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="item in items" :key="item.id">
                            <td class="font-mono text-xs whitespace-nowrap">{{ item.sku || '—' }}</td>
                            <td>
                                <router-link
                                    :to="canManage
                                        ? `/apps/procurement/catalogue/items/${item.id}/edit`
                                        : `/apps/procurement/catalogue/items/${item.id}`"
                                    class="font-semibold text-primary hover:underline"
                                >
                                    {{ item.name }}
                                </router-link>
                                <div v-if="item.brandName" class="text-xs text-gray-400">{{ item.brandName }}<span v-if="item.brandProductName"> · {{ item.brandProductName }}</span></div>
                            </td>
                            <td>
                                <a
                                    v-if="item.vendorName && resolveVendorUrl(item)"
                                    :href="resolveVendorUrl(item)"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="text-primary font-medium hover:underline"
                                    title="Open vendor URL"
                                >
                                    {{ item.vendorName }}
                                </a>
                                <span v-else>{{ item.vendorName || '—' }}</span>
                            </td>
                            <td>
                                <span v-if="item.categoryName" class="text-sm">{{ item.categoryName }}</span>
                                <span v-else class="text-gray-400">—</span>
                            </td>
                            <td class="whitespace-nowrap font-semibold text-amber-700">{{ item.vendorPrice != null ? formatMoney(item.vendorPrice) : '—' }}</td>
                            <td class="whitespace-nowrap">{{ item.tax != null ? `${item.tax}%` : '—' }}</td>
                            <td class="whitespace-nowrap">{{ item.discount != null ? `${item.discount}%` : '—' }}</td>
                            <td>{{ item.leadTime != null ? item.leadTime + ' d' : '—' }}</td>
                            <td>
                                <span
                                    class="text-xs font-semibold px-2 py-0.5 rounded-full"
                                    :class="syncStatusBadgeClass(item.syncStatus)"
                                >
                                    {{ syncStatusLabel(item.syncStatus) }}
                                </span>
                            </td>
                            <td class="text-xs text-gray-600">{{ item.updatedAt ? formatDate(item.updatedAt) : '—' }}</td>
                            <td class="text-center">
                                <div class="flex items-center justify-center gap-3">
                                    <router-link
                                        v-if="canManage"
                                        :to="`/apps/procurement/catalogue/items/${item.id}/edit`"
                                        class="hover:text-primary"
                                        title="Edit"
                                    >
                                        <icon-edit class="w-4.5 h-4.5" />
                                    </router-link>
                                    <button v-if="canManage" type="button" class="hover:text-danger" @click="confirmDelete(item)" title="Delete">
                                        <icon-trash class="w-4.5 h-4.5" />
                                    </button>
                                </div>
                            </td>
                        </tr>
                        <tr v-if="items.length === 0 && !loading">
                            <td colspan="10" class="text-center py-8 text-gray-500">No items match.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <!-- Pagination -->
            <div
                v-if="!loading"
                class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 px-4 py-3 border-t border-gray-100 dark:border-gray-700"
            >
                <div class="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 min-w-0">
                    <div class="text-sm text-gray-500 whitespace-nowrap">
                        <template v-if="totalItems > 0">
                            Showing
                            <span class="font-semibold text-gray-700 dark:text-white-light">
                                {{ pageNumber * pageSize + 1 }}–{{ Math.min((pageNumber + 1) * pageSize, totalItems) }}
                            </span>
                            of
                            <span class="font-semibold text-gray-700 dark:text-white-light">{{ totalItems }}</span>
                        </template>
                        <template v-else>No items to show</template>
                    </div>

                    <div class="hidden sm:block h-4 w-px bg-gray-200 dark:bg-[#1b2e4b]"></div>

                    <div class="flex items-center gap-2">
                        <span class="text-sm text-gray-500 whitespace-nowrap">Rows per page</span>
                        <div class="inline-flex items-center rounded-lg bg-gray-100 dark:bg-[#1b2e4b] p-0.5" role="group" aria-label="Rows per page">
                            <button
                                v-for="size in pageSizeOptions"
                                :key="size"
                                type="button"
                                class="page-size-btn"
                                :class="{ 'is-active': pageSize === size }"
                                @click="setPageSize(size)"
                            >
                                {{ size }}
                            </button>
                        </div>
                    </div>
                </div>

                <div class="flex items-center justify-between sm:justify-end gap-3">
                    <span class="text-sm text-gray-500 whitespace-nowrap">
                        Page
                        <span class="font-semibold text-gray-700 dark:text-white-light">{{ currentPage || 1 }}</span>
                        of
                        <span class="font-semibold text-gray-700 dark:text-white-light">{{ totalPages }}</span>
                    </span>
                    <div class="flex items-center gap-2">
                        <button
                            type="button"
                            class="btn btn-outline-primary btn-sm"
                            :disabled="pageNumber === 0 || totalItems === 0"
                            @click="changePage(pageNumber - 1)"
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            class="btn btn-outline-primary btn-sm"
                            :disabled="pageNumber + 1 >= totalPages || totalItems === 0"
                            @click="changePage(pageNumber + 1)"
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
import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue';
import { debounce } from 'lodash';
import { useMeta } from '@/composables/use-meta';
import { canManageCatalogue } from '@/utils/permissions';
import IconPlus from '@/components/icon/icon-plus.vue';
import IconEdit from '@/components/icon/icon-edit.vue';
import IconTrash from '@/components/icon/icon-trash-lines.vue';
import SelectDropdown from '@/components/SelectDropdown.vue';
import api from '@/services/request-interceptor';
import Swal from 'sweetalert2';

useMeta({ title: 'Item Catalogue' });

const canManage = computed(() => canManageCatalogue());

const items = ref<any[]>([]);
const vendors = ref<any[]>([]);
const categories = ref<any[]>([]);
const loading = ref(false);
const totalItems = ref(0);
const pageNumber = ref(0);
const pageSize = ref(20);
const pageSizeOptions = [10, 20, 50, 100] as const;

const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / pageSize.value) || 1));
const currentPage = computed(() => (totalItems.value === 0 ? 0 : pageNumber.value + 1));

const search = ref('');
const filterVendorId = ref('');
const filterCategory = ref('');
const priceMin = ref<number | null>(null);
const priceMax = ref<number | null>(null);
const filterSync = ref('');

const syncSelectOptions = [
    { value: 'SYNCED', label: 'Synced' },
    { value: 'PENDING_PUSH', label: 'Pending Push' },
    { value: 'NOT_LINKED', label: 'Not Linked' },
    { value: 'CONFLICT', label: 'Conflict' },
];

const vendorSelectOptions = computed(() =>
    (vendors.value || [])
        .filter((v) => v?.id != null && v?.name)
        .map((v) => ({ value: String(v.id), label: String(v.name) }))
);

const categorySelectOptions = computed(() =>
    (categories.value || []).map((c: any) => ({
        value: String(c.id),
        label: `${c.categoryName}${c.subcategoryName ? ' - ' + c.subcategoryName : ''}`,
    }))
);

const syncStatusLabel = (status: string | null | undefined) => {
    const match = syncSelectOptions.find((o) => o.value === status);
    return match?.label || status || '—';
};

const syncStatusBadgeClass = (status: string | null | undefined) => {
    switch (status) {
        case 'SYNCED':
            return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200';
        case 'PENDING_PUSH':
            return 'bg-amber-50 text-amber-700 ring-1 ring-amber-200';
        case 'CONFLICT':
            return 'bg-rose-50 text-rose-700 ring-1 ring-rose-200';
        case 'NOT_LINKED':
        default:
            return 'bg-gray-100 text-gray-500 ring-1 ring-gray-200';
    }
};

/** Prefer item.vendorUrl; fall back to catalogue vendor websiteUrl. */
const resolveVendorUrl = (item: any): string => {
    const direct = String(item?.vendorUrl || '').trim();
    if (direct) return direct;
    if (item?.vendorId == null) return '';
    const vendor = vendors.value.find((v) => Number(v.id) === Number(item.vendorId));
    return String(vendor?.websiteUrl || '').trim();
};

const formatMoney = (val: any) => {
    if (val == null) return '$0.00';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(val));
};

const formatDate = (val: string) => {
    if (!val) return '—';
    const date = new Date(val);
    if (isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

const buildInventoryParams = () => {
    const params: Record<string, string | number> = {
        pageNumber: pageNumber.value,
        pageSize: pageSize.value,
    };

    const term = search.value.trim();
    if (term) params.searchTerm = term;

    if (filterVendorId.value !== '') {
        const vendorId = Number(filterVendorId.value);
        if (!Number.isNaN(vendorId)) params.vendorId = vendorId;
    }

    if (filterCategory.value !== '') {
        const categoryId = Number(filterCategory.value);
        if (!Number.isNaN(categoryId)) params.categoryId = categoryId;
    }

    if (priceMin.value != null && !Number.isNaN(Number(priceMin.value))) {
        params.minPrice = Number(priceMin.value);
    }

    if (priceMax.value != null && !Number.isNaN(Number(priceMax.value))) {
        params.maxPrice = Number(priceMax.value);
    }

    if (filterSync.value) {
        params.syncStatus = filterSync.value;
    }

    return params;
};

const fetchItems = async () => {
    loading.value = true;
    try {
        const res = await api.get('/api/v1/inventory', { params: buildInventoryParams() });
        items.value = res.data.inventory || [];
        totalItems.value = res.data.totalItems || 0;
    } catch (e: any) {
        console.error(e);
        Swal.fire({ title: 'Error', text: 'Failed to load inventory items.', icon: 'error' });
    } finally {
        loading.value = false;
    }
};

const fetchVendors = async () => {
    try {
        const res = await api.get('/api/v1/catalogue/vendors');
        vendors.value = res.data || [];
    } catch (e) {
        console.error(e);
    }
};

const fetchCategories = async () => {
    try {
        const res = await api.get('/api/v1/catalogue/categories');
        categories.value = res.data || [];
    } catch (e) {
        console.error(e);
    }
};

const applySearch = () => {
    pageNumber.value = 0;
    fetchItems();
};

const debouncedApplySearch = debounce(() => {
    applySearch();
}, 400);

watch(search, () => {
    debouncedApplySearch();
});

const changePage = (next: number) => {
    if (next < 0 || next >= totalPages.value) return;
    pageNumber.value = next;
    fetchItems();
};

const setPageSize = (size: number) => {
    if (pageSize.value === size) return;
    pageSize.value = size;
    pageNumber.value = 0;
    fetchItems();
};

const confirmDelete = async (item: any) => {
    const result = await Swal.fire({
        title: 'Delete item?',
        text: `"${item.name}" will be permanently removed from inventory.`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Delete',
        confirmButtonColor: '#e11d48',
    });
    if (!result.isConfirmed) return;
    try {
        await api.delete(`/api/v1/inventory/${item.id}`);
        Swal.fire({ title: 'Deleted', icon: 'success', timer: 1200, showConfirmButton: false });
        await fetchItems();
    } catch (e: any) {
        Swal.fire({ title: 'Error', text: 'Failed to delete item.', icon: 'error' });
    }
};

const resetFilters = () => {
    search.value = '';
    filterVendorId.value = '';
    filterCategory.value = '';
    priceMin.value = null;
    priceMax.value = null;
    filterSync.value = '';
    pageNumber.value = 0;
    // Cancel any debounce scheduled by clearing `search`
    debouncedApplySearch.cancel();
    fetchItems();
};

onMounted(() => {
    fetchItems();
    fetchVendors();
    fetchCategories();
});

onBeforeUnmount(() => {
    debouncedApplySearch.cancel();
});
</script>

<style scoped>
.badge {
    @apply inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full;
}

.catalogue-filters {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.75rem;
    align-items: end;
}

.catalogue-filter-label {
    display: block;
    margin-bottom: 0.35rem;
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #6b7280;
}

.catalogue-filter-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.5rem;
}

@media (min-width: 768px) {
    .catalogue-filters {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .catalogue-filter-search {
        grid-column: 1 / -1;
    }

    .catalogue-filter-actions {
        grid-column: 1 / -1;
    }
}

@media (min-width: 1280px) {
    .catalogue-filters {
        grid-template-columns:
            minmax(11rem, 1.5fr)
            minmax(8.5rem, 1fr)
            minmax(8.5rem, 1fr)
            5.5rem
            5.5rem
            minmax(8rem, 0.95fr)
            auto;
    }

    .catalogue-filter-search,
    .catalogue-filter-actions {
        grid-column: auto;
    }

    .catalogue-filter-actions {
        padding-bottom: 1px;
    }
}

.page-size-btn {
    min-width: 2.25rem;
    padding: 0.35rem 0.65rem;
    border-radius: 0.45rem;
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.25;
    color: #6b7280;
    transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.page-size-btn:hover:not(.is-active) {
    color: #374151;
    background: rgba(255, 255, 255, 0.7);
}

.page-size-btn.is-active {
    background: #fff;
    color: #4361ee;
    box-shadow: 0 1px 2px rgba(31, 45, 61, 0.12);
}

:global(.dark) .page-size-btn:hover:not(.is-active) {
    color: #e0e6ed;
    background: rgba(14, 23, 38, 0.55);
}

:global(.dark) .page-size-btn.is-active {
    background: #0e1726;
    color: #8ea2ff;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
}
</style>
