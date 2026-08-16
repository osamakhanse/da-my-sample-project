<template>
    <div>
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
                <h2 class="text-2xl font-bold">Alerts & Notifications</h2>
                <p class="text-white-dark mt-1 max-w-3xl">
                    Configure trigger rules, delivery channels, quiet hours, and templates for operational alerts.
                </p>
            </div>
            <span class="badge badge-outline-primary self-start md:self-auto">{{ activeRulesCount }} active rules</span>
        </div>

        <div class="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">
            <div class="xl:col-span-8 panel border-[#e0e6ed] dark:border-[#1b2e4b]">
                <h5 class="font-semibold text-lg mb-4">Admin Notification Builder</h5>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="relative" ref="eventsDropdownRef">
                        <label class="text-sm font-semibold mb-1 block">Events</label>
                        <button type="button" class="form-input text-left flex items-center justify-between gap-2" @click="eventsDropdownOpen = !eventsDropdownOpen">
                            <span class="truncate">{{ previewEvents }}</span>
                            <span class="text-white-dark text-xs">▼</span>
                        </button>
                        <div
                            v-if="eventsDropdownOpen"
                            class="absolute z-20 mt-1 w-full rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white dark:bg-[#0e1726] p-2 shadow-lg max-h-52 overflow-y-auto"
                        >
                            <label
                                v-for="event in EVENT_OPTIONS"
                                :key="event.value"
                                class="flex items-center gap-2 rounded px-2 py-1.5 hover:bg-white-light/60 dark:hover:bg-dark/40 cursor-pointer"
                            >
                                <input v-model="builder.eventNames" type="checkbox" :value="event.value" class="form-checkbox text-primary" />
                                <span class="text-sm">{{ event.label }}</span>
                            </label>
                        </div>
                    </div>
                    <div>
                        <label class="text-sm font-semibold mb-1 block">Target type</label>
                        <select v-model="builder.targetType" class="form-select">
                            <option value="ROLE">Role</option>
                            <option value="USER">Specific user</option>
                        </select>
                    </div>

                    <div v-if="builder.targetType === 'ROLE'" class="relative" ref="rolesDropdownRef">
                        <label class="text-sm font-semibold mb-1 block">Target role</label>
                        <button type="button" class="form-input text-left flex items-center justify-between gap-2" @click="rolesDropdownOpen = !rolesDropdownOpen">
                            <span class="truncate">{{ previewRoles }}</span>
                            <span class="text-white-dark text-xs">▼</span>
                        </button>
                        <div
                            v-if="rolesDropdownOpen"
                            class="absolute z-20 mt-1 w-full rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white dark:bg-[#0e1726] p-2 shadow-lg max-h-52 overflow-y-auto"
                        >
                            <label
                                v-for="role in ROLE_OPTIONS"
                                :key="role.id"
                                class="flex items-center gap-2 rounded px-2 py-1.5 hover:bg-white-light/60 dark:hover:bg-dark/40 cursor-pointer"
                            >
                                <input v-model="builder.targetRoleIds" type="checkbox" :value="role.id" class="form-checkbox text-primary" />
                                <span class="text-sm">{{ role.name }}</span>
                            </label>
                        </div>
                    </div>
                    <div v-else>
                        <label class="text-sm font-semibold mb-1 block">Target user</label>
                        <select v-model="builder.targetUserId" class="form-select">
                            <option v-for="user in USER_OPTIONS" :key="user.id" :value="user.id">{{ user.name }}</option>
                        </select>
                    </div>
                </div>

                <div class="mt-5">
                    <label class="text-sm font-semibold mb-2 block">Channels</label>
                    <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
                        <label
                            v-for="channel in CHANNEL_OPTIONS"
                            :key="channel.value"
                            class="flex items-center gap-2 rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] p-2 cursor-pointer"
                        >
                            <input v-model="builder.channels" type="checkbox" :value="channel.value" class="form-checkbox text-primary" />
                            <span class="text-sm">{{ channel.label }}</span>
                        </label>
                    </div>
                </div>

                <div class="mt-5 rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] p-4">
                    <div class="flex items-center justify-between gap-3 mb-3">
                        <div class="font-semibold">Quiet hours</div>
                        <label class="inline-flex items-center gap-2 text-sm">
                            <input v-model="builder.quietHoursEnabled" type="checkbox" class="form-checkbox text-primary" />
                            Enable
                        </label>
                    </div>
                    <div v-if="builder.quietHoursEnabled" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label class="text-sm font-semibold mb-1 block">Start</label>
                            <input v-model="builder.quietHoursStart" type="time" class="form-input" />
                        </div>
                        <div>
                            <label class="text-sm font-semibold mb-1 block">End</label>
                            <input v-model="builder.quietHoursEnd" type="time" class="form-input" />
                        </div>
                    </div>
                </div>

                <div class="mt-5">
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label class="text-sm font-semibold mb-1 block">Template event</label>
                            <template v-if="selectedEventsForTemplate.length > 1">
                                <select v-model="builder.templateEventName" class="form-select">
                                    <option v-for="event in selectedEventsForTemplate" :key="event" :value="event">
                                        {{ prettyEvent(event) }}
                                    </option>
                                </select>
                            </template>
                            <template v-else>
                                <input type="text" class="form-input" :value="prettyEvent(builder.templateEventName)" readonly />
                            </template>
                        </div>
                        <div>
                            <label class="text-sm font-semibold mb-1 block">Template channel</label>
                            <template v-if="selectedChannelsForTemplate.length > 1">
                                <select v-model="builder.templateChannel" class="form-select">
                                    <option v-for="channel in selectedChannelsForTemplate" :key="channel" :value="channel">{{ channel }}</option>
                                </select>
                            </template>
                            <template v-else>
                                <input type="text" class="form-input" :value="builder.templateChannel" readonly />
                            </template>
                        </div>
                        <div>
                            <label class="text-sm font-semibold mb-1 block">Subject (email only)</label>
                            <input
                                :value="templateSubject"
                                type="text"
                                class="form-input"
                                placeholder="New lead alert..."
                                :disabled="builder.templateChannel !== 'EMAIL'"
                                @input="onTemplateSubjectChange(($event.target as HTMLInputElement).value)"
                            />
                        </div>
                    </div>
                    <div class="mt-3">
                        <label class="text-sm font-semibold mb-1 block">Body template</label>
                        <textarea
                            :value="templateBody"
                            class="form-textarea min-h-[120px]"
                            placeholder="Hey {{ownerName}}, a new lead {{leadName}} has arrived."
                            @input="onTemplateBodyChange(($event.target as HTMLTextAreaElement).value)"
                        ></textarea>
                    </div>
                    <div class="mt-3">
                        <div class="text-sm font-semibold mb-2">Available tags</div>
                        <div class="flex flex-wrap gap-2">
                            <button
                                v-for="tag in availableTags"
                                :key="tag"
                                type="button"
                                class="btn btn-outline-primary btn-sm"
                                @click="insertTag(tag)"
                            >
                                {{ tag }}
                            </button>
                        </div>
                    </div>
                </div>

                <div class="flex flex-wrap gap-2 mt-6">
                    <button type="button" class="btn btn-primary" @click="createRuleFromBuilder">Save Rule + Template</button>
                    <button type="button" class="btn btn-outline-danger" @click="resetBuilder">Reset</button>
                </div>
            </div>

            <div class="xl:col-span-4 panel border-[#e0e6ed] dark:border-[#1b2e4b]">
                <h5 class="font-semibold text-lg mb-4">Preview</h5>
                <div class="space-y-2 text-sm">
                    <div><span class="text-white-dark">Events:</span> {{ previewEvents }}</div>
                    <div><span class="text-white-dark">Channels:</span> {{ builder.channels.join(', ') || '—' }}</div>
                    <div><span class="text-white-dark">Target:</span> {{ previewTarget }}</div>
                    <div><span class="text-white-dark">Quiet Hours:</span> {{ quietHoursLabel }}</div>
                </div>
                <div class="mt-3 space-y-3 max-h-[420px] overflow-y-auto pr-1">
                    <div
                        v-for="item in previewItems"
                        :key="`${item.eventName}-${item.channel}`"
                        class="rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/40 dark:bg-dark/40 p-3 text-sm"
                    >
                        <div class="font-semibold">{{ prettyEvent(item.eventName) }} · {{ item.channel }}</div>
                        <div v-if="item.channel === 'EMAIL'" class="text-xs text-white-dark mt-1">Subject: {{ item.subject || '—' }}</div>
                        <div class="mt-2 whitespace-pre-wrap break-words">{{ item.body }}</div>
                    </div>
                </div>
            </div>
        </div>

        <div class="panel border-[#e0e6ed] dark:border-[#1b2e4b] mb-6">
            <h5 class="font-semibold text-lg mb-4">Notification rules</h5>
            <div class="table-responsive">
                <table class="min-w-[980px]">
                    <thead>
                        <tr>
                            <th>Event</th>
                            <th>Channels</th>
                            <th>Target</th>
                            <th>Quiet Hours</th>
                            <th>Status</th>
                            <th>Updated</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="rule in rules" :key="rule.id">
                            <td class="whitespace-nowrap">{{ prettyEvent(rule.eventName) }}</td>
                            <td>{{ rule.channel.join(', ') }}</td>
                            <td>{{ rule.targetLabel }}</td>
                            <td>{{ rule.quietHoursStart && rule.quietHoursEnd ? `${rule.quietHoursStart} - ${rule.quietHoursEnd}` : 'Off' }}</td>
                            <td>
                                <button type="button" class="badge" :class="rule.isActive ? 'badge-outline-success' : 'badge-outline-danger'" @click="rule.isActive = !rule.isActive">
                                    {{ rule.isActive ? 'Active' : 'Inactive' }}
                                </button>
                            </td>
                            <td class="whitespace-nowrap">{{ rule.updatedAt }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <div class="panel border-[#e0e6ed] dark:border-[#1b2e4b]">
            <h5 class="font-semibold text-lg mb-4">Alert delivery log</h5>
            <div class="table-responsive">
                <table class="min-w-[900px]">
                    <thead>
                        <tr>
                            <th>Channel</th>
                            <th>Status</th>
                            <th>Dispatched</th>
                            <th>Error</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="item in deliveryLogs" :key="item.id">
                            <td class="whitespace-nowrap">{{ item.channel }}</td>
                            <td>
                                <span class="badge" :class="deliveryStatusClass(item.status)">{{ item.status }}</span>
                            </td>
                            <td class="whitespace-nowrap">{{ item.dispatchedAt || '—' }}</td>
                            <td class="text-sm">{{ item.errorMessage || '—' }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Swal from 'sweetalert2';
import { useMeta } from '@/composables/use-meta';

useMeta({ title: 'CRM · Notifications Builder' });

type EventName = 'NEW_LEAD' | 'BID_SIGNED' | 'STAGE_CHANGE' | 'OVERDUE_FOLLOW_UP';
type Channel = 'EMAIL' | 'SLACK' | 'SMS' | 'IN_APP';
type DeliveryStatus = 'SENT' | 'FAILED' | 'QUEUED_QUIET_HOURS';
type ChannelTemplate = { subject: string; body: string };
type EventChannelTemplates = Record<EventName, Record<Channel, ChannelTemplate>>;

const EVENT_OPTIONS: Array<{ value: EventName; label: string }> = [
    { value: 'NEW_LEAD', label: 'New Lead' },
    { value: 'BID_SIGNED', label: 'Bid Signed' },
    { value: 'STAGE_CHANGE', label: 'Stage Change' },
    { value: 'OVERDUE_FOLLOW_UP', label: 'Overdue Follow-up' },
];

const CHANNEL_OPTIONS: Array<{ value: Channel; label: string }> = [
    { value: 'EMAIL', label: 'Email' },
    { value: 'SLACK', label: 'Slack' },
    { value: 'SMS', label: 'SMS' },
    { value: 'IN_APP', label: 'In-app' },
];

const ROLE_OPTIONS = [
    { id: 1, name: 'Admin' },
    { id: 2, name: 'Manager' },
    { id: 3, name: 'Test Role' },
    { id: 4, name: 'Employee' },
    { id: 5, name: 'Creative Director' },
    { id: 6, name: 'Design Edit' },
    { id: 7, name: 'Design View' },
    { id: 8, name: 'Operations View' },
    { id: 9, name: 'Operations Edit' },
];

const USER_OPTIONS = [
    { id: 11, name: 'Hassan' },
    { id: 12, name: 'Osama' },
    { id: 13, name: 'Ali' },
    { id: 14, name: 'Arsil' },
    { id: 15, name: 'Nimra' },
    { id: 16, name: 'Hamza' },
    { id: 17, name: 'Sara' },
];

const tagsByEvent: Record<EventName, string[]> = {
    NEW_LEAD: ['{{leadName}}', '{{leadEmail}}', '{{companyName}}', '{{assignedOwner}}'],
    BID_SIGNED: ['{{clientName}}', '{{bidId}}', '{{bidAmount}}', '{{signedAt}}'],
    STAGE_CHANGE: ['{{leadName}}', '{{fromStage}}', '{{toStage}}', '{{updatedBy}}'],
    OVERDUE_FOLLOW_UP: ['{{leadName}}', '{{stageName}}', '{{daysOverdue}}', '{{ownerName}}'],
};

function createDefaultTemplatesForEvent(eventName: EventName): Record<Channel, ChannelTemplate> {
    const eventBodyDefaults: Record<EventName, string> = {
        NEW_LEAD: 'Hey {{ownerName}}, new lead {{leadName}} has arrived from {{companyName}}.',
        BID_SIGNED: 'Great news: {{clientName}} has signed bid {{bidId}} ({{bidAmount}}).',
        STAGE_CHANGE: 'Lead {{leadName}} moved from {{fromStage}} to {{toStage}} by {{updatedBy}}.',
        OVERDUE_FOLLOW_UP: 'Follow-up overdue: {{leadName}} in {{stageName}} for {{daysOverdue}} day(s).',
    };

    return {
        EMAIL: {
            subject: eventName === 'BID_SIGNED' ? 'Bid signed notification' : eventName === 'NEW_LEAD' ? 'New lead requires follow-up' : 'CRM alert notification',
            body: eventBodyDefaults[eventName],
        },
        SLACK: {
            subject: '',
            body: `:bell: ${eventBodyDefaults[eventName]}`,
        },
        SMS: {
            subject: '',
            body: `Alert: ${eventBodyDefaults[eventName]}`,
        },
        IN_APP: {
            subject: '',
            body: eventBodyDefaults[eventName],
        },
    };
}

function createDefaultTemplatesByEvent(): EventChannelTemplates {
    return {
        NEW_LEAD: createDefaultTemplatesForEvent('NEW_LEAD'),
        BID_SIGNED: createDefaultTemplatesForEvent('BID_SIGNED'),
        STAGE_CHANGE: createDefaultTemplatesForEvent('STAGE_CHANGE'),
        OVERDUE_FOLLOW_UP: createDefaultTemplatesForEvent('OVERDUE_FOLLOW_UP'),
    };
}

const builder = ref({
    eventNames: ['NEW_LEAD'] as EventName[],
    channels: ['EMAIL'] as Channel[],
    targetType: 'ROLE' as 'ROLE' | 'USER',
    targetRoleIds: [2] as number[],
    targetUserId: 11,
    quietHoursEnabled: true,
    quietHoursStart: '22:00',
    quietHoursEnd: '08:00',
    templateEventName: 'NEW_LEAD' as EventName,
    templateChannel: 'EMAIL' as Channel,
    templatesByEvent: createDefaultTemplatesByEvent(),
});
const eventsDropdownOpen = ref(false);
const eventsDropdownRef = ref<HTMLElement | null>(null);
const rolesDropdownOpen = ref(false);
const rolesDropdownRef = ref<HTMLElement | null>(null);

const rules = ref([
    {
        id: 1001,
        eventName: 'NEW_LEAD' as EventName,
        channel: ['EMAIL', 'IN_APP'] as Channel[],
        targetLabel: 'Role: Manager',
        quietHoursStart: '22:00',
        quietHoursEnd: '08:00',
        isActive: true,
        updatedAt: 'Today, 5:45 PM',
    },
    {
        id: 1002,
        eventName: 'BID_SIGNED' as EventName,
        channel: ['SLACK', 'SMS'] as Channel[],
        targetLabel: 'User: Arsil',
        quietHoursStart: null as string | null,
        quietHoursEnd: null as string | null,
        isActive: true,
        updatedAt: 'Today, 3:20 PM',
    },
]);

const deliveryLogs = ref([
    { id: 1, channel: 'EMAIL', status: 'SENT' as DeliveryStatus, dispatchedAt: 'Today, 6:01 PM', errorMessage: null },
    { id: 2, channel: 'SLACK', status: 'FAILED' as DeliveryStatus, dispatchedAt: 'Today, 4:14 PM', errorMessage: 'Slack webhook timeout' },
    { id: 3, channel: 'SMS', status: 'QUEUED_QUIET_HOURS' as DeliveryStatus, dispatchedAt: null, errorMessage: null },
]);

const activeRulesCount = computed(() => rules.value.filter((r) => r.isActive).length);
const availableTags = computed(() => tagsByEvent[builder.value.templateEventName] || []);
const selectedChannelsForTemplate = computed<Channel[]>(() => (builder.value.channels.length ? builder.value.channels : (['EMAIL'] as Channel[])));
const selectedEventsForTemplate = computed<EventName[]>(() =>
    builder.value.eventNames.length ? builder.value.eventNames : (['NEW_LEAD'] as EventName[]),
);
const previewEvents = computed(() => {
    if (!builder.value.eventNames.length) return '—';
    return builder.value.eventNames.map((e) => prettyEvent(e)).join(', ');
});

const previewTarget = computed(() => {
    if (builder.value.targetType === 'ROLE') {
        return `Roles: ${previewRoles.value}`;
    }
    return `User: ${USER_OPTIONS.find((u) => u.id === builder.value.targetUserId)?.name || '—'}`;
});

const previewRoles = computed(() => {
    if (!builder.value.targetRoleIds.length) return '—';
    return builder.value.targetRoleIds.map((id) => ROLE_OPTIONS.find((r) => r.id === id)?.name || `Role #${id}`).join(', ');
});

const quietHoursLabel = computed(() =>
    builder.value.quietHoursEnabled ? `${builder.value.quietHoursStart} - ${builder.value.quietHoursEnd}` : 'Off',
);

const templateSubject = computed(() => builder.value.templatesByEvent[builder.value.templateEventName]?.[builder.value.templateChannel]?.subject || '');
const templateBody = computed(() => builder.value.templatesByEvent[builder.value.templateEventName]?.[builder.value.templateChannel]?.body || '');

const replaceTemplateTags = (input: string) => {
    const sampleMap: Record<string, string> = {
        '{{leadName}}': 'John Doe',
        '{{leadEmail}}': 'john@example.com',
        '{{companyName}}': 'Liffey Logics',
        '{{assignedOwner}}': 'Ali',
        '{{clientName}}': 'Northline Fitouts',
        '{{bidId}}': 'BID-7009',
        '{{bidAmount}}': 'EUR 42,000',
        '{{signedAt}}': '2026-04-29 17:30',
        '{{fromStage}}': 'Reach Out',
        '{{toStage}}': 'Proposal',
        '{{updatedBy}}': 'Osama',
        '{{stageName}}': 'Reach Out',
        '{{daysOverdue}}': '3',
        '{{ownerName}}': 'Arsil',
    };
    let text = input;
    Object.entries(sampleMap).forEach(([key, value]) => {
        text = text.replaceAll(key, value);
    });
    return text;
};

const previewItems = computed(() => {
    const events = builder.value.eventNames;
    const channels = builder.value.channels;
    const out: Array<{ eventName: EventName; channel: Channel; subject: string; body: string }> = [];
    events.forEach((eventName) => {
        channels.forEach((channel) => {
            const tpl = builder.value.templatesByEvent[eventName][channel];
            out.push({
                eventName,
                channel,
                subject: tpl.subject || '',
                body: replaceTemplateTags(tpl.body || ''),
            });
        });
    });
    return out;
});

watch(
    () => builder.value.channels,
    (channels) => {
        if (!channels.length) return;
        if (!channels.includes(builder.value.templateChannel)) {
            builder.value.templateChannel = channels[0];
        }
    },
    { deep: true },
);

watch(
    () => builder.value.eventNames,
    (events) => {
        if (!events.length) return;
        if (!events.includes(builder.value.templateEventName)) {
            builder.value.templateEventName = events[0];
        }
    },
    { deep: true },
);

function prettyEvent(event: EventName): string {
    return EVENT_OPTIONS.find((e) => e.value === event)?.label || event;
}

function deliveryStatusClass(status: DeliveryStatus): string {
    if (status === 'SENT') return 'badge-outline-success';
    if (status === 'FAILED') return 'badge-outline-danger';
    return 'badge-outline-warning';
}

function insertTag(tag: string) {
    const eventName = builder.value.templateEventName;
    const channel = builder.value.templateChannel;
    const current = builder.value.templatesByEvent[eventName]?.[channel]?.body || '';
    builder.value.templatesByEvent[eventName][channel].body = `${current}${current.endsWith(' ') || !current ? '' : ' '}${tag}`.trim();
}

function onTemplateSubjectChange(value: string) {
    const eventName = builder.value.templateEventName;
    const channel = builder.value.templateChannel;
    builder.value.templatesByEvent[eventName][channel].subject = value;
}

function onTemplateBodyChange(value: string) {
    const eventName = builder.value.templateEventName;
    const channel = builder.value.templateChannel;
    builder.value.templatesByEvent[eventName][channel].body = value;
}

function resetBuilder() {
    builder.value = {
        eventNames: ['NEW_LEAD'],
        channels: ['EMAIL'],
        targetType: 'ROLE',
        targetRoleIds: [2],
        targetUserId: 11,
        quietHoursEnabled: true,
        quietHoursStart: '22:00',
        quietHoursEnd: '08:00',
        templateEventName: 'NEW_LEAD',
        templateChannel: 'EMAIL',
        templatesByEvent: createDefaultTemplatesByEvent(),
    };
}

function createRuleFromBuilder() {
    if (!builder.value.eventNames.length) {
        void Swal.fire({ title: 'Select at least one event', confirmButtonColor: '#3085d6', width: 420 });
        return;
    }
    if (!builder.value.channels.length) {
        void Swal.fire({ title: 'Select at least one channel', confirmButtonColor: '#3085d6', width: 420 });
        return;
    }
    if (builder.value.targetType === 'ROLE' && !builder.value.targetRoleIds.length) {
        void Swal.fire({ title: 'Select at least one role', confirmButtonColor: '#3085d6', width: 420 });
        return;
    }

    const targetLabel =
        builder.value.targetType === 'ROLE'
            ? `Roles: ${previewRoles.value}`
            : `User: ${USER_OPTIONS.find((u) => u.id === builder.value.targetUserId)?.name || '—'}`;

    builder.value.eventNames.forEach((eventName, idx) => {
        rules.value.unshift({
            id: Date.now() + idx,
            eventName,
            channel: [...builder.value.channels],
            targetLabel,
            quietHoursStart: builder.value.quietHoursEnabled ? builder.value.quietHoursStart : null,
            quietHoursEnd: builder.value.quietHoursEnabled ? builder.value.quietHoursEnd : null,
            isActive: true,
            updatedAt: new Date().toLocaleString(),
        });
    });

    deliveryLogs.value.unshift({
        id: Date.now(),
        channel: builder.value.templateChannel,
        status: builder.value.quietHoursEnabled ? 'QUEUED_QUIET_HOURS' : 'SENT',
        dispatchedAt: builder.value.quietHoursEnabled ? null : new Date().toLocaleString(),
        errorMessage: null,
    });

    void Swal.fire({
        title: 'Rule created',
        text: 'Notification rule and template saved successfully.',
        confirmButtonColor: '#3085d6',
        width: 420,
    });
}

function handleOutsideClick(event: MouseEvent) {
    const target = event.target as Node | null;
    const eventsRoot = eventsDropdownRef.value;
    if (eventsRoot && target && !eventsRoot.contains(target)) {
        eventsDropdownOpen.value = false;
    }
    const rolesRoot = rolesDropdownRef.value;
    if (rolesRoot && target && !rolesRoot.contains(target)) {
        rolesDropdownOpen.value = false;
    }
}

onMounted(() => {
    document.addEventListener('click', handleOutsideClick);
});

onBeforeUnmount(() => {
    document.removeEventListener('click', handleOutsideClick);
});
</script>

<style scoped>
.badge {
    @apply px-2 py-1 text-xs rounded-full;
}
</style>
