<template>
    <div ref="rootRef" class="select-dropdown" @keydown.escape="closeMenu">
        <button
            ref="buttonRef"
            type="button"
            class="select-dropdown-button"
            :class="{ 'is-open': open, 'is-placeholder': !displayLabel }"
            :disabled="disabled"
            @click="toggleOpen"
        >
            <span class="truncate">{{ displayLabel || placeholder }}</span>
            <div class="ml-auto flex items-center gap-1 shrink-0">
                <button
                    v-if="allowClear && modelValue && !disabled"
                    type="button"
                    class="text-white-dark hover:text-danger p-0.5 rounded"
                    title="Clear"
                    @click.stop="clearSelection"
                >
                    <icon-x class="w-4 h-4" />
                </button>
                <icon-caret-down
                    class="w-4 h-4 text-white-dark transition-transform duration-200"
                    :class="{ 'rotate-180': open }"
                />
            </div>
        </button>

        <Teleport to="body">
            <div
                v-if="open"
                class="select-dropdown-backdrop"
                @mousedown.prevent="closeMenu"
                @contextmenu.prevent="closeMenu"
            >
                <div
                    class="select-dropdown-menu"
                    :style="menuStyle"
                    @mousedown.stop
                >
                    <button
                        v-if="allowAdd"
                        type="button"
                        class="select-dropdown-option select-dropdown-add"
                        @mousedown.prevent="emitAdd"
                    >
                        <span class="font-semibold text-primary">{{ addLabel }}</span>
                    </button>

                    <button
                        v-if="allowClear"
                        type="button"
                        class="select-dropdown-option"
                        :class="{ 'is-selected': !modelValue }"
                        @mousedown.prevent="selectOption('')"
                    >
                        <span class="text-white-dark">{{ emptyLabel }}</span>
                    </button>

                    <button
                        v-for="opt in normalizedOptions"
                        :key="opt.value"
                        type="button"
                        class="select-dropdown-option"
                        :class="{ 'is-selected': modelValue === opt.value }"
                        @mousedown.prevent="selectOption(opt.value)"
                    >
                        <span class="min-w-0 flex-1">
                            <span class="font-medium block">{{ opt.label }}</span>
                            <span v-if="opt.description" class="block text-xs text-white-dark mt-0.5">{{ opt.description }}</span>
                        </span>
                        <icon-circle-check v-if="modelValue === opt.value" class="w-4 h-4 text-primary ml-auto shrink-0" />
                    </button>
                </div>
            </div>
        </Teleport>
    </div>
</template>

<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import IconX from '@/components/icon/icon-x.vue';
import IconCaretDown from '@/components/icon/icon-caret-down.vue';
import IconCircleCheck from '@/components/icon/icon-circle-check.vue';

type SelectOption = string | { value: string; label?: string; description?: string };

const props = withDefaults(
    defineProps<{
        modelValue?: string | null;
        options: SelectOption[];
        placeholder?: string;
        disabled?: boolean;
        allowClear?: boolean;
        emptyLabel?: string;
        allowAdd?: boolean;
        addLabel?: string;
    }>(),
    {
        modelValue: '',
        placeholder: 'Select...',
        disabled: false,
        allowClear: false,
        emptyLabel: 'None',
        allowAdd: false,
        addLabel: '+ Add',
    }
);

const emit = defineEmits<{
    (e: 'update:modelValue', value: string): void;
    (e: 'add'): void;
}>();

const rootRef = ref<HTMLElement | null>(null);
const buttonRef = ref<HTMLButtonElement | null>(null);
const open = ref(false);
const menuStyle = ref<Record<string, string>>({});

const normalizedOptions = computed(() =>
    props.options.map((opt) => {
        if (typeof opt === 'string') {
            return { value: opt, label: opt, description: undefined as string | undefined };
        }
        return {
            value: opt.value,
            label: opt.label || opt.value,
            description: opt.description,
        };
    })
);

const displayLabel = computed(() => {
    if (!props.modelValue) return '';
    const match = normalizedOptions.value.find((o) => o.value === props.modelValue);
    return match?.label || props.modelValue;
});

const updateMenuPosition = () => {
    const btn = buttonRef.value;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuMaxHeight = 256;
    const gap = 6;
    const spaceBelow = window.innerHeight - rect.bottom - gap;
    const spaceAbove = rect.top - gap;
    const openUp = spaceBelow < Math.min(menuMaxHeight, 180) && spaceAbove > spaceBelow;
    const maxHeight = Math.max(120, Math.min(menuMaxHeight, openUp ? spaceAbove : spaceBelow));

    menuStyle.value = {
        position: 'fixed',
        left: `${Math.max(8, rect.left)}px`,
        width: `${rect.width}px`,
        maxHeight: `${maxHeight}px`,
        zIndex: '9999',
        ...(openUp
            ? { bottom: `${window.innerHeight - rect.top + gap}px`, top: 'auto' }
            : { top: `${rect.bottom + gap}px`, bottom: 'auto' }),
    };
};

const closeMenu = () => {
    open.value = false;
};

const toggleOpen = async () => {
    if (props.disabled) return;
    open.value = !open.value;
    if (open.value) {
        await nextTick();
        updateMenuPosition();
    }
};

const selectOption = (value: string) => {
    emit('update:modelValue', value);
    closeMenu();
};

const clearSelection = () => {
    emit('update:modelValue', '');
};

const emitAdd = () => {
    closeMenu();
    emit('add');
};

const onWindowChange = () => {
    if (open.value) updateMenuPosition();
};

onMounted(() => {
    window.addEventListener('scroll', onWindowChange, true);
    window.addEventListener('resize', onWindowChange);
});

onBeforeUnmount(() => {
    window.removeEventListener('scroll', onWindowChange, true);
    window.removeEventListener('resize', onWindowChange);
});

watch(
    () => props.disabled,
    (d) => {
        if (d) closeMenu();
    }
);
</script>

<style scoped>
.select-dropdown {
    position: relative;
}

.select-dropdown-button {
    display: flex;
    align-items: center;
    gap: 0.5rem;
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
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.select-dropdown-button.is-placeholder {
    color: #888ea8;
}

.select-dropdown-button:hover:not(:disabled) {
    border-color: #bfc9d4;
}

.select-dropdown-button.is-open,
.select-dropdown-button:focus-visible {
    border-color: #4361ee;
    box-shadow: 0 0 0 3px rgba(67, 97, 238, 0.12);
}

.select-dropdown-button:disabled {
    background: #f1f2f3;
    cursor: not-allowed;
    opacity: 0.8;
}

.dark .select-dropdown-button {
    background: #0e1726;
    border-color: #1b2e4b;
    color: #e0e6ed;
}

.dark .select-dropdown-button.is-placeholder {
    color: #888ea8;
}
</style>

<!-- Teleported menu is outside scoped root; keep unscoped styles for portal content -->
<style>
.select-dropdown-backdrop {
    position: fixed;
    inset: 0;
    z-index: 9998;
}

.select-dropdown-menu {
    overflow-y: auto;
    border: 1px solid #e0e6ed;
    border-radius: 0.625rem;
    background: #fff;
    box-shadow: 0 16px 40px rgba(31, 45, 61, 0.16);
    padding: 0.4rem;
}

.dark .select-dropdown-menu {
    border-color: #1b2e4b;
    background: #0e1726;
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
}

.select-dropdown-option {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    border-radius: 0.45rem;
    padding: 0.6rem 0.75rem;
    text-align: left;
    font-size: 0.875rem;
    color: #374151;
    transition: background 0.12s ease, color 0.12s ease;
}

.select-dropdown-option:hover {
    background: #f3f4f6;
}

.select-dropdown-option.is-selected {
    background: rgba(67, 97, 238, 0.1);
    color: #4361ee;
}

.select-dropdown-add {
    border-bottom: 1px solid #e0e6ed;
    margin-bottom: 0.2rem;
    border-radius: 0.45rem 0.45rem 0 0;
}

.dark .select-dropdown-add {
    border-bottom-color: #1b2e4b;
}

.dark .select-dropdown-option {
    color: #e0e6ed;
}

.dark .select-dropdown-option:hover {
    background: #1b2e4b;
}

.dark .select-dropdown-option.is-selected {
    background: rgba(67, 97, 238, 0.22);
    color: #8ea2ff;
}
</style>
