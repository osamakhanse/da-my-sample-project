<template>
    <div class="crm-polish-page">
        <div class="crm-page-header flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
                <h2 class="text-2xl font-bold">Lead Details</h2>
                <p class="text-white-dark mt-1 max-w-3xl">
                    Full profile for lead #{{ leadIdLabel }}.
                </p>
            </div>
            <div class="flex items-center gap-2">
                <template v-if="lead">
                    <template v-if="isEditing">
                        <button type="button" class="btn btn-outline-danger" :disabled="savingContact" @click="cancelEdit">Cancel</button>
                        <button type="button" class="btn btn-primary" :disabled="savingContact" @click="saveContactDetails">
                            {{ savingContact ? 'Saving...' : 'Save Changes' }}
                        </button>
                    </template>
                    <button v-else type="button" class="btn btn-primary" @click="startEdit">
                        Edit Lead
                    </button>
                </template>
                <router-link :to="backNavigationRoute" class="btn btn-outline-primary">{{ backNavigationLabel }}</router-link>
                <router-link v-if="canOpenDuplicateResolution" :to="duplicateResolutionRoute" class="btn btn-outline-primary">Duplicate Resolution</router-link>
            </div>
        </div>

        <div v-if="loading" class="crm-panel panel border-[#e0e6ed] dark:border-[#1b2e4b] text-white-dark">
            Loading lead details...
        </div>

        <div v-else-if="errorMessage" class="crm-panel panel border-[#e0e6ed] dark:border-[#1b2e4b]">
            <div class="rounded-xl border border-danger/25 bg-danger/5 text-danger px-4 py-3">
                {{ errorMessage }}
            </div>
        </div>

        <template v-else-if="lead">
            <div class="lead-hero panel border-[#e0e6ed] dark:border-[#1b2e4b]">
                <div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div>
                        <div class="text-sm text-white-dark">Lead #{{ lead.id }}</div>
                        <div class="text-sm text-white-dark mt-1">Date &amp; Time: {{ leadDateTimeLabel(lead) }}</div>
                        <h3 class="text-2xl font-bold mt-1 mb-2">{{ display(lead.name) }}</h3>
                        <div class="flex flex-wrap gap-2 items-center">
                            <span class="badge crm-status-badge" :class="statusBadgeClass(lead.status)">{{ statusLabel(lead.status, lead.mergedIntoLeadId) }}</span>
                            <span class="badge lead-priority-pill" :class="priorityBadgeClass(lead.priorityLevel)">
                                {{ priorityLabel(lead.priorityLevel) }} priority
                            </span>
                            <span class="lead-chip">{{ formatSource(lead.source) }}</span>
                            <span class="lead-chip">Client #{{ lead.clientId ?? '—' }}</span>
                            <span class="lead-chip">Contact #{{ lead.contactId ?? '—' }}</span>
                        </div>
                        <div class="mt-4 max-w-xs">
                            <label class="text-xs text-white-dark uppercase tracking-wide font-semibold mb-1 block">Priority</label>
                            <select
                                class="form-select w-full"
                                :value="normalizeLeadPriority(lead.priorityLevel)"
                                :disabled="updatingPriority"
                                @change="handleLeadPrioritySelect($event)"
                            >
                                <option value="HIGH">High</option>
                                <option value="NORMAL">Normal</option>
                                <option value="LOW">Low</option>
                            </select>
                        </div>
                    </div>
                    <div class="lead-client-highlight">
                        <div class="text-xs text-white-dark uppercase tracking-wide">Client</div>
                        <div class="text-lg font-semibold mt-1">{{ display(lead.clientName) }}</div>
                    </div>
                </div>
            </div>

            <div class="grid grid-cols-1 xl:grid-cols-3 gap-5">
                <section class="lead-detail-card xl:col-span-2">
                    <div class="lead-section-title">Contact Details</div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                        <div>
                            <div class="lead-detail-label">Name</div>
                            <input v-if="isEditing" type="text" class="form-input form-input-sm" v-model="editDraft.name" />
                            <div v-else class="lead-detail-value">{{ display(lead.name) }}</div>
                        </div>
                        <div>
                            <div class="lead-detail-label">Email</div>
                            <input v-if="isEditing" type="email" class="form-input form-input-sm" v-model="editDraft.email" />
                            <a v-else-if="lead.email" :href="'mailto:' + lead.email" class="lead-detail-value text-primary hover:underline">{{ lead.email }}</a>
                            <div v-else class="lead-detail-value">—</div>
                        </div>
                        <div>
                            <div class="lead-detail-label">Phone</div>
                            <input v-if="isEditing" type="text" class="form-input form-input-sm" v-model="editDraft.phone" />
                            <a v-else-if="lead.phone" :href="'tel:' + lead.phone" class="lead-detail-value text-primary hover:underline">{{ lead.phone }}</a>
                            <div v-else class="lead-detail-value">—</div>
                        </div>
                        <div>
                            <div class="lead-detail-label">{{ locationLabel }}</div>
                            <input v-if="isEditing" type="text" class="form-input form-input-sm" v-model="editDraft.location" />
                            <div v-else class="lead-detail-value">{{ display(lead.location) }}</div>
                        </div>
                        <div>
                            <div class="lead-detail-label">{{ referralLabel }}</div>
                            <input v-if="isEditing" type="text" class="form-input form-input-sm" v-model="editDraft.referralSource" />
                            <div v-else class="lead-detail-value">{{ display(lead.referralSource) }}</div>
                        </div>
                        <div>
                            <div class="lead-detail-label">{{ subjectLabel }}</div>
                            <input v-if="isEditing" type="text" class="form-input form-input-sm" v-model="editDraft.subject" />
                            <div v-else class="lead-detail-value">{{ leadSubjectLine }}</div>
                        </div>
                    </div>
                </section>

                <section class="lead-detail-card">
                    <div class="lead-section-title">Client Mapping</div>
                    <div class="space-y-3 mt-3 text-sm">
                        <div>
                            <div class="lead-detail-label">Client Name</div>
                            <input v-if="isEditing" type="text" class="form-input form-input-sm" v-model="editDraft.clientName" />
                            <div v-else class="lead-detail-value">{{ display(lead.clientName) }}</div>
                        </div>
                        <div><span class="text-white-dark">Client ID:</span> {{ lead.clientId ?? '—' }}</div>
                        <div><span class="text-white-dark">Contact ID:</span> {{ lead.contactId ?? '—' }}</div>
                        <div>
                            <span class="text-white-dark">Bid:</span>
                            <button
                                v-if="lead.bidId"
                                type="button"
                                class="text-primary hover:underline ml-1"
                                @click="openLeadBidDetailsPage"
                            >
                                {{ lead.bidName || `Bid #${lead.bidId}` }}
                            </button>
                            <span v-else> — </span>
                        </div>
                    </div>
                </section>
            </div>

            <div class="grid grid-cols-1 xl:grid-cols-2 gap-5">
                <section class="lead-detail-card">
                    <div class="lead-section-title">Project & Qualification</div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                        <div>
                            <div class="lead-detail-label">{{ budgetLabel }}</div>
                            <input v-if="isEditing" type="text" class="form-input form-input-sm" v-model="editDraft.projectBudget" />
                            <div v-else class="lead-detail-value">{{ display(lead.projectBudget) }}</div>
                        </div>
                        <div>
                            <div class="lead-detail-label">{{ startDateLabel }}</div>
                            <input v-if="isEditing" type="text" class="form-input form-input-sm" v-model="editDraft.projectStartDate" />
                            <div v-else class="lead-detail-value">{{ display(lead.projectStartDate) }}</div>
                        </div>
                        <div>
                            <div class="lead-detail-label">{{ contractorLabel }}</div>
                            <select v-if="isEditing" class="form-select form-select-sm" v-model="editDraft.hasContractor">
                                <option :value="null">—</option>
                                <option :value="true">Yes</option>
                                <option :value="false">No</option>
                            </select>
                            <div v-else class="lead-detail-value">{{ booleanText(lead.hasContractor) }}</div>
                        </div>
                        <div>
                            <div class="lead-detail-label">Merged Into Lead</div>
                            <div class="lead-detail-value">{{ lead.mergedIntoLeadId ? `#${lead.mergedIntoLeadId}` : '—' }}</div>
                        </div>
                    </div>
                </section>

                <section class="lead-detail-card">
                    <div class="lead-section-title">{{ noteSectionTitle }}</div>
                    <div class="mt-3">
                        <div class="lead-detail-label">{{ projectNoteLabel }}</div>
                        <textarea v-if="isEditing" class="form-textarea mt-1" rows="5" v-model="editDraft.note"></textarea>
                        <div v-else class="lead-detail-value whitespace-pre-wrap break-words overflow-x-auto mt-1">{{ leadNoteBody }}</div>
                    </div>
                </section>
            </div>
        </template>
    </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import api from '@/services/request-interceptor';
import { useMeta } from '@/composables/use-meta';
import type { PriorityLevel } from '@/types/bid';
import type { LeadResponse } from '@/types/lead';
import { mapApiLead, normalizeLeadPriority, unwrapLeadRecord } from '@/utils/lead-api';
import { isWebsiteSource, parseEmailNote } from '@/utils/lead-note';
import { formatUtcIsoForLocalDisplay } from '@/utils/utc-datetime';

useMeta({ title: 'CRM · Lead Details' });

const route = useRoute();
const router = useRouter();
const lead = ref<LeadResponse | null>(null);
const loading = ref(false);
const errorMessage = ref('');
const updatingPriority = ref(false);
const savingContact = ref(false);
const isEditing = ref(false);

function startEdit() {
    isEditing.value = true;
    if (lead.value) syncDraftFromLead(lead.value);
}

function cancelEdit() {
    isEditing.value = false;
    if (lead.value) syncDraftFromLead(lead.value);
}

const editDraft = reactive({
    name: '' as string,
    email: '' as string,
    phone: '' as string,
    location: '' as string,
    referralSource: '' as string,
    subject: '' as string,
    clientName: '' as string,
    projectBudget: '' as string,
    projectStartDate: '' as string,
    hasContractor: null as boolean | null,
    note: '' as string,
});

function syncDraftFromLead(l: LeadResponse) {
    editDraft.name = l.name ?? '';
    editDraft.email = l.email ?? '';
    editDraft.phone = l.phone ?? '';
    editDraft.location = l.location ?? '';
    editDraft.referralSource = l.referralSource ?? '';
    editDraft.subject = l.subject ?? '';
    editDraft.clientName = l.clientName ?? '';
    editDraft.projectBudget = l.projectBudget ?? '';
    editDraft.projectStartDate = l.projectStartDate ?? '';
    editDraft.hasContractor = l.hasContractor ?? null;
    editDraft.note = l.note ?? '';
}

async function saveContactDetails() {
    if (!lead.value) return;
    savingContact.value = true;
    try {
        const payload: Record<string, unknown> = {};
        if (editDraft.name !== (lead.value.name ?? '')) payload.name = editDraft.name;
        if (editDraft.email !== (lead.value.email ?? '')) payload.email = editDraft.email;
        if (editDraft.phone !== (lead.value.phone ?? '')) payload.phone = editDraft.phone;
        if (editDraft.location !== (lead.value.location ?? '')) payload.location = editDraft.location;
        if (editDraft.referralSource !== (lead.value.referralSource ?? '')) payload.referralSource = editDraft.referralSource;
        if (editDraft.subject !== (lead.value.subject ?? '')) payload.subject = editDraft.subject;
        if (editDraft.clientName !== (lead.value.clientName ?? '')) payload.clientName = editDraft.clientName;
        if (editDraft.projectBudget !== (lead.value.projectBudget ?? '')) payload.projectBudget = editDraft.projectBudget;
        if (editDraft.projectStartDate !== (lead.value.projectStartDate ?? '')) payload.projectStartDate = editDraft.projectStartDate;
        if (editDraft.hasContractor !== lead.value.hasContractor) payload.hasContractor = editDraft.hasContractor;
        if (editDraft.note !== (lead.value.note ?? '')) payload.note = editDraft.note;

        if (!Object.keys(payload).length) {
            toast.fire({ icon: 'info', title: 'No changes to save.' });
            return;
        }

        await api.put(`/api/v1/leads/${lead.value.id}`, payload);

        lead.value = {
            ...lead.value,
            name: editDraft.name || lead.value.name,
            email: editDraft.email || lead.value.email,
            phone: editDraft.phone || lead.value.phone,
            location: editDraft.location || lead.value.location,
            referralSource: editDraft.referralSource || lead.value.referralSource,
            subject: editDraft.subject || lead.value.subject,
            clientName: editDraft.clientName || lead.value.clientName,
            projectBudget: editDraft.projectBudget || lead.value.projectBudget,
            projectStartDate: editDraft.projectStartDate || lead.value.projectStartDate,
            hasContractor: editDraft.hasContractor,
            note: editDraft.note || lead.value.note,
        };

        isEditing.value = false;
        toast.fire({ icon: 'success', title: 'Lead updated successfully.' });
    } catch (error: unknown) {
        console.error('Error updating lead:', error);
        toast.fire({ icon: 'error', title: 'Could not update lead.' });
    } finally {
        savingContact.value = false;
    }
}

const toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3500,
    customClass: { container: 'toast' },
});

const leadIdLabel = computed(() => route.params.id || '—');
const isWebsiteLead = computed(() => isWebsiteSource(lead.value?.source));

const fromBidId = computed<number | null>(() => {
    const raw = route.query.fromBidId;
    const value = Array.isArray(raw) ? raw[0] : raw;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
});
const backNavigationRoute = computed(() => {
    if (fromBidId.value) return `/apps/crm/bids/${fromBidId.value}`;
    return '/apps/crm/leads';
});
const backNavigationLabel = computed(() => (fromBidId.value ? 'Back to Bid' : 'Back to Leads'));
const canOpenDuplicateResolution = computed(() => String(lead.value?.status || '').trim().toUpperCase() === 'PENDING_REVIEW');
const duplicateResolutionRoute = computed(() => ({
    path: '/apps/crm/duplicate-resolution',
    query: lead.value ? { leadId: String(lead.value.id) } : undefined,
}));

const locationLabel = computed(() =>
    isWebsiteLead.value ? 'Where is your home located?' : 'Location',
);
const referralLabel = computed(() =>
    isWebsiteLead.value ? 'How did you hear about us?' : 'Referral Source',
);
const subjectLabel = computed(() => (isWebsiteLead.value ? 'Email Subject' : 'Subject'));
const budgetLabel = computed(() =>
    isWebsiteLead.value ? 'Do you have a budget in mind for the project?' : 'Project Budget',
);
const startDateLabel = computed(() =>
    isWebsiteLead.value ? 'When are you hoping to begin the project?' : 'Project Start Date',
);
const contractorLabel = computed(() =>
    isWebsiteLead.value ? 'Do you have a contractor secured?' : 'Has Contractor',
);
const noteSectionTitle = computed(() => (isWebsiteLead.value ? 'Project Message' : 'Notes'));
const projectNoteLabel = computed(() =>
    isWebsiteLead.value ? 'Tell us a little bit about your project.' : 'Body',
);

const leadSubjectLine = computed(() => {
    const subject = lead.value?.subject;
    if (typeof subject === 'string' && subject.trim()) return subject.trim();
    if (lead.value?.note?.trim()) {
        const parsed = parseEmailNote(lead.value.note);
        if (parsed.subject && parsed.subject !== '(No subject)') return parsed.subject;
    }
    return '(No subject)';
});

const leadNoteBody = computed(() => {
    const note = lead.value?.note?.trim();
    if (!note) return '—';
    if (lead.value?.subject?.trim()) return note;
    const firstLine = note.split(/\r?\n/)[0] ?? '';
    if (/^subject:\s*/i.test(firstLine)) {
        const body = parseEmailNote(note).body;
        return body || '—';
    }
    return note;
});

function display(v: string | null | undefined): string {
    return v && String(v).trim() ? String(v) : '—';
}

async function openLeadBidDetailsPage() {
    if (!lead.value?.bidId || !Number.isFinite(lead.value.bidId) || lead.value.bidId <= 0) return;
    await router.push({ path: `/apps/crm/bids/${lead.value.bidId}`, query: { fromLeads: '1' } });
}

function leadDateTimeLabel(lead: LeadResponse): string {
    const timestamp = lead.updatedAt || lead.createdAt;
    return timestamp ? formatUtcIsoForLocalDisplay(timestamp) : '—';
}

function booleanText(value: boolean | null | undefined): string {
    return typeof value === 'boolean' ? (value ? 'Yes' : 'No') : '—';
}

function formatSource(value: string | null | undefined): string {
    const raw = String(value || '').trim();
    if (!raw) return 'Unknown source';
    return raw
        .toLowerCase()
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function statusLabel(status?: string | null, mergedIntoLeadId?: number | null): string {
    const normalized = String(status || '').trim().toUpperCase();
    if (!normalized) return '—';
    if (normalized === 'MERGED') return mergedIntoLeadId ? `Merged into #${mergedIntoLeadId}` : 'Merged';
    return normalized.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function priorityLabel(priority: PriorityLevel): string {
    const normalized = normalizeLeadPriority(priority);
    if (normalized === 'HIGH') return 'High';
    if (normalized === 'LOW') return 'Low';
    return 'Normal';
}

function priorityBadgeClass(priority: PriorityLevel): string {
    const normalized = normalizeLeadPriority(priority);
    if (normalized === 'HIGH') return 'badge-outline-danger';
    if (normalized === 'LOW') return 'badge-outline-warning';
    return 'badge-outline-primary';
}

function handleLeadPrioritySelect(event: Event) {
    const select = event.target as HTMLSelectElement;
    void requestLeadPriorityChange(normalizeLeadPriority(select.value));
}

async function requestLeadPriorityChange(value: PriorityLevel) {
    if (!lead.value) return;
    const target = normalizeLeadPriority(value);
    const current = normalizeLeadPriority(lead.value.priorityLevel);
    if (target === current) return;

    const confirmation = await Swal.fire({
        title: 'Are you sure?',
        text: `Lead priority will be changed to ${priorityLabel(target)}.`,
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, change it!',
    });
    if (!confirmation.isConfirmed) return;

    updatingPriority.value = true;
    try {
        await api.put(`/api/v1/leads/${lead.value.id}/priority`, { priorityLevel: target });
        lead.value = { ...lead.value, priorityLevel: target };
        toast.fire({ icon: 'success', title: 'Lead priority updated successfully.' });
    } catch (error: unknown) {
        console.error('Error updating lead priority:', error);
        const err = error as { response?: { data?: { description?: string; message?: string } } };
        const message = err.response?.data?.description || err.response?.data?.message || 'Could not update lead priority.';
        toast.fire({ icon: 'error', title: message });
    } finally {
        updatingPriority.value = false;
    }
}

function statusBadgeClass(status?: string | null): string {
    const normalized = String(status || '').trim().toUpperCase();
    if (normalized === 'NEW') return 'badge-outline-primary';
    if (normalized === 'PENDING_REVIEW') return 'badge-outline-warning';
    if (normalized === 'BID_CREATED') return 'badge-outline-success';
    if (normalized === 'CONVERTED') return 'badge-outline-secondary';
    if (normalized === 'MERGED') return 'badge-outline-info';
    if (normalized.includes('QUALIFIED') || normalized.includes('WON')) return 'badge-outline-success';
    if (normalized.includes('LOST') || normalized.includes('CLOSED') || normalized.includes('DISQUALIFIED')) return 'badge-outline-danger';
    return 'badge-outline-info';
}

async function loadLead() {
    const rawId = String(route.params.id || '').trim();
    if (!rawId) {
        errorMessage.value = 'Lead ID is missing in URL.';
        return;
    }

    loading.value = true;
    errorMessage.value = '';
    try {
        const { data } = await api.get<unknown>(`/api/v1/leads/${rawId}`);
        const record = unwrapLeadRecord(data);
        if (!record) {
            errorMessage.value = 'Lead details are unavailable.';
            return;
        }
        const mapped = mapApiLead(record);
        lead.value = mapped;
        syncDraftFromLead(mapped);
        if (!mapped.isOpened) {
            await api.put(`/api/v1/leads/${mapped.id}/open`);
            lead.value = { ...mapped, isOpened: true };
        }
    } catch (error) {
        console.error('Error loading lead details:', error);
        errorMessage.value = 'Could not load lead details right now.';
    } finally {
        loading.value = false;
    }
}

onMounted(async () => {
    await loadLead();
});
</script>

<style scoped>
.crm-polish-page {
    @apply space-y-5;
}

.crm-page-header {
    @apply rounded-2xl border border-[#e0e6ed] bg-gradient-to-br from-white via-white to-primary/5 p-5 shadow-sm dark:border-[#1b2e4b] dark:from-[#0e1726] dark:via-[#0e1726] dark:to-primary/10;
}

.crm-panel {
    @apply rounded-2xl shadow-sm transition-shadow duration-200;
}

.lead-hero {
    @apply rounded-2xl border bg-white/85 dark:bg-[#0b1220]/70 px-5 py-5 shadow-sm;
}

.lead-client-highlight {
    @apply rounded-xl border border-primary/25 bg-primary/5 dark:border-primary/35 dark:bg-primary/10 px-4 py-3 min-w-[220px];
}

.lead-chip {
    @apply inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[#ecf2ff] text-primary dark:bg-primary/20 dark:text-primary-light;
}

.lead-detail-card {
    @apply rounded-xl border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white/80 dark:bg-[#0b1220]/55 px-4 py-4;
}

.lead-section-title {
    @apply text-sm font-semibold text-dark dark:text-white-light;
}

.lead-detail-label {
    @apply text-[11px] uppercase tracking-wide text-white-dark font-semibold mb-1;
}

.lead-detail-value {
    @apply text-sm text-dark dark:text-white-light break-words;
}

.badge {
    @apply px-2 py-1 text-xs rounded-full;
}

.lead-priority-pill {
    @apply font-semibold;
}
</style>
