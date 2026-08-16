<template>
    <div class="space-y-5">
        <div class="text-sm text-gray-500">
            <router-link to="/apps/procurement/catalogue" class="hover:text-primary">Item Catalogue</router-link>
            <span> / </span>
            <span>Categories</span>
        </div>
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
                <h1 class="text-2xl font-bold text-gray-800 dark:text-white-light">Catalogue — Categories</h1>
                <p class="text-sm text-gray-500 mt-1">Structure used for filtering catalogue items and roll-ups on procurement sheets.</p>
            </div>
            <div class="flex gap-2">
                <router-link to="/apps/procurement/catalogue" class="btn btn-outline-primary">← Items</router-link>
                <button v-if="canManage" type="button" class="btn btn-primary gap-2" @click="openAdd">
                    <icon-plus class="w-4 h-4" /> Add Category
                </button>
            </div>
        </div>

        <div class="panel px-0">
            <div v-if="loading" class="p-5 text-center text-gray-500">
                <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
                <div class="mt-2">Loading categories...</div>
            </div>
            <div v-else-if="!categories.length" class="p-5 text-center text-gray-500">
                No catalogue categories found.
            </div>
            <div v-else class="table-responsive">
                <table>
                    <thead>
                        <tr>
                            <th>Category</th>
                            <th>Subcategory</th>
                            <th>Approx. items</th>
                            <th v-if="canManage" class="text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="c in categories" :key="c.id">
                            <td class="font-semibold">{{ c.categoryName || '—' }}</td>
                            <td>{{ c.subcategoryName || '—' }}</td>
                            <td>{{ c.itemCount || 0 }}</td>
                            <td v-if="canManage" class="text-center">
                                <div class="flex items-center justify-center gap-2">
                                    <button type="button" class="btn btn-outline-primary btn-sm" @click="openEdit(c)">Edit</button>
                                    <button type="button" class="btn btn-outline-danger btn-sm" :disabled="deletingId === c.id" @click="deleteCategory(c.id)">
                                        <span v-if="deletingId === c.id" class="animate-[spin_1.5s_linear_infinite] border-2 border-danger border-r-transparent rounded-full w-3 h-3 inline-block"></span>
                                        <span v-else>Delete</span>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Add / Edit Category Modal -->
        <div v-if="showModal" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div class="bg-white rounded-xl shadow-xl max-w-lg w-full">
                <div class="px-6 py-4 border-b flex items-center justify-between">
                    <h3 class="font-bold text-lg">{{ editMode ? 'Edit Category' : 'Add Category' }}</h3>
                    <button @click="closeModal" class="text-gray-400 hover:text-gray-600">
                        <icon-x class="w-5 h-5" />
                    </button>
                </div>
                <div class="p-6 space-y-4">
                    <div>
                        <label class="block mb-1 font-semibold text-sm">Category Name</label>
                        <input v-model="form.categoryName" type="text" class="form-input" placeholder="e.g. Furniture" />
                    </div>
                    <div>
                        <label class="block mb-1 font-semibold text-sm">Subcategory Name <span class="text-gray-400 font-normal">(optional)</span></label>
                        <input v-model="form.subcategoryName" type="text" class="form-input" placeholder="e.g. Lounge Chairs" />
                    </div>
                    <p class="text-xs text-amber-800 bg-amber-50 ring-1 ring-amber-200 rounded-lg p-2">
                        Category hierarchy changes trigger an approval when items are impacted.
                    </p>
                </div>
                <div class="px-6 py-4 border-t flex justify-end gap-2">
                    <button class="btn btn-outline-secondary" @click="closeModal">Cancel</button>
                    <button class="btn btn-primary" :disabled="saving || !form.categoryName.trim()" @click="saveCategory">
                        <span v-if="saving" class="animate-[spin_1.5s_linear_infinite] border-2 border-white border-r-transparent rounded-full w-4 h-4 inline-block mr-1"></span>
                        {{ saving ? 'Saving…' : (editMode ? 'Save Changes' : 'Add Category') }}
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { ref, onMounted, computed } from 'vue';
import { useMeta } from '@/composables/use-meta';
import Swal from 'sweetalert2';
import api from '@/services/request-interceptor';
import { canManageCatalogue } from '@/utils/permissions';
import IconPlus from '@/components/icon/icon-plus.vue';
import IconX from '@/components/icon/icon-x.vue';

useMeta({ title: 'Catalogue Categories' });

const canManage = computed(() => canManageCatalogue());

const categories = ref<any[]>([]);
const loading = ref(false);
const saving = ref(false);
const deletingId = ref<number | null>(null);

const showModal = ref(false);
const editMode = ref(false);
const editId = ref<number | null>(null);

const form = ref({ categoryName: '', subcategoryName: '' });


const fetchCategories = async () => {
    loading.value = true;
    try {
        const { data } = await api.get('/api/v1/catalogue/categories');
        categories.value = Array.isArray(data) ? data : [];
    } catch (e) {
        console.error('Failed to load catalogue categories', e);
    } finally {
        loading.value = false;
    }
};

const openAdd = () => {
    editMode.value = false;
    editId.value = null;
    form.value = { categoryName: '', subcategoryName: '' };
    showModal.value = true;
};

const openEdit = (c: any) => {
    editMode.value = true;
    editId.value = c.id;
    form.value = { categoryName: c.categoryName || '', subcategoryName: c.subcategoryName || '' };
    showModal.value = true;
};

const closeModal = () => {
    showModal.value = false;
};

const saveCategory = async () => {
    saving.value = true;
    try {
        const payload = {
            categoryName: form.value.categoryName.trim(),
            subcategoryName: form.value.subcategoryName.trim() || null,
        };
        if (editMode.value && editId.value) {
            await api.put(`/api/v1/catalogue/categories/${editId.value}`, payload);
        } else {
            await api.post('/api/v1/catalogue/categories', payload);
        }
        Swal.fire({ icon: 'success', title: editMode.value ? 'Category updated' : 'Category added', timer: 1800, showConfirmButton: false });
        closeModal();
        await fetchCategories();
    } catch (e: any) {
        Swal.fire({ icon: 'error', title: 'Error', text: e?.response?.data?.description || 'Failed to save category.' });
    } finally {
        saving.value = false;
    }
};

const deleteCategory = async (id: number) => {
    const result = await Swal.fire({
        title: 'Delete category?',
        text: 'This cannot be undone.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Delete',
        confirmButtonColor: '#e7515a',
    });
    if (!result.isConfirmed) return;
    deletingId.value = id;
    try {
        await api.delete(`/api/v1/catalogue/categories/${id}`);
        Swal.fire({ icon: 'success', title: 'Deleted', timer: 1500, showConfirmButton: false });
        await fetchCategories();
    } catch (e: any) {
        Swal.fire({ icon: 'error', title: 'Error', text: e?.response?.data?.description || 'Failed to delete.' });
    } finally {
        deletingId.value = null;
    }
};

onMounted(() => {
    fetchCategories();
});
</script>
