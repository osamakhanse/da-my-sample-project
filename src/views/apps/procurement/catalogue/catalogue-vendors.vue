<template>
    <div class="space-y-5">
        <div class="text-sm text-gray-500">
            <router-link to="/apps/procurement/catalogue" class="hover:text-primary">Item Catalogue</router-link>
            <span> / </span>
            <span>Vendors</span>
        </div>
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
                <h1 class="text-2xl font-bold text-gray-800 dark:text-white-light">Catalogue — Vendors</h1>
                <p class="text-sm text-gray-500 mt-1">Maintain vendor profiles used when sourcing catalogue items.</p>
            </div>
            <div class="flex gap-2">
                <router-link to="/apps/procurement/catalogue" class="btn btn-outline-primary">← Items</router-link>
                <button v-if="canManage" type="button" class="btn btn-primary gap-2" @click="openCreateModal">
                    <icon-plus class="w-4 h-4" /> Add Vendor
                </button>
            </div>
        </div>

        <div class="panel px-0">
            <div v-if="loading" class="text-center py-10">
                <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
            </div>
            <div v-else class="table-responsive">
                <table>
                    <thead>
                        <tr>
                            <th>Vendor</th>
                            <th>Contact</th>
                            <th>Phone</th>
                            <th>Discount (%)</th>
                            <th>Website</th>
                            <th v-if="canManage" class="text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="v in vendors" :key="v.id">
                            <td class="font-semibold">{{ v.name }}</td>
                            <td class="text-sm">
                                <span v-if="v.email">{{ v.email }}</span>
                                <span v-else class="text-gray-400">—</span>
                            </td>
                            <td class="text-sm">
                                <span v-if="v.phoneNumber">{{ v.phoneNumber }}</span>
                                <span v-else class="text-gray-400">—</span>
                            </td>
                            <td class="text-sm">
                                <span v-if="v.discount != null && v.discount !== ''">{{ v.discount }}%</span>
                                <span v-else class="text-gray-400">—</span>
                            </td>
                            <td>
                                <a v-if="v.websiteUrl" :href="v.websiteUrl" target="_blank" rel="noopener" class="text-primary text-sm hover:underline">Link</a>
                                <span v-else class="text-gray-400">—</span>
                            </td>
                            <td v-if="canManage" class="text-center">
                                <div class="flex items-center justify-center gap-2">
                                    <button type="button" class="btn btn-outline-primary btn-sm" @click="openEditModal(v)">Edit</button>
                                    <button type="button" class="btn btn-outline-danger btn-sm" @click="deleteVendor(v.id)">Delete</button>
                                </div>
                            </td>
                        </tr>
                        <tr v-if="vendors.length === 0">
                            <td :colspan="canManage ? 6 : 5" class="text-center py-6 text-gray-500">No vendors found.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <div v-if="showModal" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div class="bg-white rounded-xl shadow-xl max-w-lg w-full p-5 max-h-[90vh] overflow-y-auto">
                <h3 class="font-bold text-lg mb-4">{{ editingVendorId ? 'Edit Vendor' : 'Add Vendor' }}</h3>
                <div class="space-y-3 text-sm">
                    <div>
                        <label class="block mb-1 font-semibold">Name</label>
                        <input v-model="form.name" class="form-input" placeholder="Vendor Name" />
                    </div>
                    <div>
                        <label class="block mb-1 font-semibold">Email</label>
                        <input v-model="form.email" type="email" class="form-input" placeholder="vendor@example.com" />
                    </div>
                    <div>
                        <label class="block mb-1 font-semibold">Phone Number</label>
                        <input v-model="form.phoneNumber" type="tel" class="form-input" placeholder="e.g. (800) 555-0101" />
                    </div>
                    <div>
                        <label class="block mb-1 font-semibold">Website</label>
                        <input v-model="form.websiteUrl" class="form-input" placeholder="https://" />
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block mb-1 font-semibold">Discount (%)</label>
                            <input v-model.number="form.discount" type="number" min="0" max="100" step="0.01" class="form-input" placeholder="0" />
                        </div>
                        <div>
                            <label class="block mb-1 font-semibold">Discount Code</label>
                            <input v-model="form.discountCode" class="form-input" placeholder="e.g. TRADE10" />
                        </div>
                    </div>
                    <div>
                        <label class="block mb-1 font-semibold">Details</label>
                        <textarea v-model="form.details" class="form-textarea" rows="2" placeholder="Vendor details..."></textarea>
                    </div>
                    <div>
                        <label class="block mb-1 font-semibold">Notes</label>
                        <textarea v-model="form.notes" class="form-textarea" rows="2" placeholder="Internal notes..."></textarea>
                    </div>
                </div>
                <div class="flex justify-end gap-2 mt-4">
                    <button class="btn btn-outline-secondary" @click="showModal = false" :disabled="saving">Cancel</button>
                    <button class="btn btn-primary" @click="saveVendor" :disabled="saving || !form.name">{{ saving ? 'Saving...' : 'Save' }}</button>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue';
import { useMeta } from '@/composables/use-meta';
import { canManageCatalogue } from '@/utils/permissions';
import IconPlus from '@/components/icon/icon-plus.vue';
import api from '@/services/request-interceptor';
import Swal from 'sweetalert2';

useMeta({ title: 'Catalogue Vendors' });

const vendors = ref<any[]>([]);
const loading = ref(false);
const showModal = ref(false);
const saving = ref(false);
const editingVendorId = ref<number | null>(null);

const emptyForm = () => ({
    name: '',
    email: '',
    websiteUrl: '',
    phoneNumber: '',
    details: '',
    discount: 0 as number,
    discountCode: '',
    notes: '',
});

const form = ref(emptyForm());

const canManage = computed(() => canManageCatalogue());

const normalizeDiscount = (value: unknown): number => {
    if (value == null || value === '') return 0;
    const n = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(n) ? n : 0;
};

const fetchVendors = async () => {
    loading.value = true;
    try {
        const response = await api.get('/api/v1/catalogue/vendors');
        vendors.value = response.data;
    } catch (e: any) {
        console.error(e);
        Swal.fire({ title: 'Error', text: 'Failed to load vendors', icon: 'error' });
    } finally {
        loading.value = false;
    }
};

const openCreateModal = () => {
    editingVendorId.value = null;
    form.value = emptyForm();
    showModal.value = true;
};

const openEditModal = (vendor: any) => {
    editingVendorId.value = vendor.id;
    form.value = {
        name: vendor.name || '',
        email: vendor.email || '',
        websiteUrl: vendor.websiteUrl || '',
        phoneNumber: vendor.phoneNumber || '',
        details: vendor.details || '',
        discount: normalizeDiscount(vendor.discount),
        discountCode: vendor.discountCode || '',
        notes: vendor.notes || '',
    };
    showModal.value = true;
};

const buildVendorPayload = () => ({
    name: form.value.name.trim(),
    email: form.value.email.trim() || undefined,
    websiteUrl: form.value.websiteUrl.trim() || undefined,
    phoneNumber: form.value.phoneNumber.trim() || undefined,
    details: form.value.details.trim() || undefined,
    discount: normalizeDiscount(form.value.discount),
    discountCode: form.value.discountCode.trim() || undefined,
    notes: form.value.notes.trim() || undefined,
});

const saveVendor = async () => {
    if (!form.value.name) return;

    saving.value = true;
    try {
        const payload = buildVendorPayload();
        if (editingVendorId.value) {
            await api.put(`/api/v1/catalogue/vendors/${editingVendorId.value}`, payload);
        } else {
            await api.post('/api/v1/catalogue/vendors', payload);
        }
        showModal.value = false;
        await fetchVendors();
        Swal.fire({
            title: editingVendorId.value ? 'Vendor updated' : 'Vendor added',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false,
        });
    } catch (e: any) {
        console.error(e);
        Swal.fire({ title: 'Error', text: e?.response?.data?.description || 'Failed to save vendor', icon: 'error' });
    } finally {
        saving.value = false;
    }
};

const deleteVendor = async (id: number) => {
    const result = await Swal.fire({
        title: 'Are you sure?',
        text: "You won't be able to revert this!",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#e7515a',
        cancelButtonColor: '#3b3f5c',
        confirmButtonText: 'Yes, delete it!',
    });

    if (result.isConfirmed) {
        try {
            await api.delete(`/api/v1/catalogue/vendors/${id}`);
            await fetchVendors();
            Swal.fire({ title: 'Deleted!', text: 'Vendor has been deleted.', icon: 'success', timer: 1500, showConfirmButton: false });
        } catch (e: any) {
            console.error(e);
            Swal.fire({ title: 'Error', text: e?.response?.data?.description || 'Failed to delete vendor', icon: 'error' });
        }
    }
};

onMounted(() => {
    fetchVendors();
});
</script>

<style scoped>
.badge {
    @apply inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full;
}
</style>
