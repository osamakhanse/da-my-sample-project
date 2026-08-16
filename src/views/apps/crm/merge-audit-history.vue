<template>
    <div class="crm-polish-page">
        <div class="crm-page-header flex flex-col md:flex-row md:items-end justify-between gap-4 mb-3">
            <div>
                <h2 class="text-2xl font-bold">Lead History</h2>
                <p class="text-white-dark mt-1 max-w-3xl">
                    Review merged records and undo a merge entry when needed.
                </p>
            </div>
            <router-link to="/apps/crm/leads" class="btn btn-outline-primary">Back to Leads</router-link>
        </div>

        <div class="crm-toolbar mb-4 flex flex-col sm:flex-row gap-2 ltr:sm:ml-auto rtl:sm:mr-auto w-full sm:w-auto">
            <div
                ref="actionFilterPickerRef"
                class="compact-picker action-filter-picker w-full sm:w-auto"
                @keydown.escape="actionFilterPickerOpen = false"
            >
                <button
                    type="button"
                    class="form-select compact-picker-button text-left w-full"
                    @click="actionFilterPickerOpen = !actionFilterPickerOpen"
                >
                    {{ actionFilterLabel }}
                </button>
                <div v-if="actionFilterPickerOpen" class="compact-picker-menu">
                    <button
                        v-for="option in actionFilterOptions"
                        :key="option.value || 'all'"
                        type="button"
                        class="compact-picker-option"
                        :class="{ 'is-selected': actionFilter === option.value }"
                        @mousedown.prevent="selectActionFilter(option.value)"
                    >
                        {{ option.label }}
                    </button>
                </div>
            </div>
            <input v-model="searchTerm" type="text" class="form-input w-full sm:w-auto" placeholder="Search..." />
        </div>

        <div class="crm-panel crm-panel-history-list panel border-[#e0e6ed] dark:border-[#1b2e4b]">
            <div v-if="loadingHistory && !entries.length" class="crm-empty-state text-white-dark">Loading merge audit history...</div>
            <div v-else-if="!filteredEntries.length" class="crm-empty-state text-white-dark">No merge audit history available.</div>

            <div v-else class="table-responsive">
                <table class="min-w-[920px]">
                    <thead>
                        <tr>
                            <th>Time</th>
                            <th>Title</th>
                            <th>Status</th>
                            <th>Resolved by</th>
                            <th class="text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        <template v-for="entry in filteredEntries" :key="entry.mergeGroupId">
                            <tr class="crm-table-row" :class="historyRowToneClass(entry.action)">
                                <td class="whitespace-nowrap">
                                    <span :title="entry.createdAt || ''">{{ formatDateTime(entry.createdAt) }}</span>
                                </td>
                                <td>
                                    <div class="font-semibold">{{ auditEntryTitle(entry) }}</div>
                                </td>
                                <td class="whitespace-nowrap">
                                    <span class="badge" :class="actionBadgeClass(entry.action)">{{ entry.action || '—' }}</span>
                                </td>
                                <td class="whitespace-nowrap">{{ entry.resolvedByName || '—' }}</td>
                                <td class="text-center">
                                    <button
                                        type="button"
                                        class="inline-flex items-center justify-center text-primary hover:text-primary/80"
                                        title="View details"
                                        @click="openDetailPage(entry)"
                                    >
                                        <icon-eye class="w-4.5 h-4.5" />
                                    </button>
                                </td>
                            </tr>
                        </template>
                    </tbody>
                </table>
            </div>

            <div v-if="totalItems > pageSize" class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mt-4">
                <div class="text-sm text-white-dark">
                    Showing {{ pageRangeStart }} to {{ pageRangeEnd }} of {{ totalItems }} entries
                </div>
                <div class="flex flex-wrap gap-2">
                    <button type="button" class="btn btn-outline-primary px-3 py-1.5" :disabled="currentPage <= 0 || loadingHistory" @click="changePage(currentPage - 1)">
                        Previous
                    </button>
                    <button type="button" class="btn btn-outline-primary px-3 py-1.5" :disabled="currentPage >= totalPages - 1 || loadingHistory" @click="changePage(currentPage + 1)">
                        Next
                    </button>
                </div>
            </div>
        </div>

        <div v-if="detailModalEntry" class="fixed inset-0 z-[70]">
            <div class="absolute inset-0 bg-black/60 backdrop-blur-[1px]" @click="closeDetailModal"></div>
            <div class="absolute inset-0 p-4 md:p-8 overflow-y-auto">
                <div class="min-h-full flex items-start justify-center">
                    <div class="crm-panel crm-modal-panel panel border border-[#e0e6ed] dark:border-[#1b2e4b] w-full max-w-5xl mt-4 md:mt-8 shadow-xl rounded-lg">
                        <div class="crm-panel-header flex items-center justify-between gap-3 border-b border-[#e0e6ed] dark:border-[#1b2e4b] pb-3 mb-4">
                            <div>
                                <h5 class="font-semibold text-lg m-0">{{ detailModalTitle }}</h5>
                                <p class="text-xs text-white-dark mt-1 mb-0">
                                    {{ formatDateTime(detailModalEntry.createdAt) }} · {{ detailModalEntry.resolvedByName || '—' }}
                                </p>
                            </div>
                            <button type="button" class="btn btn-outline-primary btn-sm" @click="closeDetailModal">Close</button>
                        </div>

                        <div v-if="isDetailLoading(detailModalEntry.mergeGroupId)" class="crm-empty-state text-white-dark">
                            Loading snapshot details...
                        </div>
                        <template v-else>
                            <div class="mb-4 flex flex-wrap gap-2">
                                <span class="badge" :class="actionBadgeClass(detailModalEntry.action)">{{ detailModalEntry.action || '—' }}</span>
                            </div>

                            <div class="space-y-4">
                                <div>
                                    <div class="text-sm font-semibold mb-2">Previous contact state</div>
                                    <div v-if="historyDetails[detailModalEntry.mergeGroupId]?.previousContactSnapshot" class="crm-snapshot-card rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/40 dark:bg-dark/50 p-3 text-sm">
                                        <div>Name: {{ previousContactValue(detailModalEntry.mergeGroupId, 'name') }}</div>
                                        <div>Client ID: {{ previousContactValue(detailModalEntry.mergeGroupId, 'clientId') }}</div>
                                        <div>Client: {{ previousContactValue(detailModalEntry.mergeGroupId, 'clientName') }}</div>
                                        <div>Email: {{ previousContactValue(detailModalEntry.mergeGroupId, 'email') }}</div>
                                        <div>Phone: {{ previousContactValue(detailModalEntry.mergeGroupId, 'phone') }}</div>
                                        <div>Job title: {{ previousContactValue(detailModalEntry.mergeGroupId, 'jobTitle') }}</div>
                                        <div class="mt-2">
                                            <span class="font-semibold">Notes:</span>
                                            <div class="mt-1 whitespace-pre-wrap break-words text-white-dark">{{ previousContactValue(detailModalEntry.mergeGroupId, 'notes') }}</div>
                                        </div>
                                    </div>
                                    <div v-else class="text-sm text-white-dark">
                                        Previous contact snapshot is unavailable for this entry.
                                    </div>
                                </div>

                                <div>
                                    <div class="text-sm font-semibold mb-2">Deleted leads</div>
                                    <div v-if="deletedLeads(detailModalEntry.mergeGroupId).length" class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <div
                                            v-for="lead in deletedLeads(detailModalEntry.mergeGroupId)"
                                            :key="snapshotKey(lead)"
                                            class="crm-snapshot-card rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/40 dark:bg-dark/50 p-3 text-sm"
                                        >
                                            <div class="font-semibold mb-1">Lead #{{ displaySnapshotValue(lead, 'id') }}</div>
                                            <div>Name: {{ displaySnapshotValue(lead, 'name') }}</div>
                                            <div>Client: {{ deletedLeadClientValue(lead) }}</div>
                                            <div>Email: {{ displaySnapshotValue(lead, 'email') }}</div>
                                            <div>Phone: {{ displaySnapshotValue(lead, 'phone') }}</div>
                                            <div>Location: {{ displaySnapshotValue(lead, 'location') }}</div>
                                            <div>Match type: {{ formatMatchType(displaySnapshotValue(lead, 'matchType')) }}</div>
                                            <div>Source: {{ displaySnapshotValue(lead, 'source') }}</div>
                                            <div>Referral source: {{ displaySnapshotValue(lead, 'referralSource') }}</div>
                                            <div>Project budget: {{ displaySnapshotValue(lead, 'projectBudget') }}</div>
                                            <div>Project start: {{ displaySnapshotValue(lead, 'projectStartDate') }}</div>
                                            <div>Has contractor: {{ formatNullableBoolean(lead.hasContractor) }}</div>
                                            <div>Status: {{ displaySnapshotValue(lead, 'status') }}</div>
                                            <div class="mt-2">
                                                <span class="font-semibold">Note:</span>
                                                <div class="mt-1 whitespace-pre-wrap break-words text-white-dark">{{ displaySnapshotValue(lead, 'note') }}</div>
                                            </div>
                                        </div>
                                    </div>
                                    <div v-else class="text-sm text-white-dark">
                                        No deleted lead snapshots are available for this entry.
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    class="btn btn-outline-danger btn-sm"
                                    :disabled="undoingId === detailModalEntry.mergeGroupId"
                                    @click="undoMerge(detailModalEntry)"
                                >
                                    {{ undoingId === detailModalEntry.mergeGroupId ? 'Undoing...' : undoButtonText(detailModalEntry.action) }}
                                </button>
                            </div>
                        </template>
                    </div>
                </div>
            </div>
        </div>

        <div v-if="dependencyModalOpen" class="fixed inset-0 z-[70]">
            <div class="absolute inset-0 bg-black/60 backdrop-blur-[1px]" @click="closeDependencyModal()"></div>
            <div class="absolute inset-0 p-4 md:p-8 overflow-y-auto">
                <div class="min-h-full flex items-start justify-center">
                    <div class="crm-panel crm-modal-panel panel border border-[#e0e6ed] dark:border-[#1b2e4b] w-full max-w-4xl mt-4 md:mt-8 shadow-xl rounded-lg">
                        <div class="crm-panel-header flex items-center justify-between gap-3 border-b border-[#e0e6ed] dark:border-[#1b2e4b] pb-3 mb-4">
                            <div>
                                <h5 class="font-semibold text-lg m-0">Resolve Dependencies</h5>
                                <p class="text-xs text-white-dark mt-1 mb-0">
                                    This undo removes lead data that is still used on the active contact. Choose which values should remain on the contact after undo.
                                </p>
                            </div>
                            <button type="button" class="btn btn-outline-primary btn-sm" :disabled="dependencyResolving" @click="closeDependencyModal()">Close</button>
                        </div>

                        <div v-if="dependencyDetailLoading" class="crm-empty-state text-white-dark">Loading available snapshots...</div>
                        <template v-else>
                            <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
                                <div class="crm-snapshot-card rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/40 dark:bg-dark/50 p-3 text-sm">
                                    <div class="font-semibold mb-1">Previous contact state</div>
                                    <div class="text-xs text-white-dark mb-2">Contact values before this merge action.</div>
                                    <div>Name: {{ dependencyPreviousContactValue('name') }}</div>
                                    <div>Email: {{ dependencyPreviousContactValue('email') }}</div>
                                    <div>Phone: {{ dependencyPreviousContactValue('phone') }}</div>
                                    <div>Client: {{ dependencyPreviousContactValue('clientName') }}</div>
                                    <div>Job title: {{ dependencyPreviousContactValue('jobTitle') }}</div>
                                </div>
                                <div class="crm-snapshot-card rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/40 dark:bg-dark/50 p-3 text-sm">
                                    <div class="font-semibold mb-1">Lead being restored</div>
                                    <div class="text-xs text-white-dark mb-2">This lead will be removed from the contact and returned to the review queue.</div>
                                    <div v-if="dependencyDeletedLeads.length" class="space-y-2">
                                        <div v-for="lead in dependencyDeletedLeads" :key="snapshotKey(lead)">
                                            <div class="font-semibold">Lead #{{ displaySnapshotValue(lead, 'id') }}</div>
                                            <div>Name: {{ displaySnapshotValue(lead, 'name') }}</div>
                                            <div>Email: {{ displaySnapshotValue(lead, 'email') }}</div>
                                            <div>Phone: {{ displaySnapshotValue(lead, 'phone') }}</div>
                                        </div>
                                    </div>
                                    <div v-else class="text-white-dark">No lead snapshots are available.</div>
                                </div>
                            </div>

                            <div class="crm-panel panel border-[#e0e6ed] dark:border-[#1b2e4b] mb-0">
                                <h5 class="font-semibold text-lg mb-1">Contact values to keep</h5>
                                <p class="text-xs text-white-dark mb-4">
                                    Select the name, emails, and phone numbers that should remain on the contact after undo.
                                </p>

                                <div class="space-y-5">
                                    <div>
                                        <div class="text-sm font-semibold mb-2">Name to keep</div>
                                        <div v-if="dependencyNameOptions.length" class="grid grid-cols-1 md:grid-cols-2 gap-2">
                                            <label
                                                v-for="name in dependencyNameOptions"
                                                :key="name"
                                                class="crm-option-card flex items-center gap-2 rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] px-3 py-2 cursor-pointer"
                                            >
                                                <input v-model="dependencySelectedName" type="radio" :value="name" class="form-radio text-primary" />
                                                <span>{{ name }}</span>
                                            </label>
                                        </div>
                                        <div v-else class="text-sm text-white-dark">No name values are available.</div>
                                    </div>

                                    <div>
                                        <div class="text-sm font-semibold mb-2">Emails to keep (multi select)</div>
                                        <div v-if="dependencyEmailOptions.length" class="grid grid-cols-1 md:grid-cols-2 gap-2">
                                            <label
                                                v-for="email in dependencyEmailOptions"
                                                :key="email"
                                                class="crm-option-card flex items-center gap-2 rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] px-3 py-2 cursor-pointer"
                                            >
                                                <input v-model="dependencySelectedEmails" type="checkbox" :value="email" class="form-checkbox text-primary" />
                                                <span class="break-all">{{ email }}</span>
                                            </label>
                                        </div>
                                        <div v-else class="text-sm text-white-dark">No email values are available.</div>
                                    </div>

                                    <div>
                                        <div class="text-sm font-semibold mb-2">Phone numbers to keep (multi select)</div>
                                        <div v-if="dependencyPhoneOptions.length" class="grid grid-cols-1 md:grid-cols-2 gap-2">
                                            <label
                                                v-for="phone in dependencyPhoneOptions"
                                                :key="phone"
                                                class="crm-option-card flex items-center gap-2 rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] px-3 py-2 cursor-pointer"
                                            >
                                                <input v-model="dependencySelectedPhones" type="checkbox" :value="phone" class="form-checkbox text-primary" />
                                                <span>{{ phone }}</span>
                                            </label>
                                        </div>
                                        <div v-else class="text-sm text-white-dark">No phone values are available.</div>
                                    </div>

                                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <div class="text-sm font-semibold mb-2">Client to keep</div>
                                            <select v-model="dependencySelectedCompanyName" class="form-select">
                                                <option value="">No client available</option>
                                                <option v-for="company in dependencyCompanyOptions" :key="company" :value="company">{{ company }}</option>
                                            </select>
                                        </div>
                                        <div>
                                            <div class="text-sm font-semibold mb-2">Job title to keep</div>
                                            <select v-model="dependencySelectedJobTitle" class="form-select">
                                                <option value="">No job title available</option>
                                                <option v-for="job in dependencyJobTitleOptions" :key="job" :value="job">{{ job || '—' }}</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                <div class="crm-preview-card mt-6 p-4 rounded-md border border-dashed border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/30 dark:bg-dark/40 text-sm">
                                    <div class="font-semibold mb-2">Contact after undo</div>
                                    <div>Name: {{ dependencySelectedName || '—' }}</div>
                                    <div>Emails: {{ dependencySelectedEmails.length ? dependencySelectedEmails.join(', ') : '—' }}</div>
                                    <div>Phones: {{ dependencySelectedPhones.length ? dependencySelectedPhones.join(', ') : '—' }}</div>
                                    <div>Client: {{ dependencySelectedCompanyName || '—' }}</div>
                                    <div>Job title: {{ dependencySelectedJobTitle || '—' }}</div>
                                </div>

                                <div class="flex flex-wrap gap-2 mt-6">
                                    <button type="button" class="btn btn-primary" :disabled="dependencyResolving" @click="submitDependencyResolution">
                                        {{ dependencyResolving ? 'Submitting...' : 'Complete undo' }}
                                    </button>
                                    <button type="button" class="btn btn-outline-primary" :disabled="dependencyResolving" @click="closeDependencyModal()">
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        </template>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import api from '@/services/request-interceptor';
import { useMeta } from '@/composables/use-meta';
import IconEye from '@/components/icon/icon-eye.vue';

useMeta({ title: 'CRM · Merge Audit History' });

interface MergeHistoryEntry {
    mergeGroupId: string;
    createdAt: string;
    survivingContactId: number | null;
    action: string;
    resolvedByName: string;
}

interface MergeHistoryResponse {
    totalItems: number;
    history: MergeHistoryEntry[];
}

type SnapshotRecord = Record<string, unknown>;

interface MergeHistoryDetailApiResponse {
    mergeGroupId: string;
    baseLeadId?: number | null;
    survivingContactId?: number | null;
    snapshotData?: Record<string, unknown> | null;
    mergedLeads?: SnapshotRecord[] | null;
    previousContactSnapshot?: SnapshotRecord | null;
    deletedLeads?: SnapshotRecord[] | null;
}

interface MergeHistoryDetail {
    mergeGroupId: string;
    survivingContactId: number | null;
    previousContactSnapshot: SnapshotRecord | null;
    deletedLeads: SnapshotRecord[];
    titleSourceRecords: SnapshotRecord[];
    processedLeadNames: string[];
}

const route = useRoute();
const router = useRouter();
const entries = ref<MergeHistoryEntry[]>([]);
const totalItems = ref(0);
const currentPage = ref(0);
const pageSize = 10;
const loadingHistory = ref(false);
const searchTerm = ref('');
const actionFilter = ref('');
const actionFilterPickerRef = ref<HTMLElement | null>(null);
const actionFilterPickerOpen = ref(false);
const actionFilterOptions = [
    { value: '', label: 'All actions' },
    { value: 'MERGED', label: 'Merged' },
    { value: 'CREATED', label: 'Created New' },
];
const detailModalEntry = ref<MergeHistoryEntry | null>(null);
const detailLoadingIds = ref<string[]>([]);
const historyDetails = ref<Record<string, MergeHistoryDetail>>({});
const undoingId = ref<string | null>(null);
const dependencyModalOpen = ref(false);
const dependencyResolving = ref(false);
const dependencyEntry = ref<MergeHistoryEntry | null>(null);
const dependencySelectedName = ref('');
const dependencySelectedEmails = ref<string[]>([]);
const dependencySelectedPhones = ref<string[]>([]);
const dependencySelectedCompanyName = ref('');
const dependencySelectedJobTitle = ref('');

const toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3200,
    customClass: { container: 'toast' },
});

const actionFilterLabel = computed(
    () => actionFilterOptions.find((option) => option.value === actionFilter.value)?.label ?? 'All actions',
);
const totalPages = computed(() => Math.max(1, Math.ceil(totalItems.value / pageSize)));
const filteredEntries = computed(() => {
    const term = searchTerm.value.trim().toLowerCase();
    return entries.value.filter((entry) => {
        if (actionFilter.value && actionFilterCategory(entry.action) !== actionFilter.value) return false;
        if (!term) return true;
        const details = historyDetails.value[entry.mergeGroupId];
        const haystack = [
            entry.mergeGroupId,
            entry.createdAt,
            formatDateTime(entry.createdAt),
            auditEntryTitle(entry),
            entry.action,
            entry.resolvedByName,
            entry.survivingContactId ? `Contact #${entry.survivingContactId}` : '',
            details ? JSON.stringify(details.previousContactSnapshot || {}) : '',
            details ? JSON.stringify(details.deletedLeads || []) : '',
            details ? (details.processedLeadNames || []).join(' ') : '',
        ]
            .join(' ')
            .toLowerCase();
        return haystack.includes(term);
    });
});
const pageRangeStart = computed(() => (totalItems.value ? currentPage.value * pageSize + 1 : 0));
const pageRangeEnd = computed(() => Math.min((currentPage.value + 1) * pageSize, totalItems.value));
const detailModalTitle = computed(() => (detailModalEntry.value ? auditEntryTitle(detailModalEntry.value) : 'Merge audit details'));
const dependencyMergeGroupId = computed(() => dependencyEntry.value?.mergeGroupId || '');
const dependencyDetail = computed(() => (dependencyMergeGroupId.value ? historyDetails.value[dependencyMergeGroupId.value] : null));
const dependencyDetailLoading = computed(() => !!dependencyMergeGroupId.value && isDetailLoading(dependencyMergeGroupId.value));
const dependencyDeletedLeads = computed(() => dependencyDetail.value?.deletedLeads || []);
const dependencyNameOptions = computed(() =>
    unique(
        [
            dependencyPreviousContactValue('name'),
            ...dependencyDeletedLeads.value.map((lead) => displaySnapshotValue(lead, 'name')),
        ].filter(isAvailableSnapshotValue),
    ),
);
const dependencyEmailOptions = computed(() =>
    cleanOptionValues([
        ...splitCommaSeparated(dependencyPreviousContactValue('email')),
        ...dependencyDeletedLeads.value.flatMap((lead) => splitCommaSeparated(displaySnapshotValue(lead, 'email'))),
    ]),
);
const dependencyPhoneOptions = computed(() =>
    cleanOptionValues([
        ...splitCommaSeparated(dependencyPreviousContactValue('phone')),
        ...dependencyDeletedLeads.value.flatMap((lead) => splitCommaSeparated(displaySnapshotValue(lead, 'phone'))),
    ]),
);
const dependencyCompanyOptions = computed(() =>
    unique(
        [
            dependencyPreviousContactValue('clientName'),
            ...dependencyDeletedLeads.value.map((lead) => deletedLeadClientValue(lead)),
        ].filter(isAvailableSnapshotValue),
    ),
);
const dependencyJobTitleOptions = computed(() =>
    unique(
        [
            dependencyPreviousContactValue('jobTitle'),
            ...dependencyDeletedLeads.value.map((lead) => displaySnapshotValue(lead, 'jobTitle')),
        ].filter(isAvailableSnapshotValue),
    ),
);

watch(
    () => [searchTerm.value, actionFilter.value],
    () => {
        closeDetailModal();
    },
);

function actionBadgeClass(action?: string | null): string {
    const normalized = normalizeAction(action).toLowerCase();
    if (normalized.includes('merged')) return 'badge-outline-primary';
    if (normalized.includes('created')) return 'badge-outline-success';
    return 'badge-outline-warning';
}

function selectActionFilter(value: string) {
    actionFilter.value = value;
    actionFilterPickerOpen.value = false;
}

function handleActionFilterPickerOutsideClick(event: MouseEvent) {
    const target = event.target as Node | null;
    if (actionFilterPickerOpen.value && !(target && actionFilterPickerRef.value?.contains(target))) {
        actionFilterPickerOpen.value = false;
    }
}

function actionFilterCategory(action?: string | null): 'MERGED' | 'CREATED' | 'OTHER' {
    const normalized = normalizeAction(action).toLowerCase();
    if (normalized.includes('merge')) return 'MERGED';
    if (normalized.includes('created')) return 'CREATED';
    return 'OTHER';
}

function historyRowToneClass(action?: string | null): string {
    const normalized = normalizeAction(action).toLowerCase();
    if (normalized.includes('merged')) return 'crm-history-row-merged';
    if (normalized.includes('created')) return 'crm-history-row-created';
    return 'crm-history-row-default';
}

function isCreatedNewAction(action?: string | null): boolean {
    const normalized = normalizeAction(action).toLowerCase();
    return normalized.includes('created') || normalized.includes('create as new');
}

function normalizeAction(action?: string | null): string {
    const raw = String(action || '').trim();
    const upper = raw.toUpperCase();
    if (upper === 'CREATE_AS_NEW') return 'Created New';
    if (upper === 'MERGED' || upper === 'MERGE') return 'Merged';
    if (raw.includes('_')) {
        return raw
            .toLowerCase()
            .split('_')
            .filter(Boolean)
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join(' ');
    }
    return raw;
}

function undoButtonText(action?: string | null): string {
    return isCreatedNewAction(action) ? 'Undo created contact' : 'Undo merge';
}

function extractProcessedLeadNames(snapshotData: Record<string, unknown>): string[] {
    const raw = snapshotData.processedLeadNames;
    if (!Array.isArray(raw)) return [];
    return unique(
        raw
            .map((item) => String(item ?? '').trim())
            .filter(isAvailableSnapshotValue),
    );
}

function formatAuditTitleNames(names: string[]): string {
    const uniqueNames = unique(names.filter(isAvailableSnapshotValue));
    if (!uniqueNames.length) return '—';
    return uniqueNames.slice(0, 2).join(', ') + (uniqueNames.length > 2 ? ` +${uniqueNames.length - 2} more` : '');
}

function isSteppingStoneHistoryEntry(entry: MergeHistoryEntry, detail?: MergeHistoryDetail | null): boolean {
    if (!detail) return !entry.survivingContactId;
    const hasSurvivingContact = !!(entry.survivingContactId || detail.survivingContactId);
    const hasAttachedLeads = detail.deletedLeads.length > 0 || detail.titleSourceRecords.length > 0;
    return !hasSurvivingContact && !hasAttachedLeads;
}

function auditEntryTitle(entry: MergeHistoryEntry): string {
    const detail = historyDetails.value[entry.mergeGroupId];
    const titleRecords = detail?.titleSourceRecords?.length
        ? detail.titleSourceRecords
        : deletedLeads(entry.mergeGroupId);
    const leadNames = titleRecords.map((lead) => displaySnapshotName(lead)).filter(isAvailableSnapshotValue);
    if (leadNames.length) {
        return formatAuditTitleNames(leadNames);
    }

    if (detail?.previousContactSnapshot && !isCreatedNewAction(entry.action)) {
        const contactName = displaySnapshotName(detail.previousContactSnapshot);
        if (contactName !== '—') return contactName;
    }

    if (isSteppingStoneHistoryEntry(entry, detail) && detail?.processedLeadNames?.length) {
        return formatAuditTitleNames(detail.processedLeadNames);
    }

    if (detail?.processedLeadNames?.length) {
        return formatAuditTitleNames(detail.processedLeadNames);
    }

    if (titleRecords.length) {
        return `${titleRecords.length} lead${titleRecords.length === 1 ? '' : 's'}`;
    }

    if (entry.survivingContactId) {
        return `Contact #${entry.survivingContactId}`;
    }

    return '—';
}

function formatDateTime(value?: string | null): string {
    if (!value) return '—';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date);
}

function undoDialogCopy(action?: string | null): { title: string; text: string; confirmButtonText: string; successTitle: string; errorTitle: string; errorFallback: string } {
    if (isCreatedNewAction(action)) {
        return {
            title: 'Confirm undo created contact',
            text: 'This will remove the created contact and put the lead back for review.',
            confirmButtonText: 'Yes, undo created contact',
            successTitle: 'Created contact action undone successfully.',
            errorTitle: 'Cannot undo created contact',
            errorFallback: 'Cannot undo this action because the contact or lead has changed since it was created.',
        };
    }

    return {
        title: 'Confirm undo merge',
        text: 'This will restore the contact and leads to how they were before the merge.',
        confirmButtonText: 'Yes, undo merge',
        successTitle: 'Merge undone successfully.',
        errorTitle: 'Cannot undo merge',
        errorFallback: 'Cannot undo this merge because the contact or lead has changed since the merge.',
    };
}

function getErrorMessage(error: unknown, fallback: string): string {
    const err = error as { response?: { data?: { description?: string; message?: string; error?: string } }; message?: string };
    return err?.response?.data?.description || err?.response?.data?.message || err?.response?.data?.error || err?.message || fallback;
}

function unique<T>(list: T[]): T[] {
    return Array.from(new Set(list));
}

function isAvailableSnapshotValue(value: string): boolean {
    return !!value && value !== '—';
}

function cleanOptionValues(values: string[]): string[] {
    return unique(values.filter(isAvailableSnapshotValue));
}

function splitCommaSeparated(value?: string | null): string[] {
    return String(value || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
}

function splitName(fullName: string): { firstName: string; lastName: string } {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    return {
        firstName: parts[0] || '',
        lastName: parts.slice(1).join(' '),
    };
}

function isDetailLoading(mergeGroupId: string): boolean {
    return detailLoadingIds.value.includes(mergeGroupId);
}

function displaySnapshotValue(record: SnapshotRecord | null | undefined, key: string): string {
    if (!record) return '—';
    const value = record[key];
    if (value === null || value === undefined || value === '') return '—';
    if (Array.isArray(value)) return value.filter(Boolean).join(', ') || '—';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
}

function firstAvailableSnapshotValue(record: SnapshotRecord | null | undefined, keys: string[]): string {
    if (!record) return '—';
    for (const key of keys) {
        const value = displaySnapshotValue(record, key);
        if (value !== '—') return value;
    }
    return '—';
}

function displaySnapshotName(record: SnapshotRecord | null | undefined): string {
    if (!record) return '—';

    const directName = firstAvailableSnapshotValue(record, ['name', 'leadName', 'contactName', 'fullName']);
    if (directName !== '—') return directName;

    const firstName = firstAvailableSnapshotValue(record, ['firstName', 'oldFirstName', 'appliedFirstName']);
    const lastName = firstAvailableSnapshotValue(record, ['lastName', 'oldLastName', 'appliedLastName']);
    const combined = [firstName === '—' ? '' : firstName, lastName === '—' ? '' : lastName].filter(Boolean).join(' ').trim();
    return combined || '—';
}

function collectTitleSourceRecords(data: MergeHistoryDetailApiResponse, snapshotData: Record<string, unknown>): SnapshotRecord[] {
    const records: SnapshotRecord[] = [];
    const seen = new Set<string>();

    const pushRecord = (record: unknown) => {
        if (!record || typeof record !== 'object' || Array.isArray(record)) return;
        const snapshot = record as SnapshotRecord;
        const key = snapshotKey(snapshot);
        if (seen.has(key)) return;
        seen.add(key);
        records.push(snapshot);
    };

    const primaryLeads = Array.isArray(data.deletedLeads)
        ? data.deletedLeads
        : Array.isArray(data.mergedLeads)
          ? data.mergedLeads
          : [];
    primaryLeads.forEach(pushRecord);

    ['lead', 'incomingLead', 'createdLead', 'baseLead', 'sourceLead', 'createdContact', 'newContact', 'survivingContact', 'appliedContact'].forEach((key) => {
        pushRecord(snapshotData[key]);
    });

    ['leads', 'incomingLeads', 'mergedLeads', 'deletedLeads', 'processedLeads'].forEach((key) => {
        const value = snapshotData[key];
        if (Array.isArray(value)) value.forEach(pushRecord);
    });

    return records;
}

function deletedLeadClientValue(lead: SnapshotRecord | null | undefined): string {
    const clientName = displaySnapshotValue(lead, 'clientName');
    if (clientName !== '—') return clientName;
    return displaySnapshotValue(lead, 'company');
}

function formatMatchType(value: string): string {
    if (!value || value === '—') return '—';
    return value
        .toLowerCase()
        .split('_')
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

function formatNullableBoolean(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    return value === true ? 'Yes' : value === false ? 'No' : String(value);
}

function snapshotKey(record: SnapshotRecord): string {
    const id = record.id;
    return id === null || id === undefined || id === '' ? JSON.stringify(record) : String(id);
}

function previousContactValue(mergeGroupId: string, key: string): string {
    const snapshot = historyDetails.value[mergeGroupId]?.previousContactSnapshot;
    if (!snapshot) return '—';
    if (key === 'name') {
        const directName = displaySnapshotValue(snapshot, 'name');
        if (directName !== '—') return directName;
        const firstName = displaySnapshotValue(snapshot, 'firstName');
        const lastName = displaySnapshotValue(snapshot, 'lastName');
        return [firstName === '—' ? '' : firstName, lastName === '—' ? '' : lastName].filter(Boolean).join(' ') || '—';
    }
    if (key === 'clientName') {
        const directClient = displaySnapshotValue(snapshot, 'clientName');
        if (directClient !== '—') return directClient;
        const directCompany = displaySnapshotValue(snapshot, 'companyName');
        if (directCompany !== '—') return directCompany;
        const client = snapshot.client as SnapshotRecord | undefined;
        const nestedClient = displaySnapshotValue(client, 'clientName');
        if (nestedClient !== '—') return nestedClient;
        return displaySnapshotValue(client, 'companyName');
    }
    return displaySnapshotValue(snapshot, key);
}

function dependencyPreviousContactValue(key: string): string {
    if (!dependencyMergeGroupId.value) return '—';
    return previousContactValue(dependencyMergeGroupId.value, key);
}

function deletedLeads(mergeGroupId: string): SnapshotRecord[] {
    return historyDetails.value[mergeGroupId]?.deletedLeads || [];
}

async function loadHistory() {
    loadingHistory.value = true;
    try {
        const response = await api.get<MergeHistoryResponse>('/api/v1/contacts/merge-history', {
            params: { pageNumber: currentPage.value, pageSize },
        });
        const rawEntries = response.data?.history || [];
        entries.value = rawEntries.map((entry) => ({
            ...entry,
            action: normalizeAction(entry.action),
        }));
        totalItems.value = Number(response.data?.totalItems || entries.value.length || 0);
        await preloadHistoryDetails();
    } catch (error) {
        toast.fire({ icon: 'error', title: getErrorMessage(error, 'Could not load merge audit history.') });
    } finally {
        loadingHistory.value = false;
    }
}

async function loadHistoryDetail(mergeGroupId: string, silent = false) {
    if (historyDetails.value[mergeGroupId] || isDetailLoading(mergeGroupId)) return;
    detailLoadingIds.value = [...detailLoadingIds.value, mergeGroupId];
    try {
        const response = await api.get<MergeHistoryDetailApiResponse>(`/api/v1/contacts/merge-history/${mergeGroupId}`);
        const data = response.data || {};
        const snapshotData = (data.snapshotData || {}) as Record<string, unknown>;
        const snapshotContact = (snapshotData.contact as SnapshotRecord | undefined) || null;
        const snapshotClient = (snapshotData.client as SnapshotRecord | undefined) || null;
        const previousFromSnapshotData =
            (snapshotData.previousContactSnapshot as SnapshotRecord | undefined) ||
            (snapshotData.previousContactState as SnapshotRecord | undefined) ||
            (snapshotData.previousContact as SnapshotRecord | undefined) ||
            snapshotContact ||
            null;
        const previousSnapshot =
            data.previousContactSnapshot ||
            (previousFromSnapshotData
                ? {
                      ...previousFromSnapshotData,
                      clientName:
                          displaySnapshotValue(previousFromSnapshotData, 'clientName') !== '—'
                              ? previousFromSnapshotData.clientName
                              : displaySnapshotValue(previousFromSnapshotData, 'companyName') !== '—'
                                ? previousFromSnapshotData.companyName
                                : snapshotClient?.clientName ?? snapshotClient?.companyName ?? null,
                      client: (previousFromSnapshotData.client as SnapshotRecord | undefined) || snapshotClient || undefined,
                  }
                : null);
        const mappedDeletedLeads = Array.isArray(data.deletedLeads)
            ? data.deletedLeads
            : Array.isArray(data.mergedLeads)
              ? data.mergedLeads
              : [];
        const titleSourceRecords = collectTitleSourceRecords(data, snapshotData);
        const processedLeadNames = extractProcessedLeadNames(snapshotData);
        historyDetails.value = {
            ...historyDetails.value,
            [mergeGroupId]: {
                mergeGroupId: data.mergeGroupId || mergeGroupId,
                survivingContactId: data.survivingContactId ?? null,
                previousContactSnapshot: previousSnapshot,
                deletedLeads: mappedDeletedLeads,
                titleSourceRecords,
                processedLeadNames,
            },
        };
    } catch (error) {
        if (!silent) {
            toast.fire({ icon: 'error', title: getErrorMessage(error, 'Could not load merge snapshot details.') });
        }
    } finally {
        detailLoadingIds.value = detailLoadingIds.value.filter((id) => id !== mergeGroupId);
    }
}

async function preloadHistoryDetails() {
    await Promise.allSettled(entries.value.map((entry) => loadHistoryDetail(entry.mergeGroupId, true)));
}

async function openDetailModal(entry: MergeHistoryEntry) {
    detailModalEntry.value = entry;
    await loadHistoryDetail(entry.mergeGroupId);
}

function openDetailPage(entry: MergeHistoryEntry) {
    router.push({
        path: `/apps/crm/merge-audit-history/${entry.mergeGroupId}`,
        query: {
            action: entry.action || '',
            createdAt: entry.createdAt || '',
            resolvedBy: entry.resolvedByName || '',
        },
    });
}

function closeDetailModal() {
    detailModalEntry.value = null;
}

async function changePage(page: number) {
    currentPage.value = Math.max(0, Math.min(page, totalPages.value - 1));
    closeDetailModal();
    await loadHistory();
}

async function undoMerge(entry: MergeHistoryEntry) {
    const copy = undoDialogCopy(entry.action);
    const result = await Swal.fire({
        title: copy.title,
        text: copy.text,
        showCancelButton: true,
        confirmButtonText: copy.confirmButtonText,
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        width: 420,
    });
    if (!result.isConfirmed) return;

    undoingId.value = entry.mergeGroupId;
    try {
        await postUndoMerge(entry.mergeGroupId);
        toast.fire({ icon: 'success', title: copy.successTitle });
        closeDetailModal();
        historyDetails.value = {};
        await loadHistory();
    } catch (error) {
        if (isUndoDependencyError(error)) {
            closeDetailModal();
            await openDependencyModal(entry);
            return;
        }

        void Swal.fire({
            icon: 'error',
            title: copy.errorTitle,
            text: getErrorMessage(error, copy.errorFallback),
            confirmButtonColor: '#3085d6',
            width: 460,
        });
    } finally {
        undoingId.value = null;
    }
}

function isUndoDependencyError(error: unknown): boolean {
    const status = (error as { response?: { status?: number } })?.response?.status;
    return status === 400;
}

async function postUndoMerge(mergeGroupId: string, payload: Record<string, string> = {}) {
    try {
        return await api.post(`/api/v1/contacts/undo-merge/${mergeGroupId}`, payload);
    } catch (error) {
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 404) {
            return api.post(`/api/v1/contacts/merge-history/${mergeGroupId}/undo`, payload);
        }
        throw error;
    }
}

async function openDependencyModal(entry: MergeHistoryEntry) {
    dependencyEntry.value = entry;
    dependencyModalOpen.value = true;
    await loadHistoryDetail(entry.mergeGroupId);
    initializeDependencySelections();
}

function initializeDependencySelections() {
    dependencySelectedName.value = dependencyNameOptions.value[0] || '';
    dependencySelectedEmails.value = dependencyEmailOptions.value.length ? [dependencyEmailOptions.value[0]] : [];
    dependencySelectedPhones.value = dependencyPhoneOptions.value.length ? [dependencyPhoneOptions.value[0]] : [];
    dependencySelectedCompanyName.value = dependencyCompanyOptions.value[0] || '';
    dependencySelectedJobTitle.value = dependencyJobTitleOptions.value[0] || '';
}

function closeDependencyModal(force = false) {
    if (dependencyResolving.value && !force) return;
    dependencyModalOpen.value = false;
    dependencyEntry.value = null;
    dependencySelectedName.value = '';
    dependencySelectedEmails.value = [];
    dependencySelectedPhones.value = [];
    dependencySelectedCompanyName.value = '';
    dependencySelectedJobTitle.value = '';
}

async function submitDependencyResolution() {
    if (!dependencyEntry.value) return;
    if (!dependencySelectedName.value) {
        toast.fire({ icon: 'warning', title: 'Select a preferred name first.' });
        return;
    }
    if (!dependencySelectedEmails.value.length && !dependencySelectedPhones.value.length) {
        toast.fire({ icon: 'warning', title: 'Select at least one email or phone.' });
        return;
    }

    const copy = undoDialogCopy(dependencyEntry.value.action);
    const result = await Swal.fire({
        title: isCreatedNewAction(dependencyEntry.value.action) ? 'Confirm contact restore' : 'Confirm merge undo',
        text: 'The lead will be restored, and the contact will keep the values you selected.',
        showCancelButton: true,
        confirmButtonText: 'Yes, continue',
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        width: 440,
    });
    if (!result.isConfirmed) return;

    const { firstName, lastName } = splitName(dependencySelectedName.value);
    dependencyResolving.value = true;
    try {
        await postUndoMerge(dependencyEntry.value.mergeGroupId, {
            finalFirstName: firstName,
            finalLastName: lastName,
            finalEmail: dependencySelectedEmails.value.join(', '),
            finalPhone: dependencySelectedPhones.value.join(', '),
            finalClientName: dependencySelectedCompanyName.value,
            finalJobTitle: dependencySelectedJobTitle.value || '',
        });

        toast.fire({ icon: 'success', title: copy.successTitle });
        closeDependencyModal(true);
        closeDetailModal();
        historyDetails.value = {};
        await loadHistory();
    } catch (error) {
        void Swal.fire({
            icon: 'error',
            title: copy.errorTitle,
            text: getErrorMessage(error, copy.errorFallback),
            confirmButtonColor: '#3085d6',
            width: 460,
        });
    } finally {
        dependencyResolving.value = false;
    }
}

onMounted(async () => {
    document.addEventListener('mousedown', handleActionFilterPickerOutsideClick);
    await loadHistory();
    const entryIdRaw = route.query.entry;
    const entryId = typeof entryIdRaw === 'string' ? entryIdRaw : '';
    const entry = entries.value.find((item) => item.mergeGroupId === entryId);
    if (entry) {
        await openDetailModal(entry);
    }
});

onBeforeUnmount(() => {
    document.removeEventListener('mousedown', handleActionFilterPickerOutsideClick);
});
</script>

<style scoped>
.crm-polish-page {
    @apply space-y-5;
}

.crm-page-header {
    @apply rounded-2xl border border-[#e0e6ed] bg-gradient-to-br from-white via-white to-primary/5 p-5 shadow-sm dark:border-[#1b2e4b] dark:from-[#0e1726] dark:via-[#0e1726] dark:to-primary/10;
}

.crm-toolbar {
    @apply rounded-2xl border border-[#e0e6ed] bg-white/70 p-3 shadow-sm dark:border-[#1b2e4b] dark:bg-[#0b1220]/50;
}

.crm-panel {
    @apply rounded-2xl shadow-sm transition-shadow duration-200;
}

.crm-panel:hover {
    @apply shadow-md;
}

.crm-panel-header {
    @apply -mx-5 -mt-5 px-5 pt-5 pb-4 bg-white-light/30 dark:bg-dark/30;
}

.crm-panel-history-list {
    @apply relative overflow-hidden;
}

.crm-panel-history-list::before {
    content: '';
    @apply absolute inset-0 pointer-events-none;
    background: linear-gradient(140deg, rgba(67, 97, 238, 0.03), rgba(67, 97, 238, 0.008) 40%, rgba(67, 97, 238, 0));
}

.crm-table-row {
    @apply transition-colors hover:bg-primary/5 dark:hover:bg-primary/10;
}

.crm-history-row-merged {
    background: linear-gradient(90deg, rgba(67, 97, 238, 0.03), rgba(67, 97, 238, 0));
    box-shadow: inset 3px 0 0 rgba(67, 97, 238, 0.35);
}

.crm-history-row-created {
    background: linear-gradient(90deg, rgba(16, 185, 129, 0.032), rgba(16, 185, 129, 0));
    box-shadow: inset 3px 0 0 rgba(16, 185, 129, 0.35);
}

.crm-history-row-default {
    background: linear-gradient(90deg, rgba(148, 163, 184, 0.03), rgba(148, 163, 184, 0));
    box-shadow: inset 3px 0 0 rgba(148, 163, 184, 0.3);
}

.crm-expanded-row {
    @apply border-y border-primary/10;
}

.crm-snapshot-card,
.crm-option-card {
    @apply bg-white/70 shadow-sm transition-all duration-200 dark:bg-[#0b1220]/40;
}

.crm-snapshot-card:hover,
.crm-option-card:hover {
    @apply border-primary/40 bg-primary/5 shadow-md dark:border-primary/50 dark:bg-primary/10;
}

.crm-preview-card {
    @apply border-primary/20 bg-primary/5 dark:border-primary/30 dark:bg-primary/10;
}

.dark .crm-toolbar {
    @apply bg-[#0b1220]/60;
}

.dark .crm-panel-history-list::before {
    background: linear-gradient(140deg, rgba(67, 97, 238, 0.08), rgba(67, 97, 238, 0.02) 45%, rgba(67, 97, 238, 0));
}

.dark .crm-history-row-merged {
    background: linear-gradient(90deg, rgba(67, 97, 238, 0.08), rgba(67, 97, 238, 0));
    box-shadow: inset 3px 0 0 rgba(99, 120, 255, 0.5);
}

.dark .crm-history-row-created {
    background: linear-gradient(90deg, rgba(16, 185, 129, 0.075), rgba(16, 185, 129, 0));
    box-shadow: inset 3px 0 0 rgba(52, 211, 153, 0.48);
}

.dark .crm-history-row-default {
    background: linear-gradient(90deg, rgba(148, 163, 184, 0.07), rgba(148, 163, 184, 0));
    box-shadow: inset 3px 0 0 rgba(148, 163, 184, 0.45);
}

.crm-empty-state {
    @apply rounded-xl bg-white-light/40 p-5 text-center dark:bg-dark/30;
}

.crm-modal-panel {
    @apply overflow-hidden;
}

.crm-polish-page :deep(.form-input),
.crm-polish-page :deep(.form-select) {
    @apply rounded-xl border-[#d6dce8] bg-white/80 shadow-sm focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-[#243957] dark:bg-[#0b1220]/70;
}

.crm-polish-page :deep(table) {
    @apply overflow-hidden rounded-xl;
}

.crm-polish-page :deep(thead tr) {
    @apply bg-white-light/60 dark:bg-dark/50;
}

.badge {
    @apply px-2 py-1 text-xs rounded-full;
}

.compact-picker {
    position: relative;
}

.action-filter-picker {
    min-width: 12.5rem;
}

.compact-picker-button {
    display: flex;
    align-items: center;
    padding-inline-end: 2.25rem;
}

.compact-picker-menu {
    position: absolute;
    z-index: 80;
    inset-inline: 0;
    top: calc(100% + 0.35rem);
    max-height: 16rem;
    overflow-y: auto;
    border: 1px solid #d6dce8;
    border-radius: 0.75rem;
    background: rgba(255, 255, 255, 0.95);
    box-shadow: 0 10px 25px rgba(31, 45, 61, 0.12);
    padding: 0.35rem;
}

.dark .compact-picker-menu {
    border-color: #243957;
    background: rgba(11, 18, 32, 0.95);
}

.compact-picker-option {
    display: flex;
    width: 100%;
    border-radius: 0.5rem;
    padding: 0.5rem 0.65rem;
    text-align: left;
    font-size: 0.875rem;
}

.compact-picker-option:hover,
.compact-picker-option.is-selected {
    background: rgba(67, 97, 238, 0.1);
    color: #4361ee;
}
</style>
