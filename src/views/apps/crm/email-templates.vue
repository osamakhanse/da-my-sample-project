<template>
    <div>
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
                <h2 class="text-2xl font-bold">Email Templates</h2>
                <p class="text-white-dark mt-1 max-w-3xl">
                    Create and manage outbound email templates. Use merge fields to personalise emails with real contact, lead, bid, and sender data.
                </p>
            </div>
            <span class="badge badge-outline-primary self-start md:self-auto">{{ activeTemplatesCount }} active</span>
        </div>

        <!-- Builder + Variables side by side -->
        <div class="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">

            <!-- Template builder -->
            <div ref="templateManagerRef" class="xl:col-span-8 panel border-[#e0e6ed] dark:border-[#1b2e4b]">
                <h5 class="font-semibold text-lg mb-4">{{ editingTemplateId ? 'Edit template' : 'New template' }}</h5>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label class="text-sm font-semibold mb-1 block">Template name <span class="text-danger">*</span></label>
                        <input v-model="builder.templateName" type="text" class="form-input" placeholder="Initial Website Form Reply" />
                    </div>
                </div>

                <div class="mt-4">
                    <label class="text-sm font-semibold mb-1 block">Subject template <span class="text-danger">*</span></label>
                    <input
                        ref="subjectRef"
                        v-model="builder.subjectTemplate"
                        type="text"
                        class="form-input"
                        placeholder="e.g. Following up on your inquiry, {{contact.firstName}}"
                        @focus="lastFocused = 'subject'"
                    />
                </div>

                <div class="mt-4">
                    <label class="text-sm font-semibold mb-1 block">Body template <span class="text-danger">*</span></label>
                    <textarea
                        ref="bodyRef"
                        v-model="builder.bodyTemplate"
                        class="form-textarea min-h-[220px]"
                        placeholder="Hi {{contact.firstName}},&#10;&#10;Thanks for reaching out about your project. We'd love to schedule a quick call to learn more.&#10;&#10;Best,&#10;{{sender.fullName}}"
                        @focus="lastFocused = 'body'"
                    ></textarea>
                </div>

                <div class="flex items-center gap-3 mt-4">
                    <label class="inline-flex items-center gap-2 text-sm cursor-pointer">
                        <input v-model="builder.isActive" type="checkbox" class="form-checkbox text-primary" />
                        Active template
                    </label>
                </div>

                <div class="flex flex-wrap gap-2 mt-5">
                    <button type="button" class="btn btn-primary" :disabled="saving" @click="saveTemplate">
                        <span v-if="saving" class="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full mr-1"></span>
                        {{ editingTemplateId ? 'Update template' : 'Create template' }}
                    </button>
                    <button type="button" class="btn btn-outline-danger" @click="resetBuilder">Cancel</button>
                </div>
            </div>

            <!-- Merge field reference -->
            <div class="xl:col-span-4 panel border-[#e0e6ed] dark:border-[#1b2e4b] flex flex-col">
                <div class="border-b border-[#e0e6ed] dark:border-[#1b2e4b] pb-3 mb-3">
                    <h5 class="font-semibold text-lg m-0">Merge fields</h5>
                    <p class="text-xs text-white-dark mt-1 mb-0 leading-relaxed">
                        Click a field to insert it at the cursor. Fields resolve to real data when composing emails.
                    </p>
                </div>

                <!-- Group tabs -->
                <div class="flex gap-1 flex-wrap mb-3">
                    <button
                        v-for="group in TAG_GROUPS"
                        :key="group.key"
                        type="button"
                        class="btn btn-sm px-2 py-0.5 text-xs"
                        :class="activeTagGroup === group.key ? 'btn-primary' : 'btn-outline-primary'"
                        @click="activeTagGroup = group.key"
                    >
                        {{ group.label }}
                    </button>
                </div>

                <div class="space-y-2 overflow-y-auto flex-1 pr-1" style="max-height: 360px">
                    <div
                        v-for="tag in activeGroupTags"
                        :key="tag.key"
                        class="rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/30 dark:bg-dark/30 p-2.5 flex items-start justify-between gap-2"
                    >
                        <div class="min-w-0">
                            <div class="font-mono text-xs font-semibold text-primary break-all">{{ tag.key }}</div>
                            <div class="text-xs text-white-dark mt-0.5">{{ tag.label }}</div>
                        </div>
                        <button
                            type="button"
                            class="btn btn-outline-primary btn-sm shrink-0 text-xs px-2 py-1"
                            title="Insert into focused field"
                            @click="insertTag(tag.key)"
                        >
                            Insert
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Template list -->
        <div class="panel border-[#e0e6ed] dark:border-[#1b2e4b]">
            <div class="mb-4 flex flex-col sm:flex-row sm:items-end gap-3">
                <div class="w-full sm:w-[280px]">
                    <label class="text-sm font-semibold mb-1 block">Search</label>
                    <input v-model="searchTerm" type="text" class="form-input" placeholder="Name or subject..." @input="onSearch" />
                </div>
                <button type="button" class="btn btn-outline-primary btn-sm self-end" :disabled="loadingList" @click="fetchTemplates">
                    Refresh
                </button>
            </div>

            <div v-if="loadingList" class="text-white-dark text-sm py-4">Loading templates…</div>

            <div v-else-if="!templates.length" class="text-white-dark text-sm py-4">No templates found. Create one above.</div>

            <div v-else class="table-responsive">
                <table class="min-w-[900px]">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Subject</th>
                            <th>Status</th>
                            <th>Updated</th>
                            <th class="text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="item in templates" :key="item.id">
                            <td class="whitespace-nowrap font-medium">{{ item.templateName }}</td>
                            <td class="max-w-[320px]">
                                <span class="truncate block text-sm">{{ item.subjectTemplate }}</span>
                            </td>
                            <td>
                                <button
                                    type="button"
                                    class="badge text-xs"
                                    :class="item.isActive ? 'badge-outline-success' : 'badge-outline-danger'"
                                    @click="toggleActive(item)"
                                >
                                    {{ item.isActive ? 'Active' : 'Inactive' }}
                                </button>
                            </td>
                            <td class="whitespace-nowrap text-sm text-white-dark">{{ formatDate(item.updatedAt) }}</td>
                            <td class="text-center">
                                <div class="flex items-center justify-center gap-2">
                                    <button type="button" class="btn btn-outline-primary btn-sm" @click="editTemplate(item)">Edit</button>
                                    <button type="button" class="btn btn-outline-danger btn-sm" @click="confirmDelete(item)">Delete</button>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, nextTick, ref, onMounted } from 'vue';
import Swal from 'sweetalert2';
import { useMeta } from '@/composables/use-meta';
import api from '@/services/request-interceptor';

useMeta({ title: 'CRM · Email Templates' });

// ─── Types ───────────────────────────────────────────────────────────────────

interface EmailTemplateItem {
    id: number;
    templateName: string;
    subjectTemplate: string;
    bodyTemplate: string;
    isActive: boolean;
    createdAt: string | null;
    updatedAt: string | null;
}

// ─── Merge field groups ───────────────────────────────────────────────────────

const TAG_GROUPS = [
    { key: 'contact', label: 'Contact' },
    { key: 'client',  label: 'Client'  },
    { key: 'lead',    label: 'Lead'    },
    { key: 'bid',     label: 'Bid'     },
    { key: 'sender',  label: 'Sender'  },
] as const;

type TagGroupKey = (typeof TAG_GROUPS)[number]['key'];

const ALL_TAGS: Record<TagGroupKey, { key: string; label: string }[]> = {
    contact: [
        { key: '{{contact.firstName}}', label: "Contact's first name" },
        { key: '{{contact.lastName}}',  label: "Contact's last name"  },
        { key: '{{contact.fullName}}',  label: "Contact's full name"  },
        { key: '{{contact.email}}',     label: "Contact's email address" },
        { key: '{{contact.phone}}',     label: "Contact's phone number"  },
        { key: '{{contact.jobTitle}}',  label: "Contact's job title"     },
    ],
    client: [
        { key: '{{client.name}}',    label: 'Client / company name' },
        { key: '{{client.website}}', label: 'Client website URL'    },
        { key: '{{client.address}}', label: 'Client address'        },
    ],
    lead: [
        { key: '{{lead.number}}',          label: 'Lead number'              },
        { key: '{{lead.name}}',            label: 'Lead / project name'      },
        { key: '{{lead.email}}',           label: 'Lead email address'       },
        { key: '{{lead.phone}}',           label: 'Lead phone number'        },
        { key: '{{lead.location}}',        label: 'Project location'         },
        { key: '{{lead.projectBudget}}',   label: 'Stated project budget'    },
        { key: '{{lead.projectStartDate}}',label: 'Desired project start date'},
        { key: '{{lead.referralSource}}',  label: 'How they were referred'   },
        { key: '{{lead.source}}',          label: 'Lead origin channel'      },
        { key: '{{lead.note}}',            label: 'Lead notes / message'     },
    ],
    bid: [
        { key: '{{bid.number}}',           label: 'Bid number'            },
        { key: '{{bid.currentStage}}',     label: 'Current bid stage'     },
        { key: '{{bid.outcome}}',          label: 'Bid outcome (WON/LOST/OPEN)' },
        { key: '{{bid.priorityLevel}}',    label: 'Priority level'        },
        { key: '{{bid.bidHours}}',         label: 'Estimated hours'       },
        { key: '{{bid.ownerName}}',        label: 'Bid owner full name'   },
        { key: '{{bid.inquiryReceivedAt}}',label: 'Date inquiry received' },
        { key: '{{bid.bidSentAt}}',        label: 'Date bid was sent'     },
        { key: '{{bid.bidSignedAt}}',      label: 'Date bid was signed'   },
    ],
    sender: [
        { key: '{{sender.firstName}}', label: 'Your first name'     },
        { key: '{{sender.lastName}}',  label: 'Your last name'      },
        { key: '{{sender.fullName}}',  label: 'Your full name'      },
        { key: '{{sender.email}}',     label: 'Your email address'  },
    ],
};

const activeTagGroup = ref<TagGroupKey>('contact');
const activeGroupTags = computed(() => ALL_TAGS[activeTagGroup.value]);

// ─── State ────────────────────────────────────────────────────────────────────

const templates    = ref<EmailTemplateItem[]>([]);
const loadingList  = ref(false);
const saving       = ref(false);
const searchTerm   = ref('');

const editingTemplateId = ref<number | null>(null);
const templateManagerRef = ref<HTMLElement | null>(null);
const subjectRef = ref<HTMLInputElement | null>(null);
const bodyRef    = ref<HTMLTextAreaElement | null>(null);
const lastFocused = ref<'subject' | 'body'>('body');

const builder = ref({
    templateName: '',
    subjectTemplate: '',
    bodyTemplate: '',
    isActive: true,
});

let searchTimer: ReturnType<typeof setTimeout> | null = null;

const activeTemplatesCount = computed(() => templates.value.filter((t) => t.isActive).length);

// ─── API ──────────────────────────────────────────────────────────────────────

async function fetchTemplates() {
    loadingList.value = true;
    try {
        const params: Record<string, string> = {};
        if (searchTerm.value.trim()) params.search = searchTerm.value.trim();
        const { data } = await api.get<EmailTemplateItem[]>('/api/v1/email-templates', { params });
        templates.value = Array.isArray(data) ? data : [];
    } catch {
        showError('Failed to load templates.');
    } finally {
        loadingList.value = false;
    }
}

function onSearch() {
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(fetchTemplates, 350);
}

async function saveTemplate() {
    if (!builder.value.templateName.trim() || !builder.value.subjectTemplate.trim() || !builder.value.bodyTemplate.trim()) {
        void Swal.fire({ title: 'All fields are required', icon: 'warning', confirmButtonColor: '#3085d6', width: 420 });
        return;
    }

    saving.value = true;
    try {
        const payload = {
            templateName: builder.value.templateName.trim(),
            subjectTemplate: builder.value.subjectTemplate.trim(),
            bodyTemplate: builder.value.bodyTemplate.trim(),
            isActive: builder.value.isActive,
        };

        if (editingTemplateId.value) {
            await api.put(`/api/v1/email-templates/${editingTemplateId.value}`, payload);
            void Swal.fire({ title: 'Template updated', icon: 'success', confirmButtonColor: '#3085d6', width: 420 });
        } else {
            await api.post('/api/v1/email-templates', payload);
            void Swal.fire({ title: 'Template created', icon: 'success', confirmButtonColor: '#3085d6', width: 420 });
        }

        resetBuilder();
        await fetchTemplates();
    } catch {
        showError('Failed to save template.');
    } finally {
        saving.value = false;
    }
}

async function toggleActive(item: EmailTemplateItem) {
    try {
        const { data } = await api.patch<EmailTemplateItem>(`/api/v1/email-templates/${item.id}/toggle-active`);
        const idx = templates.value.findIndex((t) => t.id === item.id);
        if (idx !== -1) templates.value[idx] = data;
    } catch {
        showError('Failed to update template status.');
    }
}

async function confirmDelete(item: EmailTemplateItem) {
    const result = await Swal.fire({
        title: 'Delete template?',
        text: `"${item.templateName}" will be permanently removed.`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#e7515a',
        cancelButtonColor: '#888',
        confirmButtonText: 'Yes, delete',
        width: 440,
    });
    if (!result.isConfirmed) return;

    try {
        await api.delete(`/api/v1/email-templates/${item.id}`);
        templates.value = templates.value.filter((t) => t.id !== item.id);
    } catch {
        showError('Failed to delete template.');
    }
}

// ─── Builder helpers ──────────────────────────────────────────────────────────

function insertTag(tag: string) {
    if (lastFocused.value === 'subject') {
        const el = subjectRef.value;
        if (el) {
            const start = el.selectionStart ?? builder.value.subjectTemplate.length;
            const end   = el.selectionEnd   ?? start;
            const cur   = builder.value.subjectTemplate;
            builder.value.subjectTemplate = cur.slice(0, start) + tag + cur.slice(end);
            void nextTick(() => {
                el.focus();
                el.setSelectionRange(start + tag.length, start + tag.length);
            });
        } else {
            builder.value.subjectTemplate += tag;
        }
    } else {
        const el = bodyRef.value;
        if (el) {
            const start = el.selectionStart ?? builder.value.bodyTemplate.length;
            const end   = el.selectionEnd   ?? start;
            const cur   = builder.value.bodyTemplate;
            builder.value.bodyTemplate = cur.slice(0, start) + tag + cur.slice(end);
            void nextTick(() => {
                el.focus();
                el.setSelectionRange(start + tag.length, start + tag.length);
            });
        } else {
            builder.value.bodyTemplate += tag;
        }
    }
}

function editTemplate(item: EmailTemplateItem) {
    editingTemplateId.value = item.id;
    builder.value = {
        templateName: item.templateName,
        subjectTemplate: item.subjectTemplate,
        bodyTemplate: item.bodyTemplate,
        isActive: item.isActive,
    };
    void nextTick(() => {
        templateManagerRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
}

function resetBuilder() {
    editingTemplateId.value = null;
    builder.value = { templateName: '', subjectTemplate: '', bodyTemplate: '', isActive: true };
    lastFocused.value = 'body';
}

// ─── Utils ────────────────────────────────────────────────────────────────────

function formatDate(iso: string | null): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function showError(msg: string) {
    void Swal.fire({ title: msg, icon: 'error', confirmButtonColor: '#e7515a', width: 420 });
}

// ─── Init ─────────────────────────────────────────────────────────────────────

onMounted(fetchTemplates);
</script>

<style scoped>
.badge {
    @apply px-2 py-1 text-xs rounded-full;
}
</style>
