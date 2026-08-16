<template>
    <div class="crm-polish-page">
        <div class="crm-page-header flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
                <h2 class="text-2xl font-bold">Duplicate Resolution</h2>
                <p class="text-white-dark mt-1 max-w-3xl">
                    Review suspected duplicate leads and decide how each case should be resolved.
                </p>
            </div>
            <div class="flex items-end">
                <router-link to="/apps/crm/leads" class="btn btn-outline-primary">Back to Leads</router-link>
            </div>
        </div>

        <div class="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <div class="xl:col-span-4">
                <div class="crm-panel crm-panel-queue panel px-0 border-[#e0e6ed] dark:border-[#1b2e4b]">
                    <div class="crm-panel-header crm-review-queue-header px-5 py-4 border-b border-[#e0e6ed] dark:border-[#1b2e4b] flex items-center justify-between gap-3">
                        <div>
                            <h5 class="font-semibold text-lg m-0">Review queue</h5>
                            <p class="text-xs text-white-dark mt-0.5 mb-0">Match-type colors indicate duplicate confidence</p>
                        </div>
                        <router-link to="/apps/crm/merge-audit-history?source=duplicate" class="btn btn-outline-primary btn-sm">View Merge History</router-link>
                    </div>
                    <div class="px-5 py-3 border-b border-[#e0e6ed] dark:border-[#1b2e4b] space-y-3">
                        <input v-model="queueSearch" type="text" class="form-input" placeholder="Search queue by name, client, email, phone..." />
                        <button type="button" class="btn btn-outline-primary btn-sm w-full" :disabled="loadingCases" @click="loadDuplicateCases">
                            {{ loadingCases ? 'Refreshing...' : 'Refresh queue' }}
                        </button>
                    </div>
                    <div v-if="loadingCases && !cases.length" class="crm-empty-state p-5 text-white-dark">Loading duplicate cases...</div>
                    <div v-else-if="!groupedCases.length" class="crm-empty-state p-5 text-white-dark">No duplicate cases in queue.</div>
                    <div v-else-if="!filteredGroups.length" class="crm-empty-state p-5 text-white-dark">No queue entries match your search.</div>
                    <div v-else class="divide-y divide-[#e0e6ed] dark:divide-[#1b2e4b] max-h-[72vh] overflow-y-auto">
                        <button
                            v-for="item in filteredGroups"
                            :key="item.groupId"
                            type="button"
                            class="crm-queue-item relative w-full text-left px-5 py-4 transition-all hover:bg-white-light/40 dark:hover:bg-dark/40 focus:outline-none focus:ring-2 focus:ring-primary/30"
                            :class="[
                                queueMatchToneClass(item.matchType),
                                activeGroupId === item.groupId ? 'crm-queue-item-active' : '',
                            ]"
                            @click="selectGroup(item.groupId)"
                        >
                            <span
                                v-if="activeGroupId === item.groupId"
                                class="absolute inset-y-0 left-0 w-1 bg-primary rounded-r"
                                aria-hidden="true"
                            ></span>
                            <div class="flex items-start justify-between gap-3">
                                <div class="flex items-start gap-3 min-w-0">
                                    <div class="crm-avatar w-9 h-9 shrink-0 rounded-full bg-primary/10 text-primary dark:bg-primary/20 flex items-center justify-center text-xs font-bold">
                                        {{ contactInitials(item.targetContact) }}
                                    </div>
                                    <div class="min-w-0">
                                        <div class="font-semibold truncate">{{ item.targetContact ? displayContactName(item.targetContact) : 'Unknown contact' }}</div>
                                        <div class="text-xs text-white-dark truncate">{{ item.targetContact?.client?.clientName || '—' }}</div>
                                    </div>
                                </div>
                                <span class="badge crm-match-badge shrink-0" :class="matchBadgeClass(item.matchType)">{{ formatMatchType(item.matchType) }}</span>
                            </div>
                            <div class="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-white-dark mt-3">
                                <div class="truncate">Contact #{{ item.targetContact?.id || '—' }}</div>
                                <div class="truncate text-right">{{ item.incomingLeads.length }} incoming</div>
                                <div class="truncate">Email: {{ item.targetContact?.email || '—' }}</div>
                                <div class="truncate text-right">Phone: {{ item.targetContact?.phone || '—' }}</div>
                            </div>
                            <div class="flex flex-wrap gap-2 mt-3">
                                <span class="badge badge-outline-info">Pending review</span>
                            </div>
                        </button>
                    </div>
                    <div v-if="totalDuplicates > queuePageSize" class="px-5 py-3 border-t border-[#e0e6ed] dark:border-[#1b2e4b] flex items-center justify-between gap-2">
                        <button type="button" class="btn btn-outline-primary btn-sm" :disabled="queuePage <= 0 || loadingCases" @click="changeQueuePage(queuePage - 1)">
                            Previous
                        </button>
                        <div class="text-xs text-white-dark">Page {{ queuePage + 1 }} of {{ queueTotalPages }}</div>
                        <button type="button" class="btn btn-outline-primary btn-sm" :disabled="queuePage >= queueTotalPages - 1 || loadingCases" @click="changeQueuePage(queuePage + 1)">
                            Next
                        </button>
                    </div>
                </div>
            </div>

            <div class="xl:col-span-8">
                <div v-if="loadingDetails" class="crm-panel crm-empty-state panel border-[#e0e6ed] dark:border-[#1b2e4b] text-white-dark">
                    Loading duplicate details...
                </div>
                <div v-else-if="!activeGroup" class="crm-panel crm-empty-state panel border-[#e0e6ed] dark:border-[#1b2e4b] text-white-dark">
                    Select a case from the queue.
                </div>

                <template v-else>
                    <div class="crm-panel crm-panel-focus panel border-[#e0e6ed] dark:border-[#1b2e4b] mb-6">
                        <div class="flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between mb-4">
                            <div>
                                <h5 class="font-semibold text-lg m-0">Contact #{{ activeMatchedContact?.id || '—' }}</h5>
                                <p class="text-white-dark text-sm mt-1 mb-0">
                                    Existing contact vs incoming lead records. Choose the final values before resolving.
                                </p>
                            </div>
                            <div class="flex flex-wrap gap-2">
                                <span class="badge" :class="matchBadgeClass(activeGroup.matchType)">
                                    {{ formatMatchType(activeGroup.matchType) }}
                                </span>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            <div class="crm-info-card crm-info-card-contact rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] p-4">
                                <div class="flex items-start justify-between gap-3">
                                    <div>
                                        <div class="text-xs text-white-dark uppercase font-semibold">Existing contact</div>
                                        <div class="font-semibold mt-1">{{ activeMatchedContact ? displayContactName(activeMatchedContact) : '—' }}</div>
                                    </div>
                                    <button
                                        v-if="activeMatchedContact"
                                        type="button"
                                        class="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md border border-primary/40 text-primary bg-primary/5 hover:bg-primary/10 transition-colors"
                                        @click="openContactDetails(activeMatchedContact)"
                                    >
                                        View details
                                    </button>
                                </div>
                                <div class="text-sm text-white-dark mt-1">
                                    {{ activeMatchedContact?.client?.clientName || '—' }}
                                </div>
                                <div class="text-sm mt-2">
                                    <div>Email: {{ activeMatchedContact?.email || '—' }}</div>
                                    <div>Phone: {{ activeMatchedContact?.phone || '—' }}</div>
                                </div>
                            </div>
                            <div class="crm-info-card crm-info-card-incoming rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] p-4">
                                <div class="text-xs text-white-dark uppercase font-semibold">Incoming candidates</div>
                                <div class="space-y-2 mt-2">
                                <div
                                    v-for="candidate in activeCandidateCards"
                                    :key="candidate.key"
                                    class="crm-candidate-card text-sm rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] px-3 py-2"
                                    :class="candidate.isHistorical ? 'crm-candidate-card-historical' : 'crm-candidate-card-incoming'"
                                >
                                    <div class="flex items-start justify-between gap-2">
                                        <div>
                                            <div class="font-semibold">{{ candidate.label }}</div>
                                            <div class="text-white-dark">{{ displayLeadName(candidate.lead) }}</div>
                                        </div>
                                        <div class="flex flex-col items-end gap-1">
                                            <button
                                                type="button"
                                                class="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md border border-primary/40 text-primary bg-primary/5 hover:bg-primary/10 transition-colors"
                                                @click="openLeadDetails(candidate.lead)"
                                            >
                                                View details
                                            </button>
                                            <label v-if="!candidate.isHistorical" class="inline-flex items-center gap-2 text-xs whitespace-nowrap">
                                                <input
                                                    type="checkbox"
                                                    class="form-checkbox text-primary"
                                                    :checked="isIncomingLeadSelected(candidate.lead.id)"
                                                    @change="toggleIncomingLeadSelection(candidate.lead.id, ($event.target as HTMLInputElement).checked)"
                                                />
                                                Process this lead
                                            </label>
                                            <span v-else class="badge badge-outline-info">Historical snapshot</span>
                                        </div>
                                    </div>
                                    <div class="text-white-dark">{{ candidate.lead.clientName || '—' }}</div>
                                    <div>Email: {{ candidate.lead.email || '—' }}</div>
                                    <div>Phone: {{ candidate.lead.phone || '—' }}</div>
                                    <div>Job title: {{ candidate.lead.jobTitle || '—' }}</div>
                                    <div v-if="!candidate.isHistorical && !isIncomingLeadSelected(candidate.lead.id)" class="text-xs text-danger mt-1">
                                        Will remain in queue
                                    </div>
                                </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="crm-panel crm-panel-manual panel border-[#e0e6ed] dark:border-[#1b2e4b] mb-6">
                        <h5 class="font-semibold text-lg mb-4">Final profile values</h5>

                        <div class="space-y-5">
                            <div>
                                <div class="text-sm font-semibold mb-2">Client (applies to all contacts)</div>
                                <select v-model="selectedCompanyName" class="form-select">
                                    <option v-for="company in companyOptions" :key="company" :value="company">{{ company }}</option>
                                </select>
                            </div>

                            <div>
                                <div class="text-sm font-semibold mb-2">Contact combinations</div>
                                <p class="text-xs text-white-dark mb-3">
                                    Each row is a full profile from the existing contact or an incoming lead. The existing contact is always included. Select additional combinations to create new contacts under the same client.
                                </p>

                                <div class="space-y-2">
                                    <label
                                        v-for="combo in availableCombinations"
                                        :key="combo.key"
                                        class="crm-combination-card flex items-start gap-3 rounded-lg border border-[#e0e6ed] dark:border-[#1b2e4b] p-3 cursor-pointer hover:bg-white-light/30 dark:hover:bg-dark/30 transition-colors"
                                    >
                                        <input
                                            v-model="selectedCombinationKeys"
                                            type="checkbox"
                                            :value="combo.key"
                                            :disabled="combo.locked"
                                            class="form-checkbox text-primary mt-1 shrink-0"
                                        />
                                        <div class="min-w-0 flex-1">
                                            <div class="flex flex-wrap items-center gap-2">
                                                <span class="font-semibold text-sm">{{ combo.label }}</span>
                                                <span v-if="combo.locked" class="badge bg-primary text-xs">Always selected</span>
                                                <span v-else-if="selectedCombinationKeys.includes(combo.key)" class="badge bg-success text-xs">Creates new contact</span>
                                            </div>
                                            <div class="text-sm mt-1 font-medium">{{ combo.name || '—' }}</div>
                                            <div class="text-xs text-white-dark mt-1 break-all">
                                                Email: {{ combo.email || '—' }} · Phone: {{ combo.phone || '—' }}
                                            </div>
                                        </div>
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div class="crm-preview-card mt-6 p-4 rounded-md border border-dashed border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/30 dark:bg-dark/40 text-sm">
                            <div class="font-semibold mb-2">Preview of selected combinations</div>
                            <div class="space-y-1">
                                <div v-for="(combo, index) in selectedCombinations" :key="combo.key">
                                    <span class="font-semibold">{{ index === 0 ? 'Updates existing contact' : 'New contact' }}:</span>
                                    {{ combo.name || '—' }} · {{ combo.email || '—' }} · {{ combo.phone || '—' }}
                                </div>
                                <div v-if="!selectedCombinations.length" class="text-white-dark">No combinations selected.</div>
                                <div>Client: {{ selectedCompanyName || '—' }}</div>
                            </div>
                        </div>

                        <div class="flex flex-wrap gap-2 mt-6">
                            <button type="button" class="btn btn-primary" :disabled="resolvingCase || !activeMatchedContact" @click="resolveCase('MERGE_INTO_EXISTING')">
                                {{ resolvingCase ? 'Submitting...' : 'Merge selected data' }}
                            </button>
                            <button type="button" class="btn btn-outline-danger" :disabled="resolvingCase || !activeMatchedContact" @click="resolveCase('CREATE_AS_NEW')">
                                Create as new contact
                            </button>
                        </div>
                    </div>
                </template>
            </div>
        </div>

        <div ref="leadHistorySectionRef" class="crm-panel crm-panel-history panel border-[#e0e6ed] dark:border-[#1b2e4b] mt-6">
            <h5 class="font-semibold text-lg mb-4">Lead History</h5>
            <div v-if="loadingAuditHistory && !auditHistory.length" class="crm-empty-state text-white-dark">Loading merge actions...</div>
            <div v-else-if="!auditHistory.length" class="crm-empty-state text-white-dark">No merge actions yet.</div>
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
                        <tr v-for="entry in auditHistory" :key="entry.mergeGroupId">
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
                                <router-link
                                    :to="{
                                        path: `/apps/crm/merge-audit-history/${entry.mergeGroupId}`,
                                        query: {
                                            source: 'duplicate',
                                            historyPage: String(auditHistoryPage),
                                            action: entry.action || '',
                                            createdAt: entry.createdAt || '',
                                            resolvedBy: entry.resolvedByName || '',
                                        },
                                    }"
                                    class="inline-flex items-center justify-center text-primary hover:text-primary/80"
                                    title="View history details"
                                >
                                    <icon-eye class="w-4.5 h-4.5" />
                                </router-link>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div v-if="totalAuditHistoryItems > auditHistoryPageSize" class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mt-4">
                <div class="text-sm text-white-dark">
                    Showing {{ auditHistoryRangeStart }} to {{ auditHistoryRangeEnd }} of {{ totalAuditHistoryItems }} entries
                </div>
                <div class="flex flex-wrap gap-2">
                    <button type="button" class="btn btn-outline-primary px-3 py-1.5" :disabled="auditHistoryPage <= 0 || loadingAuditHistory" @click="changeAuditHistoryPage(auditHistoryPage - 1)">
                        Previous
                    </button>
                    <button
                        type="button"
                        class="btn btn-outline-primary px-3 py-1.5"
                        :disabled="auditHistoryPage >= auditHistoryTotalPages - 1 || loadingAuditHistory"
                        @click="changeAuditHistoryPage(auditHistoryPage + 1)"
                    >
                        Next
                    </button>
                </div>
            </div>
        </div>

        <div v-if="activeContactDetails" class="fixed inset-0 z-[70]">
            <div class="absolute inset-0 bg-black/60 backdrop-blur-[1px]" @click="closeContactDetails"></div>
            <div class="absolute inset-0 p-4 md:p-8 overflow-y-auto">
                <div class="min-h-full flex items-start justify-center">
                    <div class="crm-panel crm-modal-panel panel border border-[#e0e6ed] dark:border-[#1b2e4b] w-full max-w-5xl mt-4 md:mt-8 shadow-xl rounded-lg">
                        <div class="flex items-center justify-between gap-3 border-b border-[#e0e6ed] dark:border-[#1b2e4b] pb-3 mb-4">
                            <div>
                                <h5 class="font-semibold text-lg m-0">Contact details · #{{ activeContactDetails.id }}</h5>
                                <p class="text-xs text-white-dark mt-1 mb-0">
                                    {{ displayContactName(activeContactDetails) }}
                                </p>
                            </div>
                            <button type="button" class="btn btn-outline-primary btn-sm" @click="closeContactDetails">Close</button>
                        </div>

                        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                            <div class="lg:col-span-2 rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] p-4">
                                <div class="space-y-3 text-sm">
                                    <div class="text-white-dark text-xs uppercase font-semibold">Contact notes</div>
                                    <div class="rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/40 dark:bg-dark/40 p-4 whitespace-pre-wrap break-words leading-relaxed max-h-[52vh] overflow-y-auto">
                                        {{ displayContactNotes(activeContactDetails) }}
                                    </div>
                                </div>
                            </div>
                            <div class="rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] p-4 text-sm space-y-2">
                                <div class="font-semibold">Contact snapshot</div>
                                <div><span class="text-white-dark">Name:</span> {{ displayContactName(activeContactDetails) }}</div>
                                <div><span class="text-white-dark">Client:</span> {{ activeContactDetails.client?.clientName || '—' }}</div>
                                <div><span class="text-white-dark">Email:</span> {{ activeContactDetails.email || '—' }}</div>
                                <div><span class="text-white-dark">Phone:</span> {{ activeContactDetails.phone || '—' }}</div>
                                <div><span class="text-white-dark">Job title:</span> {{ activeContactDetails.jobTitle || '—' }}</div>
                                <div><span class="text-white-dark">Client ID:</span> {{ activeContactDetails.clientId || '—' }}</div>
                                <div><span class="text-white-dark">Website:</span> {{ activeContactDetails.client?.website || '—' }}</div>
                                <div><span class="text-white-dark">Address:</span> {{ activeContactDetails.client?.address || '—' }}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div v-if="activeLeadDetails" class="fixed inset-0 z-[70]">
            <div class="absolute inset-0 bg-black/60 backdrop-blur-[1px]" @click="closeLeadDetails"></div>
            <div class="absolute inset-0 p-4 md:p-8 overflow-y-auto">
                <div class="min-h-full flex items-start justify-center">
                    <div class="crm-panel crm-modal-panel panel border border-[#e0e6ed] dark:border-[#1b2e4b] w-full max-w-5xl mt-4 md:mt-8 shadow-xl rounded-lg">
                        <div class="flex items-center justify-between gap-3 border-b border-[#e0e6ed] dark:border-[#1b2e4b] pb-3 mb-4">
                            <div>
                                <h5 class="font-semibold text-lg m-0">Lead details · #{{ activeLeadDetails.id }}</h5>
                                <p class="text-xs text-white-dark mt-1 mb-0">
                                    {{ activeLeadSourceLabel }} · {{ displayLeadName(activeLeadDetails) }}
                                </p>
                            </div>
                            <button type="button" class="btn btn-outline-primary btn-sm" @click="closeLeadDetails">Close</button>
                        </div>

                        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                            <div class="lg:col-span-2 rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] p-4">
                                <div class="space-y-3 text-sm">
                                    <div class="text-white-dark text-xs uppercase font-semibold">Lead note</div>
                                    <div class="rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/40 dark:bg-dark/40 p-4 whitespace-pre-wrap break-words leading-relaxed max-h-[52vh] overflow-y-auto">
                                        {{ activeLeadDetails.note || 'No note available for this lead.' }}
                                    </div>
                                </div>
                            </div>
                            <div class="rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] p-4 text-sm space-y-2">
                                <div class="font-semibold">Lead snapshot</div>
                                <div><span class="text-white-dark">Name:</span> {{ displayLeadName(activeLeadDetails) }}</div>
                                <div><span class="text-white-dark">Client:</span> {{ activeLeadDetails.clientName || '—' }}</div>
                                <div><span class="text-white-dark">Email:</span> {{ activeLeadDetails.email || '—' }}</div>
                                <div><span class="text-white-dark">Phone:</span> {{ activeLeadDetails.phone || '—' }}</div>
                                <div><span class="text-white-dark">Job title:</span> {{ activeLeadDetails.jobTitle || '—' }}</div>
                                <div><span class="text-white-dark">Location:</span> {{ activeLeadDetails.location || '—' }}</div>
                                <div><span class="text-white-dark">Budget:</span> {{ activeLeadDetails.projectBudget || '—' }}</div>
                                <div><span class="text-white-dark">Start date:</span> {{ activeLeadDetails.projectStartDate || '—' }}</div>
                                <div><span class="text-white-dark">Referral source:</span> {{ activeLeadDetails.referralSource || '—' }}</div>
                                <div><span class="text-white-dark">Status:</span> {{ formatLeadStatus(activeLeadDetails.status) }}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import Swal from 'sweetalert2';
import api from '@/services/request-interceptor';
import { useMeta } from '@/composables/use-meta';
import IconEye from '@/components/icon/icon-eye.vue';

useMeta({ title: 'CRM · Duplicate Resolution' });
const route = useRoute();
const requestedLeadId = computed<number | null>(() => {
    const raw = String(route.query.leadId || '').trim();
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
});
const requestedAuditHistoryPage = computed<number | null>(() => {
    const raw = String(route.query.historyPage || '').trim();
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : null;
});

type MergeAction = 'MERGE_INTO_EXISTING' | 'CREATE_AS_NEW';

interface MergeCombination {
    finalFirstName: string;
    finalLastName: string;
    finalEmail: string;
    finalPhone: string;
    finalJobTitle: string;
    finalClientName: string;
}

interface MergePayload {
    action: MergeAction;
    targetContactId: number;
    leadIds: number[];
    finalFirstName?: string;
    finalLastName?: string;
    finalEmail?: string;
    finalPhone?: string;
    finalJobTitle?: string;
    finalClientName?: string;
    combinations?: MergeCombination[];
}

interface ContactCombinationOption {
    key: string;
    label: string;
    source: 'existing' | 'incoming';
    name: string;
    email: string;
    phone: string;
    leadId?: number;
    locked: boolean;
}

interface LeadResponse {
    id: number;
    name?: string | null;
    clientName?: string | null;
    email?: string | null;
    phone?: string | null;
    jobTitle?: string | null;
    location?: string | null;
    note?: string | null;
    projectBudget?: string | null;
    projectStartDate?: string | null;
    hasContractor?: boolean | null;
    referralSource?: string | null;
    source?: string | null;
    status?: string | null;
}

interface ContactResponse {
    id: number;
    clientId?: number | null;
    client?: {
        id?: number;
        clientName?: string | null;
        website?: string | null;
        address?: string | null;
        notes?: string | null;
        note?: string | null;
        description?: string | null;
        createdAt?: string | null;
        updatedAt?: string | null;
    } | null;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    phone?: string | null;
    notes?: string | null;
    note?: string | null;
    contactNotes?: string | null;
    description?: string | null;
    duplicateId?: string | null;
    jobTitle?: string | null;
    leadId?: number | null;
    createdAt?: string | null;
    updatedAt?: string | null;
}

interface DuplicateMatchResponse {
    duplicateId: string;
    incomingLead: LeadResponse;
    matchedContacts: ContactResponse[];
    historicalLeads?: LeadResponse[];
    matchType: string;
}

interface DuplicateGroup {
    groupId: string;
    targetContact: ContactResponse | null;
    incomingLeads: LeadResponse[];
    matchType: string;
    rows: DuplicateMatchResponse[];
}

interface DuplicateListingResponse {
    totalItems: number;
    duplicates: DuplicateMatchResponse[];
}

interface LeadCandidateCard {
    key: string;
    label: string;
    lead: LeadResponse;
    isHistorical: boolean;
}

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

interface MergeHistoryDetail {
    mergeGroupId: string;
    survivingContactId: number | null;
    previousContactSnapshot: SnapshotRecord | null;
    deletedLeads: SnapshotRecord[];
    titleSourceRecords: SnapshotRecord[];
    processedLeadNames: string[];
}

interface MergeHistoryDetailApiResponse {
    mergeGroupId: string;
    baseLeadId?: number | null;
    survivingContactId?: number | null;
    snapshotData?: Record<string, unknown> | null;
    mergedLeads?: SnapshotRecord[] | null;
    previousContactSnapshot?: SnapshotRecord | null;
    deletedLeads?: SnapshotRecord[] | null;
}

const toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3200,
    customClass: { container: 'toast' },
});

const ACTIVE_CASE_STORAGE_KEY = 'crm-duplicate-resolution-active-group-id';

const cases = ref<DuplicateMatchResponse[]>([]);
const activeGroupId = ref<string | null>(null);
const totalDuplicates = ref(0);
const queuePage = ref(0);
const queuePageSize = 100;
const queueSearch = ref('');
const loadingCases = ref(false);
const loadingDetails = ref(false);
const resolvingCase = ref(false);

const auditHistory = ref<MergeHistoryEntry[]>([]);
const auditHistoryDetails = ref<Record<string, MergeHistoryDetail>>({});
const auditHistoryDetailLoadingIds = ref<string[]>([]);
const loadingAuditHistory = ref(false);
const auditHistoryPage = ref(0);
const totalAuditHistoryItems = ref(0);
const auditHistoryPageSize = 5;

const selectedCompanyName = ref('');
const selectedCombinationKeys = ref<string[]>([]);
const selectedIncomingLeadIds = ref<number[]>([]);
const activeContactDetails = ref<ContactResponse | null>(null);
const activeLeadDetails = ref<LeadResponse | null>(null);
const leadHistorySectionRef = ref<HTMLElement | null>(null);

const pendingCount = computed(() => totalDuplicates.value);
const queueTotalPages = computed(() => Math.max(1, Math.ceil(totalDuplicates.value / queuePageSize)));
const auditHistoryTotalPages = computed(() => Math.max(1, Math.ceil(totalAuditHistoryItems.value / auditHistoryPageSize)));
const auditHistoryRangeStart = computed(() => (totalAuditHistoryItems.value ? auditHistoryPage.value * auditHistoryPageSize + 1 : 0));
const auditHistoryRangeEnd = computed(() => Math.min((auditHistoryPage.value + 1) * auditHistoryPageSize, totalAuditHistoryItems.value));
const groupedCases = computed(() => groupDuplicateRows(cases.value));
const activeGroup = computed(() => groupedCases.value.find((group) => group.groupId === activeGroupId.value) || null);
const activeMatchedContact = computed(() => activeGroup.value?.targetContact || null);
const selectedLeadSnapshots = computed(() => {
    if (!activeGroup.value) return [];
    // Keep final-value selectors comprehensive:
    // include incoming + historical leads so users can still select
    // emails/phones that were not checked during processing.
    const snapshots: LeadResponse[] = [];
    const seenLeadIds = new Set<number>();
    activeGroup.value.rows.forEach((row) => {
        [row.incomingLead, ...(row.historicalLeads || [])].forEach((lead) => {
            if (seenLeadIds.has(lead.id)) return;
            seenLeadIds.add(lead.id);
            snapshots.push(lead);
        });
    });
    return snapshots;
});
const activeCandidateCards = computed<LeadCandidateCard[]>(() => {
    if (!activeGroup.value) return [];
    const cards: LeadCandidateCard[] = [];
    const seenLeadIds = new Set<number>();

    activeGroup.value.rows.forEach((row) => {
        if (!seenLeadIds.has(row.incomingLead.id)) {
            seenLeadIds.add(row.incomingLead.id);
            cards.push({
                key: `incoming-${row.incomingLead.id}`,
                label: `Incoming Lead #${row.incomingLead.id}`,
                lead: row.incomingLead,
                isHistorical: false,
            });
        }

        (row.historicalLeads || []).forEach((lead, index) => {
            if (seenLeadIds.has(lead.id)) return;
            seenLeadIds.add(lead.id);
            cards.push({
                key: `historical-${lead.id}-${index}`,
                label: `Historical Lead #${lead.id}`,
                lead,
                isHistorical: true,
            });
        });
    });

    return cards;
});
const filteredGroups = computed(() => {
    const term = queueSearch.value.trim().toLowerCase();
    if (!term) return groupedCases.value;
    return groupedCases.value.filter((item) => {
        const contact = item.targetContact;
        const haystack = [
            item.groupId,
            item.matchType,
            contact?.firstName,
            contact?.lastName,
            contact?.email,
            contact?.phone,
            contact?.client?.clientName,
            ...item.incomingLeads.flatMap((lead) => [lead.id, lead.name, lead.clientName, lead.email, lead.phone]),
        ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
        return haystack.includes(term);
    });
});
function primaryContactValue(value?: string | null): string {
    return splitCommaSeparated(value)[0] || normalizeText(value) || '';
}

function buildLeadCombination(lead: LeadResponse): ContactCombinationOption {
    const name = displayLeadName(lead);
    return {
        key: `lead-${lead.id}`,
        label: `Incoming Lead #${lead.id}`,
        source: 'incoming',
        name: name === '—' ? '' : name,
        email: primaryContactValue(lead.email),
        phone: primaryContactValue(lead.phone),
        leadId: lead.id,
        locked: false,
    };
}

const availableCombinations = computed<ContactCombinationOption[]>(() => {
    if (!activeGroup.value || !activeMatchedContact.value) return [];

    const contact = activeMatchedContact.value;
    const combos: ContactCombinationOption[] = [
        {
            key: `existing-${contact.id}`,
            label: 'Existing contact',
            source: 'existing',
            name: displayContactName(contact),
            email: primaryContactValue(contact.email),
            phone: primaryContactValue(contact.phone),
            locked: true,
        },
    ];

    const processingLeadIds = new Set(getSelectedProcessingLeadIds());
    activeGroup.value.incomingLeads.forEach((lead) => {
        if (!processingLeadIds.has(Number(lead.id))) return;
        combos.push(buildLeadCombination(lead));
    });

    return combos;
});

const selectedCombinations = computed(() => {
    const selected = new Set(selectedCombinationKeys.value);
    return availableCombinations.value.filter((combo) => selected.has(combo.key));
});

const lockedCombinationKeys = computed(() => availableCombinations.value.filter((combo) => combo.locked).map((combo) => combo.key));

const companyOptions = computed(() => {
    if (!activeGroup.value) return [];
    return unique([activeMatchedContact.value?.client?.clientName || '', ...selectedLeadSnapshots.value.map((lead) => lead.clientName || '')].filter(Boolean));
});

const activeLeadSourceLabel = computed(() => activeLeadDetails.value?.source || 'Lead');

function normalizeLeadId(value: unknown): number | null {
    const id = Number(value);
    return Number.isFinite(id) && id > 0 ? id : null;
}

function isIncomingLeadSelected(leadId: number): boolean {
    const id = normalizeLeadId(leadId);
    if (id === null) return false;
    return selectedIncomingLeadIds.value.includes(id);
}

function toggleIncomingLeadSelection(leadId: number, checked: boolean) {
    const id = normalizeLeadId(leadId);
    if (id === null) return;

    if (checked) {
        if (!selectedIncomingLeadIds.value.includes(id)) {
            selectedIncomingLeadIds.value = [...selectedIncomingLeadIds.value, id];
        }
        return;
    }

    selectedIncomingLeadIds.value = selectedIncomingLeadIds.value.filter((item) => item !== id);
}

function getSelectedProcessingLeadIds(): number[] {
    if (!activeGroup.value) return [];
    const selected = new Set(selectedIncomingLeadIds.value.map((item) => Number(item)));
    return activeGroup.value.incomingLeads
        .map((lead) => Number(lead.id))
        .filter((leadId) => Number.isFinite(leadId) && selected.has(leadId));
}

async function resetActiveGroupSelections() {
    if (!activeGroup.value) {
        selectedCombinationKeys.value = [];
        selectedCompanyName.value = '';
        selectedIncomingLeadIds.value = [];
        activeContactDetails.value = null;
        activeLeadDetails.value = null;
        return;
    }

    selectedIncomingLeadIds.value = activeGroup.value.incomingLeads
        .map((lead) => normalizeLeadId(lead.id))
        .filter((id): id is number => id !== null);
    selectedCompanyName.value = activeMatchedContact.value?.client?.clientName || companyOptions.value[0] || '';
    activeContactDetails.value = null;
    activeLeadDetails.value = null;
    await nextTick();
    selectedCombinationKeys.value = [...lockedCombinationKeys.value];
}

watch(
    () => activeGroupId.value,
    (groupId) => {
        try {
            if (groupId === null || groupId === undefined) {
                localStorage.removeItem(ACTIVE_CASE_STORAGE_KEY);
            } else {
                localStorage.setItem(ACTIVE_CASE_STORAGE_KEY, groupId);
            }
        } catch {
            // Ignore storage failures.
        }

        void resetActiveGroupSelections();
    },
);

watch(
    () => selectedIncomingLeadIds.value.join(','),
    () => {
        if (selectedCompanyName.value && !companyOptions.value.includes(selectedCompanyName.value)) {
            selectedCompanyName.value = companyOptions.value[0] || '';
        }
    },
);

watch(
    selectedCombinationKeys,
    (keys) => {
        const required = lockedCombinationKeys.value;
        const missingLocked = required.filter((key) => !keys.includes(key));
        if (!missingLocked.length) return;
        selectedCombinationKeys.value = unique([...required, ...keys]);
    },
    { deep: true },
);

watch(
    availableCombinations,
    (combos) => {
        const validKeys = new Set(combos.map((combo) => combo.key));
        const nextKeys = selectedCombinationKeys.value.filter((key) => validKeys.has(key));
        const required = combos.filter((combo) => combo.locked).map((combo) => combo.key);
        selectedCombinationKeys.value = unique([...required, ...nextKeys]);
    },
    { deep: true },
);

function displayLeadName(lead: Pick<LeadResponse, 'name'>): string {
    return lead.name?.trim() || '—';
}

function displayContactName(contact: Pick<ContactResponse, 'firstName' | 'lastName'>): string {
    return [contact.firstName, contact.lastName].filter((p) => p && String(p).trim()).join(' ').trim() || '—';
}

function displayContactNotes(contact: ContactResponse): string {
    const directNote =
        normalizeText(contact.notes) ||
        normalizeText(contact.note) ||
        normalizeText(contact.contactNotes) ||
        normalizeText(contact.description) ||
        normalizeText(contact.client?.notes) ||
        normalizeText(contact.client?.note) ||
        normalizeText(contact.client?.description);

    if (directNote) return directNote;

    if (contact.leadId && activeGroup.value) {
        const relatedLead = activeGroup.value.rows
            .flatMap((row) => [row.incomingLead, ...(row.historicalLeads || [])])
            .find((lead) => lead.id === contact.leadId);
        const relatedLeadNote = normalizeText(relatedLead?.note);
        if (relatedLeadNote) return relatedLeadNote;
    }

    return 'No notes available for this contact.';
}

function normalizeText(value?: string | null): string {
    return String(value || '').trim();
}

function leadInitials(lead: Pick<LeadResponse, 'name'>): string {
    const full = displayLeadName(lead);
    if (full === '—') return 'NA';
    return full
        .split(' ')
        .filter(Boolean)
        .map((part) => part[0]?.toUpperCase() || '')
        .join('')
        .slice(0, 2);
}

function contactInitials(contact: Pick<ContactResponse, 'firstName' | 'lastName'> | null): string {
    if (!contact) return 'NA';
    const full = displayContactName(contact);
    if (full === '—') return 'NA';
    return full
        .split(' ')
        .filter(Boolean)
        .map((part) => part[0]?.toUpperCase() || '')
        .join('')
        .slice(0, 2);
}

function contactGroupKey(contact: ContactResponse | null | undefined, row: DuplicateMatchResponse): string {
    if (contact?.id) return `contact-${contact.id}`;
    if (contact?.duplicateId) return `duplicate-${contact.duplicateId}`;
    return `lead-${row.incomingLead.id}`;
}

function groupDuplicateRows(rows: DuplicateMatchResponse[]): DuplicateGroup[] {
    const groupMap = new Map<string, DuplicateGroup>();

    rows.forEach((row) => {
        const contact = row.matchedContacts?.[0] || null;
        const groupId = contactGroupKey(contact, row);
        const existing = groupMap.get(groupId);

        if (existing) {
            if (!existing.incomingLeads.some((lead) => lead.id === row.incomingLead.id)) {
                existing.incomingLeads.push(row.incomingLead);
            }
            existing.rows.push(row);
            return;
        }

        groupMap.set(groupId, {
            groupId,
            targetContact: contact,
            incomingLeads: [row.incomingLead],
            matchType: row.matchType,
            rows: [row],
        });
    });

    return Array.from(groupMap.values());
}

function unique<T>(list: T[]): T[] {
    return Array.from(new Set(list));
}

function splitCommaSeparated(value?: string | null): string[] {
    return String(value || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
}

function extractEmailsFromText(value?: string | null): string[] {
    const source = String(value || '');
    const matches = source.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
    return unique(matches.map((item) => item.trim().toLowerCase()).filter(Boolean));
}

function extractPhonesFromText(value?: string | null): string[] {
    const source = String(value || '');
    const matches = source.match(/(?:\+?\d[\d\s\-()]{7,}\d)/g) || [];
    return unique(matches.map((item) => item.replace(/\s+/g, ' ').trim()).filter(Boolean));
}

function splitName(fullName: string): { firstName: string; lastName: string } {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    return {
        firstName: parts[0] || '',
        lastName: parts.slice(1).join(' '),
    };
}

function formatMatchType(type?: string | null): string {
    return String(type || 'Match')
        .toLowerCase()
        .split('_')
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

function formatLeadStatus(status?: string | null): string {
    if (!status) return '—';
    return String(status)
        .toLowerCase()
        .split('_')
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

function matchBadgeClass(type?: string | null): string {
    const normalized = String(type || '').toUpperCase();
    if (normalized.includes('EMAIL')) return 'badge-outline-primary';
    if (normalized.includes('PHONE')) return 'badge-outline-success';
    return 'badge-outline-warning';
}

function queueMatchToneClass(type?: string | null): string {
    const normalized = String(type || '').toUpperCase();
    if (normalized.includes('EMAIL')) return 'crm-queue-item-tone-email';
    if (normalized.includes('PHONE')) return 'crm-queue-item-tone-phone';
    if (normalized.includes('FUZZY') || normalized.includes('NAME')) return 'crm-queue-item-tone-fuzzy';
    return 'crm-queue-item-tone-default';
}

function actionBadgeClass(action?: string | null): string {
    const normalized = normalizeAction(action).toLowerCase();
    if (normalized.includes('merged')) return 'badge-outline-primary';
    if (normalized.includes('created')) return 'badge-outline-success';
    return 'badge-outline-warning';
}

function isCreatedNewAction(action?: string | null): boolean {
    return normalizeAction(action).toLowerCase().includes('created');
}

function normalizeAction(action?: string | null): string {
    const raw = String(action || '').trim();
    const upper = raw.toUpperCase();
    if (upper === 'CREATE_AS_NEW') return 'Created New';
    if (upper === 'MERGE_INTO_EXISTING' || upper === 'MERGED' || upper === 'MERGE') return 'Merged';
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

function snapshotKey(record: SnapshotRecord): string {
    const id = record.id;
    return id === null || id === undefined || id === '' ? JSON.stringify(record) : String(id);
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

function isAvailableSnapshotValue(value: string): boolean {
    return !!value && value !== '—';
}

function auditDeletedLeads(mergeGroupId: string): SnapshotRecord[] {
    return auditHistoryDetails.value[mergeGroupId]?.deletedLeads || [];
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
    const detail = auditHistoryDetails.value[entry.mergeGroupId];
    const titleRecords = detail?.titleSourceRecords?.length
        ? detail.titleSourceRecords
        : auditDeletedLeads(entry.mergeGroupId);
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

function getErrorMessage(error: unknown, fallback: string): string {
    const err = error as { response?: { data?: { description?: string; message?: string; error?: string } }; message?: string };
    return err?.response?.data?.description || err?.response?.data?.message || err?.response?.data?.error || err?.message || fallback;
}

async function loadDuplicateCases() {
    loadingCases.value = true;
    try {
        const response = await api.get<DuplicateListingResponse>('/api/v1/contacts/duplicates', {
            params: { pageNumber: queuePage.value, pageSize: queuePageSize },
        });
        cases.value = response.data?.duplicates || [];
        totalDuplicates.value = Number(response.data?.totalItems || cases.value.length || 0);

        const savedId = getSavedActiveGroupId();
        const groups = groupedCases.value;
        const preferredGroupId = requestedLeadId.value
            ? groups.find((item) => item.incomingLeads.some((lead) => lead.id === requestedLeadId.value))?.groupId || null
            : null;
        const nextId = preferredGroupId
            ? preferredGroupId
            : groups.some((item) => item.groupId === activeGroupId.value)
            ? activeGroupId.value
            : groups.some((item) => item.groupId === savedId)
              ? savedId
              : groups[0]?.groupId ?? null;

        if (nextId) {
            await selectGroup(nextId);
        } else {
            activeGroupId.value = null;
        }
    } catch (error) {
        toast.fire({ icon: 'error', title: getErrorMessage(error, 'Could not load duplicate cases.') });
    } finally {
        loadingCases.value = false;
    }
}

async function loadDuplicateDetails(group: DuplicateGroup) {
    loadingDetails.value = true;
    try {
        const responses = await Promise.all(
            group.incomingLeads.map((lead) => api.get<DuplicateMatchResponse>(`/api/v1/contacts/duplicates/${lead.id}`)),
        );
        const details = responses.map((response) => response.data).filter((item) => item?.incomingLead?.id);
        if (!details.length) return;

        const detailsByLeadId = new Map(details.map((item) => [item.incomingLead.id, item]));
        cases.value = cases.value.map((item) => detailsByLeadId.get(item.incomingLead.id) || item);
    } catch (error) {
        toast.fire({ icon: 'error', title: getErrorMessage(error, 'Could not load duplicate details.') });
    } finally {
        loadingDetails.value = false;
    }
}

async function loadAuditHistory() {
    loadingAuditHistory.value = true;
    try {
        const response = await api.get<MergeHistoryResponse>('/api/v1/contacts/merge-history', {
            params: { pageNumber: auditHistoryPage.value, pageSize: auditHistoryPageSize },
        });
        const rows = response.data?.history || [];
        auditHistory.value = rows.map((entry) => ({
            ...entry,
            action: normalizeAction(entry.action),
        }));
        totalAuditHistoryItems.value = Number(response.data?.totalItems || auditHistory.value.length || 0);
        await preloadAuditHistoryDetails();
    } catch (error) {
        toast.fire({ icon: 'error', title: getErrorMessage(error, 'Could not load merge audit history.') });
    } finally {
        loadingAuditHistory.value = false;
    }
}

async function loadAuditHistoryDetail(mergeGroupId: string) {
    if (auditHistoryDetails.value[mergeGroupId] || auditHistoryDetailLoadingIds.value.includes(mergeGroupId)) return;
    auditHistoryDetailLoadingIds.value = [...auditHistoryDetailLoadingIds.value, mergeGroupId];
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
        auditHistoryDetails.value = {
            ...auditHistoryDetails.value,
            [mergeGroupId]: {
                mergeGroupId: data.mergeGroupId || mergeGroupId,
                survivingContactId: data.survivingContactId ?? null,
                previousContactSnapshot: previousSnapshot,
                deletedLeads: mappedDeletedLeads,
                titleSourceRecords,
                processedLeadNames,
            },
        };
    } finally {
        auditHistoryDetailLoadingIds.value = auditHistoryDetailLoadingIds.value.filter((id) => id !== mergeGroupId);
    }
}

async function preloadAuditHistoryDetails() {
    await Promise.allSettled(auditHistory.value.map((entry) => loadAuditHistoryDetail(entry.mergeGroupId)));
}

async function selectGroup(groupId: string) {
    const group = groupedCases.value.find((item) => item.groupId === groupId);
    if (!group) return;
    activeGroupId.value = groupId;
    await loadDuplicateDetails(group);
}

async function changeQueuePage(page: number) {
    queuePage.value = Math.max(0, Math.min(page, queueTotalPages.value - 1));
    await preserveViewport(loadDuplicateCases);
}

async function changeAuditHistoryPage(page: number) {
    auditHistoryPage.value = Math.max(0, Math.min(page, auditHistoryTotalPages.value - 1));
    await preserveViewport(loadAuditHistory);
}

async function preserveViewport(loader: () => Promise<void>) {
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    await loader();
    await nextTick();
    window.scrollTo({ top: scrollTop, behavior: 'auto' });
}

function getSavedActiveGroupId(): string | null {
    try {
        return localStorage.getItem(ACTIVE_CASE_STORAGE_KEY);
    } catch {
        return null;
    }
}

function openContactDetails(contact: ContactResponse) {
    activeContactDetails.value = contact;
}

function closeContactDetails() {
    activeContactDetails.value = null;
}

function openLeadDetails(lead: LeadResponse) {
    activeLeadDetails.value = lead;
}

function closeLeadDetails() {
    activeLeadDetails.value = null;
}

async function confirmResolutionAction(action: MergeAction): Promise<boolean> {
    const isMerge = action === 'MERGE_INTO_EXISTING';
    const result = await Swal.fire({
        title: isMerge ? 'Confirm merge' : 'Confirm create as new',
        text: isMerge
            ? 'Selected lead data will be merged into the existing contact.'
            : 'Selected leads will be separated from the matched contact and created as new contacts.',
        showCancelButton: true,
        confirmButtonText: isMerge ? 'Yes, merge' : 'Yes, create new',
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#3085d6',
        cancelButtonColor: '#d33',
        width: 420,
    });
    return result.isConfirmed;
}

async function resolveCase(action: MergeAction) {
    if (!activeGroup.value || !activeMatchedContact.value) {
        toast.fire({ icon: 'warning', title: 'No matched contact is available for this duplicate.' });
        return;
    }
    if (!getSelectedProcessingLeadIds().length) {
        toast.fire({ icon: 'warning', title: 'Select at least one incoming lead to process.' });
        return;
    }
    if (action === 'MERGE_INTO_EXISTING') {
        if (!selectedCombinations.value.length) {
            toast.fire({ icon: 'warning', title: 'Select at least one contact combination.' });
            return;
        }
        if (selectedCombinations.value.some((combo) => !combo.name.trim())) {
            toast.fire({ icon: 'warning', title: 'Each selected combination needs a name.' });
            return;
        }
        if (selectedCombinations.value.some((combo) => !combo.email.trim() && !combo.phone.trim())) {
            toast.fire({ icon: 'warning', title: 'Each selected combination needs an email or a phone.' });
            return;
        }
    }

    const confirmed = await confirmResolutionAction(action);
    if (!confirmed) return;

    resolvingCase.value = true;
    const leadIds = getSelectedProcessingLeadIds();
    try {
        let payload: MergePayload;

        if (action === 'CREATE_AS_NEW') {
            // Scenario 3: Progressive Duplicate Resolution. The backend only needs the
            // contact the user is rejecting plus the lead(s). It strips this contact from
            // the lead's match list and re-queues the lead if other matches remain.
            payload = {
                action,
                targetContactId: activeMatchedContact.value.id,
                leadIds,
            };
        } else {
            const sharedJobTitle = activeMatchedContact.value?.jobTitle || '';
            const sharedClientName = selectedCompanyName.value;
            const combinations: MergeCombination[] = selectedCombinations.value.map((combo) => {
                const { firstName, lastName } = splitName(combo.name);
                return {
                    finalFirstName: firstName,
                    finalLastName: lastName,
                    finalEmail: combo.email.trim(),
                    finalPhone: combo.phone.trim(),
                    finalJobTitle: sharedJobTitle,
                    finalClientName: sharedClientName,
                };
            });

            payload = {
                action,
                targetContactId: activeMatchedContact.value.id,
                leadIds,
            };

            if (combinations.length > 1) {
                // Scenario 1: Multi-Combination Merge. The first combination updates the
                // existing contact; each subsequent one spawns a new contact under the
                // same client.
                payload.combinations = combinations;
            } else {
                // Scenario 2: Legacy single-combination merge (flat fields).
                const [only] = combinations;
                payload.finalFirstName = only.finalFirstName;
                payload.finalLastName = only.finalLastName;
                payload.finalEmail = only.finalEmail;
                payload.finalPhone = only.finalPhone;
                payload.finalJobTitle = only.finalJobTitle;
                payload.finalClientName = only.finalClientName;
            }
        }

        await api.post('/api/v1/contacts/merge', payload);

        toast.fire({
            icon: 'success',
            title: action === 'MERGE_INTO_EXISTING' ? 'Duplicate merged successfully.' : 'Lead created as new contact successfully.',
        });
        auditHistoryPage.value = 0;
        await Promise.all([loadDuplicateCases(), loadAuditHistory()]);
    } catch (error) {
        toast.fire({ icon: 'error', title: getErrorMessage(error, 'Could not resolve duplicate.') });
    } finally {
        resolvingCase.value = false;
    }
}

onMounted(async () => {
    if (requestedAuditHistoryPage.value !== null) {
        auditHistoryPage.value = requestedAuditHistoryPage.value;
    }
    await Promise.all([loadDuplicateCases(), loadAuditHistory()]);
    if (String(route.query.focus || '').toLowerCase() === 'history') {
        await nextTick();
        leadHistorySectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
});
</script>

<style scoped>
.crm-polish-page {
    @apply space-y-6;
}

.crm-page-header {
    @apply rounded-2xl border border-[#e0e6ed] bg-gradient-to-br from-white via-white to-primary/5 p-5 shadow-sm dark:border-[#1b2e4b] dark:from-[#0e1726] dark:via-[#0e1726] dark:to-primary/10;
}

.crm-stat-card {
    @apply min-w-[10rem] rounded-xl bg-white/80 text-center shadow-sm dark:bg-[#0b1220]/80;
}

.crm-panel {
    @apply rounded-2xl shadow-sm transition-shadow duration-200;
}

.crm-panel:hover {
    @apply shadow-md;
}

.crm-panel-header {
    @apply bg-white-light/30 dark:bg-dark/30;
}

.crm-panel-queue,
.crm-panel-focus,
.crm-panel-manual,
.crm-panel-history {
    @apply relative overflow-hidden;
}

.crm-panel-queue::before,
.crm-panel-focus::before,
.crm-panel-manual::before,
.crm-panel-history::before {
    content: '';
    @apply absolute inset-0 pointer-events-none;
}

.crm-panel-queue::before {
    background: linear-gradient(140deg, rgba(67, 97, 238, 0.06), rgba(67, 97, 238, 0.015) 45%, rgba(67, 97, 238, 0));
}

.crm-panel-focus::before {
    background: linear-gradient(140deg, rgba(148, 163, 184, 0.06), rgba(148, 163, 184, 0.015) 45%, rgba(148, 163, 184, 0));
}

.crm-panel-manual::before {
    background: linear-gradient(140deg, rgba(148, 163, 184, 0.055), rgba(148, 163, 184, 0.012) 45%, rgba(148, 163, 184, 0));
}

.crm-panel-history::before {
    background: linear-gradient(140deg, rgba(245, 158, 11, 0.055), rgba(245, 158, 11, 0.015) 45%, rgba(245, 158, 11, 0));
}

.crm-queue-item {
    @apply hover:translate-x-0.5;
}

.crm-queue-item-active {
    @apply shadow-md ring-1 ring-primary/40 dark:ring-primary/50;
    border-left-width: 4px;
    border-left-color: rgb(67 97 238);
    background: linear-gradient(90deg, rgba(67, 97, 238, 0.22), rgba(67, 97, 238, 0.06));
}

.crm-queue-item-tone-email {
    @apply border-l-[3px] border-primary/60 dark:border-primary/70;
    background: linear-gradient(90deg, rgba(67, 97, 238, 0.15), rgba(67, 97, 238, 0.02));
}

.crm-queue-item-tone-phone {
    @apply border-l-[3px] border-success/65 dark:border-success/75;
    background: linear-gradient(90deg, rgba(16, 185, 129, 0.15), rgba(16, 185, 129, 0.02));
}

.crm-queue-item-tone-fuzzy {
    @apply border-l-[3px] border-warning/70 dark:border-warning/80;
    background: linear-gradient(90deg, rgba(245, 158, 11, 0.17), rgba(245, 158, 11, 0.03));
}

.crm-queue-item-tone-default {
    @apply border-l-[3px] border-info/55 dark:border-info/65;
    background: linear-gradient(90deg, rgba(14, 165, 233, 0.13), rgba(14, 165, 233, 0.02));
}

.crm-review-queue-header {
    @apply bg-white-light/40 dark:bg-dark/35;
}

.crm-match-badge {
    @apply px-2.5 py-1 text-[11px] font-semibold shadow-sm;
}

.dark .crm-queue-item-active {
    background: linear-gradient(90deg, rgba(67, 97, 238, 0.28), rgba(67, 97, 238, 0.08));
}

.dark .crm-queue-item-tone-email {
    background: linear-gradient(90deg, rgba(67, 97, 238, 0.22), rgba(67, 97, 238, 0.04));
}

.dark .crm-queue-item-tone-phone {
    background: linear-gradient(90deg, rgba(16, 185, 129, 0.22), rgba(16, 185, 129, 0.04));
}

.dark .crm-queue-item-tone-fuzzy {
    background: linear-gradient(90deg, rgba(245, 158, 11, 0.24), rgba(245, 158, 11, 0.05));
}

.dark .crm-queue-item-tone-default {
    background: linear-gradient(90deg, rgba(14, 165, 233, 0.2), rgba(14, 165, 233, 0.04));
}

.crm-avatar {
    @apply ring-4 ring-primary/10 dark:ring-primary/20;
}

.crm-info-card,
.crm-candidate-card,
.crm-option-card {
    @apply bg-white/70 shadow-sm transition-all duration-200 dark:bg-[#0b1220]/40;
}

.crm-info-card-contact {
    @apply border-[#e0e6ed] dark:border-[#1b2e4b];
}

.crm-info-card-incoming {
    @apply border-[#e0e6ed] dark:border-[#1b2e4b];
}

.crm-candidate-card-incoming {
    @apply bg-white/70 dark:bg-[#0b1220]/40;
}

.crm-candidate-card-historical {
    @apply bg-white/65 dark:bg-[#0b1220]/35;
}

.crm-candidate-card:hover,
.crm-option-card:hover {
    @apply border-primary/40 bg-primary/5 shadow-md dark:border-primary/50 dark:bg-primary/10;
}

.crm-preview-card {
    @apply border-[#e0e6ed] bg-white/75 dark:border-[#1b2e4b] dark:bg-[#0b1220]/45;
}

.dark .crm-panel-queue::before {
    background: linear-gradient(140deg, rgba(67, 97, 238, 0.12), rgba(67, 97, 238, 0.03) 45%, rgba(67, 97, 238, 0));
}

.dark .crm-panel-focus::before {
    background: linear-gradient(140deg, rgba(148, 163, 184, 0.11), rgba(148, 163, 184, 0.03) 45%, rgba(148, 163, 184, 0));
}

.dark .crm-panel-manual::before {
    background: linear-gradient(140deg, rgba(148, 163, 184, 0.1), rgba(148, 163, 184, 0.028) 45%, rgba(148, 163, 184, 0));
}

.dark .crm-panel-history::before {
    background: linear-gradient(140deg, rgba(245, 158, 11, 0.12), rgba(245, 158, 11, 0.03) 45%, rgba(245, 158, 11, 0));
}

.crm-empty-state {
    @apply rounded-xl bg-white-light/40 text-center dark:bg-dark/30;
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

.crm-polish-page :deep(tbody tr) {
    @apply transition-colors hover:bg-primary/5 dark:hover:bg-primary/10;
}

.badge {
    @apply px-2 py-1 text-xs rounded-full;
}
</style>
