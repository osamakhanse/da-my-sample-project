export type BidStage =
    | 'New Inquiry'
    | 'Reach Out'
    | 'Intro Call Scheduled'
    | 'Prelim Prep'
    | 'Prelim Sent'
    | 'Consult Scheduling'
    | 'Consult'
    | 'Proposal Prep'
    | 'Proposal'
    | 'DocuSign & Contract'
    | 'Onboarding'
    | 'Measuring'
    | 'Design Prep'
    | 'Inspo'
    | 'Kick Off'
    | 'Active'
    | 'NEW_INQUIRY'
    | 'REACH_OUT'
    | 'INTRO_CALL_SCHEDULED'
    | 'PRELIM_PREP'
    | 'PRELIM_SENT'
    | 'CONSULT_SCHEDULING'
    | 'CONSULT'
    | 'PROPOSAL_PREP'
    | 'PROPOSAL'
    | 'DOCUSIGN_CONTRACT';

export type BidOutcome = 'OPEN' | 'WON' | 'LOST' | null;
export type PriorityLevel = 'HIGH' | 'NORMAL' | 'LOW';

export interface BidClientSummary {
    id: number;
    clientName?: string | null;
    website?: string | null;
    address?: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;
}

export interface BidSecondaryContact {
    id: number;
    clientId?: number | null;
    client?: BidClientSummary | null;
    firstName?: string | null;
    lastName?: string | null;
    email?: string | null;
    phone?: string | null;
    duplicateId?: string | null;
    jobTitle?: string | null;
    leadId?: number | null;
    notes?: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;
}

export interface Bid {
    id: number;
    clientId: number | null;
    clientName?: string | null;
    contactId: number | null;
    contactName?: string | null;
    contactEmail?: string | null;
    contactPhone?: string | null;
    leadId: number | null;
    leadName?: string | null;
    leadEmail?: string | null;
    leadPhone?: string | null;
    leadSource?: string | null;
    ownerId: number;
    ownerName?: string | null;
    projectId: number | null;
    currentStage: BidStage;
    outcome: BidOutcome;
    priorityLevel: PriorityLevel;
    slaStatus?: string | null;
    lossReason: string | null;
    bidHours: number | null;
    inquiryReceivedAt: string | null;
    bidSentAt: string | null;
    bidSignedAt: string | null;
    createdAt: string;
    updatedAt: string | null;
    receivedPinterestImages: boolean;
    secondaryContacts?: BidSecondaryContact[];
}

export type BidResponse = Bid;

export interface CreateBidRequest {
    leadId: number;
    ownerId: number;
    priorityLevel?: string;
    receivedPinterestImages?: boolean;
}

export interface UpdateBidRequest {
    status?: string;
    ownerId?: number;
    outcome?: string;
    lossReason?: string;
    bidHours?: number;
    priorityLevel?: string;
    projectId?: number | null;
    receivedPinterestImages?: boolean;
}

export interface BidActivity {
    id: number;
    bidId: number;
    userId: number;
    userName?: string | null;
    activityType: string;
    description: string | null;
    reminderDate: string | null;
    isCompleted: boolean;
    createdAt: string;
}

export interface BidAttachment {
    id: number;
    bidId: number;
    fileUrl: string;
    fileName: string;
    createdAt: string;
}

export interface BidActivityListingResponse {
    totalItems: number;
    activities: BidActivity[];
}

export interface BidAttachmentListingResponse {
    totalItems: number;
    attachments: BidAttachment[];
}

export interface EmailMessageAttachment {
    id: number;
    fileName: string;
    fileUrl: string;
}

export interface EmailMessageResponse {
    id: number;
    threadId: number | null;
    messageId: string | null;
    senderName: string | null;
    senderEmail: string | null;
    body: string;
    sentAt: string;
    isIncoming: boolean;
    attachments?: EmailMessageAttachment[];
}

export interface EmailThreadResponse {
    id: number;
    subject: string | null;
    contactId: number | null;
    leadId: number | null;
    messages: EmailMessageResponse[];
}

export interface SendCrmEmailRequest {
    contactId: number;
    leadId: number;
    subject: string;
    body: string;
    inReplyToMessageId: string | null;
}

/** Full bid snapshot from history API (previous state before an update). */
export interface BidHistorySnapshot extends Omit<Bid, 'id'> {
    historyId: number;
    bidId: number;
    recordedAt: string;
    stageHours: number | null;
    createdBy?: number | null;
    updatedBy?: number | null;
}

/** @deprecated Use BidHistorySnapshot */
export type BidHistoryResponse = BidHistorySnapshot;

export interface BidHistoryListingResponse {
    totalItems: number;
    histories: BidHistorySnapshot[];
}
