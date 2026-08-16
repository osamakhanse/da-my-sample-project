<template>
    <div class="space-y-5">
        <div class="flex items-center gap-2 text-sm text-gray-500">
            <router-link to="/apps/procurement/workspaces" class="hover:text-primary">Procurement Workspaces</router-link>
            <span>/</span>
            <span class="text-gray-700 dark:text-white-light">Create Workspace</span>
        </div>

        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
                <h1 class="text-2xl font-bold text-gray-800 dark:text-white-light">Create Procurement Workspace</h1>
                <p class="text-sm text-gray-500 mt-1">
                    Build a workspace from one or more existing projects (i.e. proposals already in the system).
                    More projects can be linked later from the workspace itself.
                </p>
            </div>
        </div>

        <!-- Wizard steps -->
        <div class="panel p-5">
            <div class="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap mb-6">
                <button
                    v-for="(label, idx) in steps"
                    :key="label"
                    type="button"
                    class="p-3 px-5 flex flex-col items-center justify-center rounded-lg !outline-none transition duration-300"
                    :class="step === idx ? '!bg-success text-white' : 'bg-[#f1f2f3] dark:bg-[#191e3a] hover:bg-success/30'"
                    @click="step = idx"
                >
                    <b>{{ idx + 1 }}. {{ label }}</b>
                </button>
            </div>

            <!-- Step 1 - Workspace Details -->
            <div v-if="step === 0" class="space-y-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-semibold mb-1">Workspace Name <span class="text-rose-500">*</span></label>
                        <input
                            v-model="form.name"
                            type="text"
                            class="form-input"
                            placeholder="Auto-filled from selected client(s)"
                            @input="onWorkspaceNameInput"
                        />
                        <p class="text-xs text-gray-400 mt-1">Auto-filled from selected projects’ clients. You can edit anytime.</p>
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Client(s)</label>
                        <ClientPickerDropdown
                            :model-value="form.selectedClients"
                            :options="availableClients"
                            @update:model-value="onClientsUpdate"
                        />
                        <p class="text-xs text-gray-400 mt-1">
                            Filters the project list on step 2. After you pick projects, this shows only those projects’ clients.
                        </p>
                        <p v-if="loadingClients" class="text-xs text-gray-400 mt-1">
                            Loading clients…
                        </p>
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Lead Designer</label>
                        <UserPickerDropdown v-model="form.leadDesigner" placeholder="—" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Procurement Assistant</label>
                        <UserPickerDropdown v-model="form.procurementAssistant" placeholder="—" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Starting Date</label>
                        <input v-model="form.targetDate" type="date" class="form-input" />
                    </div>
                </div>
                <div>
                    <label class="block text-sm font-semibold mb-1">Notes</label>
                    <textarea v-model="form.notes" rows="3" class="form-textarea" placeholder="Internal notes (optional)"></textarea>
                </div>
            </div>

            <!-- Step 2 - Source Projects (by selected clients, or all projects if none selected) -->
            <div v-if="step === 1" class="space-y-4">
                <div class="bg-blue-50 text-blue-800 ring-1 ring-blue-200 rounded-lg p-3 text-sm">
                    Pick one or more existing projects (proposals) from the system. Each project contributes its rooms,
                    categories and allowance items as <b>procurement lines</b>. Projects can also be linked later from the workspace.
                    <span v-if="projectFilterClients.length" class="block mt-1">
                        Showing projects for: <b>{{ projectFilterClients.join(', ') }}</b>
                    </span>
                    <span v-else class="block mt-1 text-blue-700/90">
                        Tip: select client(s) on step 1 to narrow this list. Showing all projects until then.
                    </span>
                </div>

                <div class="flex items-center gap-3">
                    <input v-model="projectSearch" type="text" class="form-input flex-1" placeholder="Search by project name, client, email..." />
                    <button type="button" class="btn btn-outline-primary" :disabled="loadingProjects" @click="fetchProjects({ reset: true })">
                        {{ loadingProjects ? 'Refreshing...' : 'Refresh' }}
                    </button>
                </div>

                <div v-if="loadingProjects && !availableProjects.length" class="border rounded-lg p-8 flex items-center justify-center">
                    <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-6 h-6 inline-block"></span>
                    <span class="ml-3 text-sm text-gray-500">Loading projects...</span>
                </div>
                <div v-else-if="projectsError && !availableProjects.length" class="border rounded-lg p-6 text-center text-sm text-rose-600">
                    {{ projectsError }}
                </div>
                <div
                    v-else
                    class="border rounded-lg divide-y max-h-[440px] overflow-y-auto"
                    @scroll.passive="handleProjectsListScroll"
                >
                    <label
                        v-for="p in displayedProjects"
                        :key="p.id"
                        class="flex items-start gap-3 p-3 hover:bg-gray-50 cursor-pointer"
                    >
                        <input type="checkbox" class="form-checkbox mt-1" :value="p.id" v-model="form.projectIds" />
                        <div class="flex-1">
                            <div class="font-semibold">{{ p.projectName || 'Untitled Project' }}</div>
                            <div class="text-sm text-gray-500">
                                Client: {{ p.clientName || '—' }} <span v-if="p.clientEmail">• {{ p.clientEmail }}</span>
                            </div>
                            <div class="text-xs text-gray-400 mt-0.5">ID: {{ p.id }} <span v-if="p.status">• Status: {{ p.status }}</span></div>
                        </div>
                        <div class="text-xs text-gray-400 whitespace-nowrap">{{ formatDate(p.createdAt) }}</div>
                    </label>
                    <div v-if="!displayedProjects.length && !loadingProjects" class="p-6 text-center text-sm text-gray-500">
                        No projects found.
                    </div>
                    <div v-if="loadingMoreProjects" class="p-3 flex items-center justify-center gap-2 text-sm text-gray-500">
                        <span class="animate-[spin_1.5s_linear_infinite] border-2 border-primary border-r-transparent rounded-full w-4 h-4 inline-block"></span>
                        Loading more…
                    </div>
                </div>

                <div class="flex justify-between items-center text-xs text-gray-500" v-if="!projectsError || availableProjects.length">
                    <div>
                        Loaded {{ availableProjects.length }} of {{ projectsTotal }} project{{ projectsTotal === 1 ? '' : 's' }}
                        <span v-if="hasMoreProjects"> · scroll for more</span>
                    </div>
                </div>

                <div v-if="form.projectIds.length" class="bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 rounded-lg p-3 text-sm">
                    <b>{{ form.projectIds.length }}</b> project{{ form.projectIds.length > 1 ? 's' : '' }} selected.
                    <span v-if="selectedProjectsNotVisibleCount > 0" class="block mt-1 text-emerald-700/90">
                        {{ selectedProjectsNotVisibleCount }} selected project{{ selectedProjectsNotVisibleCount > 1 ? 's are' : ' is' }} hidden by the current search/filter — clear search or refresh to browse all.
                    </span>
                </div>
            </div>

            <!-- Step 3 - Review & Create -->
            <div v-if="step === 2" class="space-y-4">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="rounded-lg border p-4 bg-[#f9fafb]">
                        <div class="text-xs uppercase font-semibold text-gray-500 mb-2">Workspace</div>
                        <div class="font-semibold text-lg">{{ form.name || '—' }}</div>
                        <div class="mt-2 text-sm">Client: <b>{{ effectiveClients.join(', ') || '—' }}</b></div>
                        <div class="text-sm">Lead Designer: <b>{{ form.leadDesigner?.name || '—' }}</b></div>
                        <div class="text-sm">Procurement Assistant: <b>{{ form.procurementAssistant?.name || '—' }}</b></div>
                        <div class="text-sm">Starting Date: <b>{{ form.targetDate || '—' }}</b></div>
                    </div>
                    <div class="rounded-lg border p-4 bg-[#f9fafb]">
                        <div class="text-xs uppercase font-semibold text-gray-500 mb-2">Source Projects</div>
                        <div v-if="!selectedProjects.length" class="text-sm text-gray-500">No projects selected.</div>
                        <ul class="space-y-1 text-sm">
                            <li v-for="p in selectedProjects" :key="p.id" class="flex justify-between">
                                <span>{{ p.projectName || 'Untitled Project' }}</span>
                                <span class="text-gray-500">{{ p.clientName || '—' }}</span>
                            </li>
                        </ul>
                    </div>
                </div>
                <div class="rounded-lg bg-amber-50 ring-1 ring-amber-200 p-3 text-sm text-amber-800">
                    On creation, the system will copy <b>rooms</b> and <b>allowance items</b> from each selected project and create one
                    procurement line per allowance item. Lines start in <b>Not Started</b> status until candidates are added.
                </div>
            </div>

            <!-- Wizard controls -->
            <div class="mt-6 flex items-center justify-between">
                <button class="btn btn-outline-primary" :disabled="step === 0" @click="step--">Back</button>
                <div class="flex gap-2">
                    <router-link to="/apps/procurement/workspaces" class="btn btn-outline-danger">Cancel</router-link>
                    <button v-if="step < steps.length - 1" class="btn btn-primary" @click="step++">Next</button>
                    <button v-else class="btn btn-success" :disabled="creating" @click="createWorkspace">
                        <span v-if="creating" class="animate-[spin_1.5s_linear_infinite] border-2 border-white border-r-transparent rounded-full w-4 h-4 inline-block mr-2"></span>
                        {{ creating ? 'Creating...' : 'Create Workspace' }}
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import { useMeta } from '@/composables/use-meta';
import api from '@/services/request-interceptor';
import UserPickerDropdown from '@/components/UserPickerDropdown.vue';
import ClientPickerDropdown from '@/components/ClientPickerDropdown.vue';

useMeta({ title: 'Create Procurement Workspace' });

const router = useRouter();

const steps = ['Workspace Details', 'Pick Source Projects', 'Review & Create'];
const step = ref(0);

interface ApiUser {
    id: number;
    name: string;
}

const form = reactive({
    name: '',
    selectedClients: [] as string[],
    leadDesigner: null as ApiUser | null,
    procurementAssistant: null as ApiUser | null,
    targetDate: '',
    notes: '',
    projectIds: [] as string[],
});

interface ApiProject {
    id: string;
    projectName?: string;
    clientName?: string;
    clientEmail?: string;
    status?: string;
    createdAt?: string;
    updatedAt?: string;
}

const availableProjects = ref<ApiProject[]>([]);
/** Keep selected project details across pagination / search resets. */
const selectedProjectsById = ref<Record<string, ApiProject>>({});
/** Client names from GET /api/v1/projects/clients/search */
const projectClientNames = ref<string[]>([]);
const loadingProjects = ref(false);
const loadingMoreProjects = ref(false);
const projectsError = ref('');
const projectSearch = ref('');
const PROJECTS_PAGE_SIZE = 10;
const projectsPageNumber = ref(0);
const loadingClients = ref(false);
const projectsTotal = ref(0);
const hasMoreProjects = ref(false);
let projectSearchTimer: ReturnType<typeof setTimeout> | null = null;
let projectsFetchToken = 0;
let clientsFetchToken = 0;

/** True when the user is using Client(s) as a project filter (before/while browsing). */
const clientsManuallySet = ref(false);
/**
 * Client names used only to filter Step 2 (by-clients API).
 * Kept separate from form.selectedClients so the Step 1 field can show
 * selected-projects' clients without wiping the browse filter.
 */
const projectFilterClients = ref<string[]>([]);

/** Last auto-generated workspace name — keeps syncing until the user edits the field. */
const lastAutoWorkspaceName = ref('');

const mapApiProject = (p: any): ApiProject => ({
    id: String(p.id),
    projectName: p.projectName,
    clientName: p.clientName,
    clientEmail: p.clientEmail,
    status: p.status,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
});

const mergeProjectsById = (existing: ApiProject[], incoming: ApiProject[]) => {
    const seen = new Set(existing.map((p) => p.id));
    return [...existing, ...incoming.filter((p) => !seen.has(p.id))];
};

const projectLookup = (id: string): ApiProject | undefined =>
    selectedProjectsById.value[id] || availableProjects.value.find((p) => p.id === id);

const clientsFromSelectedProjects = (): string[] =>
    Array.from(
        new Set(
            form.projectIds
                .map((id) => projectLookup(id)?.clientName)
                .filter((c): c is string => !!c),
        ),
    );

/** Clients for the picker: lightweight clients/search list + any already selected. */
const availableClients = computed(() => {
    return Array.from(
        new Set([...projectClientNames.value, ...form.selectedClients, ...projectFilterClients.value])
    ).sort((a, b) => a.localeCompare(b));
});

/**
 * Workspace / review clients:
 * - once projects are picked → only those projects' clients
 * - otherwise → whatever is in the Client(s) filter field
 */
const effectiveClients = computed(() => {
    if (form.projectIds.length) return clientsFromSelectedProjects();
    return [...form.selectedClients];
});

const buildWorkspaceNameFromClients = (clients: string[]) => {
    const unique = Array.from(new Set(clients.map((c) => c.trim()).filter(Boolean)));
    if (!unique.length) return '';
    return `${unique.join(', ')} – Procurement`;
};

const syncWorkspaceNameFromClients = () => {
    const next = buildWorkspaceNameFromClients(effectiveClients.value);
    if (!form.name || form.name === lastAutoWorkspaceName.value) {
        form.name = next;
        lastAutoWorkspaceName.value = next;
    }
};

const onWorkspaceNameInput = () => {
    if (!form.name.trim() || form.name === lastAutoWorkspaceName.value) {
        lastAutoWorkspaceName.value = form.name;
        syncWorkspaceNameFromClients();
    }
};

/** Replace Step 1 Client(s) with clients from selected projects (filter stays in projectFilterClients). */
const syncClientsFromSelectedProjects = () => {
    if (form.projectIds.length > 0) {
        form.selectedClients = clientsFromSelectedProjects();
        clientsManuallySet.value = false;
    }
    syncWorkspaceNameFromClients();
};

const onClientsUpdate = (clients: string[]) => {
    projectFilterClients.value = [...clients];
    form.selectedClients = [...clients];
    clientsManuallySet.value = clients.length > 0;
    // Changing the filter does not clear already-selected projects; name follows projects if any.
    syncWorkspaceNameFromClients();
    void fetchProjects({ reset: true });
};

const rememberSelectedProjects = (list: ApiProject[]) => {
    const next = { ...selectedProjectsById.value };
    for (const p of list) {
        if (form.projectIds.includes(p.id)) next[p.id] = p;
    }
    selectedProjectsById.value = next;
};

/** Normalize clients/search payload (flat string[] or wrapped). */
const parseClientNamesResponse = (data: unknown): string[] => {
    if (Array.isArray(data)) {
        return data.map((c) => String(c ?? '').trim()).filter(Boolean);
    }
    if (data && typeof data === 'object') {
        const wrapped = data as Record<string, unknown>;
        const list = wrapped.clients ?? wrapped.clientNames ?? wrapped.data;
        if (Array.isArray(list)) {
            return list.map((c) => String(c ?? '').trim()).filter(Boolean);
        }
    }
    return [];
};

/** Lightweight client list for Step 1 — fetch once; ClientPickerDropdown filters locally. */
const fetchClients = async () => {
    const token = ++clientsFetchToken;
    loadingClients.value = true;
    try {
        const response = await api.get('/api/v1/projects/clients/search');
        if (token !== clientsFetchToken) return;
        const names = parseClientNamesResponse(response.data);
        projectClientNames.value = Array.from(new Set(names)).sort((a, b) => a.localeCompare(b));
    } catch (e) {
        if (token !== clientsFetchToken) return;
        console.error('Error fetching project clients:', e);
        projectClientNames.value = [];
    } finally {
        if (token === clientsFetchToken) loadingClients.value = false;
    }
};

/** Build query for by-clients: clientNames=A&clientNames=B&pageNumber=0&pageSize=10 */
const buildByClientsQuery = (pageNumber: number, searchTerm: string) => {
    const params = new URLSearchParams();
    for (const name of projectFilterClients.value) {
        if (name?.trim()) params.append('clientNames', name.trim());
    }
    params.append('pageNumber', String(pageNumber));
    params.append('pageSize', String(PROJECTS_PAGE_SIZE));
    if (searchTerm) params.append('searchTerm', searchTerm);
    return params.toString();
};

const fetchProjects = async (opts?: { reset?: boolean }) => {
    const reset = opts?.reset !== false;
    if (reset) {
        projectsFetchToken += 1;
        loadingProjects.value = true;
        loadingMoreProjects.value = false;
        projectsPageNumber.value = 0;
        projectsError.value = '';
        hasMoreProjects.value = true;
    } else {
        if (loadingProjects.value || loadingMoreProjects.value || !hasMoreProjects.value) return;
        loadingMoreProjects.value = true;
    }

    const token = projectsFetchToken;
    try {
        const pageNumber = reset ? 0 : projectsPageNumber.value + 1;
        const searchTerm = projectSearch.value.trim();
        const useByClients = projectFilterClients.value.length > 0;

        const response = useByClients
            ? await api.get(`/api/v1/projects/by-clients?${buildByClientsQuery(pageNumber, searchTerm)}`)
            : await api.get('/api/v1/projects', {
                  params: {
                      pageNumber,
                      pageSize: PROJECTS_PAGE_SIZE,
                      ...(searchTerm ? { searchTerm } : {}),
                  },
              });

        if (token !== projectsFetchToken) return;

        const data = response.data || {};
        const mapped = (Array.isArray(data.projects) ? data.projects : []).map(mapApiProject);
        const totalItems =
            typeof data.totalItems === 'number'
                ? data.totalItems
                : typeof data.totalElements === 'number'
                  ? data.totalElements
                  : null;

        availableProjects.value = reset ? mapped : mergeProjectsById(availableProjects.value, mapped);
        projectsPageNumber.value = pageNumber;
        projectsTotal.value = totalItems != null ? totalItems : availableProjects.value.length;
        hasMoreProjects.value =
            totalItems != null
                ? availableProjects.value.length < totalItems
                : mapped.length === PROJECTS_PAGE_SIZE;

        rememberSelectedProjects(mapped);
    } catch (e: any) {
        if (token !== projectsFetchToken) return;
        console.error('Error fetching projects:', e);
        projectsError.value = 'Could not load projects from the server. Please try again.';
        if (reset && !availableProjects.value.length) {
            availableProjects.value = [];
            hasMoreProjects.value = false;
            projectsTotal.value = 0;
        }
    } finally {
        if (token === projectsFetchToken) {
            loadingProjects.value = false;
            loadingMoreProjects.value = false;
        }
    }
};

const loadMoreProjects = async () => {
    await fetchProjects({ reset: false });
};

const handleProjectsListScroll = (event: Event) => {
    if (loadingProjects.value || loadingMoreProjects.value || !hasMoreProjects.value) return;
    const element = event.target as HTMLElement | null;
    if (!element) return;
    const distanceToBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
    if (distanceToBottom <= 28) {
        void loadMoreProjects();
    }
};

onMounted(() => {
    void fetchClients();
    void fetchProjects({ reset: true });
});

onBeforeUnmount(() => {
    if (projectSearchTimer) clearTimeout(projectSearchTimer);
});

/** Selected projects always appear first. */
const displayedProjects = computed(() => {
    const selectedSet = new Set(form.projectIds);
    const selected = form.projectIds
        .map((id) => projectLookup(id))
        .filter((p): p is ApiProject => !!p);
    const rest = availableProjects.value.filter((p) => !selectedSet.has(p.id));
    const merged: ApiProject[] = [];
    const seen = new Set<string>();
    for (const p of [...selected, ...rest]) {
        if (seen.has(p.id)) continue;
        seen.add(p.id);
        merged.push(p);
    }
    return merged;
});

const selectedProjectsNotVisibleCount = computed(() => {
    const visibleIds = new Set(availableProjects.value.map((p) => p.id));
    return form.projectIds.filter((id) => !visibleIds.has(id)).length;
});

watch(projectSearch, () => {
    if (projectSearchTimer) clearTimeout(projectSearchTimer);
    projectSearchTimer = setTimeout(() => {
        void fetchProjects({ reset: true });
    }, 300);
});

watch(
    () => form.projectIds,
    (newIds, oldIds) => {
        const nextCache = { ...selectedProjectsById.value };
        for (const id of newIds) {
            const found = availableProjects.value.find((p) => p.id === id) || nextCache[id];
            if (found) nextCache[id] = found;
        }
        if (oldIds) {
            for (const id of oldIds) {
                if (!newIds.includes(id)) delete nextCache[id];
            }
        }
        selectedProjectsById.value = nextCache;

        if (newIds.length === 0) {
            // No projects → restore Client(s) field to the browse filter (if any)
            form.selectedClients = [...projectFilterClients.value];
            clientsManuallySet.value = projectFilterClients.value.length > 0;
            syncWorkspaceNameFromClients();
            return;
        }
        // Projects selected → Client(s) become only those projects' clients
        syncClientsFromSelectedProjects();
    },
    { deep: true },
);

watch(step, (s) => {
    // Returning to Workspace Details or Review: show clients from selected projects only
    if ((s === 0 || s === 2) && form.projectIds.length > 0) {
        syncClientsFromSelectedProjects();
    }
});

const selectedProjects = computed(() =>
    form.projectIds.map((id) => projectLookup(id)).filter((p): p is ApiProject => !!p)
);

const formatDate = (iso?: string) => {
    if (!iso) return '';
    try {
        return new Date(iso).toLocaleDateString();
    } catch {
        return iso;
    }
};

const creating = ref(false);

const createWorkspace = async () => {
    if (!form.name) {
        Swal.fire({ title: 'Missing name', text: 'Please give this workspace a name.', icon: 'warning', width: 380 });
        step.value = 0;
        return;
    }
    if (!form.projectIds.length) {
        const proceed = await Swal.fire({
            title: 'No projects selected',
            text: 'You can create an empty workspace and link projects later. Continue?',
            showCancelButton: true,
            confirmButtonText: 'Create empty workspace',
            cancelButtonText: 'Add projects',
            width: 420,
        });
        if (!proceed.isConfirmed) {
            step.value = 1;
            return;
        }
    }

    creating.value = true;
    try {
        const payload = {
            sheetName: form.name,
            clientName: effectiveClients.value.length > 0 ? effectiveClients.value.join(', ') : undefined,
            leadDesigner: form.leadDesigner || undefined,
            procurementAssistant: form.procurementAssistant || undefined,
            targetDate: form.targetDate || undefined,
            notes: form.notes || undefined,
            procurementProjects: form.projectIds.map((id) => ({ projectId: Number(id) })),
        };
        // leadDesigner and procurementAssistant are already { id, name } objects or undefined

        const response = await api.post('/api/v1/procurements', payload);
        const createdId = response.data?.createdId;

        await Swal.fire({
            title: 'Workspace created',
            text: `${form.name} is ready. Rooms and allowance items will be staged from the selected projects.`,
            icon: 'success',
            width: 380,
            showConfirmButton: false,
            timer: 1300,
            timerProgressBar: true,
        });

        router.push(`/apps/procurement/workspaces/${createdId}`);
    } catch (e: any) {
        const message = e?.response?.data?.message || e?.message || 'Something went wrong. Please try again.';
        Swal.fire({ title: 'Failed to create workspace', text: message, icon: 'error', width: 420 });
    } finally {
        creating.value = false;
    }
};
</script>

<style scoped>
.plain-select {
    display: block;
    width: 100%;
    background-color: #ffffff;
    border: 1px solid #e0e6ed;
    border-radius: 0.375rem;
    padding: 0.5rem 0.75rem;
    font-size: 0.875rem;
    color: #374151;
    line-height: 1.5;
    outline: none;
    appearance: auto;
    min-height: 38px;
}
.plain-select[multiple] {
    min-height: 90px;
    padding: 0.25rem 0;
}
.plain-select[multiple] option {
    padding: 0.35rem 0.75rem;
}
.plain-select:focus {
    border-color: #c8d0da;
    box-shadow: none;
}
</style>
