<template>
    <div class="min-h-screen bg-[#f1f3f8] dark:bg-[#0e1726] flex flex-col font-nunito">
        
        <!-- TOP NAV BAR -->
        <header class="bg-[#1a2232] text-white px-6 py-4 flex items-center justify-between shadow-md z-10 shrink-0">
            <div class="flex items-center gap-4">
                <div class="w-10 h-10 rounded-full bg-primary flex items-center justify-center font-bold text-lg uppercase">
                    {{ workerInitials }}
                </div>
                <div>
                    <h1 class="text-xl font-bold leading-tight">Shipment {{ shipmentId }}</h1>
                    <p class="text-sm text-white/70">Worker: {{ workerName }}</p>
                </div>
            </div>

            <div class="flex items-center gap-6">
                <!-- Timer -->
                <div class="flex items-center gap-3 bg-black/30 px-4 py-2 rounded-md border" :class="isPaused ? 'border-warning/50' : 'border-success/50'">
                    <span class="font-mono text-xl font-bold" :class="isPaused ? 'text-warning' : 'text-success'">
                        {{ formattedTime }}
                    </span>
                    <button type="button" class="btn btn-sm" :class="isPaused ? 'btn-success' : 'btn-warning'" @click="toggleTimer">
                        {{ isPaused ? '▶ Start' : '⏸ Pause' }}
                    </button>
                </div>

                <!-- Leave Page -->
                <button type="button" class="btn btn-danger btn-sm px-4" @click="openLeavePrompt">
                    Leave Page
                </button>
            </div>
        </header>

        <!-- MAIN WORKSPACE -->
        <main class="flex-1 relative p-6 overflow-hidden flex flex-col">
            
            <!-- Paused Overlay -->
            <div v-if="isPaused" class="absolute inset-0 z-20 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center">
                <icon-clock class="w-16 h-16 text-warning mb-4 animate-pulse" />
                <h2 class="text-3xl font-bold text-white mb-2">Work Paused</h2>
                <p class="text-white/70 mb-6 text-lg">Timer is stopped. All actions are currently blocked.</p>
                <button type="button" class="btn btn-success btn-lg px-8 text-lg" @click="toggleTimer">
                    ▶ Resume Work
                </button>
            </div>

            <div class="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 h-full min-h-0">
                
                <!-- LEFT PANEL: BOX MANAGEMENT -->
                <div class="lg:col-span-4 flex flex-col gap-6 h-full min-h-0">
                    <div class="panel border-[#e0e6ed] dark:border-[#1b2e4b] p-0 flex-1 flex flex-col overflow-hidden">
                        <div class="p-5 border-b border-[#e0e6ed] dark:border-[#1b2e4b] bg-white dark:bg-[#0e1726]">
                            <h3 class="text-lg font-bold">Box Configuration</h3>
                        </div>
                        <div class="p-5 flex-1 overflow-y-auto bg-[#f9fafb] dark:bg-[#1a2232]">
                            
                            <div v-if="!currentBox" class="flex flex-col h-full">
                                <!-- Top actions -->
                                <div class="shrink-0 flex flex-col items-center justify-center pb-6 border-b border-[#e0e6ed] dark:border-[#1b2e4b]">
                                    <div class="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                                        <icon-box class="w-8 h-8 text-primary" />
                                    </div>
                                    <h4 class="font-bold text-lg mb-4">Box Management</h4>
                                    <button type="button" class="btn btn-primary w-full max-w-[250px]" @click="openNewBox">
                                        + Open New Box
                                    </button>
                                </div>
                                
                                <!-- Box List -->
                                <div class="flex-1 overflow-y-auto pt-6">
                                    <h5 class="font-bold text-sm uppercase text-white-dark mb-3 tracking-wide">Your Open Boxes</h5>
                                    <div v-if="openBoxes.length === 0" class="text-sm text-white-dark mb-6 italic">No open boxes.</div>
                                    <div class="space-y-3 mb-8">
                                        <div v-for="box in openBoxes" :key="box.id" class="bg-white dark:bg-[#0e1726] border border-primary/40 shadow-sm p-4 rounded-md cursor-pointer hover:border-primary transition-colors flex items-center justify-between" @click="resumeBox(box)">
                                            <div>
                                                <h6 class="font-bold text-base text-primary">{{ box.name }}</h6>
                                                <p class="text-xs text-white-dark mt-0.5">{{ box.items.length }} unique items • Total Qty: {{ getBoxTotal(box) }}</p>
                                            </div>
                                            <span class="badge bg-primary/10 text-primary">Resume ▶</span>
                                        </div>
                                    </div>

                                    <h5 class="font-bold text-sm uppercase text-white-dark mb-3 tracking-wide">Your Closed Boxes</h5>
                                    <div v-if="closedBoxes.length === 0" class="text-sm text-white-dark italic">No closed boxes yet.</div>
                                    <div class="space-y-3">
                                        <div v-for="box in closedBoxes" :key="box.id" class="bg-white dark:bg-[#0e1726] border border-[#e0e6ed] dark:border-[#1b2e4b] shadow-sm p-4 rounded-md cursor-pointer hover:bg-[#f1f3f8] dark:hover:bg-[#1a2232] transition-colors flex items-center justify-between" @click="viewClosedBox(box)">
                                            <div>
                                                <h6 class="font-bold text-base text-dark dark:text-white-light">{{ box.name }}</h6>
                                                <p class="text-xs text-white-dark mt-0.5">{{ box.items.length }} unique items • Total Qty: {{ getBoxTotal(box) }}</p>
                                            </div>
                                            <span class="badge bg-dark/10 text-dark dark:bg-white/10 dark:text-white">Closed</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div v-else class="flex flex-col h-full">
                                <div class="bg-primary/10 border border-primary/20 rounded-md p-4 mb-6">
                                    <div class="flex justify-between items-start mb-2">
                                        <div>
                                            <span class="badge bg-primary text-white mb-1">Active</span>
                                            <h4 class="text-xl font-bold text-primary">{{ currentBox.name }}</h4>
                                        </div>
                                        <button type="button" class="text-danger hover:underline text-sm font-semibold" @click="closeBox">Close Box</button>
                                    </div>
                                    <div class="grid grid-cols-2 gap-4 mt-4">
                                        <div class="bg-white dark:bg-[#0e1726] p-3 rounded shadow-sm border border-[#e0e6ed] dark:border-[#1b2e4b]">
                                            <p class="text-xs text-white-dark uppercase font-bold mb-1">Unique Items</p>
                                            <p class="text-lg font-bold">{{ currentBox.items.length }}</p>
                                        </div>
                                        <div class="bg-white dark:bg-[#0e1726] p-3 rounded shadow-sm border border-[#e0e6ed] dark:border-[#1b2e4b]">
                                            <p class="text-xs text-white-dark uppercase font-bold mb-1">Total Qty</p>
                                            <p class="text-lg font-bold">{{ totalBoxQty }}</p>
                                        </div>
                                    </div>
                                </div>

                                <div class="flex-1 min-h-0 border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white dark:bg-[#0e1726] rounded-md overflow-hidden flex flex-col">
                                    <div class="p-3 bg-[#f1f3f8] dark:bg-[#1a2232] border-b border-[#e0e6ed] dark:border-[#1b2e4b] font-semibold text-sm">
                                        Box Contents
                                    </div>
                                    <div class="flex-1 overflow-y-auto p-0">
                                        <div v-if="currentBox.items.length === 0" class="p-6 text-center text-white-dark text-sm">
                                            Box is empty. Scan products to add them.
                                        </div>
                                        <div v-else class="divide-y divide-[#e0e6ed] dark:divide-[#1b2e4b]">
                                            <div v-for="(item, idx) in currentBox.items" :key="idx" class="p-4 flex items-center justify-between hover:bg-[#f9fafb] dark:hover:bg-[#1a2232] transition-colors">
                                                <div class="min-w-0 pr-4">
                                                    <p class="font-bold text-sm truncate">{{ item.description }}</p>
                                                    <p class="text-xs text-white-dark mt-0.5">{{ item.sku }}</p>
                                                </div>
                                                <div class="flex items-center gap-3 shrink-0">
                                                    <div class="flex items-center bg-[#f1f3f8] dark:bg-[#1a2232] border border-[#e0e6ed] dark:border-[#1b2e4b] rounded-md overflow-hidden">
                                                        <button type="button" class="w-8 h-8 flex items-center justify-center hover:bg-[#e0e6ed] dark:hover:bg-[#0e1726] transition-colors" @click="updateQty(item, -1)">-</button>
                                                        <input type="number" class="w-12 h-8 text-center bg-transparent border-none focus:ring-0 text-sm font-bold p-0" v-model.number="item.qty" min="1" />
                                                        <button type="button" class="w-8 h-8 flex items-center justify-center hover:bg-[#e0e6ed] dark:hover:bg-[#0e1726] transition-colors" @click="updateQty(item, 1)">+</button>
                                                    </div>
                                                    <button type="button" class="text-white-dark hover:text-danger p-1" @click="removeItem(idx)"><icon-x class="w-4 h-4" /></button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                        </div>
                    </div>
                </div>

                <!-- RIGHT PANEL: SCANNING & PRODUCTS -->
                <div class="lg:col-span-8 flex flex-col gap-6 h-full min-h-0">
                    <div class="panel border-[#e0e6ed] dark:border-[#1b2e4b] p-0 flex-1 flex flex-col overflow-hidden relative">
                        
                        <!-- Dimmer if no box -->
                        <div v-if="!currentBox" class="absolute inset-0 z-10 bg-white/50 dark:bg-black/50 backdrop-blur-[2px] flex items-center justify-center">
                            <span class="bg-white dark:bg-[#0e1726] px-6 py-3 rounded-full shadow-lg font-bold border border-[#e0e6ed] dark:border-[#1b2e4b]">
                                Open a box to start scanning
                            </span>
                        </div>

                        <!-- Scan Header -->
                        <div class="p-6 border-b border-[#e0e6ed] dark:border-[#1b2e4b] bg-white dark:bg-[#0e1726]">
                            <h3 class="text-lg font-bold mb-4">Scan Product</h3>
                            <div class="relative">
                                <input 
                                    type="text" 
                                    class="form-input text-lg py-3 pl-12 shadow-sm focus:border-primary" 
                                    placeholder="Scan SKU, UPC, FNSKU, or ASIN..." 
                                    v-model="scanInput"
                                    @keyup.enter="handleScan"
                                    :disabled="!currentBox"
                                    autofocus
                                    ref="scanInputRef"
                                />
                                <icon-search class="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-white-dark" />
                            </div>
                            <p v-if="scanMessage" class="mt-3 text-sm font-semibold" :class="scanError ? 'text-danger' : 'text-success'">
                                {{ scanMessage }}
                            </p>
                        </div>

                        <!-- Expected Shipment Products (Reference) -->
                        <div class="p-0 flex-1 overflow-y-auto bg-[#f9fafb] dark:bg-[#1a2232]">
                            <div class="p-4 bg-[#f1f3f8] dark:bg-[#1a2232] border-b border-[#e0e6ed] dark:border-[#1b2e4b] flex justify-between items-center sticky top-0 z-0">
                                <span class="font-bold text-sm uppercase text-white-dark">Expected Products in Shipment</span>
                                <span class="badge bg-dark/10 text-dark dark:text-white">{{ expectedProducts.length }}</span>
                            </div>
                            <div class="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div v-for="prod in expectedProducts" :key="prod.sku" class="bg-white dark:bg-[#0e1726] border border-[#e0e6ed] dark:border-[#1b2e4b] p-4 rounded-md shadow-sm hover:border-primary/50 transition-colors cursor-pointer" @click="simulateScan(prod.sku)">
                                    <h5 class="font-bold text-base mb-1 truncate">{{ prod.description }}</h5>
                                    <div class="flex flex-wrap gap-2 mb-3">
                                        <span class="badge badge-outline-primary text-xs">SKU: {{ prod.sku }}</span>
                                        <span class="badge badge-outline-secondary text-xs">FNSKU: {{ prod.fnsku }}</span>
                                    </div>
                                    <div class="flex items-center justify-between text-sm">
                                        <span class="text-white-dark">Expected: <strong class="text-dark dark:text-white-light">{{ prod.expectedQty }}</strong></span>
                                        <span class="text-white-dark">Processed: <strong class="text-success">{{ prod.processedQty }}</strong></span>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>

            </div>
        </main>

        <!-- ═══ CONFIRMATION POPUP ═══ -->
        <div v-if="confirmPopup.open" class="fixed inset-0 z-[60] flex items-center justify-center">
            <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="closeConfirm"></div>
            <div class="relative bg-white dark:bg-[#0e1726] rounded-none shadow-2xl w-full max-w-sm mx-4 p-6 z-10 border border-[#e0e6ed] dark:border-[#1b2e4b]">
                <h4 class="text-lg font-bold dark:text-white-light mb-2">{{ confirmPopup.title }}</h4>
                <p class="text-white-dark text-sm mb-6">{{ confirmPopup.message }}</p>
                <div class="flex justify-end gap-3 mt-4">
                    <button type="button" class="btn btn-outline-secondary w-full rounded-none" @click="closeConfirm">Cancel</button>
                    <button type="button" class="btn w-full rounded-none" :class="confirmPopup.confirmClass" @click="executeConfirm">{{ confirmPopup.confirmText }}</button>
                </div>
            </div>
        </div>

        <!-- ═══ PASSCODE POPUP ═══ -->
        <div v-if="leavePopupOpen" class="fixed inset-0 z-[60] flex items-center justify-center">
            <div class="absolute inset-0 bg-black/60 backdrop-blur-sm" @click="closeLeavePrompt"></div>
            <div class="relative bg-white dark:bg-[#0e1726] rounded-none shadow-2xl w-full max-w-sm mx-4 p-8 z-10 border border-[#e0e6ed] dark:border-[#1b2e4b]">
                <div class="text-center mb-6">
                    <div class="w-16 h-16 rounded-full bg-danger/10 text-danger flex items-center justify-center mx-auto mb-4">
                        <icon-lock class="w-8 h-8" />
                    </div>
                    <h4 class="text-xl font-bold dark:text-white-light">Security Passcode</h4>
                    <p class="text-white-dark text-sm mt-2">Enter manager passcode to exit workstation.</p>
                </div>
                <div class="space-y-4">
                    <div>
                        <input type="password" class="form-input text-center text-xl tracking-[0.5em] py-3 font-bold" v-model="passcode" placeholder="••••" @keyup.enter="submitLeave" />
                        <p class="text-xs text-center mt-2 text-white-dark">Hint: Use '1234'</p>
                    </div>
                </div>
                <p v-if="passcodeError" class="text-danger text-sm text-center mt-4 font-semibold">{{ passcodeError }}</p>
                <div class="flex justify-center gap-3 mt-8">
                    <button type="button" class="btn btn-outline-secondary w-full" @click="closeLeavePrompt">Cancel</button>
                    <button type="button" class="btn btn-danger w-full" @click="submitLeave">Verify & Exit</button>
                </div>
            </div>
        </div>

    </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, onUnmounted, reactive } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useMeta } from '@/composables/use-meta';
import IconX from '@/components/icon/icon-x.vue';
import IconSearch from '@/components/icon/icon-search.vue';
import IconBox from '@/components/icon/icon-box.vue';
import IconClock from '@/components/icon/icon-clock.vue';
import IconLock from '@/components/icon/icon-lock.vue';

useMeta({ title: 'Workstation | Boxing' });

const route = useRoute();
const router = useRouter();

// URL Params
const shipmentId = ref(route.query.shipmentId || 'TE100733');
const workerName = ref(route.query.worker || 'Unknown Worker');
const workerInitials = computed(() => workerName.value.toString().split(' ').map((w: string) => w[0]).join('').slice(0,2));

// ================= TIMER LOGIC =================
const isPaused = ref(false);
const secondsElapsed = ref(0);
let timerInterval: any = null;

const formattedTime = computed(() => {
    const h = Math.floor(secondsElapsed.value / 3600).toString().padStart(2, '0');
    const m = Math.floor((secondsElapsed.value % 3600) / 60).toString().padStart(2, '0');
    const s = (secondsElapsed.value % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
});

const startTimer = () => {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        secondsElapsed.value++;
    }, 1000);
    isPaused.value = false;
};

const stopTimer = () => {
    if (timerInterval) clearInterval(timerInterval);
    isPaused.value = true;
};

const toggleTimer = () => {
    if (isPaused.value) startTimer();
    else stopTimer();
};

onMounted(() => {
    startTimer();
});

onUnmounted(() => {
    if (timerInterval) clearInterval(timerInterval);
});

// ================= LEAVE PAGE LOGIC =================
const leavePopupOpen = ref(false);
const passcode = ref('');
const passcodeError = ref('');

const openLeavePrompt = () => {
    stopTimer();
    passcode.value = '';
    passcodeError.value = '';
    leavePopupOpen.value = true;
};

const closeLeavePrompt = () => {
    leavePopupOpen.value = false;
    startTimer();
};

const submitLeave = () => {
    if (passcode.value === '1234') {
        router.push({ name: 'warehousing-receiving-shipments-details', params: { id: route.params.id || '1' } });
    } else {
        passcodeError.value = 'Invalid passcode. Please try again.';
    }
};

// ================= BOX LOGIC =================
interface BoxItem {
    sku: string; description: string; qty: number; fnsku: string;
}
interface Box {
    id: string; name: string; items: BoxItem[]; status: 'Open' | 'Closed';
}

const shipmentDataMap: Record<string, { allBoxes: Box[], expectedProducts: any[] }> = {
    '1': {
        allBoxes: [
            { id: 'B-999', name: 'Box #999', status: 'Open', items: [{ sku: 'SKU-TL-001', fnsku: 'X002CBA321', description: 'Ceramic Floor Tiles (Box of 10)', qty: 5 }] },
            { id: 'B-998', name: 'Box #998', status: 'Closed', items: [{ sku: 'SKU-TL-002', fnsku: 'X002DEF654', description: 'Porcelain Wall Tiles (Box of 20)', qty: 12 }] }
        ],
        expectedProducts: [
            { sku: 'SKU-TL-001', asin: 'B09X8R7T6', fnsku: 'X002CBA321', description: 'Ceramic Floor Tiles (Box of 10)', expectedQty: 50, processedQty: 5 },
            { sku: 'SKU-TL-002', asin: 'B07Y8K9L2', fnsku: 'X002DEF654', description: 'Porcelain Wall Tiles (Box of 20)', expectedQty: 100, processedQty: 12 },
        ]
    },
    '2': {
        allBoxes: [],
        expectedProducts: [
            { sku: 'SKU-LM-001', asin: 'B09X8R7T7', fnsku: 'X002CBA322', description: 'Pendant Lamp Brass', expectedQty: 25, processedQty: 0 },
            { sku: 'SKU-LM-002', asin: 'B07Y8K9L3', fnsku: 'X002DEF655', description: 'LED Chandelier', expectedQty: 20, processedQty: 0 },
        ]
    },
    '3': {
        allBoxes: [
            { id: 'B-888', name: 'Box #888', status: 'Closed', items: [{ sku: 'SKU-SF-001', fnsku: 'X002CBA323', description: 'Velvet Sofa Cushion', qty: 20 }] }
        ],
        expectedProducts: [
            { sku: 'SKU-SF-001', asin: 'B09X8R7T8', fnsku: 'X002CBA323', description: 'Velvet Sofa Cushion', expectedQty: 200, processedQty: 20 },
            { sku: 'SKU-TB-001', asin: 'B07Y8K9L4', fnsku: 'X002DEF656', description: 'Oak Dining Table', expectedQty: 10, processedQty: 0 },
            { sku: 'SKU-CH-001', asin: 'B07Y8K9L5', fnsku: 'X002DEF657', description: 'Ergonomic Office Chair', expectedQty: 90, processedQty: 0 },
        ]
    },
    '4': {
        allBoxes: [],
        expectedProducts: [
            { sku: 'SKU-DC-001', asin: 'B09X8R7T9', fnsku: 'X002CBA324', description: 'Geometric Wall Mirror', expectedQty: 40, processedQty: 0 },
            { sku: 'SKU-DC-002', asin: 'B07Y8K9L6', fnsku: 'X002DEF658', description: 'Abstract Canvas Print', expectedQty: 180, processedQty: 0 },
        ]
    },
    '5': {
        allBoxes: [],
        expectedProducts: [
            { sku: 'SKU-RG-001', asin: 'B09X8R7TA', fnsku: 'X002CBA325', description: 'Woven Area Rug (5x7)', expectedQty: 60, processedQty: 0 },
            { sku: 'SKU-RG-002', asin: 'B07Y8K9L7', fnsku: 'X002DEF659', description: 'Persian Style Runner', expectedQty: 28, processedQty: 0 },
        ]
    },
    '6': {
        allBoxes: [],
        expectedProducts: [
            { sku: 'SKU-MB-001', asin: 'B09X8R7TB', fnsku: 'X002CBA326', description: 'Carrara Marble Slab', expectedQty: 12, processedQty: 0 },
            { sku: 'SKU-MB-002', asin: 'B07Y8K9L8', fnsku: 'X002DEF65A', description: 'Granite Countertop (Black)', expectedQty: 400, processedQty: 0 },
        ]
    },
    '7': {
        allBoxes: [],
        expectedProducts: [
            { sku: 'SKU-FL-001', asin: 'B09X8R7TC', fnsku: 'X002CBA327', description: 'Engineered Hardwood (Pack)', expectedQty: 150, processedQty: 0 },
            { sku: 'SKU-FL-002', asin: 'B07Y8K9L9', fnsku: 'X002DEF65B', description: 'Vinyl Plank Flooring', expectedQty: 25, processedQty: 0 },
        ]
    }
};

const paramId = (route.params.id as string) || '1';
const initialData = shipmentDataMap[paramId] || shipmentDataMap['1'];

// Global Box State for the Worker
const allBoxes = ref<Box[]>(JSON.parse(JSON.stringify(initialData.allBoxes)));

const openBoxes = computed(() => allBoxes.value.filter(b => b.status === 'Open'));
const closedBoxes = computed(() => allBoxes.value.filter(b => b.status === 'Closed'));

const currentBox = ref<Box | null>(null);
const totalBoxQty = computed(() => currentBox.value?.items.reduce((s, i) => s + i.qty, 0) || 0);
const getBoxTotal = (box: Box) => box.items.reduce((s, i) => s + i.qty, 0);

const openNewBox = () => {
    const newBox: Box = { id: `B-${Date.now()}`, name: `Box #${Math.floor(Math.random() * 1000)}`, status: 'Open', items: [] };
    allBoxes.value.unshift(newBox);
    currentBox.value = newBox;
    scanMessage.value = 'New box opened. Start scanning!';
    scanError.value = false;
    setTimeout(() => scanInputRef.value?.focus(), 100);
};

const resumeBox = (box: Box) => {
    currentBox.value = box;
    scanMessage.value = 'Box resumed. Start scanning!';
    scanError.value = false;
    setTimeout(() => scanInputRef.value?.focus(), 100);
};

// ================= POPUP / CONFIRM LOGIC =================
const confirmPopup = reactive({
    open: false, title: '', message: '', confirmText: '', confirmClass: '', action: () => {}
});

const openConfirm = (title: string, message: string, confirmText: string, confirmClass: string, action: () => void) => {
    confirmPopup.title = title; confirmPopup.message = message; confirmPopup.confirmText = confirmText;
    confirmPopup.confirmClass = confirmClass; confirmPopup.action = action; confirmPopup.open = true;
};
const closeConfirm = () => { confirmPopup.open = false; };
const executeConfirm = () => { confirmPopup.action(); closeConfirm(); };

const viewClosedBox = (box: Box) => {
    openConfirm(
        'Reopen Box',
        `Do you want to reopen ${box.name} and resume scanning?`,
        'Reopen Box',
        'btn-primary',
        () => {
            box.status = 'Open';
            currentBox.value = box;
            scanMessage.value = 'Box reopened successfully.';
            scanError.value = false;
            setTimeout(() => scanInputRef.value?.focus(), 100);
        }
    );
};

const closeBox = () => {
    openConfirm(
        'Close Box',
        'Are you sure you want to close this box and save its contents? You can reopen it later if needed.',
        'Close Box',
        'btn-success',
        () => {
            if (currentBox.value) currentBox.value.status = 'Closed';
            currentBox.value = null;
            scanMessage.value = 'Box closed successfully.';
            scanError.value = false;
        }
    );
};

const updateQty = (item: BoxItem, change: number) => {
    if (item.qty + change > 0) item.qty += change;
};

const removeItem = (idx: number) => {
    openConfirm(
        'Remove Item',
        'Are you sure you want to remove this product from the current box?',
        'Remove Item',
        'btn-danger',
        () => {
            currentBox.value?.items.splice(idx, 1);
        }
    );
};

// ================= SCANNING LOGIC =================
const scanInput = ref('');
const scanInputRef = ref<HTMLInputElement | null>(null);
const scanMessage = ref('');
const scanError = ref(false);

const expectedProducts = ref(JSON.parse(JSON.stringify(initialData.expectedProducts)));

const handleScan = () => {
    if (!currentBox.value || isPaused.value) return;
    
    const query = scanInput.value.trim().toUpperCase();
    if (!query) return;

    // Search in expected products
    const prod = expectedProducts.value.find((p: any) => 
        p.sku.toUpperCase() === query || 
        p.asin.toUpperCase() === query || 
        p.fnsku.toUpperCase() === query
    );

    if (prod) {
        // Add to box
        const existing = currentBox.value.items.find(i => i.sku === prod.sku);
        if (existing) {
            existing.qty += 1;
        } else {
            currentBox.value.items.unshift({
                sku: prod.sku,
                fnsku: prod.fnsku,
                description: prod.description,
                qty: 1
            });
        }
        prod.processedQty += 1;
        scanMessage.value = `Added 1x ${prod.description} to Box`;
        scanError.value = false;
    } else {
        scanMessage.value = `Barcode "${query}" not found in shipment!`;
        scanError.value = true;
    }

    scanInput.value = '';
    scanInputRef.value?.focus();
};

const simulateScan = (barcode: string) => {
    scanInput.value = barcode;
    handleScan();
};
</script>

<style scoped>
/* Optional: Hide scrollbars for cleaner workstation look */
::-webkit-scrollbar {
    width: 6px;
    height: 6px;
}
::-webkit-scrollbar-thumb {
    background-color: rgba(0,0,0,0.2);
    border-radius: 10px;
}
.dark ::-webkit-scrollbar-thumb {
    background-color: rgba(255,255,255,0.2);
}
</style>
