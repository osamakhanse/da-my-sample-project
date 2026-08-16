<template>
    <div ref="rootRef" class="user-picker" @keydown.escape="open = false">
        <button type="button" class="user-picker-button" @click="toggleOpen" :disabled="disabled">
            <span class="truncate" :class="{ 'text-white-dark': !selectedLabel }">{{ selectedLabel || placeholder }}</span>
            <div class="ml-auto flex items-center gap-1">
                <button
                    v-if="modelValue != null && !disabled"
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

        <div v-if="open" class="user-picker-menu">
            <input
                ref="searchInput"
                v-model="search"
                type="text"
                class="form-input user-picker-search"
                placeholder="Search vendors..."
                @click.stop
            />

            <button
                type="button"
                class="user-picker-option text-primary font-semibold sticky top-0 bg-white dark:bg-[#0e1726] z-[1]"
                @mousedown.prevent="emitAddVendor"
            >
                + Add Vendor
            </button>

            <button
                type="button"
                class="user-picker-option"
                :class="{ 'is-selected': modelValue == null }"
                @mousedown.prevent="selectOption(null)"
            >
                None
            </button>

            <button
                v-for="vendor in filteredOptions"
                :key="vendor.id"
                type="button"
                class="user-picker-option"
                :class="{ 'is-selected': modelValue === vendor.id }"
                @mousedown.prevent="selectOption(vendor.id)"
            >
                {{ vendor.name }}
            </button>

            <div v-if="!filteredOptions.length" class="px-3 py-2 text-sm text-white-dark">No vendors found.</div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref, watch, nextTick } from 'vue';
import IconX from '@/components/icon/icon-x.vue';
import IconCaretDown from '@/components/icon/icon-caret-down.vue';

interface VendorOption {
    id: number;
    name: string;
}

const props = withDefaults(
    defineProps<{
        modelValue: number | null;
        options: VendorOption[];
        placeholder?: string;
        disabled?: boolean;
    }>(),
    {
        placeholder: 'Select vendor...',
        disabled: false,
    }
);

const emit = defineEmits<{
    (e: 'update:modelValue', value: number | null): void;
    (e: 'add-vendor'): void;
}>();

const rootRef = ref<HTMLElement | null>(null);
const searchInput = ref<HTMLInputElement | null>(null);
const open = ref(false);
const search = ref('');

const selectedLabel = computed(() => {
    if (props.modelValue == null) return '';
    return props.options.find((o) => o.id === props.modelValue)?.name || '';
});

const filteredOptions = computed(() => {
    if (!search.value.trim()) return props.options;
    const lowerSearch = search.value.toLowerCase().trim();
    return props.options.filter((o) => o.name.toLowerCase().includes(lowerSearch));
});

const toggleOpen = () => {
    if (props.disabled) return;
    open.value = !open.value;
    if (open.value) {
        search.value = '';
        nextTick(() => searchInput.value?.focus());
    }
};

const selectOption = (id: number | null) => {
    emit('update:modelValue', id);
    open.value = false;
};

const clearSelection = () => {
    emit('update:modelValue', null);
};

const emitAddVendor = () => {
    open.value = false;
    emit('add-vendor');
};

const handleClickOutside = (event: MouseEvent) => {
    if (rootRef.value && !rootRef.value.contains(event.target as Node)) {
        open.value = false;
    }
};

onMounted(() => document.addEventListener('mousedown', handleClickOutside));
onBeforeUnmount(() => document.removeEventListener('mousedown', handleClickOutside));

watch(
    () => props.disabled,
    (d) => {
        if (d) open.value = false;
    }
);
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
.user-picker-button:disabled {
    background: #f1f2f3;
    cursor: not-allowed;
    opacity: 0.8;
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
    color: #fff;
}
</style>
