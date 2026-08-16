<template>
    <div ref="rootRef" class="user-picker" @keydown.escape="open = false">
        <button type="button" class="user-picker-button" @click="toggleOpen">
            <span class="truncate" :class="{ 'text-white-dark': !modelValue }">{{ modelValue ? modelValue.name : placeholder }}</span>
            <div class="ml-auto flex items-center gap-1">
                <button
                    v-if="modelValue"
                    type="button"
                    class="text-white-dark hover:text-danger"
                    title="Clear"
                    @click.stop="clearSelection"
                >
                    <icon-x class="w-4 h-4" />
                </button>
                <icon-caret-down class="w-4 h-4 text-white-dark shrink-0" />
            </div>
        </button>

        <div v-if="open" class="user-picker-menu" @scroll="handleScroll">
            <input
                v-model="search"
                type="text"
                class="form-input user-picker-search"
                placeholder="Search by name..."
                @click.stop
            />

            <button
                type="button"
                class="user-picker-option"
                :class="{ 'is-selected': !modelValue }"
                @mousedown.prevent="selectOption(null)"
            >
                None
            </button>

            <button
                v-for="user in options"
                :key="user.id"
                type="button"
                class="user-picker-option"
                :class="{ 'is-selected': modelValue?.id === user.id }"
                @mousedown.prevent="selectOption(user)"
            >
                {{ user.name }}
            </button>

            <div v-if="loading" class="px-3 py-2 text-sm text-white-dark">Loading...</div>
            <div v-else-if="!options.length" class="px-3 py-2 text-sm text-white-dark">No users found.</div>

            <div v-if="loadingMore" class="px-3 py-2 text-sm text-center text-white-dark">Loading more...</div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import api from '@/services/request-interceptor';
import IconX from '@/components/icon/icon-x.vue';
import IconCaretDown from '@/components/icon/icon-caret-down.vue';

interface PickerUser {
    id: number;
    name: string;
}

const props = withDefaults(
    defineProps<{
        modelValue: PickerUser | null;
        placeholder?: string;
        pageSize?: number;
    }>(),
    {
        placeholder: 'Select user...',
        pageSize: 10,
    }
);

const emit = defineEmits<{ (e: 'update:modelValue', value: PickerUser | null): void }>();

const rootRef = ref<HTMLElement | null>(null);
const open = ref(false);
const search = ref('');
const options = ref<PickerUser[]>([]);
const totalItems = ref(0);
const pageNumber = ref(0);
const loading = ref(false);
const loadingMore = ref(false);

const hasMore = computed(() => options.value.length < totalItems.value);

const fetchUsers = async (reset: boolean) => {
    if (reset) {
        pageNumber.value = 0;
        loading.value = true;
    } else {
        loadingMore.value = true;
    }
    try {
        const params: Record<string, any> = {
            pageNumber: pageNumber.value,
            pageSize: props.pageSize,
        };
        if (search.value.trim()) {
            params.searchTerm = search.value.trim();
        }
        const response = await api.get('/api/v1/users', { params });
        const data = response.data || {};
        const mapped: PickerUser[] = (data.users || []).map((u: any) => ({ id: u.id, name: u.name }));
        totalItems.value = data.totalItems || 0;
        options.value = reset ? mapped : [...options.value, ...mapped];
    } catch {
        if (reset) options.value = [];
    } finally {
        loading.value = false;
        loadingMore.value = false;
    }
};

const loadMore = () => {
    if (loadingMore.value || !hasMore.value) return;
    pageNumber.value += 1;
    fetchUsers(false);
};

const handleScroll = (e: Event) => {
    const target = e.target as HTMLElement;
    if (target.scrollTop + target.clientHeight >= target.scrollHeight - 10) {
        loadMore();
    }
};

const toggleOpen = () => {
    open.value = !open.value;
    if (open.value) {
        // Always reset and fetch fresh on open so stale search results don't persist
        search.value = '';
        options.value = [];
        fetchUsers(true);
    }
};

const selectOption = (user: PickerUser | null) => {
    emit('update:modelValue', user);
    open.value = false;
};

const clearSelection = () => {
    emit('update:modelValue', null);
};

let searchDebounce: ReturnType<typeof setTimeout> | null = null;
watch(search, () => {
    if (searchDebounce) clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => fetchUsers(true), 300);
});

const handleClickOutside = (event: MouseEvent) => {
    if (rootRef.value && !rootRef.value.contains(event.target as Node)) {
        open.value = false;
    }
};

onMounted(() => document.addEventListener('mousedown', handleClickOutside));
onBeforeUnmount(() => document.removeEventListener('mousedown', handleClickOutside));
</script>

<style scoped>
.user-picker {
    position: relative;
}

.user-picker-button {
    display: flex;
    align-items: center;
    width: 100%;
    background: #fff;
    border: 1px solid #e0e6ed;
    border-radius: 0.375rem;
    padding: 0.5rem 0.75rem;
    font-size: 0.875rem;
    color: #374151;
    min-height: 38px;
    outline: none;
    text-align: left;
}

.dark .user-picker-button {
    background: #0e1726;
    border-color: #1b2e4b;
    color: #e0e6ed;
}

.user-picker-menu {
    position: absolute;
    z-index: 50;
    inset-inline: 0;
    top: calc(100% + 0.35rem);
    max-height: 16rem;
    overflow-y: auto;
    border: 1px solid #e0e6ed;
    border-radius: 0.375rem;
    background: #fff;
    box-shadow: 0 10px 25px rgba(31, 45, 61, 0.12);
    padding: 0.35rem;
}

.dark .user-picker-menu {
    border-color: #1b2e4b;
    background: #0e1726;
}

.user-picker-search {
    margin-bottom: 0.35rem;
    min-height: 2.25rem;
}

.user-picker-option {
    display: block;
    width: 100%;
    border-radius: 0.3rem;
    padding: 0.5rem 0.65rem;
    text-align: left;
    font-size: 0.875rem;
}

.user-picker-option:hover,
.user-picker-option.is-selected {
    background: #f3f4f6;
    color: #374151;
}

.user-picker-load-more {
    font-size: 0.8rem;
    font-weight: 600;
    color: #374151;
}

.user-picker-load-more:hover {
    text-decoration: underline;
}

.user-picker-load-more:disabled {
    opacity: 0.6;
    cursor: default;
}
</style>
