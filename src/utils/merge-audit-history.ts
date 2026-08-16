import { computed, ref } from 'vue';

export type ResolutionAction = 'MERGE' | 'LINK_TO_CLIENT' | 'NOT_DUPLICATE';

export interface AuditEntry {
    id: number;
    action: ResolutionAction;
    actionLabel: string;
    survivingLabel: string | null;
    mergedRecordLabels: string[];
    previousDataSnapshot: string;
    resolvedBy: string;
    createdAt: string;
}

const STORAGE_KEY = 'crm-merge-audit-history';
const auditHistory = ref<AuditEntry[]>(loadFromStorage());
const sampleEntries = ref<AuditEntry[]>([
    {
        id: -1001,
        action: 'MERGE',
        actionLabel: 'Merged',
        survivingLabel: 'Contact #77',
        mergedRecordLabels: ['Lead #202', 'Lead #205'],
        previousDataSnapshot:
            '{"incomingLeads":[{"id":202,"firstName":"Omar","lastName":"Q","companyName":"Skyline Fitouts","emails":["omar@skyline.ie"],"phones":["+353 86 700 1200"],"jobTitle":"Estimator"},{"id":205,"firstName":"Omar","lastName":"Qureshi","companyName":"Skyline Fitout","emails":["o.qureshi@skyline.ie"],"phones":["+353 86 700 2233"],"jobTitle":"Estimator"}]}',
        resolvedBy: 'Arsil',
        createdAt: '4/28/2026, 10:12:00 PM',
    },
    {
        id: -1002,
        action: 'LINK_TO_CLIENT',
        actionLabel: 'Linked to company',
        survivingLabel: 'Contact #81',
        mergedRecordLabels: ['Lead #219'],
        previousDataSnapshot:
            '{"incomingLeads":[{"id":219,"firstName":"Ayesha","lastName":"N","companyName":"Orchid Interiors","emails":["ayesha@orchid.ie"],"phones":["+353 83 410 9000"],"jobTitle":"Coordinator"}]}',
        resolvedBy: 'Ali',
        createdAt: '4/28/2026, 10:26:14 PM',
    },
    {
        id: -1003,
        action: 'NOT_DUPLICATE',
        actionLabel: 'Marked different',
        survivingLabel: null,
        mergedRecordLabels: [],
        previousDataSnapshot:
            '{"incomingLeads":[{"id":231,"firstName":"John","lastName":"M","companyName":"Nova Build","emails":["john@novabuild.ie"],"phones":["+353 85 332 7100"],"jobTitle":null}]}',
        resolvedBy: 'Osama',
        createdAt: '4/28/2026, 10:41:27 PM',
    },
    {
        id: -1004,
        action: 'MERGE',
        actionLabel: 'Merged',
        survivingLabel: 'Contact #90',
        mergedRecordLabels: ['Lead #244'],
        previousDataSnapshot:
            '{"incomingLeads":[{"id":244,"firstName":"Sara","lastName":"Lee","companyName":"Crown Works","emails":["sara@crown.ie"],"phones":["+353 89 777 1234"],"jobTitle":"PM"}]}',
        resolvedBy: 'Arsil',
        createdAt: '4/28/2026, 11:05:42 PM',
    },
    {
        id: -1005,
        action: 'LINK_TO_CLIENT',
        actionLabel: 'Linked to company',
        survivingLabel: 'Contact #96',
        mergedRecordLabels: ['Lead #248', 'Lead #250'],
        previousDataSnapshot:
            '{"incomingLeads":[{"id":248,"firstName":"Bilal","lastName":"R","companyName":"PrimeBuild","emails":["bilal@primebuild.ie"],"phones":["+353 83 773 6611"],"jobTitle":"QS"},{"id":250,"firstName":"B.","lastName":"Raza","companyName":"Prime Build","emails":["b.raza@primebuild.ie"],"phones":["+353 83 773 6622"],"jobTitle":"QS"}]}',
        resolvedBy: 'Ali',
        createdAt: '4/28/2026, 11:22:09 PM',
    },
    {
        id: -1006,
        action: 'MERGE',
        actionLabel: 'Merged',
        survivingLabel: 'Contact #103',
        mergedRecordLabels: ['Lead #260'],
        previousDataSnapshot:
            '{"incomingLeads":[{"id":260,"firstName":"Nora","lastName":"H","companyName":"Urban Panel","emails":["nora@urbanpanel.ie"],"phones":["+353 85 880 1200"],"jobTitle":"Design Lead"}]}',
        resolvedBy: 'Osama',
        createdAt: '4/28/2026, 11:40:16 PM',
    },
    {
        id: -1007,
        action: 'NOT_DUPLICATE',
        actionLabel: 'Marked different',
        survivingLabel: null,
        mergedRecordLabels: [],
        previousDataSnapshot:
            '{"incomingLeads":[{"id":268,"firstName":"Patrick","lastName":"F","companyName":"Delta Joinery","emails":["patrick@delta.ie"],"phones":["+353 86 210 4422"],"jobTitle":"Owner"}]}',
        resolvedBy: 'Arsil',
        createdAt: '4/28/2026, 11:49:55 PM',
    },
    {
        id: -1008,
        action: 'MERGE',
        actionLabel: 'Merged',
        survivingLabel: 'Contact #114',
        mergedRecordLabels: ['Lead #271', 'Lead #272'],
        previousDataSnapshot:
            '{"incomingLeads":[{"id":271,"firstName":"Leah","lastName":"M","companyName":"BlueArc","emails":["leah@bluearc.ie"],"phones":["+353 87 900 4411"],"jobTitle":"Admin"},{"id":272,"firstName":"Leah","lastName":"Murphy","companyName":"Blue Arc","emails":["l.murphy@bluearc.ie"],"phones":["+353 87 900 4412"],"jobTitle":"Admin"}]}',
        resolvedBy: 'Ali',
        createdAt: '4/29/2026, 12:00:38 AM',
    },
    {
        id: -1009,
        action: 'LINK_TO_CLIENT',
        actionLabel: 'Linked to company',
        survivingLabel: 'Contact #118',
        mergedRecordLabels: ['Lead #279'],
        previousDataSnapshot:
            '{"incomingLeads":[{"id":279,"firstName":"Adeel","lastName":"K","companyName":"Vertex Rooms","emails":["adeel@vertexrooms.ie"],"phones":["+353 89 114 7720"],"jobTitle":"Procurement"}]}',
        resolvedBy: 'Osama',
        createdAt: '4/29/2026, 12:06:19 AM',
    },
    {
        id: -1010,
        action: 'MERGE',
        actionLabel: 'Merged',
        survivingLabel: 'Contact #121',
        mergedRecordLabels: ['Lead #284'],
        previousDataSnapshot:
            '{"incomingLeads":[{"id":284,"firstName":"Noel","lastName":"A","companyName":"Aster Build","emails":["noel@aster.ie"],"phones":["+353 83 441 8800"],"jobTitle":"Supervisor"}]}',
        resolvedBy: 'Arsil',
        createdAt: '4/29/2026, 12:11:02 AM',
    },
    {
        id: -1011,
        action: 'NOT_DUPLICATE',
        actionLabel: 'Marked different',
        survivingLabel: null,
        mergedRecordLabels: [],
        previousDataSnapshot:
            '{"incomingLeads":[{"id":290,"firstName":"Imran","lastName":"S","companyName":"Pioneer Facades","emails":["imran@pioneer.ie"],"phones":["+353 86 660 3300"],"jobTitle":"Lead"}]}',
        resolvedBy: 'Ali',
        createdAt: '4/29/2026, 12:14:45 AM',
    },
    {
        id: -1012,
        action: 'MERGE',
        actionLabel: 'Merged',
        survivingLabel: 'Contact #125',
        mergedRecordLabels: ['Lead #294', 'Lead #295'],
        previousDataSnapshot:
            '{"incomingLeads":[{"id":294,"firstName":"Hina","lastName":"Y","companyName":"Oakline","emails":["hina@oakline.ie"],"phones":["+353 87 330 7711"],"jobTitle":"Coordinator"},{"id":295,"firstName":"Hina","lastName":"Yusuf","companyName":"Oak Line","emails":["h.yusuf@oakline.ie"],"phones":["+353 87 330 7712"],"jobTitle":"Coordinator"}]}',
        resolvedBy: 'Osama',
        createdAt: '4/29/2026, 12:19:23 AM',
    },
]);
const combinedAuditHistory = computed(() => [...auditHistory.value, ...sampleEntries.value]);

function loadFromStorage(): AuditEntry[] {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return (parsed as AuditEntry[]).map((entry) => ({
            ...entry,
            // Backward compatibility for older stored rows created before NOT_DUPLICATE surviving handling.
            survivingLabel: entry.action === 'NOT_DUPLICATE' ? null : entry.survivingLabel ?? null,
        }));
    } catch {
        return [];
    }
}

function saveToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(auditHistory.value));
}

export function useMergeAuditHistory() {
    const addEntry = (entry: AuditEntry) => {
        auditHistory.value.unshift(entry);
        saveToStorage();
    };

    const removeEntry = (id: number) => {
        if (id < 0) {
            sampleEntries.value = sampleEntries.value.filter((entry) => entry.id !== id);
        } else {
            auditHistory.value = auditHistory.value.filter((entry) => entry.id !== id);
            saveToStorage();
        }
    };

    const clearEntries = () => {
        auditHistory.value = [];
        saveToStorage();
    };

    return {
        auditHistory,
        combinedAuditHistory,
        addEntry,
        removeEntry,
        clearEntries,
    };
}
