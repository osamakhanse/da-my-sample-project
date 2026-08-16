<template>
    <div ref="rootRef" class="user-picker" @keydown.escape="open = false">
        <button type="button" class="user-picker-button" @click="toggleOpen" :disabled="disabled">
            <span class="truncate" :class="{ 'text-white-dark': !displayLabel }">{{ displayLabel || placeholder }}</span>
            <div class="ml-auto flex items-center gap-1">
                <button
                    v-if="(modelValue != null || customLabel) && !disabled"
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
                placeholder="Search or type a new product..."
                @click.stop
                @keydown.enter.prevent="useCustomIfAvailable"
            />

            <div v-if="loading" class="px-3 py-2 text-sm text-white-dark">Loading products...</div>
            <template v-else>
                <button
                    type="button"
                    class="user-picker-option"
                    :class="{ 'is-selected': modelValue == null && !customLabel }"
                    @mousedown.prevent="selectOption(null)"
                >
                    None
                </button>

                <button
                    v-for="item in filteredOptions"
                    :key="item.id"
                    type="button"
                    class="user-picker-option"
                    :class="{ 'is-selected': modelValue === item.id }"
                    @mousedown.prevent="selectOption(item.id)"
                >
                    <div class="font-medium">{{ item.brandProductName || item.name || 'Untitled' }}</div>
                    <div v-if="item.sku" class="text-xs text-white-dark font-mono">{{ item.sku }}</div>
                </button>

                <button
                    v-if="canUseCustom"
                    type="button"
                    class="user-picker-option text-primary font-semibold"
                    @mousedown.prevent="selectCustom(search.trim())"
                >
                    Use "{{ search.trim() }}"
                </button>

                <div v-else-if="!filteredOptions.length" class="px-3 py-2 text-sm text-white-dark">
                    {{ emptyMessage }}
                </div>
            </template>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, onMounted, ref, watch, nextTick } from 'vue';
import IconX from '@/components/icon/icon-x.vue';
import IconCaretDown from '@/components/icon/icon-caret-down.vue';

interface InventoryProductOption {
    id: number;
    name?: string;
    brandProductName?: string;
    brandName?: string;
    sku?: string;
    price?: number;
    vendorPrice?: number;
    tax?: number | null;
    vendorUrl?: string;
    shippingClass?: string;
    leadTime?: number | null;
}

const props = withDefaults(
    defineProps<{
        modelValue: number | null;
        /** When set and no inventory id is selected, show this as the current custom product name */
        customLabel?: string;
        options: InventoryProductOption[];
        placeholder?: string;
        disabled?: boolean;
        loading?: boolean;
        emptyMessage?: string;
    }>(),
    {
        customLabel: '',
        placeholder: 'Select product...',
        disabled: false,
        loading: false,
        emptyMessage: 'No products for this vendor. Type a name to use a new one.',
    }
);

const emit = defineEmits<{
    (e: 'update:modelValue', value: number | null): void;
    (e: 'select', item: InventoryProductOption | null): void;
    (e: 'custom', name: string): void;
}>();

const rootRef = ref<HTMLElement | null>(null);
const searchInput = ref<HTMLInputElement | null>(null);
const open = ref(false);
const search = ref('');

const displayLabel = computed(() => {
    if (props.modelValue != null) {
        const item = props.options.find((o) => o.id === props.modelValue);
        return item?.brandProductName || item?.name || '';
    }
    return props.customLabel || '';
});

const filteredOptions = computed(() => {
    if (!search.value.trim()) return props.options;
    const term = search.value.toLowerCase().trim();
    return props.options.filter((o) => {
        const label = (o.brandProductName || o.name || '').toLowerCase();
        const sku = (o.sku || '').toLowerCase();
        return label.includes(term) || sku.includes(term);
    });
});

const exactMatch = computed(() => {
    const term = search.value.toLowerCase().trim();
    if (!term) return false;
    return props.options.some((o) => {
        const label = (o.brandProductName || o.name || '').toLowerCase();
        return label === term;
    });
});

const canUseCustom = computed(() => !!search.value.trim() && !exactMatch.value);

const toggleOpen = () => {
    if (props.disabled) return;
    open.value = !open.value;
    if (open.value) {
        search.value = props.customLabel && props.modelValue == null ? props.customLabel : '';
        nextTick(() => searchInput.value?.focus());
    }
};

const selectOption = (id: number | null) => {
    emit('update:modelValue', id);
    const item = id == null ? null : props.options.find((o) => o.id === id) || null;
    emit('select', item);
    open.value = false;
};

const selectCustom = (name: string) => {
    if (!name.trim()) return;
    emit('update:modelValue', null);
    emit('custom', name.trim());
    open.value = false;
};

const useCustomIfAvailable = () => {
    if (canUseCustom.value) {
        selectCustom(search.value.trim());
        return;
    }
    if (filteredOptions.value.length === 1) {
        selectOption(filteredOptions.value[0].id);
    }
};

const clearSelection = () => {
    emit('update:modelValue', null);
    emit('select', null);
    emit('custom', '');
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
