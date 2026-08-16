<template>
    <div class="flex flex-col gap-5">

        <!-- ═══ HEADER CARD (Primary / Blue) ═══ -->
        <div class="rounded-none overflow-hidden border border-[#e0e6ed] dark:border-[#1b2e4b] shadow-sm">
            <!-- Action Bar -->
            <div class="bg-[#f1f3f8] dark:bg-[#1a2232] border-b border-[#e0e6ed] dark:border-[#1b2e4b] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" class="btn btn-outline-secondary btn-sm gap-1.5 rounded-none">
                        <icon-edit class="w-3.5 h-3.5" /> Edit
                    </button>
                    <button type="button" class="btn btn-outline-success btn-sm gap-1.5 rounded-none">
                        <icon-circle-check class="w-3.5 h-3.5" /> Change Status to Delivered
                    </button>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" class="btn btn-outline-secondary btn-sm gap-1.5 rounded-none">
                        <icon-printer class="w-3.5 h-3.5" /> Print Labels
                    </button>
                    <button type="button" class="btn btn-primary btn-sm gap-1.5 font-semibold rounded-none" @click="openSelectWorkerPopup">
                        <icon-plus class="w-3.5 h-3.5" /> Add Box
                    </button>
                </div>
            </div>

            <!-- Shipment Info -->
            <div class="bg-primary/5 dark:bg-[#0e1726] border-l-4 border-l-primary px-5 pt-4 pb-3">
                <div class="flex flex-wrap items-start justify-between gap-4">
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center gap-3 flex-wrap">
                            <h4 class="text-xl font-semibold text-dark dark:text-white-light">Shipment {{ shipmentId }}</h4>
                            <span class="badge bg-primary/15 text-primary border border-primary/30 text-xs px-2.5 py-1 rounded-full">● {{ status }}</span>
                        </div>
                        <!-- Stats Pills -->
                        <div class="flex flex-wrap items-center gap-3 mt-2">
                            <span class="flex items-center gap-1.5 text-sm text-white-dark">
                                <span class="w-4 h-4 rounded bg-dark/10 dark:bg-white/10 text-dark dark:text-white flex items-center justify-center text-[10px] font-bold">T</span>
                                Total: <strong class="text-dark dark:text-white-light">{{ totalQty }}</strong>
                            </span>
                            <span class="text-white-dark/30">|</span>
                            <span class="flex items-center gap-1.5 text-sm text-white-dark">
                                <span class="w-4 h-4 rounded bg-primary/15 text-primary flex items-center justify-center text-[10px] font-bold">P</span>
                                Processed: <strong class="text-dark dark:text-white-light">{{ processedQty }}</strong>
                            </span>
                            <span class="text-white-dark/30">|</span>
                            <span class="flex items-center gap-1.5 text-sm text-white-dark">
                                <span class="w-4 h-4 rounded bg-warning/15 text-warning flex items-center justify-center text-[10px] font-bold">I</span>
                                Issue: <strong class="text-dark dark:text-white-light">{{ issueQty }}</strong>
                            </span>
                        </div>
                    </div>
                    <!-- Progress -->
                    <div class="text-right min-w-[140px]">
                        <p class="text-xs text-white-dark mb-1.5">Progress: {{ processedQty }} / {{ totalQty }}</p>
                        <div class="w-full bg-[#e0e6ed] dark:bg-[#1b2e4b] rounded-none h-2">
                            <div class="bg-primary h-2 rounded-none transition-all duration-500" :style="{ width: progressPct + '%' }"></div>
                        </div>
                        <p class="text-xs text-primary font-semibold mt-1">{{ progressPct }}%</p>
                    </div>
                </div>

                <!-- Workers Row -->
                <div class="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-[#e0e6ed] dark:border-[#1b2e4b]">
                    <span class="text-sm text-white-dark font-medium shrink-0">Workers:</span>
                    <div class="flex flex-wrap items-center gap-2 flex-1">
                        <span
                            v-for="(worker, idx) in workers" :key="idx"
                            class="flex items-center gap-1.5 bg-primary/10 text-primary border border-primary/20 rounded-full px-2.5 py-0.5 text-sm font-medium"
                        >
                            <span class="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center text-[10px] font-bold uppercase">
                                {{ worker.split(' ').map((w: string) => w[0]).join('').slice(0,2) }}
                            </span>
                            {{ worker }}
                            <button type="button" class="hover:text-danger ml-0.5" @click="removeWorker(idx)">
                                <icon-x class="w-3.5 h-3.5" />
                            </button>
                        </span>
                        <span v-if="workers.length === 0" class="text-white-dark text-sm italic">No workers assigned.</span>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                        <input type="text" class="form-input !mb-0 !py-1 !h-8 w-36 text-sm rounded-none" placeholder="Name..." v-model="newWorker" @keyup.enter="addWorker" />
                        <button type="button" class="btn btn-sm gap-1 bg-white dark:bg-[#1b2e4b] text-dark dark:text-white border border-[#e0e6ed] dark:border-[#1b2e4b] shadow-sm hover:bg-[#f1f3f8] dark:hover:bg-[#1a2232] rounded-none" @click="addWorker">
                            <icon-plus class="w-3.5 h-3.5" /> Add Worker
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- ═══ LINE ITEMS CARD (Success / Green Outline) ═══ -->
        <div class="rounded-none overflow-hidden border border-[#e0e6ed] dark:border-[#1b2e4b] shadow-sm">

            <!-- Outline Header -->
            <div class="bg-[#f1f3f8] dark:bg-[#1a2232] border-t-4 border-t-success border-b border-[#e0e6ed] dark:border-[#1b2e4b] px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                    <span class="text-success font-semibold text-sm uppercase tracking-wide">Line Items</span>
                    <span class="bg-success/10 text-success border border-success/20 text-xs px-2 py-0.5 rounded font-semibold">{{ lineItems.length }} items</span>
                </div>
            </div>

            <!-- Line Item Cards -->
            <div class="bg-white dark:bg-[#0e1726] divide-y divide-[#e0e6ed] dark:divide-[#1b2e4b]">
                <div v-for="(item, idx) in lineItems" :key="item.id" class="px-5 py-4 grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-6">

                    <!-- Product Info -->
                    <div class="min-w-0">
                        <div class="flex items-center gap-2 flex-wrap">
                            <span class="font-semibold text-sm dark:text-white-light truncate">{{ item.description }}</span>
                            <span class="badge bg-success/10 text-success border border-success/20 text-xs px-2 py-0.5 rounded-none">Standard</span>
                        </div>
                        <p class="text-xs text-white-dark mt-0.5 truncate">
                            SKU: {{ item.sku }} &nbsp; FNSKU: {{ item.fnsku }} &nbsp; ASIN: {{ item.asin }}
                        </p>
                    </div>

                    <!-- Qty Boxes (Centered) -->
                    <div class="flex items-center justify-center gap-2">
                        <div class="text-center">
                            <p class="text-[10px] text-white-dark uppercase font-semibold mb-1">Exp</p>
                            <span class="inline-flex items-center justify-center w-12 h-8 border border-[#e0e6ed] dark:border-[#1b2e4b] bg-[#f9fafb] dark:bg-[#1a2232] text-sm font-bold dark:text-white-light">{{ item.expectedQty }}</span>
                        </div>
                        <div class="text-center">
                            <p class="text-[10px] text-success uppercase font-semibold mb-1">Proc</p>
                            <span class="inline-flex items-center justify-center w-12 h-8 border border-success/30 bg-success/5 text-sm font-bold text-success">{{ item.processedQty }}</span>
                        </div>
                        <div class="text-center">
                            <p class="text-[10px] text-danger uppercase font-semibold mb-1">Issue</p>
                            <span class="inline-flex items-center justify-center w-12 h-8 border border-danger/30 bg-danger/5 text-sm font-bold text-danger">{{ item.issueQty }}</span>
                        </div>
                    </div>

                    <!-- Action Buttons -->
                    <div class="flex flex-wrap items-center justify-end gap-2">
                        <button type="button" class="btn btn-sm btn-outline-secondary gap-1 rounded-none">
                            <icon-printer class="w-3.5 h-3.5" /> Print
                        </button>
                        <button type="button" class="btn btn-sm btn-outline-warning gap-1 rounded-none">
                            ⚠ Issue
                        </button>
                        <button type="button" class="btn btn-sm btn-outline-success gap-1 rounded-none" @click="openMovePopup(item)">
                            Move to Storage
                        </button>
                        <button type="button" class="btn btn-sm btn-outline-success gap-1 rounded-none">
                            Add Box
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- ═══ WAREHOUSE STORAGE CARD (Secondary / Purple Outline) ═══ -->
        <div v-if="storageItems.length > 0" class="rounded-none overflow-hidden border border-[#e0e6ed] dark:border-[#1b2e4b] shadow-sm">
            
            <!-- Outline Header -->
            <div class="bg-[#f1f3f8] dark:bg-[#1a2232] border-t-4 border-t-secondary border-b border-[#e0e6ed] dark:border-[#1b2e4b] px-5 py-2.5 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                    <span class="text-secondary font-semibold text-sm uppercase tracking-wide">Warehouse Storage</span>
                    <span class="bg-secondary/10 text-secondary border border-secondary/20 text-xs px-2 py-0.5 rounded font-semibold">{{ storageItems.length }} items</span>
                </div>
            </div>

            <div class="bg-white dark:bg-[#0e1726] divide-y divide-[#e0e6ed] dark:divide-[#1b2e4b]">
                <div v-for="si in storageItems" :key="si.id" class="px-5 py-4 grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-6">
                    
                    <!-- Product Info -->
                    <div class="min-w-0">
                        <p class="font-semibold text-sm dark:text-white-light truncate">{{ si.description }}</p>
                        <p class="text-xs text-white-dark mt-0.5">Expected in Warehouse: {{ si.expectedQty }}</p>
                    </div>

                    <!-- Quantities (Centered) -->
                    <div class="flex items-center justify-center gap-2">
                        <div class="text-center">
                            <p class="text-[10px] text-white-dark uppercase font-semibold mb-1">In WH</p>
                            <span class="inline-flex items-center justify-center w-12 h-8 border border-success/30 bg-success/5 text-sm font-bold text-success">{{ si.inWarehouseQty }}</span>
                        </div>
                        <div class="text-center">
                            <p class="text-[10px] text-warning uppercase font-semibold mb-1">Remaining</p>
                            <span class="inline-flex items-center justify-center w-12 h-8 border text-sm font-bold"
                                :class="si.remainingQty > 0 ? 'border-warning/30 bg-warning/5 text-warning' : 'border-success/30 bg-success/5 text-success'">
                                {{ si.remainingQty }}
                            </span>
                        </div>
                    </div>

                    <!-- Location & Actions (Right Aligned) -->
                    <div class="flex flex-wrap items-center justify-end gap-3">
                        
                        <!-- Location Card Box -->
                        <div class="flex items-center gap-2 bg-[#f1f3f8] dark:bg-[#1a2232] px-3 py-1.5 border border-[#e0e6ed] dark:border-[#1b2e4b]">
                            <div class="text-secondary">
                                <icon-map-pin class="w-4 h-4" />
                            </div>
                            <div>
                                <p class="text-[10px] uppercase font-semibold text-white-dark leading-none mb-0.5">Location</p>
                                <p class="text-sm font-semibold leading-none text-dark dark:text-white-light">
                                    <span :class="si.zone ? 'text-secondary' : 'text-white-dark italic'">{{ si.zone || 'No Zone' }}</span>
                                    <span class="mx-1 text-white-dark/50">/</span>
                                    <span :class="si.shelf ? '' : 'text-white-dark italic'">{{ si.shelf || 'No Shelf' }}</span>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- ═══ MOVE TO STORAGE POPUP ═══ -->
        <div v-if="movePopup.open" class="fixed inset-0 z-[51] flex items-center justify-center">
            <div class="absolute inset-0 bg-black/50" @click="closeMovePopup"></div>
            <div class="relative bg-white dark:bg-[#0e1726] rounded-none shadow-2xl w-full max-w-md mx-4 p-6 z-10 border border-[#e0e6ed] dark:border-[#1b2e4b]">
                <div class="flex items-start justify-between mb-5">
                    <div>
                        <h4 class="text-lg font-semibold dark:text-white-light">Move to Storage</h4>
                        <p class="text-white-dark text-sm mt-0.5">{{ movePopup.item?.description }}</p>
                    </div>
                    <button type="button" class="text-white-dark hover:text-danger p-1" @click="closeMovePopup"><icon-x class="w-5 h-5" /></button>
                </div>
                <div class="space-y-4">
                    <div>
                        <label class="block text-sm font-semibold mb-1.5">Quantity <span class="text-danger">*</span></label>
                        <input type="number" class="form-input text-sm rounded-none" v-model.number="movePopup.qty" :max="movePopup.item?.processedQty" min="1" />
                        <p class="text-xs text-white-dark mt-1">Max: {{ movePopup.item?.processedQty }}</p>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block text-sm font-semibold mb-1.5">Zone</label>
                            <input type="text" class="form-input text-sm rounded-none" v-model="movePopup.zone" placeholder="e.g. A, B" />
                        </div>
                        <div>
                            <label class="block text-sm font-semibold mb-1.5">Shelf</label>
                            <input type="text" class="form-input text-sm rounded-none" v-model="movePopup.shelf" placeholder="e.g. S1" />
                        </div>
                    </div>
                </div>
                <p v-if="movePopup.error" class="text-danger text-sm mt-3">{{ movePopup.error }}</p>
                <div class="flex justify-end gap-2 mt-6">
                    <button type="button" class="btn btn-sm btn-outline-secondary rounded-none" @click="closeMovePopup">Cancel</button>
                    <button type="button" class="btn btn-sm btn-success rounded-none" @click="submitMoveToStorage">Move to Storage</button>
                </div>
            </div>
        </div>

        <!-- ═══ UPDATE STORAGE POPUP ═══ -->
        <div v-if="updateStoragePopup.open" class="fixed inset-0 z-[51] flex items-center justify-center">
            <div class="absolute inset-0 bg-black/50" @click="closeUpdateStoragePopup"></div>
            <div class="relative bg-white dark:bg-[#0e1726] rounded-none shadow-2xl w-full max-w-md mx-4 p-6 z-10 border border-[#e0e6ed] dark:border-[#1b2e4b]">
                <div class="flex items-start justify-between mb-5">
                    <div>
                        <h4 class="text-lg font-semibold dark:text-white-light">Update Warehouse Storage</h4>
                        <p class="text-white-dark text-sm mt-0.5">{{ updateStoragePopup.item?.description }}</p>
                    </div>
                    <button type="button" class="text-white-dark hover:text-danger p-1" @click="closeUpdateStoragePopup"><icon-x class="w-5 h-5" /></button>
                </div>
                <div class="space-y-4">
                    <div>
                        <label class="block text-sm font-semibold mb-1.5">Quantity <span class="text-danger">*</span></label>
                        <input type="number" class="form-input text-sm rounded-none" v-model.number="updateStoragePopup.qty" :max="updateStoragePopup.item?.remainingQty" min="1" />
                        <p class="text-xs text-white-dark mt-1">Remaining: {{ updateStoragePopup.item?.remainingQty }}</p>
                    </div>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="block text-sm font-semibold mb-1.5">Zone</label>
                            <input type="text" class="form-input text-sm rounded-none" v-model="updateStoragePopup.zone" placeholder="e.g. A, B" />
                        </div>
                        <div>
                            <label class="block text-sm font-semibold mb-1.5">Shelf</label>
                            <input type="text" class="form-input text-sm rounded-none" v-model="updateStoragePopup.shelf" placeholder="e.g. S1" />
                        </div>
                    </div>
                </div>
                <p v-if="updateStoragePopup.error" class="text-danger text-sm mt-3">{{ updateStoragePopup.error }}</p>
                <div class="flex justify-end gap-2 mt-6">
                    <button type="button" class="btn btn-sm btn-outline-secondary rounded-none" @click="closeUpdateStoragePopup">Cancel</button>
                    <button type="button" class="btn btn-sm btn-secondary rounded-none" @click="submitUpdateStorage">Update Storage</button>
                </div>
            </div>
        </div>

        <!-- ═══ SELECT WORKER POPUP ═══ -->
        <div v-if="selectWorkerPopup.open" class="fixed inset-0 z-[51] flex items-center justify-center">
            <div class="absolute inset-0 bg-black/50" @click="closeSelectWorkerPopup"></div>
            <div class="relative bg-white dark:bg-[#0e1726] rounded-none shadow-2xl w-full max-w-sm mx-4 p-6 z-10 border border-[#e0e6ed] dark:border-[#1b2e4b]">
                <div class="flex items-start justify-between mb-5">
                    <div>
                        <h4 class="text-lg font-semibold dark:text-white-light">Select Worker</h4>
                        <p class="text-white-dark text-sm mt-0.5">Assign worker to start boxing process</p>
                    </div>
                    <button type="button" class="text-white-dark hover:text-danger p-1" @click="closeSelectWorkerPopup"><icon-x class="w-5 h-5" /></button>
                </div>
                <div class="space-y-4">
                    <div v-if="workers.length > 0">
                        <label class="block text-sm font-semibold mb-1.5">Worker <span class="text-danger">*</span></label>
                        <select class="form-select text-sm rounded-none" v-model="selectWorkerPopup.worker">
                            <option value="">-- Select a Worker --</option>
                            <option v-for="w in workers" :key="w" :value="w">{{ w }}</option>
                        </select>
                    </div>
                    <div v-else class="text-danger text-sm">
                        No workers assigned to this shipment yet. Add a worker first.
                    </div>
                </div>
                <div class="flex justify-end gap-2 mt-6">
                    <button type="button" class="btn btn-sm btn-outline-secondary rounded-none" @click="closeSelectWorkerPopup">Cancel</button>
                    <button type="button" class="btn btn-sm btn-primary rounded-none" :disabled="!selectWorkerPopup.worker" @click="proceedToBox">Start Box Processing</button>
                </div>
            </div>
        </div>

    </div>
</template>

<script lang="ts" setup>
import { ref, computed, reactive } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useMeta } from '@/composables/use-meta';
import IconEdit from '@/components/icon/icon-edit.vue';
import IconPlus from '@/components/icon/icon-plus.vue';
import IconX from '@/components/icon/icon-x.vue';
import IconPrinter from '@/components/icon/icon-printer.vue';
import IconCircleCheck from '@/components/icon/icon-circle-check.vue';
import IconMapPin from '@/components/icon/icon-map-pin.vue';

useMeta({ title: 'Shipment Details' });

const route = useRoute();
const router = useRouter();
const shipmentId = ref(
    route.params.id === '1' ? 'TE100733' :
    route.params.id === '2' ? 'TE100734' :
    route.params.id === '3' ? 'TE100735' : `TE10073${route.params.id}`
);
const status = ref('Receiving');

// Workers
const newWorker = ref('');
const workers = ref<string[]>(['John Doe', 'Alice Smith']);
const addWorker = () => { if (newWorker.value.trim()) { workers.value.push(newWorker.value.trim()); newWorker.value = ''; } };
const removeWorker = (idx: number) => workers.value.splice(idx, 1);

// Line Items
interface LineItem {
    id: number; code: string; sku: string; asin: string; fnsku: string;
    description: string; expectedQty: number; processedQty: number; issueQty: number;
}

interface StorageItem {
    id: number; lineItemId: number; description: string;
    expectedQty: number; inWarehouseQty: number; remainingQty: number;
    zone: string; shelf: string;
}

const shipmentDataMap: Record<string, { lineItems: LineItem[], storageItems: StorageItem[] }> = {
    '1': {
        lineItems: [
            { id: 1, code: 'ITM-001', sku: 'SKU-TL-001', asin: 'B09X8R7T6', fnsku: 'X002CBA321', description: 'Ceramic Floor Tiles (Box of 10)',  expectedQty: 50,  processedQty: 50,  issueQty: 0 },
            { id: 2, code: 'ITM-002', sku: 'SKU-TL-002', asin: 'B07Y8K9L2', fnsku: 'X002DEF654', description: 'Porcelain Wall Tiles (Box of 20)',   expectedQty: 100, processedQty: 80,  issueQty: 2 },
        ],
        storageItems: [
            { id: 101, lineItemId: 1, description: 'Ceramic Floor Tiles (Box of 10)', expectedQty: 50, inWarehouseQty: 20, remainingQty: 30, zone: 'A', shelf: 'S1' },
            { id: 102, lineItemId: 2, description: 'Porcelain Wall Tiles (Box of 20)', expectedQty: 80, inWarehouseQty: 80, remainingQty: 0, zone: 'B', shelf: 'S4' },
        ]
    },
    '2': {
        lineItems: [
            { id: 3, code: 'ITM-003', sku: 'SKU-LM-001', asin: 'B09X8R7T7', fnsku: 'X002CBA322', description: 'Pendant Lamp Brass',  expectedQty: 25,  processedQty: 25,  issueQty: 0 },
            { id: 4, code: 'ITM-004', sku: 'SKU-LM-002', asin: 'B07Y8K9L3', fnsku: 'X002DEF655', description: 'LED Chandelier',   expectedQty: 20, processedQty: 10,  issueQty: 1 },
        ],
        storageItems: [
            { id: 103, lineItemId: 3, description: 'Pendant Lamp Brass', expectedQty: 25, inWarehouseQty: 10, remainingQty: 15, zone: 'C', shelf: 'S2' },
        ]
    },
    '3': {
        lineItems: [
            { id: 5, code: 'ITM-005', sku: 'SKU-SF-001', asin: 'B09X8R7T8', fnsku: 'X002CBA323', description: 'Velvet Sofa Cushion',  expectedQty: 200,  processedQty: 200,  issueQty: 0 },
            { id: 6, code: 'ITM-006', sku: 'SKU-TB-001', asin: 'B07Y8K9L4', fnsku: 'X002DEF656', description: 'Oak Dining Table',   expectedQty: 10, processedQty: 10,  issueQty: 0 },
            { id: 7, code: 'ITM-007', sku: 'SKU-CH-001', asin: 'B07Y8K9L5', fnsku: 'X002DEF657', description: 'Ergonomic Office Chair',   expectedQty: 90, processedQty: 85,  issueQty: 5 },
        ],
        storageItems: [
            { id: 104, lineItemId: 6, description: 'Oak Dining Table', expectedQty: 10, inWarehouseQty: 10, remainingQty: 0, zone: 'D', shelf: 'S1' },
            { id: 105, lineItemId: 7, description: 'Ergonomic Office Chair', expectedQty: 85, inWarehouseQty: 50, remainingQty: 35, zone: 'D', shelf: 'S2' },
        ]
    },
    '4': {
        lineItems: [
            { id: 8, code: 'ITM-008', sku: 'SKU-DC-001', asin: 'B09X8R7T9', fnsku: 'X002CBA324', description: 'Geometric Wall Mirror',  expectedQty: 40,  processedQty: 40,  issueQty: 0 },
            { id: 9, code: 'ITM-009', sku: 'SKU-DC-002', asin: 'B07Y8K9L6', fnsku: 'X002DEF658', description: 'Abstract Canvas Print',   expectedQty: 180, processedQty: 180,  issueQty: 0 },
        ],
        storageItems: [
            { id: 106, lineItemId: 8, description: 'Geometric Wall Mirror', expectedQty: 40, inWarehouseQty: 40, remainingQty: 0, zone: 'A', shelf: 'S5' },
        ]
    },
    '5': {
        lineItems: [
            { id: 10, code: 'ITM-010', sku: 'SKU-RG-001', asin: 'B09X8R7TA', fnsku: 'X002CBA325', description: 'Woven Area Rug (5x7)',  expectedQty: 60,  processedQty: 55,  issueQty: 0 },
            { id: 11, code: 'ITM-011', sku: 'SKU-RG-002', asin: 'B07Y8K9L7', fnsku: 'X002DEF659', description: 'Persian Style Runner',   expectedQty: 28, processedQty: 28,  issueQty: 0 },
        ],
        storageItems: []
    },
    '6': {
        lineItems: [
            { id: 12, code: 'ITM-012', sku: 'SKU-MB-001', asin: 'B09X8R7TB', fnsku: 'X002CBA326', description: 'Carrara Marble Slab',  expectedQty: 12,  processedQty: 12,  issueQty: 0 },
            { id: 13, code: 'ITM-013', sku: 'SKU-MB-002', asin: 'B07Y8K9L8', fnsku: 'X002DEF65A', description: 'Granite Countertop (Black)',   expectedQty: 400, processedQty: 400,  issueQty: 0 },
        ],
        storageItems: [
            { id: 107, lineItemId: 13, description: 'Granite Countertop (Black)', expectedQty: 400, inWarehouseQty: 200, remainingQty: 200, zone: 'E', shelf: 'S1' },
        ]
    },
    '7': {
        lineItems: [
            { id: 14, code: 'ITM-014', sku: 'SKU-FL-001', asin: 'B09X8R7TC', fnsku: 'X002CBA327', description: 'Engineered Hardwood (Pack)',  expectedQty: 150,  processedQty: 100,  issueQty: 10 },
            { id: 15, code: 'ITM-015', sku: 'SKU-FL-002', asin: 'B07Y8K9L9', fnsku: 'X002DEF65B', description: 'Vinyl Plank Flooring',   expectedQty: 25, processedQty: 25,  issueQty: 0 },
        ],
        storageItems: []
    }
};

const paramId = (route.params.id as string) || '1';
const initialData = shipmentDataMap[paramId] || shipmentDataMap['1'];

const lineItems = ref<LineItem[]>(JSON.parse(JSON.stringify(initialData.lineItems)));
const storageItems = ref<StorageItem[]>(JSON.parse(JSON.stringify(initialData.storageItems)));

const totalQty = computed(() => lineItems.value.reduce((s, i) => s + i.expectedQty, 0));
const processedQty = computed(() => lineItems.value.reduce((s, i) => s + i.processedQty, 0));
const issueQty = computed(() => lineItems.value.reduce((s, i) => s + i.issueQty, 0));
const progressPct = computed(() => totalQty.value > 0 ? Math.round((processedQty.value / totalQty.value) * 100) : 0);

// Move to Storage Popup
const movePopup = reactive({ open: false, item: null as LineItem | null, qty: 0, zone: '', shelf: '', error: '' });
const openMovePopup = (item: LineItem) => { movePopup.item = item; movePopup.qty = item.processedQty; movePopup.zone = ''; movePopup.shelf = ''; movePopup.error = ''; movePopup.open = true; };
const closeMovePopup = () => { movePopup.open = false; };
const submitMoveToStorage = () => {
    if (!movePopup.qty || movePopup.qty < 1) { movePopup.error = 'Enter a valid quantity.'; return; }
    if (movePopup.qty > (movePopup.item?.processedQty ?? 0)) { movePopup.error = `Max: ${movePopup.item?.processedQty}`; return; }
    const existing = storageItems.value.find(s => s.lineItemId === movePopup.item!.id);
    if (existing) {
        existing.inWarehouseQty += movePopup.qty; existing.remainingQty -= movePopup.qty;
        if (movePopup.zone) existing.zone = movePopup.zone;
        if (movePopup.shelf) existing.shelf = movePopup.shelf;
    } else {
        storageItems.value.push({ id: Date.now(), lineItemId: movePopup.item!.id, description: movePopup.item!.description, expectedQty: movePopup.item!.processedQty, inWarehouseQty: movePopup.qty, remainingQty: movePopup.item!.processedQty - movePopup.qty, zone: movePopup.zone, shelf: movePopup.shelf });
    }
    closeMovePopup();
};

// Update Storage Popup
const updateStoragePopup = reactive({ open: false, item: null as StorageItem | null, qty: 0, zone: '', shelf: '', error: '' });
const openUpdateStoragePopup = (item: StorageItem) => { updateStoragePopup.item = item; updateStoragePopup.qty = item.remainingQty; updateStoragePopup.zone = item.zone; updateStoragePopup.shelf = item.shelf; updateStoragePopup.error = ''; updateStoragePopup.open = true; };
const closeUpdateStoragePopup = () => { updateStoragePopup.open = false; };
const submitUpdateStorage = () => {
    if (!updateStoragePopup.qty || updateStoragePopup.qty < 1) { updateStoragePopup.error = 'Enter a valid quantity.'; return; }
    if (updateStoragePopup.qty > (updateStoragePopup.item?.remainingQty ?? 0)) { updateStoragePopup.error = `Max remaining: ${updateStoragePopup.item?.remainingQty}`; return; }
    const t = storageItems.value.find(s => s.id === updateStoragePopup.item!.id);
    if (t) { t.inWarehouseQty += updateStoragePopup.qty; t.remainingQty -= updateStoragePopup.qty; if (updateStoragePopup.zone) t.zone = updateStoragePopup.zone; if (updateStoragePopup.shelf) t.shelf = updateStoragePopup.shelf; }
    closeUpdateStoragePopup();
};

// Select Worker Popup
const selectWorkerPopup = reactive({ open: false, worker: '' });
const openSelectWorkerPopup = () => { selectWorkerPopup.worker = workers.value.length === 1 ? workers.value[0] : ''; selectWorkerPopup.open = true; };
const closeSelectWorkerPopup = () => { selectWorkerPopup.open = false; };
const proceedToBox = () => {
    closeSelectWorkerPopup();
    router.push({ 
        name: 'warehousing-receiving-shipments-box', 
        params: { id: route.params.id }, 
        query: { worker: selectWorkerPopup.worker, shipmentId: shipmentId.value } 
    });
};
</script>
