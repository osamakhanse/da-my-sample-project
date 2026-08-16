<template>
    <div class="crm-polish-page">
        <div class="crm-page-header flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
                <h2 class="text-2xl font-bold">Bid Timeline History</h2>
                <p class="text-white-dark mt-1 max-w-3xl">
                    Previous bid state saved before each update for Bid <span class="font-semibold">#{{ bidId }}</span>.
                </p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
                <router-link :to="`/apps/crm/bids/${bidId}`" class="btn btn-primary">Back to Bid</router-link>
            </div>
        </div>

        <div v-if="loadingHistory" class="crm-panel panel border-[#e0e6ed] dark:border-[#1b2e4b] text-white-dark px-4 py-3">
            Loading timeline history...
        </div>

        <div v-else-if="!bidHistory.length" class="crm-panel panel border-[#e0e6ed] dark:border-[#1b2e4b]">
            <div class="text-white-dark px-4 py-3">
                No history yet. When the bid is updated, the previous state appears here.
            </div>
        </div>

        <div v-else class="crm-panel panel border-[#e0e6ed] dark:border-[#1b2e4b] p-4 md:p-6">
            <div class="text-sm text-white-dark mb-6">
                {{ totalItems }} {{ totalItems === 1 ? 'entry' : 'entries' }} · newest first
            </div>

            <ol class="crm-timeline">
                <li
                    v-for="(entry, index) in bidHistory"
                    :key="entry.historyId"
                    class="crm-timeline-item"
                >
                    <div class="crm-timeline-marker" aria-hidden="true">
                        <span class="crm-timeline-dot" />
                    </div>

                    <div class="crm-timeline-body">
                        <div class="mb-4">
                            <div class="text-xs font-semibold uppercase tracking-wide text-white-dark">
                                {{ index === 0 ? 'Latest archived state' : `Before update #${bidHistory.length - index}` }}
                            </div>
                            <time
                                v-if="hasDate(entry.recordedAt)"
                                class="text-sm font-medium text-[#0e1726] dark:text-white-light"
                                :datetime="entry.recordedAt"
                            >
                                Archived {{ formatDateTime(entry.recordedAt) }}
                            </time>
                        </div>

                        <div class="crm-fields-row">
                            <div v-if="hasText(entry.currentStage)" class="crm-field-col">
                                <span class="crm-field-label">Status</span>
                                <div class="crm-field-value-wrap">
                                    <span class="badge crm-status-badge" :class="stageBadgeClass(entry.currentStage)">
                                        {{ stageLabel(entry.currentStage) }}
                                    </span>
                                </div>
                            </div>

                            <div v-if="hasOutcome(entry)" class="crm-field-col">
                                <span class="crm-field-label">Outcome</span>
                                <div class="crm-field-value-wrap">
                                    <span class="badge crm-status-badge" :class="outcomeBadgeClass(entry.outcome)">
                                        {{ displayOutcome(entry.outcome) }}
                                    </span>
                                </div>
                            </div>

                            <div v-if="hasText(entry.lossReason)" class="crm-field-col crm-field-col-loss">
                                <span class="crm-field-label">Loss reason</span>
                                <div class="crm-field-value-wrap">
                                    <span class="crm-pill crm-pill-loss" :title="entry.lossReason || ''">
                                        {{ entry.lossReason }}
                                    </span>
                                </div>
                            </div>

                            <div v-if="hasText(entry.priorityLevel)" class="crm-field-col">
                                <span class="crm-field-label">Priority</span>
                                <div class="crm-field-value-wrap">
                                    <span class="badge crm-status-badge" :class="priorityBadgeClass(entry.priorityLevel)">
                                        {{ priorityLabel(entry.priorityLevel) }}
                                    </span>
                                </div>
                            </div>

                            <div class="crm-field-col">
                                <span class="crm-field-label">Pinterest images</span>
                                <div class="crm-field-value-wrap">
                                    <span class="crm-field-value">{{ booleanDisplay(entry.receivedPinterestImages) }}</span>
                                </div>
                            </div>

                            <div
                                v-if="entry.stageHours != null && entry.stageHours !== undefined"
                                class="crm-field-col"
                            >
                                <span class="crm-field-label">SLA status</span>
                                <div class="crm-field-value-wrap">
                                    <span
                                        class="badge crm-status-badge"
                                        :class="historyStageSlaBadgeClass(entry.stageHours, slaThresholdHours)"
                                    >
                                        {{ historyStageSlaLabel(entry.stageHours, slaThresholdHours) }}
                                    </span>
                                </div>
                            </div>

                            <div
                                v-if="entry.stageHours != null && entry.stageHours !== undefined"
                                class="crm-field-col"
                            >
                                <span class="crm-field-label">Stage hours</span>
                                <div class="crm-field-value-wrap">
                                    <span class="crm-field-value tabular-nums">{{ formatStageHours(entry.stageHours) }}</span>
                                </div>
                            </div>

                            <div v-if="hasOwner(entry)" class="crm-field-col">
                                <span class="crm-field-label">Owner</span>
                                <div class="crm-field-value-wrap">
                                    <span class="crm-field-value">{{ ownerLabel(entry) }}</span>
                                </div>
                            </div>

                            <div
                                v-if="entry.bidHours != null && entry.bidHours !== undefined"
                                class="crm-field-col"
                            >
                                <span class="crm-field-label">Bid hours</span>
                                <div class="crm-field-value-wrap">
                                    <span class="crm-field-value tabular-nums">{{ entry.bidHours }}</span>
                                </div>
                            </div>
                        </div>

                        <div
                            v-if="dateEntries(entry).length"
                            class="mt-4 pt-4 border-t border-[#e0e6ed] dark:border-[#1b2e4b]"
                        >
                            <div class="text-xs font-semibold uppercase tracking-wide text-white-dark mb-2">
                                Dates &amp; milestones
                            </div>
                            <dl class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm m-0">
                                <div
                                    v-for="row in dateEntries(entry)"
                                    :key="row.key"
                                    class="flex flex-col sm:flex-row sm:gap-2 min-w-0"
                                >
                                    <dt class="crm-field-label shrink-0 sm:w-36 m-0">{{ row.label }}</dt>
                                    <dd class="m-0 text-[#0e1726] dark:text-white-light">{{ row.value }}</dd>
                                </div>
                            </dl>
                        </div>
                    </div>
                </li>
            </ol>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import Swal from 'sweetalert2';
import api from '@/services/request-interceptor';
import { useMeta } from '@/composables/use-meta';
import type { BidHistoryListingResponse, BidHistorySnapshot } from '@/types/bid';
import { normalizeOutcome, parseBidHistoryListing } from '@/utils/bid-mappers';
import {
    booleanDisplay,
    formatDateTime,
    historyStageSlaBadgeClass,
    historyStageSlaLabel,
    outcomeBadgeClass,
    priorityBadgeClass,
    priorityLabel,
    stageBadgeClass,
    stageLabel,
} from '@/utils/bid-display';

useMeta({ title: 'CRM · Bid Timeline History' });

const route = useRoute();

const bidId = computed(() => Number(route.params.id) || 0);

const bidHistory = ref<BidHistorySnapshot[]>([]);
const totalItems = ref(0);
const loadingHistory = ref(false);

const SLA_STAGE_DAYS_DEFAULT = 4;

const slaThresholdHours = computed(() => {
    const rawQuery = route.query.slaDays;
    const value = Array.isArray(rawQuery) ? rawQuery[0] : rawQuery;
    const days = Math.max(1, Number(value) || SLA_STAGE_DAYS_DEFAULT);
    return days * 24;
});

const toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3200,
    customClass: { container: 'toast' },
});

type DateRow = { key: string; label: string; value: string };

function hasText(value: unknown): boolean {
    if (value === null || value === undefined) return false;
    return String(value).trim().length > 0;
}

function hasDate(value: unknown): boolean {
    if (!hasText(value)) return false;
    const date = new Date(String(value));
    return !Number.isNaN(date.getTime());
}

function hasOutcome(entry: BidHistorySnapshot): boolean {
    return hasText(entry.outcome);
}

function isLostOutcome(entry: BidHistorySnapshot): boolean {
    return normalizeOutcome(entry.outcome) === 'LOST';
}

function displayOutcome(outcome: unknown): string {
    const normalized = normalizeOutcome(outcome);
    if (normalized === 'WON') return 'Won';
    if (normalized === 'LOST') return 'Lost';
    return 'Open';
}

function hasOwner(entry: BidHistorySnapshot): boolean {
    return hasText(entry.ownerName) || (entry.ownerId != null && entry.ownerId > 0);
}

function ownerLabel(entry: BidHistorySnapshot): string {
    if (hasText(entry.ownerName)) return String(entry.ownerName).trim();
    if (entry.ownerId != null && entry.ownerId > 0) return `User #${entry.ownerId}`;
    return 'Unassigned';
}

function formatStageHours(stageHours: number | null | undefined): string {
    if (stageHours === null || stageHours === undefined) return '—';
    return `${stageHours} h`;
}

function dateEntries(entry: BidHistorySnapshot): DateRow[] {
    const rows: DateRow[] = [];

    if (hasDate(entry.inquiryReceivedAt)) {
        rows.push({ key: 'inquiry', label: 'Inquiry received', value: formatDateTime(entry.inquiryReceivedAt) });
    }
    if (hasDate(entry.bidSentAt)) {
        rows.push({ key: 'sent', label: 'Bid sent', value: formatDateTime(entry.bidSentAt) });
    }
    if (hasDate(entry.bidSignedAt)) {
        rows.push({ key: 'signed', label: 'Bid signed', value: formatDateTime(entry.bidSignedAt) });
    }
    if (hasDate(entry.createdAt)) {
        rows.push({ key: 'created', label: 'Bid created', value: formatDateTime(entry.createdAt) });
    }
    if (hasDate(entry.updatedAt)) {
        rows.push({ key: 'updated', label: 'Bid updated', value: formatDateTime(entry.updatedAt) });
    }

    return rows;
}

async function loadHistory() {
    if (!bidId.value) return;

    loadingHistory.value = true;
    try {
        const response = await api.get<BidHistoryListingResponse>(`/api/v1/bids/${bidId.value}/history`, {
            params: { pageNumber: 0, pageSize: 100 },
        });
        const parsed = parseBidHistoryListing(response.data);
        bidHistory.value = parsed.histories;
        totalItems.value = parsed.totalItems;
    } catch (error) {
        console.error('Failed to load history', error);
        toast.fire({ icon: 'error', title: 'Failed to load bid timeline history' });
    } finally {
        loadingHistory.value = false;
    }
}

onMounted(() => {
    loadHistory();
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
    @apply rounded-2xl shadow-sm;
}

.crm-timeline {
    @apply list-none m-0 p-0;
}

.crm-timeline-item {
    @apply relative flex gap-4 pb-8 last:pb-0;
}

.crm-timeline-item:not(:last-child) .crm-timeline-marker::after {
    content: '';
    @apply absolute left-1/2 top-3 -translate-x-1/2 w-0.5 bg-[#e0e6ed] dark:bg-[#1b2e4b];
    height: calc(100% + 0.5rem);
}

.crm-timeline-marker {
    @apply relative shrink-0 w-3 pt-1.5;
}

.crm-timeline-dot {
    @apply block w-3 h-3 rounded-full bg-primary ring-4 ring-primary/15;
}

.crm-timeline-body {
    @apply flex-1 min-w-0 rounded-xl border border-[#e0e6ed] bg-white-light/20 dark:border-[#1b2e4b] dark:bg-dark/20 p-4;
}

.crm-fields-row {
    @apply flex flex-wrap items-start gap-x-10 gap-y-4 md:gap-x-12 lg:gap-x-14 md:flex-nowrap md:overflow-x-auto md:pb-1;
}

.crm-field-col {
    @apply flex flex-col shrink-0 min-w-[6.5rem];
}

.crm-field-col-loss {
    @apply min-w-[8rem] max-w-[16rem];
}

.crm-field-label {
    @apply flex items-end h-5 text-xs font-semibold uppercase tracking-wide text-white-dark leading-tight;
}

.crm-field-value-wrap {
    @apply flex items-center min-h-[1.75rem] mt-2;
}

.crm-field-value {
    @apply text-sm font-semibold text-[#0e1726] dark:text-white-light leading-snug;
}

.crm-pill {
    @apply inline-flex items-center max-w-full px-2.5 py-1 text-xs font-medium rounded-full border leading-snug truncate;
}

.crm-pill-loss {
    @apply border-danger/30 bg-danger/10 text-danger dark:border-danger/40 dark:bg-danger/15;
}

.badge {
    @apply inline-block px-2.5 py-1 text-xs rounded-full;
}

.crm-status-badge {
    @apply font-semibold whitespace-nowrap;
}
</style>
