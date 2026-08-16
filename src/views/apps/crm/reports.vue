<template>
    <div>
        <!-- <ul class="flex space-x-2 rtl:space-x-reverse mb-6">
            <li>
                <router-link to="/apps/crm/leads" class="text-primary hover:underline">CRM</router-link>
            </li>
            <li class="before:content-['/'] ltr:before:mr-2 rtl:before:ml-2">
                <span>Reports</span>
            </li>
        </ul> -->

        <div class="panel mb-4">
            <div class="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
                <div>
                    <h5 class="font-semibold text-lg">CRM Reporting</h5>
                    <p class="text-sm text-white-dark mt-0.5">Select a report type and apply filters to explore data.</p>
                </div>
                <div class="flex items-center gap-2">
                    <button type="button" class="btn btn-primary" @click="confirmExport">
                        <icon-download class="ltr:mr-2 rtl:ml-2" />
                        Export PDF
                    </button>
                </div>
            </div>

            <div class="mt-4 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
                <div>
                    <label class="mb-2 block">Report Type</label>
                    <select class="form-select w-full" v-model="selectedReportType">
                        <option v-for="type in reportTypeOptions" :key="type.value" :value="type.value">{{ type.label }}</option>
                    </select>
                </div>
                <div>
                    <label class="mb-2 block">Calendar Range</label>
                    <flat-pickr v-model="dateRange" class="form-input w-full" :config="rangeCalendar" placeholder="Select date range"></flat-pickr>
                </div>
                <div>
                    <label class="mb-2 block">Quick Range</label>
                    <select class="form-select w-full" v-model="selectedDateFilter">
                        <option v-for="range in quickRangeOptions" :key="range.value" :value="range.value">{{ range.label }}</option>
                    </select>
                </div>
                <div>
                    <label class="mb-2 block">Team</label>
                    <select class="form-select w-full" v-model="selectedTeam">
                        <option v-for="team in teamOptions" :key="team.label" :value="team.value">{{ team.label }}</option>
                    </select>
                </div>
                <div>
                    <label class="mb-2 block">Owner</label>
                    <select class="form-select w-full" v-model="selectedOwner">
                        <option v-for="owner in ownerOptions" :key="owner.label" :value="owner.value">{{ owner.label }}</option>
                    </select>
                </div>
            </div>

                <div class="flex flex-wrap items-center justify-between gap-2 mt-3">
                <div class="flex flex-wrap gap-2">
                    <span class="badge badge-outline-primary">Range: {{ activeDateLabel }}</span>
                    <span class="badge badge-outline-info">Team: {{ selectedTeamLabel }}</span>
                    <span class="badge badge-outline-warning">Owner: {{ selectedOwnerLabel }}</span>
                </div>
                <div class="flex gap-2">
                    <button type="button" class="btn btn-outline-secondary" :disabled="isLoading" @click="refreshReport">
                        Refresh
                    </button>
                    <button type="button" class="btn btn-outline-primary" @click="resetFilters">Reset Filters</button>
                </div>
            </div>
            <p v-if="loadError" class="text-danger text-sm mt-2 px-1">{{ loadError }}</p>
        </div>

        <div class="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-4">
            <div class="panel stat-summary-card stat-summary-card-matching border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none !py-4">
                <div class="flex items-center justify-between">
                    <p class="text-xs font-semibold uppercase text-white-dark">Total Leads</p>
                    <span class="badge badge-outline-primary text-xs">YTD</span>
                </div>
                <div class="mt-1 text-3xl font-bold stat-summary-value">{{ totalLeads.toLocaleString() }}</div>
                <p class="text-xs text-white-dark mt-0.5">Across all sources</p>
            </div>
            <div class="panel stat-summary-card stat-summary-card-website border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none !py-4">
                <div class="flex items-center justify-between">
                    <p class="text-xs font-semibold uppercase text-white-dark">Pipeline Deals</p>
                    <span class="badge badge-outline-success text-xs">Active</span>
                </div>
                <div class="mt-1 text-3xl font-bold stat-summary-value">{{ totalPipelineDeals.toLocaleString() }}</div>
                <p class="text-xs text-white-dark mt-0.5">Open deals in pipeline</p>
            </div>
            <div class="panel stat-summary-card stat-summary-card-email border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none !py-4">
                <div class="flex items-center justify-between">
                    <p class="text-xs font-semibold uppercase text-white-dark">Total Bids</p>
                    <span class="badge badge-outline-info text-xs">YTD</span>
                </div>
                <div class="mt-1 text-3xl font-bold stat-summary-value">{{ ytdBidCount.toLocaleString() }}</div>
                <p class="text-xs text-white-dark mt-0.5">Total submitted bids</p>
            </div>
            <div class="panel stat-summary-card stat-summary-card-unread border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none !py-4">
                <div class="flex items-center justify-between">
                    <p class="text-xs font-semibold uppercase text-white-dark">Avg Cycle Time</p>
                    <span class="badge badge-outline-warning text-xs">Hours</span>
                </div>
                <div class="mt-1 text-3xl font-bold stat-summary-value">{{ avgCycleTime }} <span class="text-base font-medium">hrs</span></div>
                <p class="text-xs text-white-dark mt-0.5">Inquiry to signed (avg)</p>
            </div>
        </div>

        <!-- Conditionally Rendered Data Table -->
        <div class="panel px-0 pb-1.5 border-[#e0e6ed] dark:border-[#1b2e4b] mb-6">
            <div class="datatable">
                <div class="mb-4.5 px-5 pt-5 flex items-center gap-3">
                    <h5 class="font-semibold text-lg dark:text-white-light m-0">{{ selectedReportType ? reportTypeLabel : 'Report Data' }}</h5>
                    <span v-if="selectedReportType" class="badge badge-outline-primary">{{ totalItems }} records</span>
                    <div v-if="selectedReportType && reportDescription" class="report-info-wrap">
                        <svg class="report-info-icon" viewBox="0 0 20 20" fill="currentColor" aria-label="Report info">
                            <path fill-rule="evenodd" d="M18 10A8 8 0 1 1 2 10a8 8 0 0 1 16 0zm-7-4a1 1 0 1 1-2 0 1 1 0 0 1 2 0zM9 9a1 1 0 0 0 0 2v3a1 1 0 0 0 2 0v-3a1 1 0 0 0-1-1H9z" clip-rule="evenodd" />
                        </svg>
                        <div class="report-tooltip">{{ reportDescription }}</div>
                    </div>
                </div>

                <!-- Empty state: no report selected -->
                <div v-if="!selectedReportType" class="flex flex-col items-center justify-center py-16 px-5 text-center">
                    <div class="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                        <svg class="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </div>
                    <h6 class="font-semibold text-base dark:text-white-light mb-1">No Report Selected</h6>
                    <p class="text-sm text-white-dark max-w-xs">Please select a report type from the dropdown above to view the data.</p>
                </div>

                <div v-else-if="isLoading" class="flex justify-center py-16">
                    <span class="animate-spin border-4 border-primary border-l-transparent rounded-full w-10 h-10"></span>
                </div>

                <div v-else class="table-responsive">
                    <table class="min-w-[980px]">
                        <!-- HEADERS -->
                        <thead v-if="selectedReportType === 'leads'">
                            <tr>
                                <th>Lead Number</th>
                                <th>Lead Name</th>
                                <th>Source</th>
                                <th>Date & Time</th>
                            </tr>
                        </thead>
                        <thead v-else-if="selectedReportType === 'pipeline'">
                            <tr>
                                <th>Bid Number</th>
                                <th>Bid Name</th>
                                <th>Status</th>
                                <th>Age in Status</th>
                            </tr>
                        </thead>
                        <thead v-else-if="selectedReportType === 'bids'">
                            <tr>
                                <th>Bid Number</th>
                                <th>Bid Name</th>
                                <th>Stage</th>
                                <th>Total Activities</th>
                                <th>Last Activity</th>
                                <th>Avg Prep Hours</th>
                            </tr>
                        </thead>
                        <thead v-else-if="selectedReportType === 'winLoss'">
                            <tr>
                                <th>Bid Number</th>
                                <th>Bid Name</th>
                                <th>Category</th>
                                <th>Outcome</th>
                                <th>Loss Reason</th>
                            </tr>
                        </thead>
                        <thead v-else-if="selectedReportType === 'cycleTime'">
                            <tr>
                                <th>Bid Number</th>
                                <th>Bid Name</th>
                                <th>Inquiry → Bid</th>
                                <th>Bid → Signed</th>
                                <th>Cycle Time (hrs)</th>
                            </tr>
                        </thead>
                        <!-- Owner / Team report disabled
                        <thead v-else-if="selectedReportType === 'ownerTeam'">
                            <tr>
                                <th>Owner</th>
                                <th>Team</th>
                                <th>Open Leads</th>
                                <th>Active Deals</th>
                                <th>Avg Bid Value</th>
                                <th>Last Activity</th>
                            </tr>
                        </thead>
                        -->

                        <!-- BODY -->
                        <tbody>
                            <tr v-if="!totalItems">
                                <td colspan="7" class="text-center py-10 text-white-dark">No data available.</td>
                            </tr>

                            <!-- Leads -->
                            <template v-else-if="selectedReportType === 'leads'">
                                <tr v-for="lead in paginatedData" :key="`${lead.leadNumber}-${lead.source}-${lead.leadName}-${lead.date}-${lead.time}`">
                                    <td class="font-semibold whitespace-nowrap">
                                        <router-link
                                            v-if="lead.leadNumber && lead.leadNumber !== '—'"
                                            :to="`/apps/crm/leads/${lead.leadNumber}`"
                                            class="report-id-link"
                                        >#{{ lead.leadNumber }}</router-link>
                                        <span v-else>{{ lead.leadNumber }}</span>
                                    </td>
                                    <td class="whitespace-nowrap">{{ lead.leadName }}</td>
                                    <td class="whitespace-nowrap">{{ lead.source }}</td>
                                    <td class="whitespace-nowrap">{{ lead.date }} {{ lead.time }}</td>
                                </tr>
                            </template>

                            <!-- Pipeline -->
                            <template v-else-if="selectedReportType === 'pipeline'">
                                <tr v-for="pipe in paginatedData" :key="`${pipe.bidNumber}-${pipe.status}`">
                                    <td class="font-semibold whitespace-nowrap">
                                        <router-link
                                            v-if="pipe.bidNumber && pipe.bidNumber !== '—'"
                                            :to="`/apps/crm/bids/${pipe.bidNumber}`"
                                            class="report-id-link"
                                        >#{{ pipe.bidNumber }}</router-link>
                                        <span v-else>{{ pipe.bidNumber }}</span>
                                    </td>
                                    <td class="whitespace-nowrap">{{ pipe.bidName }}</td>
                                    <td class="whitespace-nowrap">{{ pipe.status }}</td>
                                    <td class="whitespace-nowrap">
                                        <span class="badge" :class="pipelineAgeClass(pipe.ageDays)">{{ formatStageAge(pipe.ageDays) }}</span>
                                    </td>
                                </tr>
                            </template>

                            <!-- Bids -->
                            <template v-else-if="selectedReportType === 'bids'">
                                <tr v-for="bid in paginatedData" :key="bid.bidNumber">
                                    <td class="font-semibold whitespace-nowrap">
                                        <router-link
                                            v-if="bid.bidNumber && bid.bidNumber !== '—'"
                                            :to="`/apps/crm/bids/${bid.bidNumber}`"
                                            class="report-id-link"
                                        >#{{ bid.bidNumber }}</router-link>
                                        <span v-else>{{ bid.bidNumber }}</span>
                                    </td>
                                    <td class="whitespace-nowrap">{{ bid.bidName }}</td>
                                    <td class="whitespace-nowrap">
                                        <span v-if="bid.lastStage" class="badge badge-outline-info">{{ bid.lastStage }}</span>
                                        <span v-else class="text-white-dark">—</span>
                                    </td>
                                    <td class="whitespace-nowrap">
                                        <span class="badge badge-outline-primary">{{ bid.activityCount }}</span>
                                    </td>
                                    <td class="max-w-[14rem] truncate" :title="bid.lastActivityDesc || undefined">{{ bid.lastActivityDesc || '—' }}</td>
                                    <td class="whitespace-nowrap">
                                        <span v-if="bid.avgPrepHoursValue != null" class="flex items-center gap-2">
                                            <span class="font-semibold">{{ formatAvgPrepHours(bid.avgPrepHours) }}</span>
                                            <span
                                                class="badge"
                                                :class="bid.avgPrepHoursValue > BID_PREP_SLA_HOURS ? 'badge-outline-danger' : 'badge-outline-success'"
                                            >{{ bid.avgPrepHoursValue > BID_PREP_SLA_HOURS ? 'Over SLA' : 'On Track' }}</span>
                                        </span>
                                        <span v-else class="text-white-dark">—</span>
                                    </td>
                                </tr>
                            </template>

                            <!-- Win/Loss -->
                            <template v-else-if="selectedReportType === 'winLoss'">
                                <tr v-for="wl in paginatedData" :key="`${wl.bidNumber}-${wl.outcome}`">
                                    <td class="font-semibold whitespace-nowrap">
                                        <router-link
                                            v-if="wl.bidNumber && wl.bidNumber !== '—'"
                                            :to="`/apps/crm/bids/${wl.bidNumber}`"
                                            class="report-id-link"
                                        >#{{ wl.bidNumber }}</router-link>
                                        <span v-else>{{ wl.bidNumber }}</span>
                                    </td>
                                    <td class="whitespace-nowrap">{{ wl.bidName }}</td>
                                    <td class="whitespace-nowrap">{{ wl.category || '—' }}</td>
                                    <td class="whitespace-nowrap">
                                        <span class="badge" :class="winLossOutcomeClass(wl.outcome)">{{ wl.outcome }}</span>
                                    </td>
                                    <td class="whitespace-nowrap">{{ wl.outcome === 'Lost' ? (wl.lossReason || '—') : '—' }}</td>
                                </tr>
                            </template>

                            <!-- Cycle Time -->
                            <template v-else-if="selectedReportType === 'cycleTime'">
                                <tr v-for="row in paginatedData" :key="`${row.bidNumber}-${row.inquiryToBid}`">
                                    <td class="font-semibold whitespace-nowrap">
                                        <router-link
                                            v-if="row.bidNumber && row.bidNumber !== '—'"
                                            :to="`/apps/crm/bids/${row.bidNumber}`"
                                            class="report-id-link"
                                        >#{{ row.bidNumber }}</router-link>
                                        <span v-else>{{ row.bidNumber }}</span>
                                    </td>
                                    <td class="whitespace-nowrap">{{ row.bidName }}</td>
                                    <td class="whitespace-nowrap">{{ row.inquiryToBid || '—' }}</td>
                                    <td class="whitespace-nowrap">{{ row.bidToSigned || '—' }}</td>
                                    <td class="whitespace-nowrap">{{ formatCycleTime(row.cycleTime) }}</td>
                                </tr>
                            </template>

                            <!-- Owner / Team report disabled
                            <template v-else-if="selectedReportType === 'ownerTeam'">
                                <tr v-for="owner in paginatedData" :key="owner.name">
                                    <td class="whitespace-nowrap">
                                        <div class="flex items-center gap-2">
                                            <div class="w-8 h-8 rounded-full flex-shrink-0 flex justify-center items-center text-sm font-bold" :class="owner.avatarClass">{{ owner.initials }}</div>
                                            <span class="font-medium">{{ owner.name }}</span>
                                        </div>
                                    </td>
                                    <td class="whitespace-nowrap">{{ owner.team }}</td>
                                    <td class="whitespace-nowrap">{{ owner.openLeads }}</td>
                                    <td class="whitespace-nowrap">{{ owner.activeDeals }}</td>
                                    <td class="whitespace-nowrap font-semibold">{{ owner.avgBidValue }}h</td>
                                    <td class="whitespace-nowrap text-white-dark">{{ owner.lastActivity }}</td>
                                </tr>
                            </template>
                            -->
                        </tbody>
                    </table>
                </div>

                <!-- Pagination -->
                <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 px-5 py-3 border-t border-[#e0e6ed] dark:border-[#1b2e4b]" v-if="selectedReportType">
                    <div class="text-sm text-white-dark">
                        Showing <span class="font-semibold text-dark dark:text-white-light">{{ rangeStart }}–{{ rangeEnd }}</span> of <span class="font-semibold text-dark dark:text-white-light">{{ totalItems }}</span> entries
                    </div>
                    <div class="flex items-center gap-1">
                        <button
                            type="button"
                            class="btn px-2.5 py-1.5"
                            :class="pageNumber <= 0 ? 'btn-outline-secondary opacity-50 cursor-not-allowed' : 'btn-outline-primary'"
                            :disabled="pageNumber <= 0"
                            @click="pageNumber--"
                        >
                            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" /></svg>
                        </button>
                        <template v-for="p in totalPages" :key="p">
                            <button
                                v-if="p === 1 || p === totalPages || Math.abs(p - 1 - pageNumber) <= 1"
                                type="button"
                                class="btn px-3 py-1.5 min-w-[36px]"
                                :class="p - 1 === pageNumber ? 'btn-primary' : 'btn-outline-primary'"
                                @click="pageNumber = p - 1"
                            >{{ p }}</button>
                            <span v-else-if="p === 2 && pageNumber > 3" class="text-white-dark px-1">…</span>
                            <span v-else-if="p === totalPages - 1 && pageNumber < totalPages - 4" class="text-white-dark px-1">…</span>
                        </template>
                        <button
                            type="button"
                            class="btn px-2.5 py-1.5"
                            :class="!canGoNext ? 'btn-outline-secondary opacity-50 cursor-not-allowed' : 'btn-outline-primary'"
                            :disabled="!canGoNext"
                            @click="pageNumber++"
                        >
                            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" /></svg>
                        </button>
                    </div>
                </div>
            </div>
        </div>

    </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onActivated } from 'vue';
import IconDownload from '@/components/icon/icon-download.vue';
import { useAppStore } from '@/stores/index';
import api from '@/services/request-interceptor';

// flatpickr
import flatPickr from 'vue-flatpickr-component';
import type { Options } from 'flatpickr/dist/types/options';
import 'flatpickr/dist/flatpickr.css';

const store = useAppStore();

const basic = ref({
    dateFormat: 'Y-m-d',
    position: store.rtlClass === 'rtl' ? 'auto right' : 'auto left',
});

const rangeCalendar = ref<Partial<Options>>({
    dateFormat: 'Y-m-d',
    mode: 'range',
    position: store.rtlClass === 'rtl' ? 'auto right' : 'auto left',
});

const reportTypeOptions = [
    { value: '', label: 'Select Report Type' },
    { value: 'leads', label: 'Leads by Source & Time' },
    { value: 'pipeline', label: 'Pipeline Summary & Aging' },
    { value: 'bids', label: 'Bid Activity + Avg Prep Hours' },
    { value: 'winLoss', label: 'Win / Loss by Category' },
    { value: 'cycleTime', label: 'Cycle Time (Inquiry to Signed)' },
    // { value: 'ownerTeam', label: 'Owner / Team Performance' }, // disabled
];

const quickRangeOptions = [
    { value: 'custom', label: 'Custom Date' },
    { value: 'last7', label: 'Last 7 Days' },
    { value: 'last30', label: 'Last 30 Days' },
    { value: 'thisMonth', label: 'This Month' },
    { value: 'lastMonth', label: 'Last Month' },
    { value: 'thisYear', label: 'This Year' },
];

type FilterOption = { label: string; value: number | null };

const teamOptions = ref<FilterOption[]>([{ label: 'All Teams', value: null }]);
const ownerOptions = ref<FilterOption[]>([{ label: 'All Owners', value: null }]);

const selectedReportType = ref('');
const selectedDateFilter = ref('last30');
const selectedTeam = ref<number | null>(null);
const selectedOwner = ref<number | null>(null);
const isLoading = ref(false);
const loadError = ref('');

const selectedTeamLabel = computed(() => teamOptions.value.find((t) => t.value === selectedTeam.value)?.label || 'All Teams');
const selectedOwnerLabel = computed(() => ownerOptions.value.find((o) => o.value === selectedOwner.value)?.label || 'All Owners');
const dateRange = ref('');
const fromDate = ref('');
const toDate = ref('');

const reportTypeLabel = computed(() => reportTypeOptions.find((type) => type.value === selectedReportType.value)?.label || 'Report');

const reportDescriptions: Record<string, string> = {
    leads: 'Shows all leads received in the selected date range, listed with their source (Website or Email), name, and arrival date & time. Use this to track where your inquiries are coming from and spot your busiest intake periods.',
    pipeline: 'Lists all currently open bids and how many days each has been sitting in its current stage. A high age-in-status means a deal may be stalled — use this to prioritise follow-ups before bids go cold.',
    bids: 'Shows bids where at least one real activity (call, email, meeting) was logged in the date range. For each bid you can see the current stage, total tasks performed, the most recent activity, and the average time spent in preparation stages vs the 4-day SLA.',
    winLoss: 'Breaks down all won and lost bids in the date range by priority category. For lost bids the recorded loss reason is shown, helping you identify patterns in why deals are being lost.',
    cycleTime: 'Measures how long each bid took from the initial inquiry to a signed contract, expressed in hours. Use this to benchmark your sales velocity and identify where the process is slowest.',
};

const reportDescription = computed(() => reportDescriptions[selectedReportType.value] || '');

const activeDateLabel = computed(() => {
    if (selectedDateFilter.value === 'custom') {
        if (fromDate.value || toDate.value) {
            return `${fromDate.value || 'Start'} to ${toDate.value || 'End'}`;
        }
        return dateRange.value || 'Custom';
    }

    return quickRangeOptions.find((range) => range.value === selectedDateFilter.value)?.label || 'Custom';
});

const resetFilters = () => {
    selectedDateFilter.value = 'last30';
    dateRange.value = '';
    fromDate.value = '';
    toDate.value = '';
    selectedTeam.value = null;
    selectedOwner.value = null;
    fetchReportData();
};

watch(dateRange, (value) => {
    if (!value) return;

    selectedDateFilter.value = 'custom';
    const parts = value.split(' to ');
    fromDate.value = parts[0] || '';
    toDate.value = parts[1] || '';
});

const reportTypeToPath: Record<string, string> = {
    leads: 'leads',
    pipeline: 'pipeline',
    bids: 'bids',
    winLoss: 'win-loss',
    cycleTime: 'cycle-time',
    // ownerTeam: 'owner-team', // disabled
};

const formatDate = (d: Date) => d.toISOString().slice(0, 10);

const resolveDateRange = () => {
    const today = new Date();
    if (selectedDateFilter.value === 'custom' && fromDate.value) {
        return { from: fromDate.value, to: toDate.value || formatDate(today) };
    }
    const to = formatDate(today);
    const from = new Date(today);
    switch (selectedDateFilter.value) {
        case 'last7':
            from.setDate(from.getDate() - 6);
            break;
        case 'thisMonth':
            from.setDate(1);
            break;
        case 'lastMonth':
            from.setMonth(from.getMonth() - 1, 1);
            today.setDate(0);
            return { from: formatDate(from), to: formatDate(today) };
        case 'thisYear':
            from.setMonth(0, 1);
            break;
        default:
            from.setDate(from.getDate() - 29);
    }
    return { from: formatDate(from), to };
};

const buildQueryParams = () => {
    const { from, to } = resolveDateRange();
    const params: Record<string, string | number> = { fromDate: from, toDate: to };
    if (selectedOwner.value != null) params.ownerId = selectedOwner.value;
    if (selectedTeam.value != null) params.teamId = selectedTeam.value;
    return params;
};

const avatarClassForIndex = (index: number) => {
    const classes = ['bg-primary/20 text-primary', 'bg-info/20 text-info', 'bg-warning/20 text-warning', 'bg-danger/20 text-danger'];
    return classes[index % classes.length];
};

const winLossOutcomeClass = (outcome: string) => {
    if (outcome === 'Won') return 'badge-outline-success';
    if (outcome === 'Lost') return 'badge-outline-danger';
    return 'badge-outline-primary';
};

/** Unwrap OpenAPI JsonNullable `{ present, data }` or plain numbers from the API. */
const coerceReportNumber = (value: unknown): number | null => {
    if (value == null) return null;
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    if (typeof value === 'object' && 'present' in (value as object)) {
        const nullable = value as { present?: boolean; data?: unknown };
        if (!nullable.present) return null;
        return coerceReportNumber(nullable.data);
    }
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
};

/** Avg of Prelim Prep + Proposal Prep stage hours from bid history (1 decimal). */
const formatAvgPrepHours = (hours: unknown) => {
    const n = coerceReportNumber(hours);
    if (n == null) return '—';
    const rounded = Math.round(n * 10) / 10;
    return `${rounded}h`;
};

const formatCycleTime = (hours: number | null | undefined) => {
    if (hours == null || Number.isNaN(hours)) return '—';
    const rounded = Math.round(hours * 10) / 10;
    return rounded < 0 ? `-${Math.abs(rounded)}h` : `${rounded}h`;
};

const formatStageAge = (days: number | null | undefined) => {
    if (days == null || Number.isNaN(days)) return '—';
    const n = Math.max(0, Math.floor(days));
    return n === 1 ? '1 day' : `${n} days`;
};

const pipelineAgeClass = (days: number | null | undefined) => {
    if (days == null || days <= 30) return 'badge-outline-success';
    if (days <= 60) return 'badge-outline-warning';
    return 'badge-outline-danger';
};

const leadsData = ref<any[]>([]);
const pipelineData = ref<any[]>([]);
const bidActivityData = ref<any[]>([]);
const winLossData = ref<any[]>([]);
const cycleTimeData = ref<any[]>([]);
// const ownerPerformanceData = ref<any[]>([]); // disabled

const summary = ref({
    totalLeads: 0,
    pipelineDeals: 0,
    totalBidsYtd: 0,
    avgCycleTimeHours: 0,
});

const totalLeads = computed(() => summary.value.totalLeads);
const totalPipelineDeals = computed(() => summary.value.pipelineDeals);
const ytdBidCount = computed(() => summary.value.totalBidsYtd);
const avgCycleTime = computed(() => summary.value.avgCycleTimeHours);

const fetchSummary = async () => {
    const { data } = await api.get('/api/v1/crm/reports/stats-summary', { params: buildQueryParams() });
    summary.value = data;
};

const fetchReportData = async () => {
    if (!selectedReportType.value) return;
    const pathKey = reportTypeToPath[selectedReportType.value];
    if (!pathKey) return;

    isLoading.value = true;
    loadError.value = '';
    try {
        await fetchSummary();
        const { data } = await api.get(`/api/v1/crm/reports/${pathKey}`, { params: buildQueryParams() });
        const reportRows = data.data || [];

        switch (selectedReportType.value) {
            case 'leads':
                leadsData.value = reportRows;
                break;
            case 'pipeline':
                pipelineData.value = reportRows;
                break;
            case 'bids':
                bidActivityData.value = reportRows;
                break;
            case 'winLoss':
                winLossData.value = reportRows;
                break;
            case 'cycleTime':
                cycleTimeData.value = reportRows;
                break;
            // case 'ownerTeam':
            //     ownerPerformanceData.value = reportRows.map((r: any, i: number) => ({
            //         ...r,
            //         avatarClass: avatarClassForIndex(i),
            //     }));
            //     break;
        }
    } catch (e: any) {
        const err = e?.response?.data;
        loadError.value = err?.message || err?.error || err?.detail || 'Failed to load report data.';
    } finally {
        isLoading.value = false;
    }
};

const confirmExport = async () => {
    if (!selectedReportType.value) return;
    const pathKey = reportTypeToPath[selectedReportType.value];
    try {
        const response = await api.get(`/api/v1/crm/reports/${pathKey}/pdf`, {
            params: buildQueryParams(),
            responseType: 'blob',
        });
        const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `crm-report-${pathKey}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
    } catch {
        loadError.value = 'Failed to export PDF.';
    }
};

const loadFilterOptions = async () => {
    try {
        const [teamsRes, usersRes] = await Promise.all([
            api.get('/api/v1/teams'),
            api.get('/api/v1/users/all'),
        ]);
        const teams = Array.isArray(teamsRes.data) ? teamsRes.data : [];
        const users = Array.isArray(usersRes.data) ? usersRes.data : [];
        teamOptions.value = [
            { label: 'All Teams', value: null },
            ...teams.map((t: any) => ({ label: t.teamName, value: t.id })),
        ];
        ownerOptions.value = [
            { label: 'All Owners', value: null },
            ...users.map((u: any) => ({ label: u.name || u.email, value: u.id })),
        ];
    } catch {
        // keep defaults
    }
};

const refreshReport = () => {
    if (selectedReportType.value) {
        fetchReportData();
    } else {
        fetchSummary();
    }
};

onMounted(() => {
    loadFilterOptions();
    fetchSummary();
});

onActivated(() => {
    refreshReport();
});

watch([selectedReportType, selectedDateFilter, fromDate, toDate, selectedTeam, selectedOwner], () => {
    pageNumber.value = 0;
    if (selectedDateFilter.value !== 'custom') {
        dateRange.value = '';
        fromDate.value = '';
        toDate.value = '';
    }
    if (selectedReportType.value) {
        fetchReportData();
    } else {
        fetchSummary();
    }
});

// Pagination Logic
const pageNumber = ref(0);
const pageSize = ref(10);

watch(selectedReportType, () => {
    pageNumber.value = 0;
});

/** SLA threshold for avg prep hours — 4 days */
const BID_PREP_SLA_HOURS = 96;

/** Groups raw bid activity rows into one summary row per bid.
 *
 *  Three row types come from the backend:
 *   A) Real user activities → "Call: X", "Email: X", "Meeting: X"  (BidActivity entity)
 *   B) Stage change events  → "Stage: Prelim Prep"                  (BidHistory entity)
 *   C) Touched-bid fallback → "Bid updated; Stage: X; Outcome: Y"   (Bid entity fallback)
 *
 *  Only type A counts as real user activity.
 *  Types B & C are system events — used ONLY to derive lastStage.
 */
const groupedBidActivity = computed(() => {
    type GroupedBid = {
        bidNumber: string;
        bidName: string;
        lastStage: string;
        activityCount: number;
        lastActivityDate: string;
        lastActivityDesc: string;
        avgPrepHours: unknown;
        avgPrepHoursValue: number | null;
    };

    const isSystemEvent = (text: string): boolean =>
        !text || text.startsWith('Stage: ') || text.startsWith('Bid updated');

    const map = new Map<string, GroupedBid>();

    // Backend returns events newest-first → first occurrence per bid = most recent
    for (const row of bidActivityData.value) {
        const key = String(row.bidNumber);
        const desc = typeof row.activityPerformed === 'string' ? row.activityPerformed : '';
        const isSystem = isSystemEvent(desc);
        // bidStatus comes directly from bid.getStatus() on the backend — always accurate
        const currentStage = typeof row.bidStatus === 'string' ? row.bidStatus.trim() : '';
        const prepVal = coerceReportNumber(row.avgPrepHours);
        const existing = map.get(key);

        if (!existing) {
            map.set(key, {
                bidNumber: row.bidNumber,
                bidName: row.bidName,
                lastStage: currentStage,
                activityCount: isSystem ? 0 : 1,
                lastActivityDate: isSystem ? '' : (row.activityDate || ''),
                lastActivityDesc: isSystem ? '' : desc,
                avgPrepHours: row.avgPrepHours,
                avgPrepHoursValue: prepVal,
            });
        } else {
            // Always keep the most up-to-date stage (all rows for same bid have the same live status)
            if (currentStage) existing.lastStage = currentStage;
            if (!isSystem) {
                existing.activityCount++;
                // First real activity = most recent (sorted newest-first)
                if (!existing.lastActivityDesc) {
                    existing.lastActivityDesc = desc;
                    existing.lastActivityDate = row.activityDate || '';
                }
            }
            if (existing.avgPrepHoursValue == null && prepVal != null) {
                existing.avgPrepHours = row.avgPrepHours;
                existing.avgPrepHoursValue = prepVal;
            }
        }
    }

    // Only show bids that have at least one real user-logged activity
    return Array.from(map.values()).filter(b => b.activityCount > 0);
});

const currentTableData = computed(() => {
    switch (selectedReportType.value) {
        case 'leads': return leadsData.value;
        case 'pipeline': return pipelineData.value;
        case 'bids': return groupedBidActivity.value;
        case 'winLoss': return winLossData.value;
        case 'cycleTime': return cycleTimeData.value;
        // case 'ownerTeam': return ownerPerformanceData.value;
        default: return [];
    }
});

const paginatedData = computed<any[]>(() => {
    const start = pageNumber.value * pageSize.value;
    return currentTableData.value.slice(start, start + pageSize.value);
});

const totalItems = computed(() => currentTableData.value.length);
const totalPages = computed(() => Math.ceil(totalItems.value / pageSize.value));
const rangeStart = computed(() => totalItems.value === 0 ? 0 : pageNumber.value * pageSize.value + 1);
const rangeEnd = computed(() => Math.min((pageNumber.value + 1) * pageSize.value, totalItems.value));
const canGoNext = computed(() => (pageNumber.value + 1) * pageSize.value < totalItems.value);

</script>

<style scoped>
.stat-summary-card {
    @apply relative overflow-hidden;
}

.stat-summary-card::before {
    content: '';
    @apply absolute inset-0 pointer-events-none opacity-90;
}

.stat-summary-card-matching::before {
    background: linear-gradient(135deg, rgba(67, 97, 238, 0.12), rgba(67, 97, 238, 0.02));
}

.stat-summary-card-matching .stat-summary-value {
    @apply text-primary;
}

.stat-summary-card-website::before {
    background: linear-gradient(135deg, rgba(14, 165, 233, 0.13), rgba(14, 165, 233, 0.02));
}

.stat-summary-card-website .stat-summary-value {
    @apply text-info;
}

.stat-summary-card-email::before {
    background: linear-gradient(135deg, rgba(16, 185, 129, 0.14), rgba(16, 185, 129, 0.02));
}

.stat-summary-card-email .stat-summary-value {
    @apply text-success;
}

.stat-summary-card-unread::before {
    background: linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(245, 158, 11, 0.02));
}

.stat-summary-card-unread .stat-summary-value {
    @apply text-warning;
}

.dark .stat-summary-card-matching::before {
    background: linear-gradient(135deg, rgba(67, 97, 238, 0.24), rgba(67, 97, 238, 0.04));
}

.dark .stat-summary-card-website::before {
    background: linear-gradient(135deg, rgba(14, 165, 233, 0.26), rgba(14, 165, 233, 0.04));
}

.dark .stat-summary-card-email::before {
    background: linear-gradient(135deg, rgba(16, 185, 129, 0.28), rgba(16, 185, 129, 0.05));
}

.dark .stat-summary-card-unread::before {
    background: linear-gradient(135deg, rgba(245, 158, 11, 0.3), rgba(245, 158, 11, 0.05));
}

.table-responsive {
    overflow-x: auto;
}

.report-id-link {
    color: #4361ee;
    font-weight: 600;
    text-decoration: none;
    transition: color 0.15s ease, text-decoration 0.15s ease;
}
.report-id-link:hover {
    color: #805dca;
    text-decoration: underline;
}
.dark .report-id-link {
    color: #6c8aff;
}
.dark .report-id-link:hover {
    color: #a78bfa;
}
table {
    width: 100%;
    text-align: left;
    border-collapse: collapse;
}
th {
    padding: 0.625rem 0.875rem;
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #888ea8;
    background: #f9fafb;
    border-bottom: 2px solid #e0e6ed;
}
.dark th {
    background: #1a2232;
    color: #888ea8;
    border-bottom: 2px solid #1b2e4b;
}
td {
    padding: 0.75rem 0.875rem;
    border-bottom: 1px solid #e0e6ed;
    font-size: 0.875rem;
    vertical-align: middle;
}
.dark td {
    border-bottom: 1px solid #1b2e4b;
}
tbody tr:hover td {
    background: rgba(67, 97, 238, 0.04);
}
.dark tbody tr:hover td {
    background: rgba(67, 97, 238, 0.08);
}
tbody tr:last-child td {
    border-bottom: none;
}

/* ── Report info icon + tooltip ── */
.report-info-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
}
.report-info-icon {
    width: 1.1rem;
    height: 1.1rem;
    color: #888ea8;
    cursor: default;
    flex-shrink: 0;
    transition: color 0.15s ease;
}
.report-info-wrap:hover .report-info-icon {
    color: #4361ee;
}
.report-tooltip {
    display: none;
    position: absolute;
    left: 50%;
    top: calc(100% + 8px);
    transform: translateX(-50%);
    width: 22rem;
    max-width: 90vw;
    background: #1a2232;
    color: #e0e6ed;
    font-size: 0.8rem;
    line-height: 1.55;
    padding: 0.65rem 0.85rem;
    border-radius: 0.5rem;
    box-shadow: 0 8px 24px rgba(0,0,0,0.25);
    border: 1px solid #1b2e4b;
    z-index: 50;
    white-space: normal;
    pointer-events: none;
}
.report-tooltip::before {
    content: '';
    position: absolute;
    bottom: 100%;
    left: 50%;
    transform: translateX(-50%);
    border: 6px solid transparent;
    border-bottom-color: #1b2e4b;
}
.report-info-wrap:hover .report-tooltip {
    display: block;
}
</style>
