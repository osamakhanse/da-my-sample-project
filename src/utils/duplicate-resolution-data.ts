export type MatchType = 'EXACT_EMAIL' | 'STRONG_PHONE' | 'PROBABLE_FUZZY';

export interface ProfileRecord {
    id: number;
    recordType: 'CONTACT' | 'LEAD';
    firstName: string;
    lastName: string;
    companyName: string;
    emails: string[];
    phones: string[];
    jobTitle: string | null;
    sourceType?: 'EMAIL' | 'WEBSITE' | 'OTHER';
    subject?: string | null;
    messageBody?: string | null;
}

export interface DuplicateCase {
    id: number;
    matchType: MatchType;
    matchTypeLabel: string;
    confidence: number;
    existingClient: {
        id: number;
        companyName: string;
    };
    existingContact: ProfileRecord;
    incomingLeads: ProfileRecord[];
    reviewState?: 'PENDING' | 'DIFFERENT_PERSONS';
}

export const duplicateResolutionCasesSample: DuplicateCase[] = [
    {
        id: 2101,
        matchType: 'EXACT_EMAIL',
        matchTypeLabel: 'Exact Email',
        confidence: 98,
        existingClient: { id: 41, companyName: 'Liffey Logics' },
        existingContact: {
            id: 5,
            recordType: 'CONTACT',
            firstName: 'Ali',
            lastName: 'Khan',
            companyName: 'Liffey Logics',
            emails: ['ali@liffeylogics.com'],
            phones: ['+353 87 111 2222'],
            jobTitle: 'Procurement Manager',
        },
        incomingLeads: [
            {
                id: 10,
                recordType: 'LEAD',
                firstName: 'Ali',
                lastName: 'K',
                companyName: 'Liffey Logic',
                emails: ['ali@liffeylogics.com'],
                phones: ['+353 87 444 1111'],
                jobTitle: 'Ops Manager',
                sourceType: 'EMAIL',
                subject: 'Renovation quotation request',
                messageBody:
                    'Hello team,\n\nWe are planning a fit-out for our office extension and need a quotation for flooring and partitions.\n\nRegards,\nAli',
            },
            {
                id: 12,
                recordType: 'LEAD',
                firstName: 'A. Ali',
                lastName: '',
                companyName: 'Liffey Logics',
                emails: ['ali@liffeylogics.com'],
                phones: ['+353 89 222 9999'],
                jobTitle: null,
                sourceType: 'WEBSITE',
                messageBody:
                    'Submitted from website form:\nNeed an estimated timeline and budget for complete office renovation in Dublin city center.',
            },
        ],
        reviewState: 'PENDING',
    },
    {
        id: 2102,
        matchType: 'STRONG_PHONE',
        matchTypeLabel: 'Strong Phone',
        confidence: 91,
        existingClient: { id: 73, companyName: 'Northline Fitouts' },
        existingContact: {
            id: 23,
            recordType: 'CONTACT',
            firstName: 'Sara',
            lastName: 'Nolan',
            companyName: 'Northline Fitouts',
            emails: ['sara@nline.ie'],
            phones: ['+353 86 100 1000'],
            jobTitle: 'Director',
        },
        incomingLeads: [
            {
                id: 35,
                recordType: 'LEAD',
                firstName: 'Sarah',
                lastName: 'Nolan',
                companyName: 'Northline Fitouts',
                emails: ['s.nolan@nline.ie'],
                phones: ['0861001000'],
                jobTitle: 'Managing Director',
                sourceType: 'EMAIL',
                subject: 'Follow-up on previous inquiry',
                messageBody:
                    'Hi,\n\nFollowing up on our earlier conversation. Please share available slots for site visit next week.\n\nThanks,\nSarah Nolan',
            },
        ],
        reviewState: 'PENDING',
    },
    {
        id: 2103,
        matchType: 'PROBABLE_FUZZY',
        matchTypeLabel: 'Probable Fuzzy',
        confidence: 82,
        existingClient: { id: 11, companyName: 'Stonebridge Interiors' },
        existingContact: {
            id: 9,
            recordType: 'CONTACT',
            firstName: 'John',
            lastName: 'D',
            companyName: 'Stonebridge Interiors',
            emails: ['john@stonebridge.ie'],
            phones: ['+353 83 321 0000'],
            jobTitle: null,
        },
        incomingLeads: [
            {
                id: 41,
                recordType: 'LEAD',
                firstName: 'John',
                lastName: 'Doe',
                companyName: 'Stone Bridge Interior',
                emails: ['j.doe@stonebridge.ie'],
                phones: ['+353 83 321 0000'],
                jobTitle: 'Site Lead',
                sourceType: 'WEBSITE',
                messageBody:
                    'Website inquiry:\nLooking for subcontractor support for commercial interior finishing. Please call me back.',
            },
        ],
        reviewState: 'PENDING',
    },
    {
        id: 2104,
        matchType: 'EXACT_EMAIL',
        matchTypeLabel: 'Exact Email',
        confidence: 95,
        existingClient: { id: 88, companyName: 'Crescent Build Group' },
        existingContact: {
            id: 31,
            recordType: 'CONTACT',
            firstName: 'Hassan',
            lastName: 'Riaz',
            companyName: 'Crescent Build Group',
            emails: ['hassan@crescentbuild.ie'],
            phones: ['+353 85 220 4300'],
            jobTitle: 'Operations Lead',
        },
        incomingLeads: [
            {
                id: 57,
                recordType: 'LEAD',
                firstName: 'Hassan',
                lastName: 'R.',
                companyName: 'Crescent Build',
                emails: ['hassan@crescentbuild.ie'],
                phones: ['+353 85 220 9999'],
                jobTitle: 'Operations',
            },
        ],
        reviewState: 'PENDING',
    },
    {
        id: 2105,
        matchType: 'STRONG_PHONE',
        matchTypeLabel: 'Strong Phone',
        confidence: 89,
        existingClient: { id: 102, companyName: 'Apex Renovations' },
        existingContact: {
            id: 44,
            recordType: 'CONTACT',
            firstName: 'Niamh',
            lastName: 'Byrne',
            companyName: 'Apex Renovations',
            emails: ['niamh@apexreno.com'],
            phones: ['+353 86 550 1122'],
            jobTitle: 'Project Coordinator',
        },
        incomingLeads: [
            {
                id: 60,
                recordType: 'LEAD',
                firstName: 'N. Byrne',
                lastName: '',
                companyName: 'Apex Renovation',
                emails: ['coord@apexreno.com'],
                phones: ['086-550-1122'],
                jobTitle: null,
            },
            {
                id: 61,
                recordType: 'LEAD',
                firstName: 'Niamh',
                lastName: 'Byrne',
                companyName: 'Apex Renovations',
                emails: ['n.byrne@apexreno.com'],
                phones: ['+353 86 550 7788'],
                jobTitle: 'Project Coordinator',
            },
        ],
        reviewState: 'PENDING',
    },
    {
        id: 2106,
        matchType: 'PROBABLE_FUZZY',
        matchTypeLabel: 'Probable Fuzzy',
        confidence: 80,
        existingClient: { id: 119, companyName: 'Urban Craft Joinery' },
        existingContact: {
            id: 52,
            recordType: 'CONTACT',
            firstName: 'Patrick',
            lastName: 'Finn',
            companyName: 'Urban Craft Joinery',
            emails: ['patrick@urbancraft.ie'],
            phones: ['+353 83 190 2200'],
            jobTitle: 'Owner',
        },
        incomingLeads: [
            {
                id: 66,
                recordType: 'LEAD',
                firstName: 'Pat',
                lastName: 'Fin',
                companyName: 'UrbanCraft Joinery',
                emails: ['pat.finn@urbancraft.ie'],
                phones: ['+353 83 190 2200'],
                jobTitle: 'Founder',
            },
        ],
        reviewState: 'PENDING',
    },
    {
        id: 2107,
        matchType: 'EXACT_EMAIL',
        matchTypeLabel: 'Exact Email',
        confidence: 97,
        existingClient: { id: 127, companyName: 'North Harbour Interiors' },
        existingContact: {
            id: 58,
            recordType: 'CONTACT',
            firstName: 'Leah',
            lastName: 'Murphy',
            companyName: 'North Harbour Interiors',
            emails: ['leah@northharbour.ie'],
            phones: ['+353 87 404 8801'],
            jobTitle: 'Contracts Admin',
        },
        incomingLeads: [
            {
                id: 70,
                recordType: 'LEAD',
                firstName: 'Leah',
                lastName: 'Murphy',
                companyName: 'North Harbour Interiors',
                emails: ['leah@northharbour.ie'],
                phones: ['+353 87 404 8801'],
                jobTitle: null,
            },
            {
                id: 72,
                recordType: 'LEAD',
                firstName: 'L. Murphy',
                lastName: '',
                companyName: 'North Harbour Interior',
                emails: ['leah@northharbour.ie'],
                phones: ['+353 89 401 1100'],
                jobTitle: 'Admin',
            },
        ],
        reviewState: 'PENDING',
    },
    {
        id: 2108,
        matchType: 'STRONG_PHONE',
        matchTypeLabel: 'Strong Phone',
        confidence: 87,
        existingClient: { id: 133, companyName: 'Greenline Finishers' },
        existingContact: {
            id: 63,
            recordType: 'CONTACT',
            firstName: 'Bilal',
            lastName: 'Aslam',
            companyName: 'Greenline Finishers',
            emails: ['bilal@greenlinefinishers.ie'],
            phones: ['+353 85 990 3300'],
            jobTitle: 'Estimator',
        },
        incomingLeads: [
            {
                id: 79,
                recordType: 'LEAD',
                firstName: 'Bilal',
                lastName: 'A',
                companyName: 'Greenline Finisher',
                emails: ['estimates@greenlinefinishers.ie'],
                phones: ['085 990 3300'],
                jobTitle: 'Estimating',
            },
        ],
        reviewState: 'PENDING',
    },
];
