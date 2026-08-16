<template>
    <div class="catalogue-item-edit pb-28">
        <div class="text-sm text-gray-500 flex flex-wrap items-center gap-1.5 mb-4">
            <router-link to="/apps/procurement/catalogue" class="hover:text-primary">Item Catalogue</router-link>
            <span>/</span>
            <span class="text-gray-700 dark:text-white-light">{{ isCreate ? 'New item' : form.sku || 'Edit item' }}</span>
        </div>

        <div class="mb-6">
            <h1 class="text-2xl font-bold text-gray-800 dark:text-white-light">
                {{ isCreate ? 'Add catalogue item' : form.title || 'Edit catalogue item' }}
            </h1>
            <p class="text-sm text-gray-500 mt-1 max-w-2xl">
                {{
                    isCreate
                        ? 'Start with a vendor, then fill product and pricing details. New items may require catalogue approval before they sync.'
                        : 'Update product identity, vendor sourcing, and pricing for this catalogue SKU.'
                }}
            </p>
        </div>

        <div v-if="loadingItem" class="panel py-16 text-center">
            <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
            <div class="mt-3 text-sm text-gray-500">Loading item…</div>
        </div>

        <div v-else class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div class="xl:col-span-8 space-y-5">
                <!-- 1. Vendor / sourcing -->
                <section class="panel p-0 overflow-visible">
                    <div class="px-5 py-4 border-b border-[#e0e6ed] dark:border-[#1b2e4b]">
                        <div class="text-sm font-bold text-gray-800 dark:text-white-light">1. Vendor & sourcing</div>
                        <p class="text-xs text-gray-500 mt-0.5">Selecting a vendor can autofill brand, URL, and logistics defaults.</p>
                    </div>
                    <div class="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div class="md:col-span-2">
                            <label class="field-label">Vendor</label>
                            <VendorPickerDropdown
                                :modelValue="form.vendorId"
                                :options="vendorOptions"
                                placeholder="Search or select a vendor..."
                                :disabled="saving || creatingVendor"
                                @update:modelValue="onVendorIdSelect"
                                @add-vendor="openAddVendorModal"
                            />
                        </div>
                        <div>
                            <label class="field-label">Brand Name</label>
                            <input v-model="form.brandName" class="form-input" placeholder="e.g. Herman Miller" />
                        </div>
                        <div>
                            <label class="field-label">Brand Product Name</label>
                            <input v-model="form.brandProductName" class="form-input" placeholder="e.g. Aeron Chair" />
                        </div>
                        <div class="md:col-span-2">
                            <label class="field-label">Vendor URL</label>
                            <input v-model="form.vendorUrl" class="form-input" placeholder="https://vendor.com/product/..." />
                        </div>
                    </div>
                </section>

                <!-- 2. Product identity -->
                <section class="panel p-0 overflow-visible">
                    <div class="px-5 py-4 border-b border-[#e0e6ed] dark:border-[#1b2e4b]">
                        <div class="text-sm font-bold text-gray-800 dark:text-white-light">2. Product identity</div>
                        <p class="text-xs text-gray-500 mt-0.5">SKU and title are required. Category helps keep the catalogue organized.</p>
                    </div>
                    <div class="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="field-label">SKU <span class="text-rose-500">*</span></label>
                            <input
                                v-model="form.sku"
                                class="form-input"
                                :class="{ 'border-danger': skuError }"
                                placeholder="Enter SKU"
                                @input="skuError = ''"
                            />
                            <p v-if="skuError" class="text-danger text-sm mt-1">{{ skuError }}</p>
                            <p v-else class="text-xs text-gray-400 mt-1">Use a unique catalogue SKU.</p>
                        </div>
                        <div>
                            <label class="field-label">Title <span class="text-rose-500">*</span></label>
                            <input v-model="form.title" class="form-input" placeholder="Display name for this item" />
                        </div>
                        <div class="md:col-span-2">
                            <label class="field-label">Category</label>
                            <SelectDropdown
                                :modelValue="form.catalogueCategoryId ? String(form.catalogueCategoryId) : ''"
                                :options="categorySelectOptions"
                                placeholder="Select category..."
                                :disabled="saving || creatingCategory"
                                :allow-clear="true"
                                empty-label="No category"
                                :allow-add="canManage"
                                add-label="+ Add Category"
                                @update:modelValue="form.catalogueCategoryId = $event"
                                @add="openAddCategoryModal"
                            />
                        </div>
                    </div>
                </section>

                <!-- 3. Pricing & logistics -->
                <section class="panel p-0 overflow-visible">
                    <div class="px-5 py-4 border-b border-[#e0e6ed] dark:border-[#1b2e4b]">
                        <div class="text-sm font-bold text-gray-800 dark:text-white-light">3. Pricing & logistics</div>
                        <p class="text-xs text-gray-500 mt-0.5">Commercial and shipping details used across procurement.</p>
                    </div>
                    <div class="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <label class="field-label">Vendor cost ($)</label>
                            <input v-model.number="form.vendorCost" type="number" min="0" step="0.01" class="form-input" />
                        </div>
                        <div>
                            <label class="field-label">Tax (%)</label>
                            <input v-model.number="form.tax" type="number" min="0" step="0.01" class="form-input" />
                        </div>
                        <div>
                            <label class="field-label">Discount (%)</label>
                            <input v-model.number="form.discount" type="number" min="0" step="0.01" class="form-input" />
                        </div>
                        <div>
                            <label class="field-label">Lead time (days)</label>
                            <input v-model.number="form.leadTimeDays" type="number" min="0" class="form-input" />
                        </div>
                        <div>
                            <label class="field-label">Unit</label>
                            <input v-model="form.unit" class="form-input" placeholder="e.g. EA, SF, LF" />
                        </div>
                        <div>
                            <label class="field-label">Quantity</label>
                            <input v-model.number="form.quantity" type="number" min="0" class="form-input" />
                        </div>
                        <div>
                            <label class="field-label">Shipping class</label>
                            <SelectDropdown
                                :modelValue="form.shippingClass || ''"
                                :options="shippingClassSelectOptions"
                                placeholder="Select shipping class..."
                                :disabled="saving"
                                :allow-clear="true"
                                empty-label="No shipping class"
                                @update:modelValue="form.shippingClass = $event"
                            />
                        </div>
                    </div>
                </section>

                <!-- 4. Variants -->
                <section class="panel p-0 overflow-visible">
                    <div class="px-5 py-4 border-b border-[#e0e6ed] dark:border-[#1b2e4b]">
                        <div class="text-sm font-bold text-gray-800 dark:text-white-light">4. Variants</div>
                        <p class="text-xs text-gray-500 mt-0.5">Optional finish and size details for this SKU.</p>
                    </div>
                    <div class="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="field-label">Finish</label>
                            <input v-model="form.finish" class="form-input" placeholder="e.g. Matte Black" />
                        </div>
                        <div>
                            <label class="field-label">Size / Variant</label>
                            <input v-model="form.size" class="form-input" placeholder="e.g. 60x30, Large" />
                        </div>
                    </div>
                </section>

                <div v-if="isCreate" class="rounded-xl bg-amber-50 ring-1 ring-amber-200 px-4 py-3 text-sm text-amber-900">
                    New catalogue items may route through the
                    <router-link class="underline font-semibold" to="/apps/procurement/catalogue/approvals">approval queue</router-link>
                    before they sync to procurement workspaces.
                </div>
            </div>

            <!-- Sticky summary -->
            <aside class="xl:col-span-4">
                <div class="panel p-5 xl:sticky xl:top-20 space-y-4">
                    <div>
                        <div class="text-xs font-semibold uppercase tracking-wide text-gray-500">Preview</div>
                        <div class="mt-2 font-bold text-lg text-gray-800 dark:text-white-light break-words">
                            {{ form.title || 'Untitled item' }}
                        </div>
                        <div class="text-xs font-mono text-gray-500 mt-1">{{ form.sku || 'SKU not set' }}</div>
                    </div>

                    <dl class="space-y-2.5 text-sm border-t border-[#e0e6ed] dark:border-[#1b2e4b] pt-4">
                        <div class="flex justify-between gap-3">
                            <dt class="text-gray-500 shrink-0">Vendor</dt>
                            <dd class="font-medium text-right">{{ selectedVendorName || '—' }}</dd>
                        </div>
                        <div class="flex justify-between gap-3">
                            <dt class="text-gray-500 shrink-0">Brand</dt>
                            <dd class="font-medium text-right">{{ form.brandName || '—' }}</dd>
                        </div>
                        <div class="flex justify-between gap-3">
                            <dt class="text-gray-500 shrink-0">Category</dt>
                            <dd class="font-medium text-right">{{ selectedCategoryLabel || '—' }}</dd>
                        </div>
                        <div class="flex justify-between gap-3">
                            <dt class="text-gray-500 shrink-0">Vendor cost</dt>
                            <dd class="font-medium text-right">
                                {{ form.vendorCost != null ? formatPreviewMoney(form.vendorCost) : '—' }}
                            </dd>
                        </div>
                        <div class="flex justify-between gap-3">
                            <dt class="text-gray-500 shrink-0">Tax</dt>
                            <dd class="font-medium text-right">{{ form.tax != null ? `${form.tax}%` : '—' }}</dd>
                        </div>
                        <div class="flex justify-between gap-3">
                            <dt class="text-gray-500 shrink-0">Discount</dt>
                            <dd class="font-medium text-right">{{ form.discount != null ? `${form.discount}%` : '—' }}</dd>
                        </div>
                        <div class="flex justify-between gap-3">
                            <dt class="text-gray-500 shrink-0">Shipping</dt>
                            <dd class="font-medium text-right">{{ form.shippingClass || '—' }}</dd>
                        </div>
                        <div class="flex justify-between gap-3">
                            <dt class="text-gray-500 shrink-0">Lead time</dt>
                            <dd class="font-medium text-right">
                                {{ form.leadTimeDays != null ? `${form.leadTimeDays} days` : '—' }}
                            </dd>
                        </div>
                    </dl>

                    <div class="border-t border-[#e0e6ed] dark:border-[#1b2e4b] pt-4 space-y-2">
                        <button
                            v-if="canManage"
                            type="button"
                            class="btn btn-primary w-full"
                            :disabled="saving || !canSubmit"
                            @click="submit"
                        >
                            {{ saving ? 'Saving…' : isCreate ? 'Submit for catalogue' : 'Save changes' }}
                        </button>
                        <router-link to="/apps/procurement/catalogue" class="btn btn-outline-secondary w-full">Cancel</router-link>
                        <p v-if="!canSubmit" class="text-xs text-center text-gray-400">SKU and title are required to submit.</p>
                    </div>
                </div>
            </aside>
        </div>

        <!-- Mobile sticky actions -->
        <div
            v-if="!loadingItem && canManage"
            class="xl:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#e0e6ed] dark:border-[#1b2e4b] bg-white/95 dark:bg-[#0e1726]/95 backdrop-blur px-4 py-3"
        >
            <div class="flex gap-2 max-w-3xl mx-auto">
                <router-link to="/apps/procurement/catalogue" class="btn btn-outline-secondary flex-1">Cancel</router-link>
                <button type="button" class="btn btn-primary flex-[1.4]" :disabled="saving || !canSubmit" @click="submit">
                    {{ saving ? 'Saving…' : isCreate ? 'Submit' : 'Save' }}
                </button>
            </div>
        </div>

        <!-- Add Vendor modal -->
        <div v-if="showAddVendorModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
            <div class="bg-white dark:bg-[#0e1726] rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
                <div class="px-5 py-4 border-b border-[#e0e6ed] dark:border-[#1b2e4b] flex items-center justify-between sticky top-0 bg-white dark:bg-[#0e1726] z-10">
                    <div>
                        <h3 class="font-bold text-lg">Add Vendor</h3>
                        <p class="text-xs text-gray-500 mt-0.5">Create a vendor, then continue filling this item.</p>
                    </div>
                    <button type="button" class="text-gray-400 hover:text-danger" :disabled="creatingVendor" @click="closeAddVendorModal">
                        <icon-x class="w-5 h-5" />
                    </button>
                </div>
                <div class="p-5 space-y-3">
                    <div>
                        <label class="field-label">Vendor Name <span class="text-rose-500">*</span></label>
                        <input
                            v-model="addVendorForm.name"
                            class="form-input"
                            :class="{ 'border-danger': addVendorError }"
                            :disabled="creatingVendor"
                            placeholder="e.g. Visual Comfort"
                        />
                    </div>
                    <div>
                        <label class="field-label">Email</label>
                        <input v-model="addVendorForm.email" type="email" class="form-input" :disabled="creatingVendor" placeholder="vendor@example.com" />
                    </div>
                    <div>
                        <label class="field-label">Phone Number</label>
                        <input v-model="addVendorForm.phoneNumber" type="tel" class="form-input" :disabled="creatingVendor" placeholder="e.g. (800) 555-0101" />
                    </div>
                    <div>
                        <label class="field-label">Website URL</label>
                        <input v-model="addVendorForm.websiteUrl" class="form-input" :disabled="creatingVendor" placeholder="https://" />
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="field-label">Discount (%)</label>
                            <input v-model.number="addVendorForm.discount" type="number" min="0" max="100" step="0.01" class="form-input" :disabled="creatingVendor" placeholder="0" />
                        </div>
                        <div>
                            <label class="field-label">Discount Code</label>
                            <input v-model="addVendorForm.discountCode" class="form-input" :disabled="creatingVendor" placeholder="e.g. TRADE10" />
                        </div>
                    </div>
                    <div>
                        <label class="field-label">Details</label>
                        <textarea v-model="addVendorForm.details" class="form-textarea" rows="2" :disabled="creatingVendor" placeholder="Vendor details..."></textarea>
                    </div>
                    <div>
                        <label class="field-label">Notes</label>
                        <textarea v-model="addVendorForm.notes" class="form-textarea" rows="2" :disabled="creatingVendor" placeholder="Internal notes..."></textarea>
                    </div>
                    <p v-if="addVendorError" class="text-danger text-sm">{{ addVendorError }}</p>
                </div>
                <div class="px-5 py-3 border-t border-[#e0e6ed] dark:border-[#1b2e4b] flex justify-end gap-2 sticky bottom-0 bg-white dark:bg-[#0e1726]">
                    <button type="button" class="btn btn-outline-secondary" :disabled="creatingVendor" @click="closeAddVendorModal">Cancel</button>
                    <button type="button" class="btn btn-primary" :disabled="creatingVendor" @click="submitAddVendor">
                        {{ creatingVendor ? 'Saving…' : 'Add Vendor' }}
                    </button>
                </div>
            </div>
        </div>

        <!-- Add Category modal -->
        <div v-if="showAddCategoryModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
            <div class="bg-white dark:bg-[#0e1726] rounded-xl shadow-xl w-full max-w-md">
                <div class="px-5 py-4 border-b border-[#e0e6ed] dark:border-[#1b2e4b] flex items-center justify-between">
                    <div>
                        <h3 class="font-bold text-lg">Add Category</h3>
                        <p class="text-xs text-gray-500 mt-0.5">Create a category, then use it on this item.</p>
                    </div>
                    <button type="button" class="text-gray-400 hover:text-danger" :disabled="creatingCategory" @click="closeAddCategoryModal">
                        <icon-x class="w-5 h-5" />
                    </button>
                </div>
                <div class="p-5 space-y-3">
                    <div>
                        <label class="field-label">Category Name <span class="text-rose-500">*</span></label>
                        <input
                            v-model="addCategoryForm.categoryName"
                            class="form-input"
                            :class="{ 'border-danger': addCategoryError }"
                            :disabled="creatingCategory"
                            placeholder="e.g. Furniture"
                        />
                    </div>
                    <div>
                        <label class="field-label">Subcategory Name <span class="text-gray-400 font-normal normal-case tracking-normal">(optional)</span></label>
                        <input
                            v-model="addCategoryForm.subcategoryName"
                            class="form-input"
                            :disabled="creatingCategory"
                            placeholder="e.g. Lounge Chairs"
                        />
                    </div>
                    <p v-if="addCategoryError" class="text-danger text-sm">{{ addCategoryError }}</p>
                </div>
                <div class="px-5 py-3 border-t border-[#e0e6ed] dark:border-[#1b2e4b] flex justify-end gap-2">
                    <button type="button" class="btn btn-outline-secondary" :disabled="creatingCategory" @click="closeAddCategoryModal">Cancel</button>
                    <button type="button" class="btn btn-primary" :disabled="creatingCategory" @click="submitAddCategory">
                        {{ creatingCategory ? 'Saving…' : 'Add Category' }}
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { reactive, ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import { useMeta } from '@/composables/use-meta';
import { canManageCatalogue } from '@/utils/permissions';
import { isSkuDuplicateError, SKU_DUPLICATE_MESSAGE } from '@/utils/sku-duplicate';
import api from '@/services/request-interceptor';
import VendorPickerDropdown from '@/components/VendorPickerDropdown.vue';
import SelectDropdown from '@/components/SelectDropdown.vue';
import IconX from '@/components/icon/icon-x.vue';

const route = useRoute();
const router = useRouter();

useMeta({ title: 'Catalogue item' });

const shippingClassSelectOptions = [
    { value: 'Parcel', label: 'Parcel', description: 'Small package / standard carrier' },
    { value: 'LTL', label: 'LTL', description: 'Less-than-truckload freight' },
    { value: 'Freight', label: 'Freight', description: 'Full freight shipment' },
    { value: 'White Glove', label: 'White Glove', description: 'Delivery, unpacking & placement' },
    { value: 'Oversized', label: 'Oversized', description: 'Large or specialty handling' },
];

const isCreate = computed(() => route.name === 'procurement-catalogue-item-new');
const itemId = computed(() => route.params.itemId as string);
const canManage = computed(() => canManageCatalogue());

const saving = ref(false);
const loadingItem = ref(false);
const skuError = ref('');
const vendors = ref<any[]>([]);
const categories = ref<any[]>([]);
const creatingVendor = ref(false);
const showAddVendorModal = ref(false);
const addVendorError = ref('');
const emptyAddVendorForm = () => ({
    name: '',
    email: '',
    websiteUrl: '',
    phoneNumber: '',
    details: '',
    discount: 0,
    discountCode: '',
    notes: '',
});
const addVendorForm = ref(emptyAddVendorForm());

const creatingCategory = ref(false);
const showAddCategoryModal = ref(false);
const addCategoryError = ref('');
const addCategoryForm = ref({ categoryName: '', subcategoryName: '' });

const form = reactive({
    sku: '',
    title: '',
    brandName: '',
    brandProductName: '',
    vendorId: null as number | null,
    catalogueCategoryId: '',
    vendorUrl: '',
    discount: null as number | null,
    tax: null as number | null,
    vendorCost: null as number | null,
    leadTimeDays: null as number | null,
    unit: '',
    quantity: 0,
    shippingClass: '',
    finish: '',
    size: '',
});

const vendorOptions = computed(() =>
    (vendors.value || [])
        .filter((v) => v?.id != null && v?.name)
        .map((v) => ({ id: Number(v.id), name: String(v.name) }))
);

const categorySelectOptions = computed(() =>
    (categories.value || []).map((c: any) => ({
        value: String(c.id),
        label: `${c.categoryName}${c.subcategoryName ? ' - ' + c.subcategoryName : ''}`,
    }))
);

const canSubmit = computed(() => Boolean(form.sku?.trim() && form.title?.trim()));

const selectedVendorName = computed(() => {
    if (form.vendorId == null) return '';
    return vendors.value.find((v) => Number(v.id) === Number(form.vendorId))?.name || '';
});

const selectedCategoryLabel = computed(() => {
    if (!form.catalogueCategoryId) return '';
    return categorySelectOptions.value.find((c) => c.value === String(form.catalogueCategoryId))?.label || '';
});

const formatPreviewMoney = (value: number | null | undefined) => {
    const n = Number(value);
    if (value == null || Number.isNaN(n)) return '—';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
};

const fetchVendors = async () => {
    try {
        const res = await api.get('/api/v1/catalogue/vendors');
        vendors.value = Array.isArray(res.data) ? res.data : [];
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

const applyVendorDefaults = (vendor: any) => {
    if (!vendor) return;

    // Always sync URL from vendor website when present
    if (vendor.websiteUrl) {
        form.vendorUrl = vendor.websiteUrl;
    }

    // Brand name commonly matches vendor; prefer explicit brandName if BE sends it
    const brand = vendor.brandName || vendor.name;
    if (brand) form.brandName = brand;

    // One-way copy of vendor discount into local item form (user can override; never mutates vendor)
    if (vendor.discount == null || vendor.discount === '') {
        form.discount = 0;
    } else {
        const n = typeof vendor.discount === 'number' ? vendor.discount : Number(vendor.discount);
        form.discount = Number.isFinite(n) ? n : 0;
    }

    // Optional vendor defaults when the API provides them
    if (vendor.defaultVendorCost != null || vendor.vendorCost != null || vendor.vendorPrice != null) {
        const cost = Number(vendor.defaultVendorCost ?? vendor.vendorCost ?? vendor.vendorPrice);
        if (!Number.isNaN(cost)) form.vendorCost = cost;
    }
    if (vendor.defaultLeadTime != null || vendor.leadTime != null) {
        const lead = Number(vendor.defaultLeadTime ?? vendor.leadTime);
        if (!Number.isNaN(lead)) form.leadTimeDays = lead;
    }
    if (vendor.defaultShippingClass || vendor.shippingClass) {
        form.shippingClass = vendor.defaultShippingClass || vendor.shippingClass || '';
    }
};

const onVendorIdSelect = (vendorId: number | null) => {
    form.vendorId = vendorId;
    if (vendorId == null) return;
    const vendor = vendors.value.find((v) => Number(v.id) === vendorId);
    applyVendorDefaults(vendor);
};

const openAddVendorModal = () => {
    addVendorError.value = '';
    addVendorForm.value = emptyAddVendorForm();
    showAddVendorModal.value = true;
};

const closeAddVendorModal = () => {
    if (creatingVendor.value) return;
    showAddVendorModal.value = false;
    addVendorError.value = '';
};

const submitAddVendor = async () => {
    const name = addVendorForm.value.name.trim();
    if (!name) {
        addVendorError.value = 'Vendor name is required.';
        return;
    }
    addVendorError.value = '';
    creatingVendor.value = true;
    try {
        const discountRaw = addVendorForm.value.discount;
        const discount =
            typeof discountRaw === 'number' && Number.isFinite(discountRaw) ? discountRaw : 0;
        const { data } = await api.post('/api/v1/catalogue/vendors', {
            name,
            email: addVendorForm.value.email.trim() || undefined,
            websiteUrl: addVendorForm.value.websiteUrl.trim() || undefined,
            phoneNumber: addVendorForm.value.phoneNumber.trim() || undefined,
            details: addVendorForm.value.details.trim() || undefined,
            discount,
            discountCode: addVendorForm.value.discountCode.trim() || undefined,
            notes: addVendorForm.value.notes.trim() || undefined,
        });
        await fetchVendors();
        const newId =
            data?.id != null
                ? Number(data.id)
                : vendors.value.find((v) => String(v.name).toLowerCase() === name.toLowerCase())?.id;
        showAddVendorModal.value = false;
        if (newId != null) {
            onVendorIdSelect(Number(newId));
        }
        Swal.fire({
            title: 'Vendor added',
            icon: 'success',
            timer: 900,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 320,
        });
    } catch (e: any) {
        addVendorError.value = e?.response?.data?.description || e?.response?.data?.message || 'Failed to add vendor.';
    } finally {
        creatingVendor.value = false;
    }
};

const openAddCategoryModal = () => {
    addCategoryError.value = '';
    addCategoryForm.value = { categoryName: '', subcategoryName: '' };
    showAddCategoryModal.value = true;
};

const closeAddCategoryModal = () => {
    if (creatingCategory.value) return;
    showAddCategoryModal.value = false;
    addCategoryError.value = '';
};

const submitAddCategory = async () => {
    const categoryName = addCategoryForm.value.categoryName.trim();
    if (!categoryName) {
        addCategoryError.value = 'Category name is required.';
        return;
    }
    addCategoryError.value = '';
    creatingCategory.value = true;
    try {
        const subcategoryName = addCategoryForm.value.subcategoryName.trim();
        const { data } = await api.post('/api/v1/catalogue/categories', {
            categoryName,
            subcategoryName: subcategoryName || null,
        });
        await fetchCategories();
        const newId =
            data?.id != null
                ? String(data.id)
                : categories.value.find(
                      (c: any) =>
                          String(c.categoryName || '').toLowerCase() === categoryName.toLowerCase() &&
                          String(c.subcategoryName || '').toLowerCase() === subcategoryName.toLowerCase()
                  )?.id;
        showAddCategoryModal.value = false;
        if (newId != null) {
            form.catalogueCategoryId = String(newId);
        }
        Swal.fire({
            title: 'Category added',
            icon: 'success',
            timer: 900,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 320,
        });
    } catch (e: any) {
        addCategoryError.value =
            e?.response?.data?.description || e?.response?.data?.message || 'Failed to add category.';
    } finally {
        creatingCategory.value = false;
    }
};

const fetchItem = async () => {
    if (isCreate.value || !itemId.value) return;
    loadingItem.value = true;
    try {
        const res = await api.get('/api/v1/inventory', { params: { pageNumber: 0, pageSize: 200 } });
        const all: any[] = res.data.inventory || [];
        const found = all.find((i: any) => String(i.id) === String(itemId.value));
        if (!found) {
            Swal.fire({ title: 'Not found', icon: 'error' });
            router.replace('/apps/procurement/catalogue');
            return;
        }
        Object.assign(form, {
            sku: found.sku || '',
            title: found.name || '',
            brandName: found.brandName || '',
            brandProductName: found.brandProductName || '',
            vendorId: found.vendorId != null ? Number(found.vendorId) : null,
            vendorUrl: found.vendorUrl || '',
            discount: found.discount ?? null,
            tax: found.tax ?? null,
            vendorCost: found.vendorPrice ?? null,
            leadTimeDays: found.leadTime ?? null,
            unit: found.unit || '',
            quantity: found.quantity || 0,
            shippingClass: found.shippingClass || '',
            finish: found.finish || '',
            size: found.sizeVariant || '',
        });

        if (found.catalogueCategoryId) {
            form.catalogueCategoryId = String(found.catalogueCategoryId);
        } else if (found.categoryId) {
            const cat = categories.value.find(
                (c: any) => c.categoryId === found.categoryId && c.subcategoryId === found.subcategoryId
            );
            if (cat) form.catalogueCategoryId = String(cat.id);
        }
    } catch (e: any) {
        Swal.fire({ title: 'Error', text: 'Failed to load item.', icon: 'error' });
    } finally {
        loadingItem.value = false;
    }
};

const submit = async () => {
    if (!form.sku.trim() || !form.title.trim()) {
        Swal.fire({ title: 'Required fields', text: 'SKU and title are required.', icon: 'warning', width: 360 });
        return;
    }
    skuError.value = '';
    saving.value = true;
    try {
        const payload = {
            name: form.title,
            sku: form.sku || null,
            brandName: form.brandName || null,
            brandProductName: form.brandProductName || null,
            vendorId: form.vendorId || null,
            vendorUrl: form.vendorUrl || null,
            discount: form.discount ?? null,
            tax: form.tax ?? null,
            vendorPrice: form.vendorCost ?? null,
            unit: form.unit || null,
            quantity: form.quantity || 0,
            leadTime: form.leadTimeDays ?? null,
            shippingClass: form.shippingClass || null,
            finish: form.finish || null,
            sizeVariant: form.size || null,
        };

        if (form.catalogueCategoryId) {
            Object.assign(payload, { catalogueCategoryId: Number(form.catalogueCategoryId) });
        }

        if (isCreate.value) {
            await api.post('/api/v1/inventory', payload);
        } else {
            await api.put(`/api/v1/inventory/${itemId.value}`, payload);
        }

        Swal.fire({
            title: isCreate.value ? 'Submitted' : 'Changes saved',
            text: 'Catalogue admins will approve if required.',
            icon: 'success',
            timer: 1400,
            showConfirmButton: false,
        });
        router.push('/apps/procurement/catalogue');
    } catch (e: any) {
        if (isSkuDuplicateError(e)) {
            skuError.value = SKU_DUPLICATE_MESSAGE;
            return;
        }
        const msg = e?.response?.data?.description || 'Failed to save item.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error' });
    } finally {
        saving.value = false;
    }
};

onMounted(async () => {
    await fetchVendors();
    await fetchCategories();
    await fetchItem();
});
</script>

<style scoped>
.field-label {
    display: block;
    margin-bottom: 0.35rem;
    font-size: 0.75rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    color: #6b7280;
}
</style>
