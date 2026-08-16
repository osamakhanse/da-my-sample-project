import type { PriorityLevel } from '@/types/bid';
import type { LeadListingResponse, LeadResponse } from '@/types/lead';
import { isEmailSource, isEmailWebhookSource, isWebsiteSource } from '@/utils/lead-note';

export function normalizeLeadPriority(priority: unknown): PriorityLevel {
    const raw = String(priority || '').trim().toUpperCase();
    if (raw === 'HIGH' || raw === 'LOW') return raw;
    return 'NORMAL';
}

export function mapHasContractor(raw: Record<string, unknown>): boolean | null {
    const r = raw as Record<string, any>;
    const value = r.hasContractor ?? r.has_contractor;
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    if (typeof value === 'string') {
        const normalized = value.trim().toLowerCase();
        if (['true', 'yes', 'y', '1'].includes(normalized)) return true;
        if (['false', 'no', 'n', '0'].includes(normalized)) return false;
    }
    return null;
}

export function mapApiLead(raw: Record<string, unknown>): LeadResponse {
    const r = raw as Record<string, any>;
    const phoneRaw = r.phone ?? r.phoneNumber ?? r.phone_number ?? r.mobile ?? r.mobileNumber ?? r.mobile_number;
    const phoneStr = phoneRaw === null || phoneRaw === undefined ? null : String(phoneRaw).trim() || null;
    const projectStartRaw =
        r.projectStartDate ?? r.projectStartdate ?? r.project_start_date ?? r.project_startdate ?? null;
    const projectStartStr =
        projectStartRaw === null || projectStartRaw === undefined ? null : String(projectStartRaw).trim() || null;

    const isOpenedRaw = r.isOpened ?? r.is_opened ?? r.opened;
    const mergedIntoLeadRaw = r.mergedIntoLeadId ?? r.merged_into_lead_id;

    const clientIdRaw = r.clientId ?? r.client_id;
    const contactIdRaw = r.contactId ?? r.contact_id;
    const bidIdRaw = r.bidId ?? r.bid_id;

    return {
        id: Number(r.id),
        name: r.name ?? null,
        clientName: r.clientName ?? r.client_name ?? null,
        clientId:
            clientIdRaw === null || clientIdRaw === undefined || clientIdRaw === ''
                ? null
                : Number.isFinite(Number(clientIdRaw))
                  ? Number(clientIdRaw)
                  : null,
        email: r.email ?? null,
        subject: r.subject ?? null,
        phone: phoneStr,
        location: r.location ?? null,
        note: r.note ?? null,
        projectBudget: r.projectBudget ?? r.project_budget ?? null,
        projectStartDate: projectStartStr,
        hasContractor: mapHasContractor(r),
        referralSource: r.referralSource ?? r.referral_source ?? null,
        source: String(r.source ?? ''),
        status: String(r.status ?? ''),
        priorityLevel: normalizeLeadPriority(r.priorityLevel ?? r.priority_level),
        contactId:
            contactIdRaw === null || contactIdRaw === undefined || contactIdRaw === ''
                ? null
                : Number.isFinite(Number(contactIdRaw))
                  ? Number(contactIdRaw)
                  : null,
        bidId:
            bidIdRaw === null || bidIdRaw === undefined || bidIdRaw === ''
                ? null
                : Number.isFinite(Number(bidIdRaw))
                  ? Number(bidIdRaw)
                  : null,
        bidName: (r.bidName ?? r.bid_name ?? null) as string | null,
        isOpened:
            typeof isOpenedRaw === 'boolean'
                ? isOpenedRaw
                : typeof isOpenedRaw === 'number'
                  ? isOpenedRaw > 0
                  : String(isOpenedRaw ?? '').toLowerCase() === 'true',
        mergedIntoLeadId:
            mergedIntoLeadRaw === null || mergedIntoLeadRaw === undefined || mergedIntoLeadRaw === ''
                ? null
                : Number.isFinite(Number(mergedIntoLeadRaw))
                  ? Number(mergedIntoLeadRaw)
                  : null,
        createdAt: (r.createdAt ?? r.created_at ?? null) as string | null,
        updatedAt: (r.updatedAt ?? r.updated_at ?? null) as string | null,
    };
}

export function leadRecencyTimestamp(lead: LeadResponse): number {
    const updated = lead.updatedAt ? new Date(lead.updatedAt).getTime() : Number.NaN;
    if (Number.isFinite(updated)) return updated;
    const created = lead.createdAt ? new Date(lead.createdAt).getTime() : Number.NaN;
    if (Number.isFinite(created)) return created;
    return lead.id;
}

export function sortLeadsByUpdatedAt(leads: LeadResponse[]): LeadResponse[] {
    return [...leads].sort((a, b) => {
        const timeA = leadRecencyTimestamp(a);
        const timeB = leadRecencyTimestamp(b);
        return timeB - timeA || b.id - a.id;
    });
}

export function unwrapLeadRecord(data: unknown): Record<string, unknown> | null {
    if (!data || typeof data !== 'object') return null;
    const root = data as Record<string, unknown>;
    if (typeof root.id === 'number' || typeof root.id === 'string') {
        return root;
    }
    const nested = root.lead ?? root.data ?? root.item;
    if (nested && typeof nested === 'object') {
        return nested as Record<string, unknown>;
    }
    return null;
}

export function parseLeadListing(data: unknown): { leads: LeadResponse[]; totalItems: number; totalUnopenedItems: number } {
    if (Array.isArray(data)) {
        return {
            leads: data.map((row) => mapApiLead(row as Record<string, unknown>)),
            totalItems: data.length,
            totalUnopenedItems: data.filter((row) => !mapApiLead(row as Record<string, unknown>).isOpened).length,
        };
    }
    if (data && typeof data === 'object') {
        const o = data as LeadListingResponse & Record<string, unknown>;
        const rawLeads = o.leads;
        const list: unknown[] = Array.isArray(rawLeads) ? rawLeads : [];
        const totalItems =
            typeof o.totalItems === 'number'
                ? o.totalItems
                : typeof o.total_items === 'number'
                  ? (o.total_items as number)
                  : list.length;
        return {
            leads: list.map((row) => mapApiLead(row as Record<string, unknown>)),
            totalItems,
            totalUnopenedItems:
                typeof o.totalUnopenedItems === 'number'
                    ? o.totalUnopenedItems
                    : typeof o.total_unopened_items === 'number'
                      ? (o.total_unopened_items as number)
                      : 0,
        };
    }
    return { leads: [], totalItems: 0, totalUnopenedItems: 0 };
}

/** Inbound pipeline leads pushed on /topic/leads (not /topic/leads/{id}/emails). */
export function isRealtimePipelineLeadSource(source: string | null | undefined): boolean {
    if (isWebsiteSource(source)) return true;
    if (isEmailWebhookSource(source)) return true;
    const normalized = String(source || '').trim().toUpperCase();
    if (normalized === 'EMAIL') return true;
    return isEmailSource(source);
}

export type LeadListFilterContext = {
    pageNumber: number;
    searchTerm: string;
    sourceFilter: string;
    priorityFilter: string;
    readFilter: string;
    clientId: number | null;
    clientName: string;
};

export function leadMatchesListFilters(lead: LeadResponse, filters: LeadListFilterContext): boolean {
    if (filters.pageNumber !== 0) return false;

    const term = filters.searchTerm.trim().toLowerCase();
    if (term) {
        const haystack = [lead.name, lead.email, lead.phone, lead.clientName, lead.location, lead.note, lead.subject]
            .filter((value) => value && String(value).trim())
            .join(' ')
            .toLowerCase();
        if (!haystack.includes(term)) return false;
    }

    const sourceFilter = filters.sourceFilter.trim().toUpperCase();
    if (sourceFilter) {
        if (sourceFilter === 'EMAIL' && !isEmailSource(lead.source)) return false;
        if (sourceFilter === 'WEBSITE' && !isWebsiteSource(lead.source)) return false;
        if (sourceFilter !== 'EMAIL' && sourceFilter !== 'WEBSITE') {
            if (String(lead.source || '').trim().toUpperCase() !== sourceFilter) return false;
        }
    }

    if (filters.priorityFilter && normalizeLeadPriority(lead.priorityLevel) !== filters.priorityFilter) {
        return false;
    }

    if (filters.readFilter === 'unread' && lead.isOpened) return false;

    if (filters.clientId && lead.clientId !== filters.clientId) return false;

    const clientName = filters.clientName.trim().toLowerCase();
    if (!filters.clientId && clientName) {
        const leadClient = String(lead.clientName || '').trim().toLowerCase();
        if (!leadClient.includes(clientName)) return false;
    }

    return true;
}

export function booleanDisplay(value: boolean | null | undefined): string {
    return typeof value === 'boolean' ? (value ? 'Yes' : 'No') : '—';
}

export function displayLeadField(value: string | null | undefined): string {
    return value && String(value).trim() ? String(value) : '—';
}
