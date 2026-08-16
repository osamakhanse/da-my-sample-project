<template>
    <div ref="rootRef" class="user-picker" @keydown.escape="open = false">
        <button type="button" class="user-picker-button" @click="toggleOpen">
            <span class="truncate" :class="{ 'text-white-dark': !modelValue.length }">
                {{ modelValue.length ? modelValue.join(', ') : placeholder }}
            </span>
            <div class="ml-auto flex items-center gap-1">
                <button
                    v-if="modelValue.length"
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
                placeholder="Search clients..."
                @click.stop
            />

            <button
                v-for="client in visibleOptions"
                :key="client"
                type="button"
                class="user-picker-option"
                :class="{ 'is-selected': isSelected(client) }"
                @mousedown.prevent="toggleOption(client)"
            >
                <div class="flex items-center gap-2">
                    <input type="checkbox" :checked="isSelected(client)" class="form-checkbox pointer-events-none" tabindex="-1" />
                    <span>{{ client }}</span>
                </div>
            </button>

            <div v-if="!filteredOptions.length" class="px-3 py-2 text-sm text-white-dark">No clients found.</div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import IconX from '@/components/icon/icon-x.vue';
import IconCaretDown from '@/components/icon/icon-caret-down.vue';

const props = withDefaults(
    defineProps<{
        modelValue: string[];
        options: string[];
        placeholder?: string;
    }>(),
    {
        placeholder: 'Select client(s)...',
    }
);

const emit = defineEmits<{ (e: 'update:modelValue', value: string[]): void }>();

const rootRef = ref<HTMLElement | null>(null);
const open = ref(false);
const search = ref('');
const limit = ref(20);

const filteredOptions = computed(() => {
    let list = props.options;
    if (search.value.trim()) {
        const term = search.value.trim().toLowerCase();
        list = list.filter((c) => c.toLowerCase().includes(term));
    }
    return list;
});

const visibleOptions = computed(() => filteredOptions.value.slice(0, limit.value));
const hasMore = computed(() => visibleOptions.value.length < filteredOptions.value.length);

const isSelected = (client: string) => (props.modelValue || []).includes(client);

const toggleOption = (client: string) => {
    const arr = [...(props.modelValue || [])];
    const idx = arr.indexOf(client);
    if (idx !== -1) arr.splice(idx, 1);
    else arr.push(client);
    emit('update:modelValue', arr);
};

const clearSelection = () => {
    emit('update:modelValue', []);
};

const loadMore = () => {
    if (hasMore.value) limit.value += 20;
};

const handleScroll = (e: Event) => {
    const target = e.target as HTMLElement;
    if (target.scrollTop + target.clientHeight >= target.scrollHeight - 10) {
        loadMore();
    }
};

watch(search, () => {
    limit.value = 20;
});

const toggleOpen = () => {
    open.value = !open.value;
    if (open.value) {
        search.value = '';
        limit.value = 20;
    }
};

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

.dark .user-picker-option:hover,
.dark .user-picker-option.is-selected {
    background: #1b2e4b;
    color: #e0e6ed;
}
</style>
