import type { PriorityLevel } from '@/types/bid';

export interface LeadResponse {
    id: number;
    name: string | null;
    clientName?: string | null;
    clientId?: number | null;
    email: string | null;
    subject?: string | null;
    phone: string | null;
    location: string | null;
    note: string | null;
    projectBudget: string | null;
    projectStartDate: string | null;
    hasContractor: boolean | null;
    referralSource: string | null;
    source: string;
    status: string;
    priorityLevel: PriorityLevel;
    contactId?: number | null;
    bidId?: number | null;
    bidName?: string | null;
    isOpened: boolean;
    mergedIntoLeadId: number | null;
    createdAt?: string | null;
    updatedAt?: string | null;
}

export interface LeadListingResponse {
    leads: LeadResponse[];
    totalItems: number;
    totalUnopenedItems?: number;
}
