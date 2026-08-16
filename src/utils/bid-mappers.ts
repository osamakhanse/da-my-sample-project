import type { Bid, BidHistorySnapshot, BidOutcome, BidSecondaryContact, BidStage, PriorityLevel } from '@/types/bid';

function mapSecondaryContact(raw: Record<string, unknown>): BidSecondaryContact {
    const r = raw as Record<string, unknown>;
    const client = r.client && typeof r.client === 'object' ? (r.client as Record<string, unknown>) : null;
    return {
        id: Number(r.id),
        clientId: (r.clientId ?? r.client_id ?? null) as number | null,
        client: client
            ? {
                  id: Number(client.id),
                  clientName: (client.clientName ?? client.client_name ?? null) as string | null,
                  website: (client.website ?? null) as string | null,
                  address: (client.address ?? null) as string | null,
                  createdAt: (client.createdAt ?? client.created_at ?? null) as string | null,
                  updatedAt: (client.updatedAt ?? client.updated_at ?? null) as string | null,
              }
            : null,
        firstName: (r.firstName ?? r.first_name ?? null) as string | null,
        lastName: (r.lastName ?? r.last_name ?? null) as string | null,
        email: (r.email ?? null) as string | null,
        phone: (r.phone ?? null) as string | null,
        duplicateId: (r.duplicateId ?? r.duplicate_id ?? null) as string | null,
        jobTitle: (r.jobTitle ?? r.job_title ?? null) as string | null,
        leadId: (r.leadId ?? r.lead_id ?? null) as number | null,
        notes: (r.notes ?? null) as string | null,
        createdAt: (r.createdAt ?? r.created_at ?? null) as string | null,
        updatedAt: (r.updatedAt ?? r.updated_at ?? null) as string | null,
    };
}

const LEGACY_STAGE_LABELS: Record<string, BidStage> = {
    NEW_INQUIRY: 'New Inquiry',
    REACH_OUT: 'Reach Out',
    INTRO_CALL_SCHEDULED: 'Intro Call Scheduled',
    PRELIM_PREP: 'Prelim Prep',
    PRELIM_SENT: 'Prelim Sent',
    CONSULT_SCHEDULING: 'Consult Scheduling',
    CONSULT: 'Consult',
    PROPOSAL_PREP: 'Proposal Prep',
    PROPOSAL: 'Proposal',
    DOCUSIGN_CONTRACT: 'DocuSign & Contract',
};

export function normalizeStage(stage: unknown): BidStage {
    const raw = String(stage || '').trim();
    return (LEGACY_STAGE_LABELS[raw] || raw || 'New Inquiry') as BidStage;
}

export function normalizeOutcome(outcome: unknown): BidOutcome {
    const raw = String(outcome || '').trim().toUpperCase();
    if (raw === 'WON' || raw === 'LOST') return raw;
    return 'OPEN';
}

export function normalizePriority(priority: unknown): PriorityLevel {
    const raw = String(priority || '').trim().toUpperCase();
    if (raw === 'HIGH' || raw === 'LOW') return raw;
    return 'NORMAL';
}

function mapBidFields(raw: Record<string, unknown>, fallbackId?: number, existing?: Partial<Bid>): Omit<Bid, 'id'> & { id: number } {
    const r = raw as Record<string, unknown>;
    const id = Number(r.id ?? r.bidId ?? r.bid_id ?? fallbackId ?? existing?.id);
    const ownerRaw = r.ownerId ?? r.owner_id;
    const ownerId = ownerRaw === null || ownerRaw === undefined ? existing?.ownerId ?? 0 : Number(ownerRaw);
    const stageRaw = r.currentStage ?? r.current_stage ?? r.stage ?? r.status;

    return {
        id: Number.isFinite(id) ? id : 0,
        clientId: (r.clientId ?? r.client_id ?? existing?.clientId ?? null) as number | null,
        clientName: (r.clientName ?? r.client_name ?? existing?.clientName ?? null) as string | null,
        contactId: (r.contactId ?? r.contact_id ?? existing?.contactId ?? null) as number | null,
        contactName: (r.contactName ?? r.contact_name ?? existing?.contactName ?? null) as string | null,
        contactEmail: (r.contactEmail ?? r.contact_email ?? existing?.contactEmail ?? null) as string | null,
        contactPhone: (r.contactPhone ?? r.contact_phone ?? existing?.contactPhone ?? null) as string | null,
        leadId: (r.leadId ?? r.lead_id ?? existing?.leadId ?? null) as number | null,
        leadName: (r.leadName ?? r.lead_name ?? existing?.leadName ?? null) as string | null,
        leadEmail: (r.leadEmail ?? r.lead_email ?? existing?.leadEmail ?? null) as string | null,
        leadPhone: (r.leadPhone ?? r.lead_phone ?? existing?.leadPhone ?? null) as string | null,
        leadSource: (r.leadSource ?? r.lead_source ?? existing?.leadSource ?? null) as string | null,
        ownerId: Number.isFinite(ownerId) ? ownerId : 0,
        ownerName: (r.ownerName ?? r.owner_name ?? existing?.ownerName ?? null) as string | null,
        projectId: (r.projectId ?? r.project_id ?? existing?.projectId ?? null) as number | null,
        currentStage: stageRaw === null || stageRaw === undefined ? existing?.currentStage ?? 'New Inquiry' : normalizeStage(stageRaw),
        outcome: r.outcome === null || r.outcome === undefined ? existing?.outcome ?? 'OPEN' : normalizeOutcome(r.outcome),
        priorityLevel: normalizePriority(r.priorityLevel ?? r.priority_level ?? existing?.priorityLevel ?? 'NORMAL'),
        slaStatus: (r.slaStatus ?? r.sla_status ?? existing?.slaStatus ?? null) as string | null,
        lossReason: (r.lossReason ?? r.loss_reason ?? existing?.lossReason ?? null) as string | null,
        bidHours: (r.bidHours ?? r.bid_hours ?? existing?.bidHours ?? null) as number | null,
        inquiryReceivedAt: (r.inquiryReceivedAt ?? r.inquiry_received_at ?? existing?.inquiryReceivedAt ?? null) as string | null,
        bidSentAt: (r.bidSentAt ?? r.bid_sent_at ?? existing?.bidSentAt ?? null) as string | null,
        bidSignedAt: (r.bidSignedAt ?? r.bid_signed_at ?? existing?.bidSignedAt ?? null) as string | null,
        createdAt: String(r.createdAt ?? r.created_at ?? existing?.createdAt ?? new Date().toISOString()),
        updatedAt: (r.updatedAt ?? r.updated_at ?? existing?.updatedAt ?? null) as string | null,
        receivedPinterestImages: Boolean(
            r.receivedPinterestImages ?? r.received_pinterest_images ?? existing?.receivedPinterestImages ?? false,
        ),
        secondaryContacts: Array.isArray(r.secondaryContacts)
            ? (r.secondaryContacts as Record<string, unknown>[]).map(mapSecondaryContact)
            : existing?.secondaryContacts ?? [],
    };
}

export function mapBid(raw: Record<string, unknown>, fallbackId?: number, existing?: Bid): Bid {
    return mapBidFields(raw, fallbackId, existing);
}

export function mapBidHistory(raw: Record<string, unknown>): BidHistorySnapshot {
    const r = raw as Record<string, unknown>;
    const historyId = Number(r.id);
    const bidId = Number(r.bidId ?? r.bid_id);
    const recordedAt = String(r.recordedAt ?? r.recorded_at ?? r.updatedAt ?? r.updated_at ?? r.createdAt ?? r.created_at ?? new Date().toISOString());
    const stageHoursRaw = r.stageHours ?? r.stage_hours;
    const stageHours = stageHoursRaw === null || stageHoursRaw === undefined ? null : Number(stageHoursRaw);

    const bidFields = mapBidFields(raw, bidId);

    return {
        ...bidFields,
        historyId: Number.isFinite(historyId) ? historyId : 0,
        bidId: Number.isFinite(bidId) ? bidId : bidFields.id,
        recordedAt,
        stageHours: Number.isFinite(stageHours as number) ? (stageHours as number) : null,
    };
}

export function parseBidHistoryListing(data: unknown): { histories: BidHistorySnapshot[]; totalItems: number } {
    if (!data || typeof data !== 'object') {
        return { histories: [], totalItems: 0 };
    }
    const r = data as Record<string, unknown>;
    const list =
        (Array.isArray(r.histories) && r.histories) ||
        (Array.isArray(r.items) && r.items) ||
        (Array.isArray(r.content) && r.content) ||
        [];
    const total =
        typeof r.totalItems === 'number'
            ? r.totalItems
            : typeof r.totalElements === 'number'
              ? r.totalElements
              : typeof r.total === 'number'
                ? r.total
                : list.length;

    return {
        totalItems: total,
        histories: (list as Record<string, unknown>[]).map(mapBidHistory),
    };
}
