import type { Bid, BidHistorySnapshot, BidOutcome, BidSecondaryContact, BidStage, PriorityLevel } from '@/types/bid';
import { normalizeOutcome, normalizePriority, normalizeStage } from '@/utils/bid-mappers';

export const BID_STAGES: Array<{ value: BidStage; label: string }> = [
    { value: 'New Inquiry', label: 'New Inquiry' },
    { value: 'Reach Out', label: 'Reach Out' },
    { value: 'Intro Call Scheduled', label: 'Intro Call Scheduled' },
    { value: 'Prelim Prep', label: 'Prelim Prep' },
    { value: 'Prelim Sent', label: 'Prelim Sent' },
    { value: 'Consult Scheduling', label: 'Consult Scheduling' },
    { value: 'Consult', label: 'Consult' },
    { value: 'Proposal Prep', label: 'Proposal Prep' },
    { value: 'Proposal', label: 'Proposal' },
    { value: 'DocuSign & Contract', label: 'DocuSign & Contract' },
    { value: 'Onboarding', label: 'Onboarding' },
    { value: 'Measuring', label: 'Measuring' },
    { value: 'Design Prep', label: 'Design Prep' },
    { value: 'Inspo', label: 'Inspo' },
    { value: 'Kick Off', label: 'Kick Off' },
    { value: 'Active', label: 'Active' },
];

type BidLike = Bid | BidHistorySnapshot;

function displayPart(value?: string | null): string {
    return String(value ?? '').trim();
}

function joinNonEmpty(parts: Array<string | null | undefined>, separator = ' · '): string {
    return parts.map((part) => String(part ?? '').trim()).filter(Boolean).join(separator);
}

function humanizeLeadSource(source?: string | null): string {
    const raw = displayPart(source);
    if (!raw) return '';
    return raw
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function booleanDisplay(value: boolean | null | undefined): string {
    if (value === true) return 'Yes';
    if (value === false) return 'No';
    return '—';
}

export function formatDateTime(input?: string | null): string {
    if (!input) return '—';
    const date = new Date(input);
    if (Number.isNaN(date.getTime())) return input;
    return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date);
}

export function stageLabel(stage: BidStage): string {
    const normalized = normalizeStage(stage);
    return BID_STAGES.find((item) => item.value === normalized)?.label || normalized;
}

export function priorityLabel(priority: PriorityLevel): string {
    const normalized = normalizePriority(priority);
    if (normalized === 'HIGH') return 'High';
    if (normalized === 'LOW') return 'Low';
    return 'Normal';
}

export function stageBadgeClass(stage: BidStage): string {
    const normalized = normalizeStage(stage);
    if (normalized === 'New Inquiry' || normalized === 'Reach Out') return 'badge-outline-info';
    if (normalized === 'Proposal' || normalized === 'DocuSign & Contract') return 'badge-outline-warning';
    return 'badge-outline-primary';
}

export function outcomeBadgeClass(outcome: BidOutcome): string {
    if (outcome === 'WON') return 'badge-outline-success';
    if (outcome === 'LOST') return 'badge-outline-danger';
    return 'badge-outline-info';
}

export function priorityBadgeClass(priority: PriorityLevel): string {
    const normalized = normalizePriority(priority);
    if (normalized === 'HIGH') return 'badge-outline-danger';
    if (normalized === 'LOW') return 'badge-outline-warning';
    return 'badge-outline-primary';
}

export function bidLeadDisplay(bid: BidLike): string {
    const leadCore = joinNonEmpty([displayPart(bid.leadName), displayPart(bid.leadEmail), displayPart(bid.leadPhone)]);
    const source = humanizeLeadSource(bid.leadSource);
    return joinNonEmpty([leadCore, source]);
}

export function hasClientName(bid: BidLike): boolean {
    return !!bid.clientName?.trim();
}

export function bidClientDisplay(bid: BidLike): string {
    return displayPart(bid.clientName);
}

export function bidContactDisplay(bid: BidLike): string {
    return joinNonEmpty([displayPart(bid.contactName), displayPart(bid.contactEmail), displayPart(bid.contactPhone)]);
}

export function bidPrimaryName(bid: BidLike): string {
    return (
        bid.clientName?.trim() ||
        bid.leadName?.trim() ||
        bid.contactName?.trim() ||
        (bid.leadId ? `Lead #${bid.leadId}` : `Bid #${'bidId' in bid ? bid.bidId : bid.id}`)
    );
}

export function secondaryContactName(contact: BidSecondaryContact): string {
    return [contact.firstName, contact.lastName].map((part) => part?.trim()).filter(Boolean).join(' ').trim();
}

export function historyStageSlaLabel(stageHours: number | null, thresholdHours: number): string {
    if (stageHours === null || stageHours === undefined) return '—';
    return stageHours > thresholdHours ? 'SLA breached' : 'SLA on track';
}

export function historyStageSlaBadgeClass(stageHours: number | null, thresholdHours: number): string {
    if (stageHours === null || stageHours === undefined) return 'badge-outline-secondary';
    return stageHours > thresholdHours ? 'badge-outline-danger' : 'badge-outline-success';
}
