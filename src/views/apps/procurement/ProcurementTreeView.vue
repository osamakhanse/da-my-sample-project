<template>
    <div class="tree-view-overlay">
        <div class="tree-view-shell">
            <div class="tree-view-toolbar">
                <div class="tv-toolbar-left">
                    <h2 class="tv-heading">Tree View</h2>
                    <p class="tv-subheading">
                        {{ workspace?.name || 'Procurement' }}
                        <span class="tv-sub-sep">·</span>
                        {{ groupByCategory ? 'By category' : 'Top → bottom' }}
                    </p>
                </div>

                <div class="tv-toolbar-center">
                    <div class="tv-stats" title="Counts from this procurement (no extra loading)">
                        <span class="tv-stat">
                            <strong>{{ treeStats.rooms }}</strong> rooms
                        </span>
                        <span class="tv-stat-sep" aria-hidden="true">·</span>
                        <span v-if="groupByCategory" class="tv-stat">
                            <strong>{{ treeStats.categories }}</strong> categories
                        </span>
                        <span v-if="groupByCategory" class="tv-stat-sep" aria-hidden="true">·</span>
                        <span class="tv-stat">
                            <strong>{{ treeStats.items }}</strong> items
                        </span>
                        <span class="tv-stat-sep" aria-hidden="true">·</span>
                        <span class="tv-stat tv-stat--ok">
                            <strong>{{ treeStats.approved }}</strong> approved
                        </span>
                    </div>
                    <div class="tv-legend" aria-label="Diagram legend">
                        <span class="tv-leg"><span class="tv-leg-dot tv-leg-dot--room"></span>Room</span>
                        <span v-if="groupByCategory" class="tv-leg"><span class="tv-leg-dot tv-leg-dot--category"></span>Category</span>
                        <span class="tv-leg"><span class="tv-leg-dot tv-leg-dot--item"></span>Item</span>
                        <span class="tv-leg"><span class="tv-leg-dot tv-leg-dot--candidate"></span>Candidate</span>
                    </div>
                </div>

                <div class="tv-toolbar-actions">
                    <div class="tv-search">
                        <icon-search class="tv-search-icon" />
                        <input
                            v-model="searchQuery"
                            type="search"
                            class="form-input tv-search-input"
                            placeholder="Find room, item…"
                            @keydown.stop
                        />
                    </div>

                    <button
                        type="button"
                        class="btn btn-sm tv-action-btn"
                        :class="groupByCategory ? 'btn-primary' : 'btn-outline-secondary'"
                        title="Show line items under their category"
                        @click="setGroupByCategory(!groupByCategory)"
                    >
                        <span class="tv-label-full">Group by category</span>
                        <span class="tv-label-short">Categories</span>
                    </button>
                    <button type="button" class="btn btn-outline-secondary btn-sm tv-action-btn" @click="expandAllRooms">
                        <span class="tv-label-full">Expand rooms</span>
                        <span class="tv-label-short">Expand</span>
                    </button>
                    <button
                        v-if="groupByCategory"
                        type="button"
                        class="btn btn-outline-secondary btn-sm tv-action-btn"
                        title="Expand rooms and their categories"
                        @click="expandAllCategories"
                    >
                        <span class="tv-label-full">Expand categories</span>
                        <span class="tv-label-short">Cats+</span>
                    </button>
                    <button type="button" class="btn btn-outline-secondary btn-sm tv-action-btn" @click="collapseAll">
                        <span class="tv-label-full">Collapse all</span>
                        <span class="tv-label-short">Collapse</span>
                    </button>

                    <div class="tv-zoom">
                        <button type="button" class="tv-zoom-btn" title="Zoom out" @click="zoomBy(1 / 1.12)">−</button>
                        <span class="tv-zoom-label">{{ Math.round(scale * 100) }}%</span>
                        <button type="button" class="tv-zoom-btn" title="Zoom in" @click="zoomBy(1.12)">+</button>
                        <button type="button" class="tv-zoom-btn tv-zoom-fit" title="Fit" @click="fitToView">Fit</button>
                    </div>

                    <button type="button" class="tv-close" title="Close" @click="emit('close')">
                        <icon-x class="w-5 h-5" />
                    </button>
                </div>
            </div>

            <div
                ref="viewportRef"
                class="tree-view-viewport"
                @wheel="onWheel"
                @pointerdown="onPointerDown"
                @pointermove="onPointerMove"
                @pointerup="endDrag"
                @pointercancel="endDrag"
                @pointerleave="endDrag"
                @touchstart.passive="onTouchStart"
                @touchmove="onTouchMove"
                @touchend="onTouchEnd"
                @touchcancel="onTouchEnd"
            >
                <div
                    class="tree-view-canvas"
                    :style="{
                        width: layout.width + 'px',
                        height: layout.height + 'px',
                        zoom: scale,
                    }"
                >
                    <svg class="tree-edges" :width="layout.width" :height="layout.height" aria-hidden="true">
                        <path
                            v-for="edge in layout.edges"
                            :key="edge.id"
                            :d="edge.d"
                            class="tree-edge"
                            :class="{ 'is-dimmed': edge.dimmed }"
                            fill="none"
                        />
                    </svg>

                    <div
                        v-for="node in layout.nodes"
                        :key="node.id"
                        class="tn"
                        :data-node-id="node.id"
                        :class="[
                            `tn--${node.kind}`,
                            {
                                'is-dimmed': node.dimmed,
                                'is-match': node.matched,
                                'is-open': node.expanded,
                                'is-approved': node.approved,
                            },
                        ]"
                        :style="{
                            left: node.x + 'px',
                            top: node.y + 'px',
                            width: nodeW(node.kind) + 'px',
                        }"
                    >
                        <!-- Candidate card (matches line-detail candidate pattern) -->
                        <div v-if="node.kind === 'candidate'" class="tn-card tn-card--candidate">
                            <div class="tn-cand-hero">
                                <button
                                    v-if="node.imageUrls?.length"
                                    type="button"
                                    class="tn-cand-hero-hit"
                                    :class="isCandidateImageZoomed(node.id) ? 'cursor-zoom-out' : 'cursor-zoom-in'"
                                    :title="isCandidateImageZoomed(node.id) ? 'Click to zoom out' : 'Click to zoom in'"
                                    @click.stop="toggleCandidateImageZoom(node.id)"
                                >
                                    <secure-image
                                        :src="node.imageUrls[0]"
                                        :alt="node.title"
                                        class="tn-cand-hero-img"
                                        :class="{ 'is-zoomed': isCandidateImageZoomed(node.id) }"
                                    />
                                </button>
                                <div v-else class="tn-cand-hero-empty">
                                    <icon-camera class="w-8 h-8" />
                                </div>
                                <span v-if="node.status" class="tn-pill tn-pill--status">{{ node.status }}</span>
                                <span v-if="node.approved" class="tn-pill tn-pill--approved">Selected</span>
                            </div>

                            <div class="tn-cand-body">
                                <div class="tn-kind">Candidate</div>
                                <button
                                    v-if="node.route"
                                    type="button"
                                    class="tn-title-btn"
                                    :title="node.title"
                                    @click.stop="navigateTo(node.route!)"
                                >
                                    <span class="tn-title">{{ node.title }}</span>
                                </button>
                                <div v-else class="tn-title" :title="node.title">{{ node.title }}</div>

                                <div v-if="node.fields?.length" class="tn-fields">
                                    <div v-for="(f, i) in node.fields" :key="i" class="tn-field">
                                        <span class="tn-field-label">{{ f.label }}</span>
                                        <span class="tn-field-value">{{ f.value }}</span>
                                    </div>
                                </div>

                                <div v-if="node.imageUrls?.length" class="tn-thumbs">
                                    <button
                                        v-for="(url, imgIdx) in node.imageUrls.slice(0, 5)"
                                        :key="imgIdx"
                                        type="button"
                                        class="tn-thumb"
                                        title="Click to open · hover to preview"
                                        @click.stop="openSecureFile(url)"
                                        @pointerenter="showPreview(url, $event)"
                                        @pointerleave="hidePreview"
                                        @pointermove="movePreview($event)"
                                    >
                                        <secure-image :src="url" :alt="`Image ${imgIdx + 1}`" class="tn-thumb-img" />
                                    </button>
                                </div>

                                <div class="tn-footer">
                                    <div class="tn-footer-actions">
                                        <button
                                            v-if="canApprove && !node.approved"
                                            type="button"
                                            class="tn-approve"
                                            :disabled="approvingId === node.candidateId"
                                            @click.stop="approveCandidate(node)"
                                        >
                                            {{ approvingId === node.candidateId ? '…' : 'Select' }}
                                        </button>
                                        <span v-else-if="node.approved" class="tn-approved-inline">Selected</span>
                                        <button
                                            v-if="node.route"
                                            type="button"
                                            class="tn-open"
                                            @click.stop="navigateTo(node.route!)"
                                        >
                                            Open →
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Room / item / root cards -->
                        <div
                            v-else
                            class="tn-card tn-card--shell"
                            @pointerenter="onCardEnter(node, $event)"
                            @pointerleave="onCardLeave(node)"
                            @pointermove="onCardMove(node, $event)"
                        >
                            <div class="tn-accent" aria-hidden="true" />
                            <div class="tn-body">
                                <div class="tn-top">
                                    <button
                                        v-if="node.hasChildren"
                                        type="button"
                                        class="tn-toggle"
                                        :title="node.expanded ? 'Collapse' : 'Expand'"
                                        @click.stop="toggleExpand(node.id)"
                                    >
                                        {{ node.expanded ? '−' : '+' }}
                                    </button>
                                    <span v-else class="tn-toggle-spacer" />

                                    <div class="tn-text">
                                        <div class="tn-kind">{{ node.kindLabel }}</div>
                                        <button
                                            v-if="node.route"
                                            type="button"
                                            class="tn-title-btn"
                                            :title="node.title"
                                            @click.stop="navigateTo(node.route!)"
                                        >
                                            <span class="tn-title">{{ node.title }}</span>
                                        </button>
                                        <div v-else class="tn-title" :title="node.title">{{ node.title }}</div>
                                    </div>
                                </div>

                                <div v-if="node.fields?.length" class="tn-fields">
                                    <div v-for="(f, i) in node.fields" :key="i" class="tn-field">
                                        <span class="tn-field-label">{{ f.label }}</span>
                                        <span class="tn-field-value" :title="f.value">{{ f.value }}</span>
                                    </div>
                                </div>

                                <div v-if="node.emptyHint" class="tn-empty">{{ node.emptyHint }}</div>

                                <div class="tn-footer">
                                    <button
                                        v-if="node.hasChildren"
                                        type="button"
                                        class="tn-expand-link"
                                        @click.stop="toggleExpand(node.id)"
                                    >
                                        {{ node.expanded ? 'Collapse' : `Expand (${node.childCount})` }}
                                    </button>
                                    <span v-else class="tn-expand-spacer" />

                                    <div class="tn-footer-actions">
                                        <button
                                            v-if="node.route"
                                            type="button"
                                            class="tn-open"
                                            @click.stop="navigateTo(node.route!)"
                                        >
                                            Open →
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div v-if="!layout.nodes.length" class="tree-view-empty">Nothing to show in this procurement.</div>
            </div>

            <div class="tree-view-hint">
                <span class="tv-hint-full">Drag to pan · Scroll to zoom · Hover a line item for full details · Hover candidate images to enlarge</span>
                <span class="tv-hint-short">Drag to pan · Pinch or use +/− to zoom · Tap Open to navigate</span>
            </div>
        </div>

        <!-- Hover preview uses SecureImage (same auth blob fetch as line-detail) -->
        <Teleport to="body">
            <div
                v-if="previewUrl"
                class="tn-image-preview"
                :style="{ left: previewX + 'px', top: previewY + 'px' }"
            >
                <secure-image :src="previewUrl" alt="Candidate preview" class="tn-image-preview-img" />
            </div>
        </Teleport>

        <!-- Line item detail hover (same floating pattern as image preview) -->
        <Teleport to="body">
            <div
                v-if="itemHover"
                class="tn-item-hover"
                :style="{ left: itemHoverX + 'px', top: itemHoverY + 'px' }"
            >
                <div class="tn-item-hover-kind">Line item details</div>
                <div class="tn-item-hover-title">{{ itemHover.title }}</div>
                <div class="tn-item-hover-grid">
                    <div
                        v-for="(f, i) in itemHover.detailFields || itemHover.fields"
                        :key="i"
                        class="tn-item-hover-row"
                    >
                        <span class="tn-item-hover-label">{{ f.label }}</span>
                        <span class="tn-item-hover-value">{{ f.value }}</span>
                    </div>
                </div>
            </div>
        </Teleport>
    </div>
</template>

<script lang="ts" setup>
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import Swal from 'sweetalert2';
import { formatMoney, fetchCategoryNameMap } from './mock-data';
import api from '@/services/request-interceptor';
import { canApproveProcurementCandidate } from '@/utils/permissions';
import { isApiProxiedFileUrl, toApiFileRequestUrl } from '@/utils/file-url';
import {
    DEFAULT_FIELD_VISIBILITY,
    isCandidateFieldHidden,
    isItemFieldHidden,
    normalizeFieldVisibility,
    shouldRestrictFields,
    type FieldVisibilitySettings,
} from './field-visibility';
import IconSearch from '@/components/icon/icon-search.vue';
import IconX from '@/components/icon/icon-x.vue';
import IconCamera from '@/components/icon/icon-camera.vue';
import SecureImage from '@/components/SecureImage.vue';

type NodeKind = 'root' | 'room' | 'category' | 'item' | 'candidate';

interface FieldRow {
    label: string;
    value: string;
}

interface TreeNodeData {
    id: string;
    kind: NodeKind;
    kindLabel: string;
    title: string;
    /** Labeled fields shown on the card */
    fields: FieldRow[];
    /** Extra fields for hover detail panel (line items) */
    detailFields?: FieldRow[];
    emptyHint?: string;
    route?: string;
    approved?: boolean;
    candidateId?: string;
    itemId?: string;
    price?: number | null;
    status?: string;
    imageUrls?: string[];
    brandName?: string;
    vendor?: string;
    sku?: string;
    quantity?: number | null;
    children: TreeNodeData[];
}

interface LaidOutNode extends TreeNodeData {
    x: number;
    y: number;
    /** Resolved card height used for layout + connectors */
    h: number;
    hasChildren: boolean;
    childCount: number;
    expanded: boolean;
    dimmed: boolean;
    matched: boolean;
}

interface LaidOutEdge {
    id: string;
    d: string;
    dimmed: boolean;
}

const props = defineProps<{
    workspace: any;
    basePath: string;
    isClient: boolean;
    fieldVisibility?: FieldVisibilitySettings | null;
    restrictFields?: boolean;
    safeMode?: boolean;
}>();

const emit = defineEmits<{ close: []; changed: [] }>();
const router = useRouter();
const route = useRoute();

const isContractorPortal = route.path.startsWith('/contractor/procurement/');
const isClientPortal = computed(() => !!props.isClient && !isContractorPortal);
const visibilitySettings = computed(() =>
    normalizeFieldVisibility(props.fieldVisibility ?? props.workspace?.clientFieldVisibility ?? DEFAULT_FIELD_VISIBILITY)
);
const fieldsRestricted = computed(() =>
    props.restrictFields === true || shouldRestrictFields({ isClient: isClientPortal.value, safeMode: !!props.safeMode })
);
const showItemField = (key: string) => !fieldsRestricted.value || !isItemFieldHidden(visibilitySettings.value, key);
const showCandidateField = (key: string) => !fieldsRestricted.value || !isCandidateFieldHidden(visibilitySettings.value, key);

const canApprove = computed(() => !isContractorPortal && !props.safeMode && canApproveProcurementCandidate());

/** Viewport-aware card sizes for responsive layout */
const viewportW = ref(typeof window !== 'undefined' ? window.innerWidth : 1280);
const isMobile = computed(() => viewportW.value < 640);
const isCompact = computed(() => viewportW.value < 900);

const SIZES = computed(() => {
    if (isMobile.value) {
        // Narrow cards so Fit can keep readable scale on ~375px phones
        return {
            root: { w: 200 },
            room: { w: 196 },
            category: { w: 184 },
            item: { w: 188 },
            candidate: { w: 176 },
        } as Record<NodeKind, { w: number }>;
    }
    if (isCompact.value) {
        return {
            root: { w: 260 },
            room: { w: 252 },
            category: { w: 236 },
            item: { w: 240 },
            candidate: { w: 220 },
        } as Record<NodeKind, { w: number }>;
    }
    return {
        root: { w: 300 },
        room: { w: 286 },
        category: { w: 260 },
        item: { w: 268 },
        candidate: { w: 252 },
    } as Record<NodeKind, { w: number }>;
});

const GAP_X = computed(() => (isMobile.value ? 14 : isCompact.value ? 20 : 28));
const GAP_Y = computed(() => (isMobile.value ? 40 : isCompact.value ? 52 : 64));
const PAD = computed(() => (isMobile.value ? 28 : 56));
const MIN_SCALE = computed(() => (isMobile.value ? 0.22 : 0.35));
const MAX_SCALE = 1.6;

const nodeW = (kind: NodeKind) => SIZES.value[kind].w;

/** Measured DOM heights so cards can grow with content (no inner scroll / clipping). */
const measuredHeights = ref<Record<string, number>>({});

/** Content-sized height estimate used until DOM measurement settles. */
const nodeContentH = (node: TreeNodeData): number => {
    const measured = measuredHeights.value[node.id];
    if (measured) return measured;

    const w = nodeW(node.kind);
    const title = node.title || '';
    const titleW = Math.max(80, w - (node.kind === 'candidate' ? 36 : 72));
    const charsPerLine = Math.max(10, Math.floor(titleW / 7.4));
    const titleLines = Math.min(2, Math.max(1, Math.ceil(title.length / charsPerLine)));
    const fieldCount = node.fields?.length ?? 0;

    if (node.kind === 'candidate') {
        const heroH = 120;
        const bodyPad = 22;
        const kindH = 14;
        const titleH = titleLines * 18;
        const fieldsH = fieldCount ? 12 + fieldCount * 18 : 0;
        const thumbsH = node.imageUrls?.length ? 40 : 0;
        const footerH = 40;
        const gaps = 8 * 4;
        return Math.ceil(heroH + bodyPad + kindH + titleH + fieldsH + thumbsH + footerH + gaps + 8);
    }

    const bodyPad = 24;
    const sectionGap = 7;
    const kindH = 14;
    const titleH = titleLines * 19;
    const topH = Math.max(30, kindH + 4 + titleH);
    const fieldsH = fieldCount ? 12 + fieldCount * 17 : 0;
    const emptyH = node.emptyHint ? 18 : 0;
    const footerH = 38;
    const gaps = sectionGap * (2 + (fieldCount || emptyH ? 1 : 0));

    return Math.ceil(bodyPad + topH + fieldsH + emptyH + footerH + gaps + 6);
};

const remasureCardHeights = async () => {
    await nextTick();
    const rootEl = viewportRef.value;
    if (!rootEl) return;

    const next = { ...measuredHeights.value };
    let changed = false;

    for (const node of layout.value.nodes) {
        const el = rootEl.querySelector(`[data-node-id="${CSS.escape(node.id)}"]`) as HTMLElement | null;
        if (!el) continue;
        const h = Math.ceil(el.offsetHeight);
        if (!h) continue;
        if (Math.abs((next[node.id] || 0) - h) > 1) {
            next[node.id] = h;
            changed = true;
        }
    }

    if (changed) measuredHeights.value = next;
};

const viewportRef = ref<HTMLElement | null>(null);
const searchQuery = ref('');
const scale = ref(1);
const expanded = ref(new Set<string>());
const approvingId = ref<string | null>(null);
/** Per-candidate main-image zoom: false = fit (contain), true = fill (cover). */
const candidateImageZoomed = ref<Record<string, boolean>>({});
const isCandidateImageZoomed = (candidateId: string) => !!candidateImageZoomed.value[candidateId];
const toggleCandidateImageZoom = (candidateId: string) => {
    candidateImageZoomed.value = {
        ...candidateImageZoomed.value,
        [candidateId]: !candidateImageZoomed.value[candidateId],
    };
};

/** Optimistic: itemId -> approved candidateId */
const approvedPatch = ref<Record<string, string>>({});

/** Fresh candidates from GET /api/v1/procurements/items/{id}/candidates (same as line-detail) */
const candidatesCache = ref<Record<string, any[]>>({});
const candidatesLoading = ref<Record<string, boolean>>({});

const previewUrl = ref<string | null>(null);
const previewX = ref(0);
const previewY = ref(0);

const itemHover = ref<TreeNodeData | null>(null);
const itemHoverX = ref(0);
const itemHoverY = ref(0);

/** Off = current Room → Items flow. On = Room → Category → Items. */
const groupByCategory = ref(false);
const categoryNameMap = ref<Record<number, string>>({});
const categoryNamesLoading = ref(false);

const roomKey = (roomId: string) => `room:${roomId}`;
const categoryKey = (roomId: string, catId: string) => `cat:${roomId}:${catId}`;
const itemKey = (roomId: string, itemId: string) => `item:${roomId}:${itemId}`;

const ensureCategoryNames = async () => {
    if (categoryNamesLoading.value) return;
    if (Object.keys(categoryNameMap.value).length) return;
    if (isContractorPortal) return;
    categoryNamesLoading.value = true;
    try {
        categoryNameMap.value = await fetchCategoryNameMap();
    } finally {
        categoryNamesLoading.value = false;
    }
};

const mutateExpanded = (fn: (set: Set<string>) => void) => {
    const next = new Set(expanded.value);
    fn(next);
    expanded.value = next;
};

const setGroupByCategory = async (on: boolean) => {
    if (on) await ensureCategoryNames();
    groupByCategory.value = on;
    // Keep rooms expanded if they already were; collapse deeper branches for a clean switch
    mutateExpanded((set) => {
        const keepRooms = [...set].filter((id) => id.startsWith('room:'));
        set.clear();
        set.add('root');
        for (const id of keepRooms) set.add(id);
    });
};

const getCandidates = (item: any): any[] => {
    const raw = item?.candidates ?? item?.procurementCandidates ?? [];
    return Array.isArray(raw) ? raw : [];
};

const resolveCategoryLabel = (item: any): { key: string; label: string } => {
    const rawId = item?.categoryId;
    const catId = rawId != null && rawId !== '' ? Number(rawId) : NaN;
    const hasId = !Number.isNaN(catId);
    const key = hasId ? String(catId) : 'none';
    const label =
        (item?.categoryName && String(item.categoryName)) ||
        (hasId ? categoryNameMap.value[catId] : '') ||
        (hasId ? `Category ${catId}` : 'Uncategorized');
    return { key, label };
};

const buildItemNode = (
    item: any,
    roomId: string,
    roomPathId: string,
    patch: Record<string, string>
): TreeNodeData => {
    const itemId = String(item.id);
    const itemUuid = item.uuid ? String(item.uuid) : '';
    const itemPathId = props.isClient ? itemUuid || itemId : itemId;
    const cands = candidatesCache.value[itemId] ?? getCandidates(item);
    const candidateCount =
        typeof item.candidateCount === 'number' && !candidatesCache.value[itemId]
            ? item.candidateCount
            : cands.length;
    const name =
        (item.customName && String(item.customName).trim()) ||
        item.name ||
        item.itemName ||
        'Untitled item';
    const tag = item.drawingTag ? String(item.drawingTag) : '';
    const qty = item.quantity != null ? Number(item.quantity) : null;

    const patchedApprovedId = patch[itemId];
    const approvedCand = patchedApprovedId
        ? cands.find((c: any) => String(c.id) === patchedApprovedId)
        : cands.find((c: any) => c.isApproved || String(c.id) === String(item.approvedCandidateId));

    const itemAllowance =
        item.price != null && Number.isFinite(Number(item.price)) ? Number(item.price) : null;
    const itemPrice =
        approvedCand?.price != null && Number.isFinite(Number(approvedCand.price))
            ? Number(approvedCand.price)
            : null;

    const fields: FieldRow[] = [];
    if (tag && showItemField('drawingTag')) fields.push({ label: 'Drawing tag', value: tag });
    if (qty != null && showItemField('quantity')) fields.push({ label: 'Qty', value: String(qty) });
    if (itemAllowance != null && showItemField('price')) {
        fields.push({ label: 'Item Allowance', value: formatMoney(itemAllowance) });
    }
    if (itemPrice != null && showCandidateField('price')) {
        fields.push({ label: 'Item Price', value: formatMoney(itemPrice) });
    }
    fields.push({ label: 'Candidates', value: String(candidateCount) });

    const detailFields: FieldRow[] = [
        { label: 'Name', value: name },
        ...(tag && showItemField('drawingTag') ? [{ label: 'Drawing tag', value: tag }] : []),
        ...(qty != null && showItemField('quantity') ? [{ label: 'Quantity', value: String(qty) }] : []),
        ...(item.unit && showItemField('unit') ? [{ label: 'Unit', value: String(item.unit) }] : []),
        ...(itemAllowance != null && showItemField('price')
            ? [{ label: 'Item Allowance', value: formatMoney(itemAllowance) }]
            : []),
        ...(itemPrice != null && showCandidateField('price')
            ? [{ label: 'Item Price', value: formatMoney(itemPrice) }]
            : []),
        ...(item.sku && showItemField('sku') ? [{ label: 'SKU', value: String(item.sku) }] : []),
        ...(item.brandName && showItemField('brandName') ? [{ label: 'Brand', value: String(item.brandName) }] : []),
        ...(item.brandProductName && showItemField('brandProductName')
            ? [{ label: 'Product', value: String(item.brandProductName) }]
            : []),
        { label: 'Candidates', value: String(candidateCount) },
        ...(approvedCand
            ? [{ label: 'Selected', value: approvedCand.brandProductName || (showCandidateField('brandName') ? approvedCand.brandName : null) || 'Approved candidate' }]
            : [{ label: 'Selected', value: 'None' }]),
    ];

    const candNodes: TreeNodeData[] = cands.map((c: any, idx: number) => {
        const cid = String(c.id ?? idx);
        const brand = c.brandName || '';
        const product = c.brandProductName || '';
        const title = product || (showCandidateField('brandName') ? brand : '') || (showCandidateField('vendor') ? c.vendor : '') || `Candidate ${idx + 1}`;
        const isApproved = patchedApprovedId
            ? patchedApprovedId === cid
            : !!(c.isApproved || (item.approvedCandidateId != null && String(item.approvedCandidateId) === cid));

        const candFields: FieldRow[] = [];
        if (brand && showCandidateField('brandName')) candFields.push({ label: 'Brand', value: brand });
        if (c.vendor && showCandidateField('vendor')) candFields.push({ label: 'Vendor', value: String(c.vendor) });
        if (c.sku && showCandidateField('sku')) candFields.push({ label: 'SKU', value: String(c.sku) });
        if (c.status && showCandidateField('status')) candFields.push({ label: 'Status', value: String(c.status) });
        if (c.price != null && showCandidateField('price')) candFields.push({ label: 'Item Price', value: formatMoney(Number(c.price) || 0) });
        if (c.quantity != null && showCandidateField('quantity')) candFields.push({ label: 'Qty', value: String(c.quantity) });
        if (c.totalCost != null && showCandidateField('totalCost')) candFields.push({ label: 'Total', value: formatMoney(Number(c.totalCost) || 0) });
        if (
            c.margin != null &&
            !isClientPortal.value &&
            !isContractorPortal &&
            !props.safeMode &&
            showCandidateField('margin')
        ) {
            candFields.push({ label: 'Margin', value: formatMoney(Number(c.margin) || 0) });
        }
        if (c.leadTime != null && c.leadTime !== '' && showCandidateField('leadTime')) {
            candFields.push({ label: 'Lead time', value: `${c.leadTime}d` });
        }
        if (c.shippingClass && showCandidateField('shippingClass')) candFields.push({ label: 'Shipping', value: String(c.shippingClass) });

        const urls = showCandidateField('imageUrls') && Array.isArray(c.imageUrls) ? c.imageUrls.filter(Boolean) : [];

        return {
            id: `cand:${roomId}:${itemId}:${cid}`,
            kind: 'candidate' as const,
            kindLabel: 'Candidate',
            title,
            fields: candFields.slice(0, 5),
            approved: isApproved,
            candidateId: cid,
            itemId,
            price: c.price != null ? Number(c.price) || 0 : null,
            status: c.status ? String(c.status) : undefined,
            imageUrls: urls,
            brandName: brand || undefined,
            vendor: c.vendor ? String(c.vendor) : undefined,
            sku: c.sku ? String(c.sku) : undefined,
            quantity: c.quantity != null ? Number(c.quantity) : null,
            route: `${props.basePath}/rooms/${roomPathId}/lines/${itemPathId}`,
            children: [],
        };
    });

    return {
        id: itemKey(roomId, itemId),
        kind: 'item' as const,
        kindLabel: 'Line item',
        title: name,
        fields,
        detailFields,
        emptyHint:
            candidatesLoading.value[itemId]
                ? 'Loading candidates…'
                : cands.length === 0
                  ? 'No candidates yet'
                  : undefined,
        route: `${props.basePath}/rooms/${roomPathId}/lines/${itemPathId}`,
        itemId,
        children: candNodes,
    };
};

const groupItemsByCategory = (itemNodes: TreeNodeData[], items: any[], roomId: string): TreeNodeData[] => {
    const groups = new Map<string, { label: string; items: TreeNodeData[] }>();

    itemNodes.forEach((node, idx) => {
        const { key, label } = resolveCategoryLabel(items[idx]);
        const existing = groups.get(key);
        if (existing) existing.items.push(node);
        else groups.set(key, { label, items: [node] });
    });

    const entries = [...groups.entries()].sort((a, b) => {
        if (a[0] === 'none') return 1;
        if (b[0] === 'none') return -1;
        return a[1].label.localeCompare(b[1].label);
    });

    return entries.map(([key, group]) => ({
        id: categoryKey(roomId, key),
        kind: 'category' as const,
        kindLabel: 'Category',
        title: group.label,
        fields: [{ label: 'Items', value: String(group.items.length) }],
        children: group.items,
    }));
};

const treeModel = computed<TreeNodeData>(() => {
    const ws = props.workspace || {};
    const rooms = Array.isArray(ws.rooms) ? ws.rooms : [];
    const patch = approvedPatch.value;
    // Depend on map so labels refresh after fetchCategoryNameMap resolves
    const _names = categoryNameMap.value;
    void _names;

    const roomNodes: TreeNodeData[] = rooms.map((room: any) => {
        const roomId = String(room.id);
        const roomUuid = room.uuid ? String(room.uuid) : '';
        const roomPathId = props.isClient ? roomUuid || roomId : roomId;
        const items = Array.isArray(room.lines) ? room.lines : [];

        const itemNodes = items.map((item: any) => buildItemNode(item, roomId, roomPathId, patch));
        const children = groupByCategory.value ? groupItemsByCategory(itemNodes, items, roomId) : itemNodes;

        const roomFields: FieldRow[] = [];
        if (room.type) roomFields.push({ label: 'Type', value: String(room.type) });
        roomFields.push({
            label: 'Items',
            value: String(items.length),
        });
        if (groupByCategory.value) {
            roomFields.push({
                label: 'Categories',
                value: String(children.length),
            });
        }
        roomFields.push({
            label: 'Total Budget',
            value: formatMoney(Number(room.budget) || 0),
        });
        roomFields.push({
            label: 'Spent / Selected',
            value: formatMoney(Number(room.spent) || 0),
        });
        if (room.completion != null) {
            roomFields.push({ label: 'Completion', value: `${Math.round(Number(room.completion) || 0)}%` });
        }
        if (room.sourceProjectName) {
            roomFields.push({ label: 'Project', value: String(room.sourceProjectName) });
        }

        return {
            id: roomKey(roomId),
            kind: 'room' as const,
            kindLabel: 'Room',
            title: room.name || 'Untitled room',
            fields: roomFields,
            emptyHint: items.length === 0 ? 'No line items yet' : undefined,
            route: `${props.basePath}/rooms/${roomPathId}`,
            children,
        };
    });

    const rootFields: FieldRow[] = [];
    if (ws.code) rootFields.push({ label: 'Code', value: String(ws.code) });
    if (ws.clientName) rootFields.push({ label: 'Client', value: String(ws.clientName) });
    rootFields.push({ label: 'Rooms', value: String(rooms.length) });

    return {
        id: 'root',
        kind: 'root',
        kindLabel: 'Procurement',
        title: ws.name || 'Procurement',
        fields: rootFields,
        emptyHint: rooms.length === 0 ? 'No rooms linked yet' : undefined,
        children: roomNodes,
    };
});

const searchLower = computed(() => searchQuery.value.trim().toLowerCase());

const nodeMatchesSearch = (node: TreeNodeData, q: string): boolean => {
    if (!q) return true;
    const fieldText = (node.fields || []).map((f) => `${f.label} ${f.value}`).join(' ');
    const detailText = (node.detailFields || []).map((f) => `${f.label} ${f.value}`).join(' ');
    const hay = [node.title, node.kindLabel, node.status || '', fieldText, detailText].join(' ').toLowerCase();
    if (hay.includes(q)) return true;
    return node.children.some((c) => nodeMatchesSearch(c, q));
};

const collectMatchingIds = (node: TreeNodeData, q: string, set: Set<string>) => {
    if (!q) return;
    const fieldText = (node.fields || []).map((f) => `${f.label} ${f.value}`).join(' ');
    const selfMatch = [node.title, node.kindLabel, fieldText].join(' ').toLowerCase().includes(q);
    const childMatch = node.children.some((c) => nodeMatchesSearch(c, q));
    if (selfMatch || childMatch) set.add(node.id);
    for (const c of node.children) collectMatchingIds(c, q, set);
};

const matchingIds = computed(() => {
    const set = new Set<string>();
    const q = searchLower.value;
    if (q) collectMatchingIds(treeModel.value, q, set);
    return set;
});

const visibleChildren = (node: TreeNodeData): TreeNodeData[] => {
    if (!expanded.value.has(node.id)) return [];
    const q = searchLower.value;
    if (!q) return node.children;
    return node.children.filter((c) => nodeMatchesSearch(c, q));
};

const layout = computed(() => {
    const nodes: LaidOutNode[] = [];
    const edges: LaidOutEdge[] = [];
    const q = searchLower.value;
    const matches = matchingIds.value;
    const gapX = GAP_X.value;
    const gapY = GAP_Y.value;
    const pad = PAD.value;

    const measureWidth = (node: TreeNodeData): number => {
        const kids = visibleChildren(node);
        const selfW = nodeW(node.kind);
        if (!kids.length) return selfW;
        const kidsW = kids.reduce((sum, k, i) => sum + measureWidth(k) + (i > 0 ? gapX : 0), 0);
        return Math.max(selfW, kidsW);
    };

    const measureHeight = (node: TreeNodeData): number => {
        const kids = visibleChildren(node);
        const selfH = nodeContentH(node);
        if (!kids.length) return selfH;
        const kidsH = Math.max(...kids.map(measureHeight));
        return selfH + gapY + kidsH;
    };

    const place = (node: TreeNodeData, depth: number, left: number, top: number): { width: number; centerX: number } => {
        const kids = visibleChildren(node);
        const w = measureWidth(node);
        const selfW = nodeW(node.kind);
        const selfH = nodeContentH(node);
        const x = left + (w - selfW) / 2;
        const y = top;

        const dimmed = !!q && !matches.has(node.id);
        const matched =
            !!q &&
            [node.title, node.kindLabel, ...(node.fields || []).map((f) => `${f.label} ${f.value}`)]
                .join(' ')
                .toLowerCase()
                .includes(q);
        const isOpen = expanded.value.has(node.id);

        nodes.push({
            ...node,
            x,
            y,
            h: selfH,
            hasChildren: node.children.length > 0,
            childCount: node.children.length,
            expanded: isOpen,
            dimmed,
            matched,
        });

        if (kids.length) {
            let cursor = left;
            const kidCenters: { id: string; cx: number; cy: number; dimmed: boolean }[] = [];
            const childTop = y + selfH + gapY;

            for (const child of kids) {
                const childW = measureWidth(child);
                const placed = place(child, depth + 1, cursor, childTop);
                kidCenters.push({
                    id: child.id,
                    cx: placed.centerX,
                    cy: childTop,
                    dimmed: dimmed || (!!q && !matches.has(child.id)),
                });
                cursor += childW + gapX;
            }

            // Same bus connector at every level:
            // parent down to mid rail, horizontal across children, then down into each child
            const parentCx = x + selfW / 2;
            const parentBottom = y + selfH;
            const midY = y + selfH + gapY / 2;
            const anyDimmed = kidCenters.some((k) => k.dimmed);

            if (kidCenters.length === 1) {
                const only = kidCenters[0];
                edges.push({
                    id: node.id + '->' + only.id,
                    d: 'M ' + parentCx + ' ' + parentBottom + ' V ' + only.cy,
                    dimmed: anyDimmed,
                });
            } else {
                const minCx = Math.min(...kidCenters.map((k) => k.cx));
                const maxCx = Math.max(...kidCenters.map((k) => k.cx));
                edges.push({
                    id: node.id + '->rail',
                    d: 'M ' + parentCx + ' ' + parentBottom + ' V ' + midY + ' M ' + minCx + ' ' + midY + ' H ' + maxCx,
                    dimmed: anyDimmed,
                });
                for (const k of kidCenters) {
                    edges.push({
                        id: node.id + '->' + k.id,
                        d: 'M ' + k.cx + ' ' + midY + ' V ' + k.cy,
                        dimmed: k.dimmed,
                    });
                }
            }
        }

        return { width: w, centerX: x + selfW / 2 };
    };

    const root = treeModel.value;
    const totalW = place(root, 0, pad, pad).width;
    const totalH = measureHeight(root);
    const width = Math.max(pad * 2 + totalW, 640);
    const height = Math.max(pad * 2 + totalH, 400);

    return { nodes, edges, width, height };
});

watch(
    () =>
        layout.value.nodes
            .map(
                (n) =>
                    `${n.id}:${n.title}:${n.fields?.length || 0}:${n.emptyHint || ''}:${n.imageUrls?.length || 0}:${n.approved ? 1 : 0}`
            )
            .join('|') +
        `|exp:${[...expanded.value].sort().join(',')}|q:${searchLower.value}|g:${groupByCategory.value ? 1 : 0}`,
    () => {
        remasureCardHeights();
    },
    { flush: 'post' }
);

const initExpanded = () => {
    expanded.value = new Set(['root']);
};

const expandAllRooms = () => {
    mutateExpanded((set) => {
        set.add('root');
        for (const room of treeModel.value.children) set.add(room.id);
    });
};

/** Expand rooms + category nodes (only meaningful when Group by category is on). */
const expandAllCategories = () => {
    mutateExpanded((set) => {
        set.add('root');
        for (const room of treeModel.value.children) {
            set.add(room.id);
            for (const child of room.children) {
                if (child.kind === 'category') set.add(child.id);
            }
        }
    });
};

const collapseAll = () => {
    expanded.value = new Set(['root']);
};

/** Lightweight counts from already-loaded workspace/tree data (no extra API). */
const treeStats = computed(() => {
    const roomsList = Array.isArray(props.workspace?.rooms) ? props.workspace.rooms : [];
    let items = 0;
    let approved = 0;
    const categoryKeys = new Set<string>();

    for (const room of roomsList) {
        const lines = Array.isArray(room.lines) ? room.lines : [];
        for (const item of lines) {
            items += 1;
            const itemId = String(item.id);
            const cands = candidatesCache.value[itemId] ?? getCandidates(item);
            const patched = approvedPatch.value[itemId];
            const hasApproved = patched
                ? true
                : cands.some((c: any) => c.isApproved || String(c.id) === String(item.approvedCandidateId)) ||
                  item.approvedCandidateId != null;
            if (hasApproved) approved += 1;

            if (groupByCategory.value) {
                const { key } = resolveCategoryLabel(item);
                categoryKeys.add(`${room.id}:${key}`);
            }
        }
    }

    return {
        rooms: roomsList.length,
        categories: categoryKeys.size,
        items,
        approved,
    };
});

const toggleExpand = (id: string) => {
    const willExpand = !expanded.value.has(id);
    mutateExpanded((set) => {
        if (set.has(id)) set.delete(id);
        else set.add(id);
    });

    // When expanding a line item, load candidates via the same API as line-detail
    if (willExpand && id.startsWith('item:')) {
        const parts = id.split(':');
        const itemId = parts[2];
        if (itemId) ensureCandidates(itemId);
    }
};

/** Same endpoint as line-detail fetchCandidates */
const ensureCandidates = async (itemId: string) => {
    if (!itemId || candidatesCache.value[itemId] || candidatesLoading.value[itemId]) return;
    candidatesLoading.value = { ...candidatesLoading.value, [itemId]: true };
    try {
        const { data } = await api.get(`/api/v1/procurements/items/${itemId}/candidates`);
        candidatesCache.value = {
            ...candidatesCache.value,
            [itemId]: Array.isArray(data) ? data : [],
        };
    } catch (e) {
        console.error('Failed to load candidates for tree view', e);
    } finally {
        const next = { ...candidatesLoading.value };
        delete next[itemId];
        candidatesLoading.value = next;
        remasureCardHeights();
    }
};

/** Same helper as line-detail / room-detail */
const openSecureFile = async (url: string) => {
    if (!url) return;
    hidePreview();
    const requestUrl = toApiFileRequestUrl(url) || url;
    if ((url.startsWith('http://') || url.startsWith('https://')) && !isApiProxiedFileUrl(requestUrl)) {
        window.open(url, '_blank');
        return;
    }
    try {
        const response = await api.get(requestUrl, { responseType: 'blob' });
        const blob = new Blob([response.data], { type: response.headers['content-type'] });
        const objectUrl = URL.createObjectURL(blob);
        window.open(objectUrl, '_blank');
    } catch (e) {
        console.error('Failed to open secure file', e);
        Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to open file.' });
    }
};

const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE.value, s));

const zoomAt = (clientX: number, clientY: number, factor: number) => {
    const vp = viewportRef.value;
    const prev = scale.value;
    const next = clampScale(prev * factor);
    if (!vp || next === prev) {
        scale.value = next;
        return;
    }
    const rect = vp.getBoundingClientRect();
    const ox = clientX - rect.left;
    const oy = clientY - rect.top;
    const contentX = (vp.scrollLeft + ox) / prev;
    const contentY = (vp.scrollTop + oy) / prev;
    scale.value = next;
    nextTick(() => {
        vp.scrollLeft = contentX * next - ox;
        vp.scrollTop = contentY * next - oy;
    });
};

const zoomBy = (factor: number) => {
    const vp = viewportRef.value;
    if (!vp) {
        scale.value = clampScale(scale.value * factor);
        return;
    }
    const rect = vp.getBoundingClientRect();
    zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, factor);
};

const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    zoomAt(e.clientX, e.clientY, e.deltaY > 0 ? 0.9 : 1.1);
};

/** Fine-pointer hover only — avoid sticky hover panels on phones */
const supportsHover = () =>
    typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const dragging = ref(false);
const dragStart = { x: 0, y: 0, sl: 0, st: 0 };
const pinch = ref<{ dist: number; scale: number } | null>(null);

const touchDistance = (touches: TouchList) => {
    if (touches.length < 2) return 0;
    const a = touches[0];
    const b = touches[1];
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
};

const onTouchStart = (e: TouchEvent) => {
    if (e.touches.length === 2) {
        dragging.value = false;
        pinch.value = { dist: touchDistance(e.touches), scale: scale.value };
    }
};

const onTouchMove = (e: TouchEvent) => {
    if (e.touches.length === 2 && pinch.value) {
        e.preventDefault();
        const dist = touchDistance(e.touches);
        if (dist < 8 || pinch.value.dist < 8) return;
        const factor = dist / pinch.value.dist;
        const next = clampScale(pinch.value.scale * factor);
        const vp = viewportRef.value;
        if (!vp) {
            scale.value = next;
            return;
        }
        const rect = vp.getBoundingClientRect();
        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const ox = midX - rect.left;
        const oy = midY - rect.top;
        const prev = scale.value;
        const contentX = (vp.scrollLeft + ox) / prev;
        const contentY = (vp.scrollTop + oy) / prev;
        scale.value = next;
        vp.scrollLeft = contentX * next - ox;
        vp.scrollTop = contentY * next - oy;
    }
};

const onTouchEnd = (e: TouchEvent) => {
    if (e.touches.length < 2) pinch.value = null;
};

const onPointerDown = (e: PointerEvent) => {
    if (pinch.value) return;
    const t = e.target as HTMLElement;
    if (t.closest('button, input, a, .tn-thumb')) return;
    const vp = viewportRef.value;
    if (!vp) return;
    dragging.value = true;
    dragStart.x = e.clientX;
    dragStart.y = e.clientY;
    dragStart.sl = vp.scrollLeft;
    dragStart.st = vp.scrollTop;
    vp.setPointerCapture?.(e.pointerId);
};

const onPointerMove = (e: PointerEvent) => {
    if (!dragging.value || pinch.value) return;
    const vp = viewportRef.value;
    if (!vp) return;
    vp.scrollLeft = dragStart.sl - (e.clientX - dragStart.x);
    vp.scrollTop = dragStart.st - (e.clientY - dragStart.y);
};

const endDrag = () => {
    dragging.value = false;
};

const fitToView = async () => {
    await nextTick();
    const vp = viewportRef.value;
    if (!vp) return;
    const pad = isMobile.value ? 20 : 48;
    const vw = vp.clientWidth - pad * 2;
    const vh = vp.clientHeight - pad * 2;
    if (vw <= 0 || vh <= 0) return;
    const sx = vw / layout.value.width;
    const sy = vh / layout.value.height;
    // On phones prefer fitting the full diagram (allow < 100%); desktop still caps at 1
    const fitted = Math.min(sx, sy);
    scale.value = clampScale(isMobile.value ? fitted : Math.min(fitted, 1));
    await nextTick();
    const scaledW = layout.value.width * scale.value;
    const scaledH = layout.value.height * scale.value;
    vp.scrollLeft = Math.max(0, (scaledW - vp.clientWidth) / 2);
    vp.scrollTop = Math.max(0, (scaledH - vp.clientHeight) / 2);
};

const navigateTo = (path: string) => {
    if (!path) return;
    emit('close');
    router.push(path);
};

const hidePreview = () => {
    previewUrl.value = null;
};

const placeFloating = (e: PointerEvent, width: number, height: number) => {
    const pad = 16;
    let x = e.clientX + 18;
    let y = e.clientY + 18;
    if (x + width > window.innerWidth - pad) x = e.clientX - width - 18;
    if (y + height > window.innerHeight - pad) y = e.clientY - height - 18;
    return { x: Math.max(pad, x), y: Math.max(pad, y) };
};

const showPreview = (url: string, e: PointerEvent) => {
    if (!supportsHover()) return;
    hideItemHover();
    previewUrl.value = url;
    movePreview(e);
};

const movePreview = (e: PointerEvent) => {
    const pos = placeFloating(e, isMobile.value ? 180 : 240, isMobile.value ? 180 : 240);
    previewX.value = pos.x;
    previewY.value = pos.y;
};

const showItemHover = (node: TreeNodeData, e: PointerEvent) => {
    if (!supportsHover()) return;
    hidePreview();
    itemHover.value = node;
    moveItemHover(e);
};

const moveItemHover = (e: PointerEvent) => {
    const pos = placeFloating(e, 300, 340);
    itemHoverX.value = pos.x;
    itemHoverY.value = pos.y;
};

const hideItemHover = () => {
    itemHover.value = null;
};

const onCardEnter = (node: TreeNodeData, e: PointerEvent) => {
    if (node.kind === 'item') showItemHover(node, e);
};

const onCardLeave = (node: TreeNodeData) => {
    if (node.kind === 'item') hideItemHover();
};

const onCardMove = (node: TreeNodeData, e: PointerEvent) => {
    if (node.kind === 'item' && itemHover.value) moveItemHover(e);
};

const applyLocalApprove = (itemId: string, candidateId: string) => {
    approvedPatch.value = { ...approvedPatch.value, [itemId]: candidateId };

    const patchList = (cands: any[]) => {
        for (const c of cands) {
            c.isApproved = String(c.id) === candidateId;
        }
    };

    if (candidatesCache.value[itemId]) {
        patchList(candidatesCache.value[itemId]);
        candidatesCache.value = { ...candidatesCache.value };
    }

    // Also patch workspace.rooms lines in place so parent KPIs / reopen stay in sync
    const rooms = props.workspace?.rooms;
    if (!Array.isArray(rooms)) return;
    for (const room of rooms) {
        const lines = Array.isArray(room.lines) ? room.lines : [];
        for (const item of lines) {
            if (String(item.id) !== itemId) continue;
            const cands = getCandidates(item);
            patchList(cands);
            const approved = cands.find((c: any) => String(c.id) === candidateId);
            if (approved) {
                item.approvedCandidateId = approved.id;
                if (approved.price != null) item.price = Number(approved.price);
                if (approved.brandName) item.brandName = approved.brandName;
                if (approved.brandProductName) item.brandProductName = approved.brandProductName;
                if (approved.sku) item.sku = approved.sku;
            }
        }
    }
};

const approveCandidate = async (node: TreeNodeData) => {
    if (!canApprove.value || !node.candidateId || !node.itemId || approvingId.value) return;
    approvingId.value = node.candidateId;
    try {
        await api.put(`/api/v1/procurements/candidates/${node.candidateId}/approve`);
        applyLocalApprove(node.itemId, node.candidateId);
        emit('changed');
        Swal.fire({
            title: 'Candidate approved',
            icon: 'success',
            timer: 1000,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 360,
        });
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to approve candidate.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        approvingId.value = null;
    }
};

watch(searchLower, (q) => {
    if (!q) return;
    mutateExpanded((set) => {
        const walk = (node: TreeNodeData, ancestors: string[]) => {
            const selfMatch = [node.title, node.kindLabel, ...(node.fields || []).map((f) => `${f.label} ${f.value}`)]
                .join(' ')
                .toLowerCase()
                .includes(q);
            const childMatch = node.children.some((c) => nodeMatchesSearch(c, q));
            if (selfMatch || childMatch) {
                for (const a of ancestors) set.add(a);
                if (childMatch) set.add(node.id);
            }
            for (const c of node.children) walk(c, [...ancestors, node.id]);
        };
        walk(treeModel.value, []);
    });
});

const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
        e.preventDefault();
        hidePreview();
        hideItemHover();
        emit('close');
    }
};

const onResize = () => {
    const prevMobile = isMobile.value;
    viewportW.value = window.innerWidth;
    remasureCardHeights();
    // Re-fit on phone / orientation change so the diagram stays usable
    if (isMobile.value || prevMobile) {
        nextTick(() => fitToView());
    }
};

onMounted(() => {
    initExpanded();
    nextTick(() => {
        remasureCardHeights();
        fitToView();
    });
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeydown);
    window.addEventListener('resize', onResize);
});

onBeforeUnmount(() => {
    document.body.style.overflow = '';
    window.removeEventListener('keydown', onKeydown);
    window.removeEventListener('resize', onResize);
    hidePreview();
    hideItemHover();
});

watch(
    () => props.workspace?.id,
    () => {
        initExpanded();
        approvedPatch.value = {};
        candidatesCache.value = {};
        nextTick(() => fitToView());
    }
);
</script>

<style scoped>
.tree-view-overlay {
    position: fixed;
    inset: 0;
    z-index: 60;
    background: rgba(0, 0, 0, 0.4);
    display: flex;
    padding: 0.75rem;
}

.tree-view-shell {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    border-radius: 0.75rem;
    overflow: hidden;
    background: #fff;
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
}

:global(.dark) .tree-view-shell {
    background: #0e1726;
}

.tree-view-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem 1rem;
    padding: 0.875rem 1rem;
    background: #fff;
    border-bottom: 1px solid #e5e7eb;
    flex-shrink: 0;
    position: relative;
}

:global(.dark) .tree-view-toolbar {
    background: #0e1726;
    border-bottom-color: #1b2e4b;
}

.tv-toolbar-left {
    flex: 0 1 auto;
    min-width: 0;
    max-width: 18rem;
}

.tv-toolbar-center {
    flex: 1 1 16rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 0.65rem 1rem;
    min-width: 0;
}

.tv-stats {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.2rem 0.35rem;
    padding: 0.35rem 0.7rem;
    border-radius: 0.5rem;
    background: #f8fafc;
    border: 1px solid #e5e7eb;
    font-size: 0.72rem;
    color: #4b5563;
    line-height: 1.2;
}

:global(.dark) .tv-stats {
    background: #1b2e4b;
    border-color: #1b2e4b;
    color: #cbd5e1;
}

.tv-stat strong {
    font-weight: 700;
    color: #111827;
}

:global(.dark) .tv-stat strong {
    color: #f1f5f9;
}

.tv-stat--ok strong {
    color: #059669;
}

.tv-stat-sep {
    color: #cbd5e1;
}

.tv-legend {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem 0.7rem;
    font-size: 0.7rem;
    font-weight: 600;
    color: #6b7280;
}

.tv-leg {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    white-space: nowrap;
}

.tv-leg-dot {
    width: 0.55rem;
    height: 0.55rem;
    border-radius: 999px;
    display: inline-block;
    flex-shrink: 0;
}

.tv-leg-dot--room {
    background: #0ea5e9;
}
.tv-leg-dot--category {
    background: #f59e0b;
}
.tv-leg-dot--item {
    background: #8b5cf6;
}
.tv-leg-dot--candidate {
    background: #64748b;
}

.tv-heading {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 700;
    color: #1f2937;
}

:global(.dark) .tv-heading {
    color: #e0e6ed;
}

.tv-subheading {
    margin: 0.15rem 0 0;
    font-size: 0.75rem;
    color: #6b7280;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.tv-sub-sep {
    margin: 0 0.25rem;
}

.tv-toolbar-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 0.45rem;
    flex: 0 1 auto;
}

.tv-label-short {
    display: none;
}

.tv-hint-short {
    display: none;
}

.tv-search {
    position: relative;
}

.tv-search-icon {
    width: 1rem;
    height: 1rem;
    position: absolute;
    left: 0.65rem;
    top: 50%;
    transform: translateY(-50%);
    color: #9ca3af;
    pointer-events: none;
}

.tv-search-input {
    height: 2.15rem;
    width: min(14rem, 42vw);
    padding-left: 2rem;
    font-size: 0.8125rem;
}

.tv-zoom {
    display: inline-flex;
    align-items: center;
    gap: 0.15rem;
    padding: 0.15rem;
    border-radius: 0.5rem;
    background: #f9fafb;
    border: 1px solid #e5e7eb;
}

:global(.dark) .tv-zoom {
    background: #1b2e4b;
    border-color: #1b2e4b;
}

.tv-zoom-btn {
    min-width: 1.75rem;
    height: 1.75rem;
    border-radius: 0.35rem;
    color: #374151;
    font-weight: 700;
    font-size: 0.9rem;
}

:global(.dark) .tv-zoom-btn {
    color: #e0e6ed;
}

.tv-zoom-btn:hover {
    background: rgba(67, 97, 238, 0.12);
    color: #4361ee;
}

.tv-zoom-fit {
    padding: 0 0.45rem;
    font-size: 0.7rem;
    font-weight: 700;
}

.tv-zoom-label {
    width: 2.75rem;
    text-align: center;
    font-size: 0.72rem;
    font-weight: 700;
    color: #4b5563;
    font-variant-numeric: tabular-nums;
}

.tv-close {
    color: #9ca3af;
    padding: 0.25rem;
    border-radius: 0.4rem;
}

.tv-close:hover {
    color: #e7515a;
    background: rgba(231, 81, 90, 0.08);
}

.tree-view-viewport {
    flex: 1;
    min-height: 0;
    position: relative;
    overflow: auto;
    cursor: grab;
    touch-action: none;
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
    background-color: #fafafa;
    background-image: radial-gradient(circle at 1px 1px, rgba(148, 163, 184, 0.35) 1px, transparent 0);
    background-size: 20px 20px;
}

:global(.dark) .tree-view-viewport {
    background-color: #060818;
    background-image: radial-gradient(circle at 1px 1px, rgba(148, 163, 184, 0.18) 1px, transparent 0);
}

.tree-view-viewport:active {
    cursor: grabbing;
}

.tree-view-canvas {
    position: relative;
    margin: 0 auto;
}

.tree-edges {
    position: absolute;
    left: 0;
    top: 0;
    pointer-events: none;
    overflow: visible;
}

.tree-edge {
    stroke: #94a3b8;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.tree-edge.is-dimmed {
    opacity: 0.2;
}

.tn {
    position: absolute;
}

.tn.is-dimmed {
    opacity: 0.3;
}

.tn-card {
    position: relative;
    height: 100%;
    min-height: 100%;
    box-sizing: border-box;
    border-radius: 0.75rem;
    background: #fff;
    border: 1px solid #e5e7eb;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

.tn-card--shell {
    height: auto;
    min-height: 0;
    transition:
        transform 0.18s ease,
        box-shadow 0.18s ease,
        border-color 0.18s ease;
}

.tn-card--shell:hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 24px rgba(15, 23, 42, 0.1);
}

:global(.dark) .tn-card {
    background: #0e1726;
    border-color: #1b2e4b;
}

.tn-accent {
    position: absolute;
    inset: 0 auto 0 0;
    width: 4px;
    border-radius: 0.75rem 0 0 0.75rem;
    background: #9ca3af;
}

.tn--root .tn-accent {
    background: #4361ee;
}
.tn--room .tn-accent {
    background: #0ea5e9;
}
.tn--category .tn-accent {
    background: #f59e0b;
}
.tn--item .tn-accent {
    background: #8b5cf6;
}
.tn--candidate .tn-accent {
    background: #64748b;
}
.tn--candidate.is-approved .tn-accent {
    background: #10b981;
}

.tn--root .tn-card {
    border-color: #c7d2fe;
    background: linear-gradient(180deg, #eef2ff 0%, #ffffff 55%);
}

.tn--root .tn-card--shell:hover {
    border-color: #4361ee;
    box-shadow: 0 12px 28px rgba(67, 97, 238, 0.16);
}

:global(.dark) .tn--root .tn-card {
    background: linear-gradient(165deg, #1b2e4b 0%, #0e1726 70%);
    border-color: #4361ee;
}

.tn--room .tn-card {
    border-color: #bae6fd;
    background: linear-gradient(180deg, #f0f9ff 0%, #ffffff 50%);
}

.tn--room .tn-card--shell:hover {
    border-color: #0ea5e9;
    box-shadow: 0 12px 28px rgba(14, 165, 233, 0.14);
}

.tn--room.is-open .tn-card {
    border-color: #38bdf8;
    box-shadow: 0 0 0 1px rgba(14, 165, 233, 0.18), 0 6px 16px rgba(14, 165, 233, 0.1);
}

.tn--category .tn-card {
    border-color: #fde68a;
    background: linear-gradient(180deg, #fffbeb 0%, #ffffff 52%);
}

.tn--category .tn-card--shell:hover {
    border-color: #f59e0b;
    box-shadow: 0 12px 28px rgba(245, 158, 11, 0.14);
}

.tn--category.is-open .tn-card {
    border-color: #fbbf24;
    box-shadow: 0 0 0 1px rgba(245, 158, 11, 0.18), 0 6px 16px rgba(245, 158, 11, 0.1);
}

.tn--item .tn-card {
    border-color: #ddd6fe;
    background: linear-gradient(180deg, #f5f3ff 0%, #ffffff 52%);
}

.tn--item .tn-card--shell:hover {
    border-color: #8b5cf6;
    box-shadow: 0 12px 28px rgba(139, 92, 246, 0.14);
}
.tn--candidate .tn-card,
.tn-card--candidate {
    border-color: #cbd5e1;
}
.tn--candidate.is-approved .tn-card,
.tn--candidate.is-approved .tn-card--candidate {
    border-color: #6ee7b7;
    background: #fff;
}
.tn.is-match .tn-card {
    border-color: #4361ee;
    box-shadow: 0 0 0 2px rgba(67, 97, 238, 0.25);
}

.tn-body {
    padding: 0.75rem 0.85rem 0.7rem 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    box-sizing: border-box;
    flex: 1;
}

.tn-top {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    min-width: 0;
    flex-shrink: 0;
}

.tn-toggle {
    width: 1.85rem;
    height: 1.85rem;
    border-radius: 0.45rem;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 1.05rem;
    font-weight: 700;
    line-height: 1;
    color: #374151;
    background: #fff;
    border: 1px solid #e5e7eb;
    box-shadow: 0 1px 1px rgba(15, 23, 42, 0.04);
    transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

:global(.dark) .tn-toggle {
    color: #e0e6ed;
    background: #1b2e4b;
    border-color: #1b2e4b;
}

.tn-toggle:hover {
    background: rgba(67, 97, 238, 0.12);
    border-color: #4361ee;
    color: #4361ee;
}

.tn-toggle-spacer {
    width: 1.85rem;
    flex-shrink: 0;
}

.tn-thumbs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    flex-shrink: 0;
}

.tn-thumb {
    width: 2.1rem;
    height: 2.1rem;
    border-radius: 0.35rem;
    overflow: hidden;
    border: 1px solid #e5e7eb;
    background: #f3f4f6;
    padding: 0;
    flex-shrink: 0;
}

.tn-thumb-img {
    width: 100% !important;
    height: 100% !important;
    object-fit: cover;
    display: block;
}

.tn-thumb:hover {
    border-color: #4361ee;
    box-shadow: 0 0 0 2px rgba(67, 97, 238, 0.25);
}

.tn-card--candidate {
    display: flex;
    flex-direction: column;
    height: auto;
    min-height: 0;
    padding: 0;
    overflow: hidden;
}

.tn-cand-hero {
    position: relative;
    height: 7.5rem;
    background: #f3f4f6;
    flex-shrink: 0;
    overflow: hidden;
}

.tn-cand-hero-hit {
    position: absolute;
    inset: 0;
    z-index: 1;
    padding: 0;
    border: 0;
    background: transparent;
}

.tn-cand-hero-img {
    position: absolute !important;
    inset: 0;
    width: 100% !important;
    height: 100% !important;
    max-width: none;
    object-fit: contain;
    display: block;
    pointer-events: none;
}

.tn-cand-hero-img.is-zoomed {
    object-fit: cover;
}

.tn-cand-hero-empty {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #9ca3af;
}

.tn-pill {
    position: absolute;
    top: 0.45rem;
    font-size: 0.62rem;
    font-weight: 700;
    line-height: 1.2;
    padding: 0.15rem 0.45rem;
    border-radius: 999px;
    z-index: 2;
    max-width: calc(100% - 5.5rem);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.tn-pill--status {
    left: 0.45rem;
    color: #374151;
    background: rgba(255, 255, 255, 0.92);
    border: 1px solid #e5e7eb;
}

.tn-pill--approved {
    right: 0.45rem;
    max-width: none;
    color: #fff;
    background: #10b981;
}

.tn-cand-body {
    padding: 0.7rem 0.8rem 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    flex: 0 0 auto;
    min-height: 0;
}

.tn-approved-inline {
    font-size: 0.68rem;
    font-weight: 700;
    color: #047857;
    padding: 0.22rem 0.4rem;
}

.tn-card--candidate .tn-fields {
    gap: 0.28rem;
    padding: 0.45rem 0.55rem;
}

.tn-card--candidate .tn-field {
    font-size: 0.74rem;
    line-height: 1.35;
    grid-template-columns: minmax(3.75rem, 38%) 1fr;
}

.tn-card--candidate .tn-footer {
    margin-top: 0.15rem;
    padding-top: 0.35rem;
    flex-shrink: 0;
}

.tn-card--candidate .tn-footer-actions {
    width: 100%;
    justify-content: space-between;
}

.tn-text {
    min-width: 0;
    flex: 1;
    overflow: hidden;
}

.tn-kind {
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: #6b7280;
    line-height: 1.1;
    margin-bottom: 0.15rem;
}

.tn--root .tn-kind {
    color: #4361ee;
}
.tn--room .tn-kind {
    color: #0284c7;
}
.tn--category .tn-kind {
    color: #d97706;
}
.tn--item .tn-kind {
    color: #7c3aed;
}
.tn--candidate.is-approved .tn-kind {
    color: #059669;
}

.tn-approved-badge {
    font-size: 0.58rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #047857;
    background: #d1fae5;
    border: 1px solid #6ee7b7;
    border-radius: 999px;
    padding: 0.1rem 0.4rem;
    line-height: 1.2;
    flex-shrink: 0;
}

.tn-title {
    margin: 0;
    font-size: 0.92rem;
    font-weight: 700;
    color: #111827;
    line-height: 1.3;
    letter-spacing: -0.01em;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    text-align: left;
    width: 100%;
    word-break: break-word;
}

:global(.dark) .tn-title {
    color: #f1f5f9;
}

.tn--item .tn-title {
    font-size: 0.9rem;
}

.tn--candidate .tn-title {
    font-size: 0.86rem;
}

.tn-title-btn {
    display: block;
    width: 100%;
    margin: 0;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
    text-align: left;
    transition: color 0.15s ease;
}

.tn-title-btn:hover .tn-title {
    color: #4361ee;
}

.tn-fields {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    padding: 0.4rem 0.5rem;
    border-radius: 0.5rem;
    background: rgba(255, 255, 255, 0.75);
    border: 1px solid rgba(229, 231, 235, 0.95);
    flex-shrink: 0;
}

:global(.dark) .tn-fields {
    background: rgba(15, 23, 42, 0.45);
    border-color: #1b2e4b;
}

.tn-field {
    display: grid;
    grid-template-columns: minmax(4.5rem, 42%) 1fr;
    align-items: start;
    gap: 0.25rem 0.4rem;
    font-size: 0.72rem;
    line-height: 1.3;
}

.tn-field-label {
    color: #6b7280;
    font-weight: 600;
}

.tn-field-label::after {
    content: ':';
}

.tn-field-value {
    color: #111827;
    font-weight: 700;
    text-align: left;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
}

:global(.dark) .tn-field-value {
    color: #e0e6ed;
}

.tn-meta {
    display: none;
}

.tn-chip {
    display: none;
}

.tn-empty {
    font-size: 0.72rem;
    color: #9ca3af;
    font-style: italic;
    flex-shrink: 0;
}

.tn-footer {
    margin-top: auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    flex-wrap: nowrap;
    padding-top: 0.35rem;
    border-top: 1px solid rgba(229, 231, 235, 0.9);
    flex-shrink: 0;
}

.tn-expand-link {
    font-size: 0.72rem;
    font-weight: 700;
    color: #4361ee;
    white-space: nowrap;
    padding: 0.15rem 0;
}

.tn-expand-link:hover {
    text-decoration: underline;
}

.tn-expand-spacer {
    flex: 1;
    min-width: 0;
}

.tn-footer-actions {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    flex-shrink: 0;
    margin-left: auto;
}

.tn-approve {
    font-size: 0.68rem;
    font-weight: 700;
    color: #047857;
    background: #ecfdf5;
    border: 1px solid #6ee7b7;
    border-radius: 0.35rem;
    padding: 0.22rem 0.5rem;
    white-space: nowrap;
}

.tn-approve:hover:not(:disabled) {
    background: #d1fae5;
}

.tn-approve:disabled {
    opacity: 0.6;
    cursor: wait;
}

.tn-open {
    font-size: 0.72rem;
    font-weight: 700;
    color: #4361ee;
    padding: 0.28rem 0.55rem;
    border-radius: 0.4rem;
    white-space: nowrap;
    flex-shrink: 0;
    background: rgba(67, 97, 238, 0.06);
    border: 1px solid rgba(67, 97, 238, 0.18);
    transition: background 0.15s ease, border-color 0.15s ease;
}

.tn-open:hover {
    background: rgba(67, 97, 238, 0.12);
    border-color: rgba(67, 97, 238, 0.35);
}

.tree-view-empty {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #6b7280;
    font-size: 0.875rem;
    pointer-events: none;
}

.tree-view-hint {
    flex-shrink: 0;
    padding: 0.45rem 1rem;
    font-size: 0.7rem;
    color: #6b7280;
    border-top: 1px solid #e5e7eb;
    background: #fff;
}

:global(.dark) .tree-view-hint {
    background: #0e1726;
    border-top-color: #1b2e4b;
    color: #94a3b8;
}

@media (max-width: 640px) {
    .tree-view-overlay {
        padding: 0;
        padding-top: env(safe-area-inset-top, 0);
        padding-bottom: env(safe-area-inset-bottom, 0);
    }

    .tree-view-shell {
        border-radius: 0;
        box-shadow: none;
    }

    .tree-view-toolbar {
        flex-direction: column;
        align-items: stretch;
        gap: 0.5rem;
        padding: 0.55rem 0.75rem 0.65rem;
    }

    .tv-toolbar-left {
        max-width: none;
        padding-right: 2.5rem;
        position: relative;
    }

    .tv-heading {
        font-size: 1rem;
    }

    .tv-subheading {
        font-size: 0.68rem;
        max-width: 100%;
    }

    .tv-toolbar-center {
        flex: 0 0 auto;
        justify-content: flex-start;
        gap: 0.45rem;
    }

    .tv-stats {
        font-size: 0.68rem;
        padding: 0.3rem 0.55rem;
    }

    .tv-legend {
        display: none;
    }

    .tv-toolbar-actions {
        flex-wrap: nowrap;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        justify-content: flex-start;
        padding-bottom: 0.1rem;
        scrollbar-width: none;
        width: 100%;
    }

    .tv-toolbar-actions .tv-close {
        position: absolute;
        top: 0.55rem;
        right: 0.75rem;
    }

    .tv-toolbar-actions::-webkit-scrollbar {
        display: none;
    }

    .tv-search {
        flex: 1 1 auto;
        min-width: 7.5rem;
    }

    .tv-search-input {
        width: 100%;
        min-width: 0;
        height: 2.35rem;
        font-size: 16px; /* avoid iOS zoom on focus */
    }

    .tv-action-btn {
        flex-shrink: 0;
        white-space: nowrap;
        min-height: 2.35rem;
        padding-left: 0.7rem;
        padding-right: 0.7rem;
    }

    .tv-label-full {
        display: none;
    }

    .tv-label-short {
        display: inline;
    }

    .tv-hint-full {
        display: none;
    }

    .tv-hint-short {
        display: inline;
    }

    .tv-zoom {
        flex-shrink: 0;
    }

    .tv-zoom-btn {
        width: 2.15rem;
        height: 2.15rem;
        font-size: 1.05rem;
    }

    .tv-close {
        width: 2.35rem;
        height: 2.35rem;
        flex-shrink: 0;
    }

    .tree-view-hint {
        padding: 0.4rem 0.75rem;
        font-size: 0.65rem;
    }

    .tn-body {
        padding: 0.65rem 0.7rem 0.6rem 0.85rem;
        gap: 0.35rem;
    }

    .tn-title {
        font-size: 0.86rem;
    }

    .tn-field {
        font-size: 0.7rem;
    }

    .tn-toggle,
    .tn-toggle-spacer {
        width: 2rem;
        height: 2rem;
    }

    .tn-open,
    .tn-approve,
    .tn-expand-link {
        min-height: 2rem;
        padding: 0.35rem 0.55rem;
        font-size: 0.72rem;
    }

    .tn-cand-hero {
        height: 6.25rem;
    }

    .tn-footer {
        flex-direction: column;
        align-items: stretch;
        gap: 0.35rem;
    }

    .tn-footer-actions {
        margin-left: 0;
        justify-content: flex-end;
        flex-wrap: wrap;
    }

    .tn-card--shell:hover {
        transform: none;
    }
}
</style>

<style>
/* Unscoped: teleported preview lives on body */
.tn-image-preview {
    position: fixed;
    z-index: 80;
    width: 240px;
    height: 240px;
    border-radius: 0.75rem;
    overflow: hidden;
    background: #fff;
    border: 2px solid #4361ee;
    box-shadow: 0 20px 40px rgba(15, 23, 42, 0.25);
    pointer-events: none;
}

.tn-image-preview-img {
    width: 100% !important;
    height: 100% !important;
    object-fit: cover;
    display: block;
}

.tn-item-hover {
    position: fixed;
    z-index: 80;
    width: 300px;
    max-height: min(380px, calc(100vh - 32px));
    overflow: auto;
    border-radius: 0.75rem;
    background: #fff;
    border: 1px solid #e5e7eb;
    box-shadow: 0 20px 40px rgba(15, 23, 42, 0.2);
    padding: 0.85rem 1rem;
    pointer-events: none;
}

.tn-item-hover-kind {
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #7c3aed;
    margin-bottom: 0.2rem;
}

.tn-item-hover-title {
    font-size: 0.95rem;
    font-weight: 700;
    color: #1f2937;
    margin-bottom: 0.65rem;
    line-height: 1.3;
}

.tn-item-hover-grid {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
}

.tn-item-hover-row {
    display: flex;
    justify-content: space-between;
    gap: 0.75rem;
    font-size: 0.78rem;
    line-height: 1.35;
    border-bottom: 1px solid #f3f4f6;
    padding-bottom: 0.35rem;
}

.tn-item-hover-row:last-child {
    border-bottom: none;
    padding-bottom: 0;
}

.tn-item-hover-label {
    color: #6b7280;
    font-weight: 600;
    flex-shrink: 0;
}

.tn-item-hover-value {
    color: #111827;
    font-weight: 600;
    text-align: right;
    word-break: break-word;
}

@media (max-width: 640px) {
    .tn-image-preview {
        width: 180px;
        height: 180px;
    }

    .tn-item-hover {
        width: min(280px, calc(100vw - 24px));
    }
}
</style>
