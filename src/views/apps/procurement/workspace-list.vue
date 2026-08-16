<template>
    <div class="space-y-5">
        <!-- Page header + mode switch -->
        <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div class="min-w-0 flex-1">
                <h1 class="text-2xl font-bold text-gray-800 dark:text-white-light">Procurement Workspaces</h1>
                <p class="text-sm text-gray-500 mt-1 max-w-2xl">
                    Manage and track procurement across rooms, source projects and vendors. Each workspace can be built from one or more
                    existing projects (proposals).
                </p>
            </div>

            <div class="flex flex-wrap items-center gap-3 shrink-0">
                <div class="list-mode-switch" role="tablist" aria-label="Workspace list mode">
                    <button
                        type="button"
                        role="tab"
                        class="list-mode-btn"
                        :class="{ 'is-active': listMode === 'active' }"
                        :aria-selected="listMode === 'active'"
                        @click="setListMode('active')"
                    >
                        Active
                    </button>
                    <button
                        type="button"
                        role="tab"
                        class="list-mode-btn"
                        :class="{ 'is-active': listMode === 'archived' }"
                        :aria-selected="listMode === 'archived'"
                        @click="setListMode('archived')"
                    >
                        Archived
                    </button>
                </div>

                <router-link
                    v-if="listMode === 'active' && canManage"
                    to="/apps/procurement/workspaces/new"
                    class="btn btn-primary gap-2 whitespace-nowrap"
                >
                    <icon-plus class="w-4 h-4" /> New Workspace
                </router-link>
            </div>
        </div>

        <!-- Summary stats -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div class="rounded-lg p-4 bg-gradient-to-br from-blue-50 to-blue-100 ring-1 ring-blue-200">
                <div class="text-xs uppercase tracking-wider text-blue-700 font-semibold">
                    {{ listMode === 'archived' ? 'Archived Workspaces' : 'Total Workspaces' }}
                </div>
                <div class="text-2xl font-bold text-blue-900">{{ totalItems }}</div>
                <div class="text-xs text-blue-700 mt-1">
                    {{ listMode === 'archived' ? 'In archive' : 'Matching current filters' }}
                </div>
            </div>
            <div class="rounded-lg p-4 bg-gradient-to-br from-emerald-50 to-emerald-100 ring-1 ring-emerald-200">
                <div class="text-xs uppercase tracking-wider text-emerald-700 font-semibold">On This Page</div>
                <div class="text-2xl font-bold text-emerald-900">{{ workspaces.length }}</div>
                <div class="text-xs text-emerald-700 mt-1">
                    <template v-if="totalItems > 0">
                        Showing {{ pageNumber * pageSize + 1 }}–{{ Math.min((pageNumber + 1) * pageSize, totalItems) }}
                    </template>
                    <template v-else>No rows loaded</template>
                </div>
            </div>
            <div class="rounded-lg p-4 bg-gradient-to-br from-violet-50 to-violet-100 ring-1 ring-violet-200">
                <div class="text-xs uppercase tracking-wider text-violet-700 font-semibold">Current Page</div>
                <div class="text-2xl font-bold text-violet-900">{{ pageNumber + 1 }} / {{ totalPages }}</div>
                <div class="text-xs text-violet-700 mt-1">{{ pageSize }} rows per page</div>
            </div>
        </div>

        <!-- Filters -->
        <div class="panel p-4">
            <div class="workspace-filters">
                <div class="workspace-filter-search">
                    <label class="workspace-filter-label">Search</label>
                    <input
                        v-model="search"
                        type="text"
                        class="form-input"
                        placeholder="Name, code, or client..."
                    />
                </div>

                <div class="workspace-filter-pagesize">
                    <label class="workspace-filter-label">Rows per page</label>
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

                <div class="workspace-filter-actions">
                    <button type="button" class="btn btn-outline-primary whitespace-nowrap" @click="resetFilters">
                        Reset
                    </button>
                </div>
            </div>
        </div>

        <!-- Error -->
        <div v-if="error" class="panel p-4 text-rose-600 text-sm">{{ error }}</div>

        <!-- Workspaces table -->
        <div class="panel px-0 pb-1.5">
            <div v-if="loading" class="flex items-center justify-center py-16">
                <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
                <span class="ml-3 text-sm text-gray-500">Loading workspaces...</span>
            </div>

            <div v-else class="table-responsive">
                <table>
                    <thead>
                        <tr>
                            <th>Workspace</th>
                            <th>Client</th>
                            <th>Lead Designer</th>
                            <th>Procurement Assistant</th>
                            <th>Source Projects</th>
                            <th>Starting Date</th>
                            <th>Updated</th>
                            <th class="text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="w in workspaces" :key="w.id">
                            <td>
                                <router-link :to="`/apps/procurement/workspaces/${w.id}`" class="font-semibold text-primary hover:underline">
                                    {{ w.sheetName || '—' }}
                                </router-link>
                                <div class="text-xs text-gray-500">{{ w.code || '—' }}</div>
                            </td>
                            <td>
                                <div class="flex items-center gap-2">
                                    <div class="p-0.5 bg-white-dark/30 rounded-full">
                                        <img class="h-7 w-7 rounded-full object-cover" src="/assets/images/iconuser.png" />
                                    </div>
                                    <span class="font-semibold">{{ w.clientName || '—' }}</span>
                                </div>
                            </td>
                            <td class="whitespace-nowrap text-sm">{{ w.leadDesigner?.name || '—' }}</td>
                            <td class="whitespace-nowrap text-sm">{{ w.procurementAssistant?.name || '—' }}</td>
                            <td>
                                <div class="flex items-center gap-1">
                                    <span class="badge bg-primary/10 text-primary">{{ w.procurementProjectsCount ?? 0 }}</span>
                                    <span
                                        v-if="w.procurementProjects?.length"
                                        class="text-xs text-gray-500 truncate max-w-[200px]"
                                        :title="w.procurementProjects.map((p: any) => p.projectName).join(', ')"
                                    >
                                        {{ w.procurementProjects.map((p: any) => p.projectName).join(', ') }}
                                    </span>
                                </div>
                            </td>
                            <td class="whitespace-nowrap text-sm text-gray-600">{{ w.targetDate || '—' }}</td>
                            <td class="whitespace-nowrap text-sm text-gray-600">{{ formatDate(w.updatedAt) }}</td>
                            <td class="text-center">
                                <div class="flex items-center justify-center gap-3">
                                    <router-link :to="`/apps/procurement/workspaces/${w.id}`" class="hover:text-info" title="Open">
                                        <icon-eye class="w-4.5 h-4.5" />
                                    </router-link>
                                    <button
                                        v-if="listMode === 'active' && canManage"
                                        type="button"
                                        class="hover:text-primary"
                                        title="Edit"
                                        @click="openEditWorkspace(w)"
                                    >
                                        <icon-edit class="w-4.5 h-4.5" />
                                    </button>
                                    <button
                                        v-if="listMode === 'active' && canManage"
                                        type="button"
                                        class="hover:text-danger"
                                        title="Archive"
                                        :disabled="archivingId === w.id"
                                        @click="archiveWorkspace(w)"
                                    >
                                        <icon-archive class="w-4.5 h-4.5" />
                                    </button>
                                    <button
                                        v-if="listMode === 'archived' && canManage"
                                        type="button"
                                        class="hover:text-success"
                                        title="Unarchive"
                                        :disabled="archivingId === w.id"
                                        @click="unarchiveWorkspace(w)"
                                    >
                                        <icon-restore class="w-4.5 h-4.5" />
                                    </button>
                                </div>
                            </td>
                        </tr>
                        <tr v-if="!loading && workspaces.length === 0">
                            <td colspan="8" class="text-center py-8 text-gray-500">
                                {{ listMode === 'archived' ? 'No archived workspaces found.' : 'No workspaces found.' }}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <!-- Pagination -->
            <div
                v-if="!loading && totalItems > 0"
                class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-t border-gray-100 dark:border-gray-700"
            >
                <div class="text-sm text-gray-500">
                    Showing
                    <span class="font-semibold text-gray-700 dark:text-white-light">
                        {{ pageNumber * pageSize + 1 }}–{{ Math.min((pageNumber + 1) * pageSize, totalItems) }}
                    </span>
                    of
                    <span class="font-semibold text-gray-700 dark:text-white-light">{{ totalItems }}</span>
                </div>
                <div class="flex items-center gap-3">
                    <span class="text-sm text-gray-500 whitespace-nowrap">
                        Page
                        <span class="font-semibold text-gray-700 dark:text-white-light">{{ pageNumber + 1 }}</span>
                        of
                        <span class="font-semibold text-gray-700 dark:text-white-light">{{ totalPages }}</span>
                    </span>
                    <div class="flex gap-2">
                        <button
                            type="button"
                            class="btn btn-outline-primary btn-sm"
                            :disabled="pageNumber === 0"
                            @click="changePage(pageNumber - 1)"
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            class="btn btn-outline-primary btn-sm"
                            :disabled="(pageNumber + 1) * pageSize >= totalItems"
                            @click="changePage(pageNumber + 1)"
                        >
                            Next
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Edit Workspace Modal (same fields as workspace detail) -->
        <div v-if="showEditWorkspace" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div class="bg-white rounded-xl shadow-xl w-full max-w-lg">
                <div class="px-5 py-4 border-b flex items-center justify-between">
                    <h3 class="font-bold text-lg">Edit Workspace</h3>
                    <button type="button" class="text-gray-400 hover:text-danger" @click="showEditWorkspace = false">
                        <icon-x class="w-5 h-5" />
                    </button>
                </div>
                <div class="p-5 space-y-3">
                    <div>
                        <label class="block text-sm font-semibold mb-1">Workspace Name <span class="text-rose-500">*</span></label>
                        <input v-model="editForm.sheetName" type="text" class="form-input" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Client Name</label>
                        <input v-model="editForm.clientName" type="text" class="form-input" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Starting Date</label>
                        <input v-model="editForm.targetDate" type="date" class="form-input" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Lead Designer</label>
                        <UserPickerDropdown v-model="editForm.leadDesigner" placeholder="None" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Procurement Assistant</label>
                        <UserPickerDropdown v-model="editForm.procurementAssistant" placeholder="None" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Notes</label>
                        <textarea v-model="editForm.notes" class="form-textarea" rows="3"></textarea>
                    </div>
                </div>
                <div class="px-5 py-3 border-t flex justify-end gap-2">
                    <button type="button" class="btn btn-outline-secondary" @click="showEditWorkspace = false">Cancel</button>
                    <button type="button" class="btn btn-primary" :disabled="savingWorkspace" @click="confirmEditWorkspace">
                        <span
                            v-if="savingWorkspace"
                            class="animate-[spin_1.5s_linear_infinite] border-2 border-white border-r-transparent rounded-full w-4 h-4 inline-block mr-2"
                        ></span>
                        {{ savingWorkspace ? 'Saving...' : 'Save Changes' }}
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref, watch } from 'vue';
import Swal from 'sweetalert2';
import { useMeta } from '@/composables/use-meta';
import { canManageProcurement } from '@/utils/permissions';
import api from '@/services/request-interceptor';
import UserPickerDropdown from '@/components/UserPickerDropdown.vue';

import IconPlus from '@/components/icon/icon-plus.vue';
import IconEye from '@/components/icon/icon-eye.vue';
import IconEdit from '@/components/icon/icon-edit.vue';
import IconArchive from '@/components/icon/icon-archive.vue';
import IconRestore from '@/components/icon/icon-restore.vue';
import IconX from '@/components/icon/icon-x.vue';

useMeta({ title: 'Procurement Workspaces' });

const canManage = computed(() => canManageProcurement());

type ListMode = 'active' | 'archived';

const listMode = ref<ListMode>('active');
const workspaces = ref<any[]>([]);
const totalItems = ref(0);
const loading = ref(false);
const error = ref('');
const archivingId = ref<number | string | null>(null);
const showEditWorkspace = ref(false);
const savingWorkspace = ref(false);
const editingWorkspaceId = ref<number | string | null>(null);
const editForm = ref({
    sheetName: '',
    clientName: '',
    targetDate: '',
    notes: '',
    leadDesigner: null as { id: number; name: string } | null,
    procurementAssistant: null as { id: number; name: string } | null,
});

const search = ref('');
const pageNumber = ref(0);
const pageSize = ref(20);
const pageSizeOptions = [10, 20, 50] as const;

const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / pageSize.value) || 1));

let searchDebounce: ReturnType<typeof setTimeout> | null = null;

const listEndpoint = computed(() =>
    listMode.value === 'archived' ? '/api/v1/procurements/archived' : '/api/v1/procurements',
);

const fetchWorkspaces = async () => {
    loading.value = true;
    error.value = '';
    try {
        const params: Record<string, any> = {
            pageNumber: pageNumber.value,
            pageSize: pageSize.value,
        };
        if (search.value.trim()) {
            params.searchTerm = search.value.trim();
        }
        const response = await api.get(listEndpoint.value, { params });
        const data = response.data || {};
        workspaces.value = data.procurementRooms || [];
        totalItems.value = data.totalItems || 0;
    } catch (e: any) {
        error.value = e?.response?.data?.description || e?.response?.data?.message || 'Failed to load workspaces.';
        workspaces.value = [];
        totalItems.value = 0;
    } finally {
        loading.value = false;
    }
};

const setListMode = (mode: ListMode) => {
    if (listMode.value === mode) return;
    listMode.value = mode;
    pageNumber.value = 0;
    fetchWorkspaces();
};

const changePage = (page: number) => {
    if (page < 0 || page >= totalPages.value) return;
    pageNumber.value = page;
    fetchWorkspaces();
};

const setPageSize = (size: number) => {
    if (pageSize.value === size) return;
    pageSize.value = size;
    pageNumber.value = 0;
    fetchWorkspaces();
};

const resetFilters = () => {
    search.value = '';
    pageSize.value = 20;
    pageNumber.value = 0;
    fetchWorkspaces();
};

const formatDate = (iso?: string) => {
    if (!iso) return '—';
    try {
        return new Date(iso).toLocaleDateString();
    } catch {
        return iso;
    }
};

const toPickerUser = (person: any): { id: number; name: string } | null => {
    if (!person?.id) return null;
    return { id: person.id, name: person.name || '' };
};

const openEditWorkspace = (workspace: any) => {
    if (!workspace?.id || listMode.value !== 'active') return;
    editingWorkspaceId.value = workspace.id;
    editForm.value = {
        sheetName: workspace.sheetName || '',
        clientName: workspace.clientName || '',
        targetDate: workspace.targetDate || '',
        notes: workspace.notes || '',
        leadDesigner: toPickerUser(workspace.leadDesigner),
        procurementAssistant: toPickerUser(workspace.procurementAssistant),
    };
    showEditWorkspace.value = true;
};

const confirmEditWorkspace = async () => {
    if (!editingWorkspaceId.value) return;
    if (!editForm.value.sheetName?.trim()) {
        Swal.fire({ title: 'Missing name', text: 'Workspace Name is required.', icon: 'warning', width: 380 });
        return;
    }

    savingWorkspace.value = true;
    try {
        const payload = {
            sheetName: editForm.value.sheetName.trim(),
            clientName: editForm.value.clientName || undefined,
            targetDate: editForm.value.targetDate || undefined,
            notes: editForm.value.notes || undefined,
            leadDesigner: editForm.value.leadDesigner || undefined,
            procurementAssistant: editForm.value.procurementAssistant || undefined,
        };
        await api.put(`/api/v1/procurements/${editingWorkspaceId.value}`, payload);
        showEditWorkspace.value = false;
        await fetchWorkspaces();
        Swal.fire({
            title: 'Updated successfully',
            icon: 'success',
            timer: 1300,
            showConfirmButton: false,
        });
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to update workspace.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        savingWorkspace.value = false;
    }
};

const archiveWorkspace = async (workspace: any) => {
    if (!workspace?.id || listMode.value !== 'active' || archivingId.value != null) return;

    const name = workspace.sheetName || 'this workspace';
    const confirm = await Swal.fire({
        title: 'Archive workspace?',
        text: `Are you sure you want to archive "${name}"? It will move to the Archived list.`,
        showCancelButton: true,
        confirmButtonText: 'Archive',
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#e11d48',
        width: 420,
    });
    if (!confirm.isConfirmed) return;

    archivingId.value = workspace.id;
    try {
        const { data } = await api.put(`/api/v1/procurements/${workspace.id}/archive`);
        await fetchWorkspaces();
        Swal.fire({
            title: 'Archived',
            text: data?.description || 'Workspace archived successfully.',
            icon: 'success',
            timer: 1400,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 380,
        });
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to archive workspace.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        archivingId.value = null;
    }
};

const unarchiveWorkspace = async (workspace: any) => {
    if (!workspace?.id || listMode.value !== 'archived' || archivingId.value != null) return;

    const name = workspace.sheetName || 'this workspace';
    const confirm = await Swal.fire({
        title: 'Unarchive workspace?',
        text: `Are you sure you want to unarchive "${name}"? It will return to the Active list.`,
        showCancelButton: true,
        confirmButtonText: 'Unarchive',
        cancelButtonText: 'Cancel',
        width: 420,
    });
    if (!confirm.isConfirmed) return;

    archivingId.value = workspace.id;
    try {
        const { data } = await api.put(`/api/v1/procurements/${workspace.id}/unarchive`);
        await fetchWorkspaces();
        Swal.fire({
            title: 'Unarchived',
            text: data?.description || 'Workspace unarchived successfully.',
            icon: 'success',
            timer: 1400,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 380,
        });
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to unarchive workspace.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        archivingId.value = null;
    }
};

watch(search, () => {
    if (searchDebounce) clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => {
        pageNumber.value = 0;
        fetchWorkspaces();
    }, 350);
});

onMounted(fetchWorkspaces);
</script>

<style scoped>
.badge {
    @apply inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full;
}

.list-mode-switch {
    display: inline-flex;
    align-items: center;
    padding: 0.25rem;
    border-radius: 0.65rem;
    background: #f3f4f6;
    border: 1px solid #e5e7eb;
}

.dark .list-mode-switch {
    background: #1b2e4b;
    border-color: #1b2e4b;
}

.list-mode-btn {
    min-width: 5.5rem;
    padding: 0.45rem 0.9rem;
    border-radius: 0.5rem;
    font-size: 0.875rem;
    font-weight: 600;
    color: #6b7280;
    transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

.list-mode-btn:hover:not(.is-active) {
    color: #374151;
    background: rgba(255, 255, 255, 0.65);
}

.list-mode-btn.is-active {
    background: #fff;
    color: #4361ee;
    box-shadow: 0 1px 3px rgba(31, 45, 61, 0.12);
}

.dark .list-mode-btn:hover:not(.is-active) {
    color: #e0e6ed;
    background: rgba(14, 23, 38, 0.45);
}

.dark .list-mode-btn.is-active {
    background: #0e1726;
    color: #8ea2ff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
}

.workspace-filters {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
}

.workspace-filter-label {
    display: block;
    margin-bottom: 0.35rem;
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #6b7280;
}

.workspace-filter-search {
    width: 100%;
    max-width: 28rem;
}

.workspace-filter-pagesize {
    display: flex;
    flex-direction: column;
}

.workspace-filter-actions {
    display: flex;
    align-items: flex-end;
}

@media (min-width: 768px) {
    .workspace-filters {
        flex-direction: row;
        align-items: flex-end;
        gap: 1rem;
    }

    .workspace-filter-search {
        flex: 1 1 auto;
        max-width: 26rem;
    }

    .workspace-filter-pagesize {
        flex: 0 0 auto;
    }

    .workspace-filter-actions {
        margin-left: auto;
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
