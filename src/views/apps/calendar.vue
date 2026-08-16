<template>
    <div>
        <div class="panel px-0 pb-1.5 border-[#e0e6ed] dark:border-[#1b2e4b]">
            <div class="mb-5">
                <div class="mb-4 flex items-center sm:flex-row flex-col sm:justify-between justify-center">
                    <div class="sm:mb-0 mb-4">
                        <div class="text-lg font-semibold ltr:sm:text-left rtl:sm:text-right text-center">Calendar</div>
                        <div class="flex items-center mt-2 flex-wrap sm:justify-start justify-center">
                            <div class="flex items-center ltr:mr-4 rtl:ml-4">
                                <div class="h-2.5 w-2.5 rounded-sm ltr:mr-2 rtl:ml-2 bg-primary"></div>
                                <div>Work</div>
                            </div>
                            <div class="flex items-center ltr:mr-4 rtl:ml-4">
                                <div class="h-2.5 w-2.5 rounded-sm ltr:mr-2 rtl:ml-2 bg-info"></div>
                                <div>Travel</div>
                            </div>
                            <div class="flex items-center ltr:mr-4 rtl:ml-4">
                                <div class="h-2.5 w-2.5 rounded-sm ltr:mr-2 rtl:ml-2 bg-success"></div>
                                <div>Leave</div>
                            </div>
                            <div class="flex items-center">
                                <div class="h-2.5 w-2.5 rounded-sm ltr:mr-2 rtl:ml-2 bg-danger"></div>
                                <div>Important</div>
                            </div>
                        </div>
                    </div>
                    <button type="button" class="btn btn-primary" @click="openAddEventModal()">
                        <icon-plus class="ltr:mr-2 rtl:ml-2" />
                        Create Event
                    </button>
                </div>
                <div class="calendar-wrapper">
                    <FullCalendar ref="calendar" :options="calendarOptions">
                        <template v-slot:eventContent="arg">
                            <div class="fc-event-main-frame flex items-center px-1 py-0.5 text-white">
                                <div class="fc-event-time font-semibold px-0.5">
                                    {{ formatTime(arg.timeText) }}
                                </div>
                                <div class="fc-event-title-container">
                                    <div class="fc-event-title fc-sticky !font-medium px-0.5">
                                        {{ arg.event.title }}
                                        <span v-if="arg.event.extendedProps.type === 'Leave'" class="text-xs ml-1">
                                            ({{ arg.event.extendedProps.isApproved ? 'Approved' : 'Pending' }})
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </template>
                    </FullCalendar>
                </div>
            </div>
        </div>

        <!-- Add/Edit Event Modal -->
        <TransitionRoot appear :show="isAddEventModal" as="template">
            <Dialog as="div" @close="closeModal" class="relative z-[51]">
                <TransitionChild as="template" enter="duration-300 ease-out" enter-from="opacity-0"
                    enter-to="opacity-100" Leave="duration-200 ease-in" Leave-from="opacity-100" Leave-to="opacity-0">
                    <DialogOverlay class="fixed inset-0 bg-[black]/60" />
                </TransitionChild>

                <div class="fixed inset-0 overflow-y-auto">
                    <div class="flex min-h-full items-center justify-center px-4 py-8">
                        <TransitionChild as="template" enter="duration-300 ease-out" enter-from="opacity-0 scale-95"
                            enter-to="opacity-100 scale-100" Leave="duration-200 ease-in"
                            Leave-from="opacity-100 scale-100" Leave-to="opacity-0 scale-95">
                            <DialogPanel
                                class="panel border-0 p-0 rounded-lg overflow-hidden w-full max-w-lg text-black dark:text-white-dark">
                                <button type="button"
                                    class="absolute top-4 ltr:right-4 rtl:left-4 text-gray-400 hover:text-gray-800 dark:hover:text-gray-600 outline-none"
                                    @click="closeModal">
                                    <icon-x />
                                </button>
                                <div
                                    class="text-lg font-medium bg-[#fbfbfb] dark:bg-[#121c2c] ltr:pl-5 rtl:pr-5 py-3 ltr:pr-[50px] rtl:pl-[50px]">
                                    {{ currentEvent.id ? 'Edit Event' : 'Add Event' }}
                                </div>
                                <div class="p-5">
                                    <form @submit.prevent="submitEvent">
                                        <div class="mb-5">
                                            <label for="title">Event Title</label>
                                            <input id="title" type="text" class="form-input"
                                                placeholder="Enter Event Title" v-model="currentEvent.title" required />
                                        </div>

                                        <div class="mb-5">
                                            <label for="startDate">Start Date</label>
                                            <input id="startDate" type="datetime-local" class="form-input"
                                                v-model="currentEvent.start" :min="minStartDate"
                                                @change="updateEndDateMin" required />
                                        </div>

                                        <div class="mb-5">
                                            <label for="endDate">End Date</label>
                                            <input id="endDate" type="datetime-local" class="form-input"
                                                v-model="currentEvent.end" :min="minEndDate" required />
                                        </div>

                                        <div class="mb-5">
                                            <label for="description">Description</label>
                                            <textarea id="description" class="form-textarea min-h-[130px]"
                                                placeholder="Enter event description"
                                                v-model="currentEvent.description"></textarea>
                                        </div>

                                        <div class="mb-5">
                                            <label>Event Type</label>
                                            <div class="mt-3">
                                                <label class="inline-flex cursor-pointer ltr:mr-3 rtl:ml-3">
                                                    <input type="radio" class="form-radio" name="eventType" value="Work"
                                                        v-model="currentEvent.type" />
                                                    <span class="ltr:pl-2 rtl:pr-2">Work</span>
                                                </label>
                                                <label class="inline-flex cursor-pointer ltr:mr-3 rtl:ml-3">
                                                    <input type="radio" class="form-radio text-info" name="eventType"
                                                        value="Travel" v-model="currentEvent.type" />
                                                    <span class="ltr:pl-2 rtl:pr-2">Travel</span>
                                                </label>
                                                <label class="inline-flex cursor-pointer ltr:mr-3 rtl:ml-3">
                                                    <input type="radio" class="form-radio text-success" name="eventType"
                                                        value="Leave" v-model="currentEvent.type" />
                                                    <span class="ltr:pl-2 rtl:pr-2">Leave</span>
                                                </label>
                                                <label class="inline-flex cursor-pointer">
                                                    <input type="radio" class="form-radio text-danger" name="eventType"
                                                        value="Important" v-model="currentEvent.type" />
                                                    <span class="ltr:pl-2 rtl:pr-2">Important</span>
                                                </label>
                                            </div>
                                        </div>

                                        <div class="mb-5">
                                            <label for="users">Assign to Users</label>
                                            <select id="users" class="form-input" v-model="currentEvent.users" multiple>
                                                <option v-for="user in users" :key="user.id" :value="user.id"
                                                    :selected="currentEvent.users.includes(user.id)">
                                                    {{ user.name }}
                                                </option>
                                            </select>
                                        </div>

                                        <div class="flex justify-end items-center mt-8">
                                            <button type="button" class="btn btn-outline-danger" @click="closeModal">
                                                Cancel
                                            </button>
                                            <button v-if="currentEvent.id" type="button"
                                                class="btn btn-danger ltr:mr-4 rtl:ml-4" @click="confirmDelete"
                                                :disabled="isLoading">
                                                Delete
                                            </button>
                                            <button type="submit" class="btn btn-primary" :disabled="isLoading">
                                                <span v-if="isLoading"
                                                    class="animate-spin border-2 border-white border-l-transparent rounded-full w-5 h-5 ltr:mr-4 rtl:ml-4 inline-block align-middle"></span>
                                                <span>{{ currentEvent.id ? 'Update' : 'Create' }} Event</span>
                                            </button>
                                        </div>
                                    </form>
                                </div>
                            </DialogPanel>
                        </TransitionChild>
                    </div>
                </div>
            </Dialog>
        </TransitionRoot>
    </div>
    <!-- Add Delete Confirmation Modal -->
    <TransitionRoot appear :show="isDeleteConfirmModal" as="template">
        <Dialog as="div" @close="isDeleteConfirmModal = false" class="relative z-[52]">
            <TransitionChild as="template" enter="duration-300 ease-out" enter-from="opacity-0" enter-to="opacity-100"
                Leave="duration-200 ease-in" Leave-from="opacity-100" Leave-to="opacity-0">
                <DialogOverlay class="fixed inset-0 bg-[black]/60" />
            </TransitionChild>

            <div class="fixed inset-0 overflow-y-auto">
                <div class="flex min-h-full items-center justify-center px-4 py-8">
                    <TransitionChild as="template" enter="duration-300 ease-out" enter-from="opacity-0 scale-95"
                        enter-to="opacity-100 scale-100" Leave="duration-200 ease-in" Leave-from="opacity-100 scale-100"
                        Leave-to="opacity-0 scale-95">
                        <DialogPanel
                            class="panel border-0 p-0 rounded-lg overflow-hidden w-full max-w-lg text-black dark:text-white-dark">
                            <button type="button"
                                class="absolute top-4 ltr:right-4 rtl:left-4 text-gray-400 hover:text-gray-800 dark:hover:text-gray-600 outline-none"
                                @click="isDeleteConfirmModal = false">
                                <icon-x />
                            </button>
                            <div
                                class="text-lg font-medium bg-[#fbfbfb] dark:bg-[#121c2c] ltr:pl-5 rtl:pr-5 py-3 ltr:pr-[50px] rtl:pl-[50px]">
                                Confirm Delete
                            </div>
                            <div class="p-5">
                                <p>Are you sure you want to delete this event?</p>
                                <div class="flex justify-end items-center mt-8">
                                    <button type="button" class="btn btn-outline-danger"
                                        @click="isDeleteConfirmModal = false">
                                        Cancel
                                    </button>
                                    <button type="button" class="btn btn-danger ltr:ml-4 rtl:mr-4" @click="deleteEvent"
                                        :disabled="isLoading">
                                        <span v-if="isLoading"
                                            class="animate-spin border-2 border-white border-l-transparent rounded-full w-5 h-5 ltr:mr-4 rtl:ml-4 inline-block align-middle"></span>
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </DialogPanel>
                    </TransitionChild>
                </div>
            </div>
        </Dialog>
    </TransitionRoot>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue';
import { TransitionRoot, TransitionChild, Dialog, DialogPanel, DialogOverlay } from '@headlessui/vue';
import FullCalendar from '@fullcalendar/vue3';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { useMeta } from '@/composables/use-meta';
import api from '@/services/request-interceptor';
import IconPlus from '@/components/icon/icon-plus.vue';
import IconX from '@/components/icon/icon-x.vue';

useMeta({ title: 'Calendar' });

interface CalendarEvent {
    id: number | null;
    title: string;
    start: string;
    end: string;
    type: string;
    description: string;
    users: number[];
    isApproved?: boolean;
}

interface User {
    id: number;
    name: string;
    email: string;
}

const isDeleteConfirmModal = ref(false);

// Refs
const calendar = ref<any>(null);
const isAddEventModal = ref(false);
const isLoading = ref(false);
const events = ref<CalendarEvent[]>([]);
const users = ref<User[]>([]);
const currentEvent = ref<CalendarEvent>({
    id: null,
    title: '',
    start: '',
    end: '',
    type: 'Work',
    description: '',
    users: [],
    isApproved: false
});

const minStartDate = ref(getFormattedDateTime(new Date()));
const minEndDate = ref(getFormattedDateTime(new Date()));

// Computed
const calendarOptions = computed(() => ({
    plugins: [dayGridPlugin, interactionPlugin],
    initialView: 'dayGridMonth',
    headerToolbar: {
        left: 'prev,next today',
        center: 'title',
        right: ''
    },
    editable: false,
    selectable: true,
    events: events.value.map(event => ({
        id: event.id?.toString(),
        title: event.title,
        start: event.start,
        end: event.end,
        description: event.description,
        className: getEventClass(event.type),
        extendedProps: {
            description: event.description,
            users: event.users,
            type: event.type,
            isApproved: event.isApproved
        }
    })),
    eventClick: (info: any) => {
        editEvent(info.event);
    },
    select: (info: any) => {
        createNewEvent(info.start, info.end);
    },
    datesSet: (arg: any) => {
        fetchEvents(arg.start, arg.end);
    }
}));

function getEventClass(type: string): string {
    const classMap: Record<string, string> = {
        'Work': 'primary',
        'Travel': 'info',
        'Leave': 'success',
        'Important': 'danger'
    };
    return classMap[type] || 'primary';
}

// Methods
function getFormattedDateTime(date: Date): string {
    const pad = (num: number) => num.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatTime(timeStr: string): string {
    if (!timeStr) return '';
    return timeStr.replace(/(am|pm)/i, match => match.toLowerCase());
}

function openAddEventModal() {
    resetCurrentEvent();
    isAddEventModal.value = true;
}

function closeModal() {
    isAddEventModal.value = false;
}

function resetCurrentEvent() {
    const now = new Date();
    const endDate = new Date(now);
    endDate.setHours(now.getHours() + 1);

    currentEvent.value = {
        id: null,
        title: '',
        start: getFormattedDateTime(now),
        end: getFormattedDateTime(endDate),
        type: 'Work',
        description: '',
        users: [],
        isApproved: false
    };
    minStartDate.value = getFormattedDateTime(now);
    minEndDate.value = currentEvent.value.start;
}

function updateEndDateMin() {
    if (currentEvent.value.start) {
        minEndDate.value = currentEvent.value.start;
        if (currentEvent.value.end < currentEvent.value.start) {
            currentEvent.value.end = currentEvent.value.start;
        }
    }
}

function createNewEvent(start: Date, end: Date) {
    resetCurrentEvent();

    // Set to full day event (start at 00:00, end at 23:59)
    const startDate = new Date(start);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(start);
    endDate.setHours(23, 59, 59, 999);

    currentEvent.value.start = getFormattedDateTime(startDate);
    currentEvent.value.end = getFormattedDateTime(endDate);

    isAddEventModal.value = true;
}
function confirmDelete() {
    isDeleteConfirmModal.value = true;
}

async function deleteEvent() {
    if (!currentEvent.value.id) return;

    try {
        isLoading.value = true;
        await api.delete(`/api/v1/events/${currentEvent.value.id}`);

        // Show success message or handle response
        console.log('Event deleted successfully');

        // Close both modals and refresh events
        isDeleteConfirmModal.value = false;
        closeModal();
        await fetchEvents();
    } catch (error) {
        console.error('Error deleting event:', error);
    } finally {
        isLoading.value = false;
    }
}

async function fetchEventDetails(eventId: number): Promise<CalendarEvent> {
    try {
        const response = await api.get(`/api/v1/events/${eventId}`);
        return {
            ...response.data,
            users: response.data.users ? response.data.users.map((user: any) => user.id) : [],
            isApproved: response.data.isApproved || false
        };
    } catch (error) {
        console.error('Error fetching event details:', error);
        throw error;
    }
}

async function fetchUsers() {
    try {
        const response = await api.get('/api/v1/users/all');
        users.value = response.data;
    } catch (error) {
        console.error('Error fetching users:', error);
    }
}

async function fetchEvents(start?: Date, end?: Date) {
    try {
        isLoading.value = true;

        const formatDateForAPI = (date: Date): string => {
            return date.toISOString();
        };

        const now = new Date();
        const startDate = start || new Date(now.getFullYear(), now.getMonth(), 1);
        const endDate = end || new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

        const params = {
            start: formatDateForAPI(startDate),
            end: formatDateForAPI(endDate)
        };

        const response = await api.get('/api/v1/events', { params });

        events.value = response.data.map((event: any) => ({
            id: event.id,
            title: event.title,
            start: event.start,
            end: event.end,
            type: event.type || 'Work',
            description: event.description,
            users: event.users ? event.users.map((user: any) => user.id) : [],
            isApproved: event.isApproved || false
        }));
    } catch (error) {
        console.error('Error fetching events:', error);
    } finally {
        isLoading.value = false;
    }
}

async function editEvent(event: any) {
    try {
        isLoading.value = true;
        const eventDetails = await fetchEventDetails(parseInt(event.id));

        currentEvent.value = {
            id: eventDetails.id,
            title: eventDetails.title,
            start: eventDetails.start,
            end: eventDetails.end,
            type: eventDetails.type || 'Work',
            description: eventDetails.description,
            users: eventDetails.users,
            isApproved: eventDetails.isApproved || false
        };

        isAddEventModal.value = true;
    } catch (error) {
        console.error('Error loading event for edit:', error);
    } finally {
        isLoading.value = false;
    }
}

async function submitEvent() {
    try {
        isLoading.value = true;

        const payload = {
            title: currentEvent.value.title,
            start: currentEvent.value.start,
            end: currentEvent.value.end,
            type: currentEvent.value.type,
            description: currentEvent.value.description,
            users: currentEvent.value.users,
            isApproved: currentEvent.value.type === 'Leave' ? currentEvent.value.isApproved : undefined
        };

        if (currentEvent.value.id) {
            await api.put('/api/v1/events', { id: currentEvent.value.id, ...payload });
        } else {
            await api.post('/api/v1/events', payload);
        }

        await fetchEvents();
        closeModal();
    } catch (error) {
        console.error('Error saving event:', error);
    } finally {
        isLoading.value = false;
    }
}

// Lifecycle hooks
onMounted(() => {
    fetchEvents();
    fetchUsers();
});
</script>