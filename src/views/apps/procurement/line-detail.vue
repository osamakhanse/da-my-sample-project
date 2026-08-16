<template>
    <div v-if="workspace && room && line" class="space-y-5">
        <!-- Breadcrumb -->
        <div class="flex items-center gap-2 text-sm text-gray-500 flex-wrap">
            <router-link v-if="!isClient" to="/apps/procurement/workspaces" class="hover:text-primary">Procurement Workspaces</router-link>
            <span v-if="!isClient">/</span>
            <router-link :to="basePath" class="hover:text-primary">{{ workspace.name }}</router-link>
            <span>/</span>
            <router-link :to="`${basePath}/rooms/${isClient ? room.uuid : room.id}`" class="hover:text-primary">{{ room.name }}</router-link>
            <span>/</span>
            <span class="text-gray-700 dark:text-white-light font-mono">{{ line.drawingTag }} • {{ lineDisplayName(line) }}</span>
        </div>

        <!-- Line header -->
        <div class="panel p-4 sm:p-6">
            <div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div class="min-w-0">
                    <div class="flex items-center gap-2 sm:gap-3 flex-wrap">
                        <h1 class="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white-light break-words">{{ lineDisplayName(line) }}</h1>
                        <span v-if="showItemField('drawingTag')" class="badge font-mono text-xs bg-gray-100 text-gray-700">Drawing: {{ line.drawingTag }}</span>
                        <span v-if="showItemField('status')" class="badge" :class="statusBadgeClass(line.status)">{{ line.status }}</span>
                        <span v-for="flag in line.exceptions" :key="flag" class="badge" :class="exceptionBadgeClass(flag)">
                            {{ flag }}
                        </span>
                        <span v-if="line.locked" class="badge bg-rose-50 text-rose-700">Locked</span>
                    </div>
                    <div v-if="line.customName?.trim()" class="text-sm text-gray-500 mt-1">
                        Catalogue: {{ line.itemName }}
                    </div>
                    <div class="text-sm text-gray-500 mt-1 line-meta">
                        <span v-if="showItemField('category')">{{ line.category }}</span>
                        <span v-if="showItemField('category') && showItemField('quantity')" class="meta-sep">•</span>
                        <span v-if="showItemField('quantity')">Qty {{ line.quantity }}</span>
                        <span v-if="(showItemField('category') || showItemField('quantity')) && line.serviceType" class="meta-sep">•</span>
                        <span v-if="line.serviceType">{{ line.serviceType }}</span>
                        <span class="meta-sep">•</span>
                        <span>Last updated {{ formatRelative(line.lastUpdated) }}</span>
                    </div>
                </div>
                <div class="flex items-center gap-2 flex-wrap line-header-actions">
                    <button v-if="canManage" class="btn btn-outline-primary gap-2" @click="openAddCandidate">
                        <icon-plus class="w-4 h-4" /> Add Candidate
                    </button>
                    <button v-if="!isContractorPortal && !safeMode" class="btn btn-outline-info gap-2" @click="requestApproval">
                        <span class="action-label-full">Request Approval</span>
                        <span class="action-label-short">Approval</span>
                    </button>
                    <template v-if="canManage">
                        <button class="btn btn-success gap-2" :disabled="!line.approvedCandidateId" @click="markReadyToOrder">
                            <span class="action-label-full">Mark Ready to Order</span>
                            <span class="action-label-short">Ready to Order</span>
                        </button>
                        <div class="dropdown">
                            <Popper placement="bottom-end" offsetDistance="0">
                                <button class="btn btn-outline-secondary"><icon-horizontal-dots class="w-4 h-4" /></button>
                                <template #content="{ close }">
                                    <ul @click="close()">
                                        <li><a href="javascript:;" @click="openEditLine">Edit Item</a></li>
                                        <li v-if="canSplitCurrentLine">
                                            <a href="javascript:;" @click="confirmSplitCurrentLine">Split Remaining Quantity</a>
                                        </li>
                                        <li><a href="javascript:;" class="text-danger" @click="deleteLine">Delete Item</a></li>
                                    </ul>
                                </template>
                            </Popper>
                        </div>
                    </template>
                </div>
            </div>

            <!-- Quick KPIs -->
            <div class="grid grid-cols-3 md:grid-cols-6 gap-2 sm:gap-4 mt-4 sm:mt-6">
                <div v-if="showCandidateField('price')" class="rounded-lg p-2.5 sm:p-3 bg-violet-50 ring-1 ring-violet-200">
                    <div class="text-[10px] sm:text-xs uppercase font-semibold text-violet-700">Item Price</div>
                    <div class="text-base sm:text-lg font-bold text-violet-900 truncate">
                        {{ displayCandidate ? formatMoney(displayCandidate.price || 0) : '—' }}
                    </div>
                </div>
                <div v-if="showCandidateField('totalCost')" class="rounded-lg p-2.5 sm:p-3 bg-blue-50 ring-1 ring-blue-200">
                    <div class="text-[10px] sm:text-xs uppercase font-semibold text-blue-700">Total Cost</div>
                    <div class="text-base sm:text-lg font-bold text-blue-900 truncate">
                        {{ displayCandidate?.totalCost != null ? formatMoney(displayCandidate.totalCost) : '—' }}
                    </div>
                </div>
                <div
                    v-if="showMarginField"
                    class="rounded-lg p-2.5 sm:p-3 bg-teal-50 ring-1 ring-teal-200"
                >
                    <div class="text-[10px] sm:text-xs uppercase font-semibold text-teal-700">Margin</div>
                    <div class="text-base sm:text-lg font-bold text-teal-900 truncate">
                        {{ displayCandidate?.margin != null ? formatMoney(displayCandidate.margin) : '—' }}
                    </div>
                </div>
                <div
                    v-if="showCandidateField('variance')"
                    class="rounded-lg p-2.5 sm:p-3"
                    :class="
                        displayCandidate?.variance == null
                            ? 'bg-gray-50 ring-1 ring-gray-200'
                            : displayCandidate.variance >= 0
                              ? 'bg-emerald-50 ring-1 ring-emerald-200'
                              : 'bg-rose-50 ring-1 ring-rose-200'
                    "
                >
                    <div
                        class="text-[10px] sm:text-xs uppercase font-semibold"
                        :class="
                            displayCandidate?.variance == null
                                ? 'text-gray-600'
                                : displayCandidate.variance >= 0
                                  ? 'text-emerald-700'
                                  : 'text-rose-700'
                        "
                    >
                        Variance
                    </div>
                    <div
                        class="text-base sm:text-lg font-bold truncate"
                        :class="
                            displayCandidate?.variance == null
                                ? 'text-gray-800'
                                : displayCandidate.variance >= 0
                                  ? 'text-emerald-900'
                                  : 'text-rose-900'
                        "
                    >
                        {{ displayCandidate?.variance != null ? formatSignedMoney(displayCandidate.variance) : '—' }}
                    </div>
                    <div
                        v-if="displayCandidate?.variance != null && variancePercent != null"
                        class="text-xs"
                        :class="displayCandidate.variance >= 0 ? 'text-emerald-700' : 'text-rose-700'"
                    >
                        {{ displayCandidate.variance >= 0 ? 'Savings' : 'Over budget' }} {{ Math.abs(variancePercent) }}%
                    </div>
                </div>
                <div class="rounded-lg p-2.5 sm:p-3 bg-amber-50 ring-1 ring-amber-200">
                    <div class="text-[10px] sm:text-xs uppercase font-semibold text-amber-700">Candidates</div>
                    <div class="text-base sm:text-lg font-bold text-amber-900">{{ line.candidateCount ?? line.candidates.length }}</div>
                </div>
                <div class="rounded-lg p-2.5 sm:p-3 bg-emerald-50 ring-1 ring-emerald-200">
                    <div class="text-[10px] sm:text-xs uppercase font-semibold text-emerald-700">Completion</div>
                    <div class="text-base sm:text-lg font-bold text-emerald-900">{{ lineCompletion }}%</div>
                </div>
            </div>
        </div>

        <!-- Tabs -->
        <div class="panel p-0">
            <div class="border-b border-gray-200 px-4">
                <nav class="-mb-px flex space-x-6 overflow-x-auto">
                    <button
                        v-for="t in tabs"
                        :key="t.key"
                        class="py-3 px-1 border-b-2 font-medium text-sm whitespace-nowrap"
                        :class="activeTab === t.key ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'"
                        @click="activeTab = (t.key as any)"
                    >
                        {{ t.label }}
                        <span v-if="t.badge !== undefined" class="ml-1 badge bg-gray-100 text-gray-600">{{ t.badge }}</span>
                    </button>
                </nav>
            </div>

            <!-- Candidates -->
            <div v-if="activeTab === 'candidates'" class="p-3 sm:p-5">
                <div class="flex items-center justify-between mb-4 gap-2 flex-wrap">
                    <div class="text-sm text-gray-500 hidden sm:block">
                        Compare candidates side-by-side. Approving a candidate sets it as the winning product on this item.
                    </div>
                    <div class="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                        <div class="candidate-view-switch flex bg-gray-100 rounded-md p-1 text-xs">
                            <button class="px-3 py-1 rounded-md" :class="candidateView === 'cards' ? 'bg-white shadow-sm font-semibold' : ''" @click="candidateView = 'cards'">Cards</button>
                            <button class="px-3 py-1 rounded-md" :class="candidateView === 'compare' ? 'bg-white shadow-sm font-semibold' : ''" @click="candidateView = 'compare'">Compare</button>
                        </div>
                        <button v-if="canManage" class="btn btn-primary btn-sm gap-2" @click="openAddCandidate">
                            <icon-plus class="w-4 h-4" /> Add Candidate
                        </button>
                    </div>
                </div>

                <div v-if="loadingCandidates" class="text-sm text-gray-500 text-center py-10">
                    <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
                    <div class="mt-3">Loading candidates...</div>
                </div>

                <div v-else-if="!line.candidates.length" class="text-sm text-gray-500 text-center py-10 border border-dashed rounded-xl">
                    No candidates yet.{{ canManage ? ' Add a candidate to start sourcing options.' : '' }}
                </div>

                <!-- Cards (also forced on mobile — compare table is too wide) -->
                <div v-else-if="showCandidatesAsCards" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    <div
                        v-for="c in line.candidates"
                        :key="c.id"
                        class="rounded-xl border bg-white overflow-hidden hover:shadow-md transition-all"
                        :class="c.isApproved ? 'border-emerald-500 ring-2 ring-emerald-200' : c.isSelected ? 'border-violet-400 ring-1 ring-violet-200' : 'border-gray-200'"
                    >
                        <div v-if="showCandidateField('imageUrls')" class="aspect-[16/10] bg-gray-100 relative">
                            <button
                                v-if="c.imageUrls?.length"
                                type="button"
                                class="absolute inset-0 z-[1] w-full h-full p-0 border-0 bg-transparent"
                                :class="isCandidateImageZoomed(c.id) ? 'cursor-zoom-out' : 'cursor-zoom-in'"
                                :title="isCandidateImageZoomed(c.id) ? 'Click to zoom out' : 'Click to zoom in'"
                                @click.stop="toggleCandidateImageZoom(c.id)"
                            >
                                <secure-image
                                    :src="c.imageUrls[0]"
                                    :alt="c.brandProductName || 'Candidate'"
                                    class="absolute inset-0 w-full h-full pointer-events-none"
                                    :class="isCandidateImageZoomed(c.id) ? 'object-cover' : 'object-contain'"
                                />
                            </button>
                            <div v-else class="absolute inset-0 flex items-center justify-center text-gray-400">
                                <icon-camera class="w-10 h-10" />
                            </div>
                            <span v-if="showCandidateField('isApproved') && c.isApproved" class="absolute top-2 right-2 z-[2] badge bg-emerald-500 text-white">Selected</span>
                            <span v-if="showCandidateField('status')" class="absolute top-2 left-2 z-[2] badge bg-white/90 text-gray-700 ring-1 ring-gray-200">{{ c.status || 'Not Started' }}</span>
                        </div>
                        <div class="p-4 space-y-3">
                            <div v-if="canSelectCandidate" class="flex items-start gap-2">
                                <label
                                    class="inline-flex items-center gap-1.5 shrink-0 mt-0.5 cursor-pointer select-none"
                                    :class="{ 'opacity-50 pointer-events-none': selectingCandidateId === c.id || c.isApproved }"
                                    :title="c.isApproved ? 'Selected candidate cannot be unshortlisted' : 'Shortlist candidate for room dropdown'"
                                >
                                    <input
                                        type="checkbox"
                                        class="form-checkbox"
                                        :checked="!!c.isSelected"
                                        :disabled="selectingCandidateId === c.id || !!c.isApproved"
                                        @change="toggleCandidateSelection(c, ($event.target as HTMLInputElement).checked)"
                                    />
                                    <span class="text-xs text-gray-500">{{ c.isApproved ? 'Shortlisted' : 'Shortlist' }}</span>
                                </label>
                            </div>
                            <div>
                                <div class="font-semibold">{{ c.brandProductName || 'Untitled candidate' }}</div>
                                <div class="text-xs text-gray-500">
                                    <span v-if="showCandidateField('brandName')">{{ c.brandName || '—' }}</span>
                                    <template v-if="showCandidateField('vendor') && c.vendor">
                                        <span v-if="showCandidateField('brandName')"> • </span>
                                        <a
                                            v-if="showCandidateField('vendorUrl') && c.vendorUrl"
                                            :href="c.vendorUrl"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            class="text-primary hover:underline font-medium"
                                            title="Open vendor URL"
                                        >{{ c.vendor }}</a>
                                        <span v-else>{{ c.vendor }}</span>
                                    </template>
                                    <span v-if="showCandidateField('sku') && c.sku"> • SKU {{ c.sku }}</span>
                                </div>
                            </div>
                            <div class="grid grid-cols-2 gap-2 text-sm">
                                <div v-if="showCandidateField('price')"><span class="text-gray-500">Item Price:</span> {{ formatMoney(c.price || 0) }}</div>
                                <div v-if="showCandidateField('quantity')"><span class="text-gray-500">Qty:</span> {{ c.quantity ?? 1 }}</div>
                                <div v-if="showDiscountField"><span class="text-gray-500">Discount:</span> {{ c.discount ? `${c.discount}%` : '—' }}</div>
                                <div v-if="showCandidateField('totalCost')"><span class="text-gray-500">Total:</span> <span class="font-semibold">{{ c.totalCost != null ? formatMoney(c.totalCost) : '—' }}</span></div>
                                <div v-if="showMarginField"><span class="text-gray-500">Margin:</span> <span class="font-semibold text-teal-700">{{ c.margin != null ? formatMoney(c.margin) : '—' }}</span></div>
                                <div v-if="showCandidateField('shippingClass') || showCandidateField('leadTime')" class="col-span-2">
                                    <span class="text-gray-500">Ship:</span>
                                    {{ showCandidateField('shippingClass') ? (c.shippingClass || '—') : '—' }}
                                    <template v-if="showCandidateField('leadTime')"> · Lead {{ c.leadTime != null ? `${c.leadTime}d` : '—' }}</template>
                                </div>
                            </div>

                            <!-- Image gallery -->
                            <div v-if="showCandidateField('imageUrls') || canManage">
                                <div class="flex items-center justify-between mb-1.5">
                                    <div class="text-xs font-semibold text-gray-500 uppercase">Images ({{ c.imageUrls?.length || 0 }}/{{ MAX_CANDIDATE_IMAGES }})</div>
                                    <template v-if="canManage">
                                        <label
                                            class="btn btn-sm btn-outline-secondary mb-0 cursor-pointer !px-2 !py-1 text-xs"
                                            :class="{ 'opacity-50 pointer-events-none': (c.imageUrls?.length || 0) >= MAX_CANDIDATE_IMAGES || uploadingCandidateId === c.id }"
                                        >
                                            {{ uploadingCandidateId === c.id ? 'Uploading…' : 'Upload' }}
                                            <input
                                                type="file"
                                                accept="image/*"
                                                class="hidden"
                                                :disabled="(c.imageUrls?.length || 0) >= MAX_CANDIDATE_IMAGES || uploadingCandidateId === c.id"
                                                @change="onCandidateImageSelected($event, c)"
                                            />
                                        </label>
                                    </template>
                                </div>
                                <p v-if="canManage && (c.imageUrls?.length || 0) >= MAX_CANDIDATE_IMAGES" class="text-xs text-amber-700 mb-1.5">
                                    Image limit reached (max {{ MAX_CANDIDATE_IMAGES }}).
                                </p>
                                <div v-if="c.imageUrls?.length" class="grid grid-cols-5 gap-1.5">
                                    <div
                                        v-for="(url, idx) in c.imageUrls"
                                        :key="`${c.id}-img-${idx}`"
                                        class="aspect-square rounded-md overflow-hidden border bg-gray-50 relative group"
                                    >
                                        <a href="#" @click.prevent="openSecureFile(url)" class="block w-full h-full">
                                            <secure-image :src="url" :alt="`Image ${idx + 1}`" class="w-full h-full object-cover" />
                                        </a>
                                        <button
                                            v-if="canManage"
                                            class="absolute top-0 right-0 bg-white/80 hover:bg-white text-danger p-0.5 rounded-bl-md opacity-0 group-hover:opacity-100 transition-opacity"
                                            title="Delete Image"
                                            @click.prevent="deleteCandidateImage(c, url)"
                                        >
                                            <icon-trash-lines class="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>
                                <div v-else class="text-xs text-gray-400">No images uploaded.</div>
                            </div>

                            <div class="flex items-center gap-2 pt-2 border-t flex-wrap">
                                <button
                                    v-if="canApproveCandidate"
                                    class="btn btn-sm flex-1 min-w-[7rem]"
                                    :class="c.isApproved ? 'btn-success' : 'btn-outline-success'"
                                    :disabled="approvingCandidateId === c.id || c.isApproved"
                                    @click="approveCandidate(c.id)"
                                >
                                    {{ c.isApproved ? 'Selected' : approvingCandidateId === c.id ? 'Selecting…' : 'Select' }}
                                </button>
                                <a
                                    v-if="showCandidateField('vendorUrl') && c.vendorUrl"
                                    :href="c.vendorUrl"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    class="btn btn-sm btn-outline-secondary"
                                    title="Open vendor URL"
                                >
                                    <icon-eye class="w-4 h-4" />
                                </a>
                                <button
                                    v-if="canManage"
                                    class="btn btn-sm btn-outline-secondary"
                                    title="Edit candidate"
                                    @click="openEditCandidate(c)"
                                >
                                    Edit
                                </button>
                                <button
                                    v-if="canManage"
                                    class="btn btn-sm btn-outline-danger"
                                    title="Delete candidate"
                                    :disabled="deletingCandidateId === c.id"
                                    @click="deleteCandidate(c)"
                                >
                                    <icon-trash-lines class="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Compare table -->
                <div v-else class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th></th>
                                <th v-for="c in line.candidates" :key="c.id" class="text-center">
                                    <div class="font-semibold">{{ c.brandProductName || '—' }}</div>
                                    <div v-if="showCandidateField('brandName') || showCandidateField('vendor')" class="text-xs font-normal text-gray-500">
                                        {{ (showCandidateField('brandName') && c.brandName) || (showCandidateField('vendor') && c.vendor) || '—' }}
                                    </div>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-if="showCandidateField('status')">
                                <td class="font-semibold">Status</td>
                                <td v-for="c in line.candidates" :key="c.id" class="text-center">{{ c.status || '—' }}</td>
                            </tr>
                            <tr v-if="showCandidateField('sku')">
                                <td class="font-semibold">SKU</td>
                                <td v-for="c in line.candidates" :key="c.id" class="text-center text-xs font-mono">{{ c.sku || '—' }}</td>
                            </tr>
                            <tr v-if="showCandidateField('vendor')">
                                <td class="font-semibold">Vendor</td>
                                <td v-for="c in line.candidates" :key="c.id" class="text-center">
                                    <a
                                        v-if="c.vendor && showCandidateField('vendorUrl') && c.vendorUrl"
                                        :href="c.vendorUrl"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="text-primary hover:underline"
                                        title="Open vendor URL"
                                    >{{ c.vendor }}</a>
                                    <span v-else>{{ c.vendor || '—' }}</span>
                                </td>
                            </tr>
                            <tr v-if="showCandidateField('leadTime')">
                                <td class="font-semibold">Lead Time</td>
                                <td v-for="c in line.candidates" :key="c.id" class="text-center">{{ c.leadTime != null ? `${c.leadTime} days` : '—' }}</td>
                            </tr>
                            <tr v-if="showCandidateField('shippingClass')">
                                <td class="font-semibold">Shipping Class</td>
                                <td v-for="c in line.candidates" :key="c.id" class="text-center">{{ c.shippingClass || '—' }}</td>
                            </tr>
                            <tr v-if="showCandidateField('price')">
                                <td class="font-semibold">Item Price</td>
                                <td v-for="c in line.candidates" :key="c.id" class="text-center">{{ formatMoney(c.price || 0) }}</td>
                            </tr>
                            <tr v-if="showCandidateField('quantity')">
                                <td class="font-semibold">Quantity</td>
                                <td v-for="c in line.candidates" :key="c.id" class="text-center">{{ c.quantity ?? 1 }}</td>
                            </tr>
                            <tr v-if="showDiscountField">
                                <td class="font-semibold">Discount</td>
                                <td v-for="c in line.candidates" :key="c.id" class="text-center">{{ c.discount ? `${c.discount}%` : '—' }}</td>
                            </tr>
                            <tr v-if="showCandidateField('tax')">
                                <td class="font-semibold">Tax</td>
                                <td v-for="c in line.candidates" :key="c.id" class="text-center">{{ c.tax ? `${c.tax}%` : '—' }}</td>
                            </tr>
                            <tr v-if="showCandidateField('totalCost')">
                                <td class="font-semibold">Total Cost</td>
                                <td v-for="c in line.candidates" :key="c.id" class="text-center font-semibold">{{ c.totalCost != null ? formatMoney(c.totalCost) : '—' }}</td>
                            </tr>
                            <tr v-if="showMarginField">
                                <td class="font-semibold">Margin</td>
                                <td v-for="c in line.candidates" :key="'m-' + c.id" class="text-center font-semibold text-teal-700">
                                    {{ c.margin != null ? formatMoney(c.margin) : '—' }}
                                </td>
                            </tr>
                            <tr v-if="showCandidateField('variance')">
                                <td class="font-semibold">Variance</td>
                                <td
                                    v-for="c in line.candidates"
                                    :key="c.id"
                                    class="text-center font-semibold"
                                    :class="c.variance == null ? '' : c.variance >= 0 ? 'text-emerald-600' : 'text-rose-600'"
                                >
                                    {{ c.variance != null ? formatSignedMoney(c.variance) : '—' }}
                                </td>
                            </tr>
                            <tr v-if="showCandidateField('imageUrls')">
                                <td class="font-semibold">Images</td>
                                <td v-for="c in line.candidates" :key="c.id" class="text-center">{{ c.imageUrls?.length || 0 }}/{{ MAX_CANDIDATE_IMAGES }}</td>
                            </tr>
                            <tr v-if="canSelectCandidate">
                                <td class="font-semibold">Shortlist</td>
                                <td v-for="c in line.candidates" :key="'sel-' + c.id" class="text-center">
                                    <label
                                        class="inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                        :class="{ 'opacity-50 pointer-events-none': selectingCandidateId === c.id || c.isApproved }"
                                        :title="c.isApproved ? 'Selected candidate cannot be unshortlisted' : 'Shortlist candidate'"
                                    >
                                        <input
                                            type="checkbox"
                                            class="form-checkbox"
                                            :checked="!!c.isSelected"
                                            :disabled="selectingCandidateId === c.id || !!c.isApproved"
                                            @change="toggleCandidateSelection(c, ($event.target as HTMLInputElement).checked)"
                                        />
                                    </label>
                                </td>
                            </tr>
                            <tr>
                                <td></td>
                                <td v-for="c in line.candidates" :key="c.id" class="text-center">
                                    <div class="flex items-center justify-center gap-2 flex-wrap">
                                        <button
                                            v-if="canApproveCandidate"
                                            class="btn btn-sm"
                                            :class="c.isApproved ? 'btn-success' : 'btn-outline-success'"
                                            :disabled="approvingCandidateId === c.id || c.isApproved"
                                            @click="approveCandidate(c.id)"
                                        >
                                            {{ c.isApproved ? 'Selected' : approvingCandidateId === c.id ? 'Selecting…' : 'Select' }}
                                        </button>
                                        <button
                                            v-if="canManage"
                                            class="btn btn-sm btn-outline-danger"
                                            title="Delete candidate"
                                            :disabled="deletingCandidateId === c.id"
                                            @click="deleteCandidate(c)"
                                        >
                                            <icon-trash-lines class="w-4 h-4" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Pricing -->
            <div v-if="activeTab === 'pricing'" class="p-3 sm:p-5 space-y-4">
                <div v-if="!displayCandidate" class="text-sm text-gray-500 text-center py-10 border border-dashed rounded-xl">
                    Select a candidate to see the cost breakdown.
                </div>
                <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div class="rounded-lg border p-4">
                        <h3 class="font-semibold mb-3">Cost Breakdown</h3>
                        <div class="space-y-2 text-sm">
                            <div v-if="showCandidateField('price')" class="flex justify-between">
                                <span class="text-gray-500">Item Price</span>
                                <span class="font-semibold">{{ formatMoney(pricingBreakdown.unitPrice) }}</span>
                            </div>
                            <div v-if="showDiscountField" class="flex justify-between">
                                <span class="text-gray-500">Discount Per Unit (margin only)</span>
                                <span class="font-semibold text-emerald-600">
                                    <template v-if="pricingBreakdown.discountPerUnit > 0">
                                        {{ formatMoneyExact(pricingBreakdown.discountPerUnit) }}
                                        <span class="text-xs text-gray-400 font-normal ml-1">({{ pricingBreakdown.discountPercent }}%)</span>
                                    </template>
                                    <template v-else>{{ formatMoney(0) }}</template>
                                </span>
                            </div>
                            <div v-if="showCandidateField('tax')" class="flex justify-between">
                                <span class="text-gray-500">Tax Per Unit</span>
                                <span class="font-semibold text-rose-600">
                                    <template v-if="pricingBreakdown.taxPerUnit > 0">
                                        +{{ formatMoneyExact(pricingBreakdown.taxPerUnit) }}
                                        <span class="text-xs text-gray-400 font-normal ml-1">({{ pricingBreakdown.taxPercent }}%)</span>
                                    </template>
                                    <template v-else>{{ formatMoney(0) }}</template>
                                </span>
                            </div>
                            <div v-if="showCandidateField('additionalCosts')" class="flex justify-between">
                                <span class="text-gray-500">Shipping Cost Per Unit</span>
                                <span class="font-semibold">{{ formatMoney(pricingBreakdown.shippingCostPerUnit) }}</span>
                            </div>
                            <div
                                v-if="showCandidateField('additionalCosts') && displayCandidate.additionalCosts?.length"
                                class="rounded-md bg-gray-50 px-3 py-2 space-y-1"
                            >
                                <div
                                    v-for="ac in displayCandidate.additionalCosts"
                                    :key="ac.id"
                                    class="flex justify-between text-xs text-gray-500"
                                >
                                    <span>{{ ac.name || 'Shipping Cost' }}</span>
                                    <span>{{ formatMoney(ac.cost || 0) }}/unit</span>
                                </div>
                            </div>
                            <div v-if="showCandidateField('price')" class="flex justify-between border-t pt-3 mt-1">
                                <span class="font-semibold">Cost Per Unit</span>
                                <span class="font-semibold tabular-nums">{{ formatMoneyExact(pricingBreakdown.costPerUnit) }}</span>
                            </div>
                            <div v-if="showCandidateField('quantity')" class="flex justify-between text-xs text-gray-500">
                                <span>Quantity</span>
                                <span>×{{ pricingBreakdown.qty }}</span>
                            </div>
                            <div v-if="showCandidateField('totalCost')" class="flex justify-between border-t pt-3 mt-1">
                                <span class="font-semibold">Total Cost</span>
                                <span class="text-lg font-bold text-primary tabular-nums">{{ formatMoneyExact(pricingBreakdown.totalPrice) }}</span>
                            </div>
                            <div v-if="showMarginField" class="flex justify-between">
                                <span class="font-semibold text-teal-700">Margin</span>
                                <span class="font-semibold text-teal-700 tabular-nums">{{ formatMoneyExact(pricingBreakdown.margin) }}</span>
                            </div>
                        </div>
                    </div>
                    <div class="rounded-lg border p-4">
                        <h3 class="font-semibold mb-3">Item Allowance vs Item Price</h3>
                        <div class="space-y-2 text-sm">
                            <div class="flex justify-between">
                                <span class="text-gray-500">Item Allowance</span>
                                <span class="font-semibold">{{ formatMoney(itemBasePrice) }}</span>
                            </div>
                            <div v-if="showCandidateField('price')" class="flex justify-between">
                                <span class="text-gray-500">Item Price</span>
                                <span class="font-semibold">{{ formatMoney(displayCandidate.price || 0) }}</span>
                            </div>
                            <div v-if="showCandidateField('variance')" class="flex justify-between">
                                <span class="text-gray-500">Variance</span>
                                <span
                                    class="font-semibold"
                                    :class="
                                        displayCandidate.variance == null
                                            ? ''
                                            : displayCandidate.variance >= 0
                                              ? 'text-emerald-600'
                                              : 'text-rose-600'
                                    "
                                >
                                    <template v-if="displayCandidate.variance != null">
                                        {{ formatSignedMoney(displayCandidate.variance) }}
                                        <span v-if="variancePercent != null">
                                            ({{ Math.abs(variancePercent) }}% {{ displayCandidate.variance >= 0 ? 'savings' : 'over' }})
                                        </span>
                                    </template>
                                    <template v-else>—</template>
                                </span>
                            </div>
                            <div
                                v-if="displayCandidate.variance != null && displayCandidate.variance < 0 && Math.abs(variancePercent || 0) >= 100"
                                class="rounded-lg bg-rose-50 ring-1 ring-rose-200 text-rose-800 p-3 mt-2"
                            >
                                <b>Approval required:</b> Item price is more than 100% above item allowance. An admin / lead designer must approve before this line can advance.
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Approvals -->
            <div v-if="activeTab === 'approvals'" class="p-3 sm:p-5 space-y-3">
                <div class="rounded-lg border p-4 flex items-center justify-between">
                    <div>
                        <div class="font-semibold">Variance Approval</div>
                        <div class="text-sm text-gray-500">Required because allowance exceeds item price.</div>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="badge bg-amber-50 text-amber-700">Pending</span>
                        <template v-if="canManage">
                            <button class="btn btn-sm btn-outline-success">Approve</button>
                            <button class="btn btn-sm btn-outline-danger">Reject</button>
                        </template>
                    </div>
                </div>
                <div class="rounded-lg border p-4 flex items-center justify-between">
                    <div>
                        <div class="font-semibold">New Catalogue SKU</div>
                        <div class="text-sm text-gray-500">SKU added by procurement assistant — needs catalogue admin review.</div>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="badge bg-emerald-50 text-emerald-700">Approved</span>
                    </div>
                </div>
                <div class="rounded-lg border p-4 flex items-center justify-between">
                    <div>
                        <div class="font-semibold">Client Selection</div>
                        <div class="text-sm text-gray-500">Reynolds Family selected Option 1 — confirmation captured.</div>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="badge bg-emerald-50 text-emerald-700">Confirmed</span>
                    </div>
                </div>
            </div>

            <!-- Comments -->
            <div v-if="activeTab === 'comments'" class="p-3 sm:p-5 space-y-4">
                <div ref="commentsScrollEl" class="space-y-3 max-h-[440px] overflow-y-auto pr-1">
                    <div
                        v-for="c in comments"
                        :key="c.id"
                        class="flex items-end gap-2"
                        :class="isOwnComment(c) ? 'flex-row-reverse' : 'flex-row'"
                    >
                        <div
                            class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                            :class="isOwnComment(c) ? 'bg-primary text-white' : isClientSender(c) ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-700'"
                        >
                            {{ senderInitials(c) }}
                        </div>
                        <div class="max-w-[78%] sm:max-w-[70%] flex flex-col" :class="isOwnComment(c) ? 'items-end' : 'items-start'">
                            <div class="flex items-center gap-2 text-xs mb-1" :class="isOwnComment(c) ? 'flex-row-reverse' : 'flex-row'">
                                <b class="text-gray-800 truncate max-w-[220px]" :title="commentSenderLabel(c)">{{ commentSenderLabel(c) }}</b>
                                <span class="text-gray-400 shrink-0" :title="formatCommentTime(c.createdAt)">{{ formatCommentTime(c.createdAt) }}</span>
                            </div>
                            <div
                                class="px-3.5 py-2.5 text-sm leading-relaxed shadow-sm"
                                :class="isOwnComment(c)
                                    ? 'bg-primary text-white rounded-2xl rounded-br-md'
                                    : isClientSender(c)
                                        ? 'bg-amber-50 text-amber-950 border border-amber-100 rounded-2xl rounded-bl-md'
                                        : 'bg-slate-100 text-slate-800 rounded-2xl rounded-bl-md'"
                            >
                                {{ c.message }}
                            </div>
                        </div>
                    </div>
                    <div v-if="loadingComments" class="text-sm text-gray-500 text-center py-6">Loading comments...</div>
                    <div v-else-if="comments.length === 0" class="text-sm text-gray-500 text-center py-6">No comments yet.</div>
                </div>
                <div v-if="!safeMode" class="flex items-start gap-2 pt-3 border-t">
                    <textarea v-model="newComment" class="form-textarea flex-1" rows="2" placeholder="Write a comment..." :disabled="postingComment"></textarea>
                    <button class="btn btn-primary" :disabled="!newComment.trim() || postingComment" @click="postComment">
                        {{ postingComment ? 'Posting...' : 'Post' }}
                    </button>
                </div>
            </div>

            <!-- Attachments -->
            <div v-if="activeTab === 'attachments'" class="p-3 sm:p-5 space-y-3">
                <div v-if="canUploadItemAttachment">
                    <input
                        ref="lineFileInput"
                        type="file"
                        class="hidden"
                        accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                        @change="handleLineFileChange"
                    />
                    <div
                        class="attachment-dropzone"
                        :class="{
                            'is-uploading': uploadingAttachment,
                            'is-success': attachmentUploadSuccess,
                            'pointer-events-none': uploadingAttachment || attachmentUploadSuccess,
                        }"
                        @click="!uploadingAttachment && !attachmentUploadSuccess && lineFileInput?.click()"
                    >
                        <div v-if="attachmentUploadSuccess" class="attachment-success-state">
                            <div class="attachment-success-icon">
                                <icon-circle-check class="w-8 h-8" />
                            </div>
                            <div class="font-semibold text-emerald-700">Attachment uploaded</div>
                            <div class="text-xs text-emerald-600/80">Your file is ready in the list below</div>
                        </div>
                        <div v-else-if="uploadingAttachment" class="attachment-uploading-state">
                            <div class="attachment-upload-spinner"></div>
                            <div class="font-semibold text-primary">Uploading…</div>
                            <div class="text-xs text-gray-500">Please wait while we save your file</div>
                            <div class="attachment-progress-track">
                                <div class="attachment-progress-bar"></div>
                            </div>
                        </div>
                        <div v-else>
                            <icon-folder-plus class="w-8 h-8 mx-auto mb-2 text-gray-400" />
                            <div class="font-semibold text-gray-600">Drop files here or click to upload</div>
                            <div class="text-xs text-gray-500">Images, spec sheets, receipts (max 25MB each)</div>
                        </div>
                    </div>
                </div>
                <div v-if="loadingAttachments" class="text-center py-6">
                    <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-6 h-6 inline-block"></span>
                </div>
                <TransitionGroup
                    v-else
                    name="attachment-card"
                    tag="div"
                    class="grid grid-cols-1 md:grid-cols-3 gap-3"
                >
                    <div
                        v-for="a in attachments"
                        :key="a.id"
                        class="rounded-lg border p-3 flex items-start gap-3 bg-white"
                        :class="{ 'attachment-card-highlight': a.id === newestAttachmentId }"
                    >
                        <div class="w-12 h-12 rounded bg-gray-100 flex items-center justify-center text-gray-500 shrink-0">
                            <icon-file class="w-6 h-6" />
                        </div>
                        <div class="flex-1 min-w-0">
                            <a href="#" @click.prevent="openSecureFile(a.fileUrl)" class="font-semibold text-sm truncate block hover:text-primary">{{ a.fileName }}</a>
                            <div class="text-xs text-gray-500">{{ a.fileSize }} • Uploaded by {{ a.uploadedBy }}</div>
                        </div>
                        <button v-if="canManage" class="text-gray-400 hover:text-danger" @click="deleteLineAttachment(a.id)">
                            <icon-trash-lines class="w-4 h-4" />
                        </button>
                    </div>
                    <div v-if="attachments.length === 0" key="empty" class="text-sm text-gray-500 col-span-full">No attachments yet.</div>
                </TransitionGroup>
            </div>

            <!-- Activity / History timeline -->
            <div v-if="activeTab === 'activity'" class="p-3 sm:p-5">
                <div v-if="loadingHistory" class="text-sm text-gray-500 text-center py-10">
                    <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
                    <div class="mt-3">Loading activity...</div>
                </div>
                <div v-else-if="!historyEntries.length" class="text-sm text-gray-500 text-center py-10 border border-dashed rounded-xl">
                    No activity recorded for this item yet.
                </div>
                <ol v-else class="relative space-y-0 pl-2">
                    <li
                        v-for="(entry, idx) in historyEntries"
                        :key="entry.id ?? idx"
                        class="relative flex gap-4 pb-6 last:pb-0"
                    >
                        <div class="flex flex-col items-center shrink-0">
                            <div class="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold ring-4 ring-white z-10">
                                {{ historyInitials(historyUserName(entry)) }}
                            </div>
                            <div v-if="idx < historyEntries.length - 1" class="w-px flex-1 bg-gray-200 mt-1 min-h-[1.5rem]"></div>
                        </div>
                        <div class="flex-1 min-w-0 pt-0.5">
                            <div class="flex items-start justify-between gap-3 flex-wrap">
                                <div class="min-w-0">
                                    <div class="text-sm font-semibold text-gray-800 truncate" :title="historyUserName(entry)">
                                        {{ historyUserName(entry) }}
                                    </div>
                                    <div v-if="entry.actionType" class="text-[11px] uppercase tracking-wide text-gray-400 mt-0.5">
                                        {{ formatActionType(entry.actionType) }}
                                    </div>
                                </div>
                                <time class="text-xs text-gray-500 shrink-0" :title="entry.createdAt || ''">
                                    {{ formatHistoryTime(entry.createdAt) }}
                                </time>
                            </div>
                            <p class="text-sm text-gray-600 mt-1.5 leading-relaxed">
                                {{ entry.description || '—' }}
                            </p>
                        </div>
                    </li>
                </ol>
            </div>
        </div>

        <!-- Add / Edit candidate modal (employees only; CandidateRequest fields) -->
        <div v-if="canManage && showCandidateModal" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div class="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div class="px-5 py-4 border-b flex items-center justify-between sticky top-0 bg-white z-10">
                    <h3 class="font-bold text-lg">{{ editingCandidateId ? 'Edit Candidate' : 'Add Product Candidate' }}</h3>
                    <button @click="closeCandidateModal" class="text-gray-400 hover:text-danger" :disabled="savingCandidate">
                        <icon-x class="w-5 h-5" />
                    </button>
                </div>
                <div class="p-5 space-y-4">
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div class="col-span-2">
                            <label class="block text-sm font-semibold mb-1">Vendor</label>
                            <VendorPickerDropdown
                                :modelValue="selectedVendorId"
                                :options="vendorOptions"
                                placeholder="Select vendor..."
                                :disabled="savingCandidate || creatingVendor"
                                @update:modelValue="onVendorIdSelect"
                                @add-vendor="openAddVendorModal"
                            />
                        </div>
                        <div class="col-span-2">
                            <label class="block text-sm font-semibold mb-1">Brand Product Name</label>
                            <InventoryProductPickerDropdown
                                :modelValue="selectedInventoryId"
                                :custom-label="selectedInventoryId == null ? (candidateForm.brandProductName || '') : ''"
                                :options="vendorInventoryItems"
                                :loading="loadingVendorInventory"
                                :disabled="savingCandidate || !selectedVendorId"
                                :placeholder="selectedVendorId ? 'Select or type a new product...' : 'Select a vendor first'"
                                empty-message="No inventory items for this vendor. Type a name to use a new one."
                                @update:modelValue="selectedInventoryId = $event"
                                @select="onInventoryProductSelect"
                                @custom="onCustomBrandProductName"
                            />
                        </div>
                        <div>
                            <label class="block text-sm font-semibold mb-1">Brand Name</label>
                            <input v-model="candidateForm.brandName" class="form-input" :disabled="savingCandidate" />
                        </div>
                        <div>
                            <label class="block text-sm font-semibold mb-1">Status</label>
                            <SelectDropdown
                                :modelValue="candidateForm.status || ''"
                                :options="candidateStatusOptions"
                                placeholder="Select status..."
                                :disabled="savingCandidate"
                                @update:modelValue="candidateForm.status = $event"
                            />
                        </div>
                        <div>
                            <label class="block text-sm font-semibold mb-1">Item Price</label>
                            <input v-model.number="candidateForm.price" type="number" min="0" step="0.01" class="form-input" :disabled="savingCandidate" />
                        </div>
                        <div>
                            <label class="block text-sm font-semibold mb-1">Tax (%)</label>
                            <input v-model.number="candidateForm.tax" type="number" class="form-input bg-gray-50" disabled title="Tax is fixed at 10.55%" />
                            <p class="text-xs text-gray-500 mt-1">Fixed at 10.55% and cannot be edited.</p>
                        </div>
                        <div>
                            <label class="block text-sm font-semibold mb-1">Quantity</label>
                            <input v-model.number="candidateForm.quantity" type="number" min="1" step="1" class="form-input" :disabled="savingCandidate" />
                        </div>
                        <div>
                            <label class="block text-sm font-semibold mb-1">Discount (%)</label>
                            <input v-model.number="candidateForm.discount" type="number" min="0" max="100" step="0.01" class="form-input" :disabled="savingCandidate" />
                        </div>
                        <div>
                            <label class="block text-sm font-semibold mb-1">SKU</label>
                            <input
                                v-model="candidateForm.sku"
                                class="form-input"
                                :class="{ 'border-danger': skuError }"
                                :disabled="savingCandidate"
                                @input="skuError = ''"
                            />
                            <p v-if="skuError" class="text-danger text-sm mt-1">{{ skuError }}</p>
                            <p v-else class="text-xs text-gray-500 mt-1">Reuse a catalogue SKU to link that product, or enter a new SKU.</p>
                        </div>
                        <div class="col-span-2">
                            <label class="block text-sm font-semibold mb-1">Vendor URL</label>
                            <input v-model="candidateForm.vendorUrl" class="form-input" placeholder="https://vendor.com/product/..." :disabled="savingCandidate" />
                        </div>
                        <div>
                            <label class="block text-sm font-semibold mb-1">Shipping Class</label>
                            <SelectDropdown
                                :modelValue="candidateForm.shippingClass || ''"
                                :options="shippingClassSelectOptions"
                                placeholder="Select shipping class..."
                                :disabled="savingCandidate"
                                :allow-clear="true"
                                empty-label="No shipping class"
                                @update:modelValue="candidateForm.shippingClass = $event"
                            />
                        </div>
                        <div>
                            <label class="block text-sm font-semibold mb-1">Lead Time (days)</label>
                            <input v-model.number="candidateForm.leadTime" type="number" min="0" step="1" class="form-input" :disabled="savingCandidate" />
                        </div>
                    </div>

                    <div class="space-y-3">
                        <label class="block text-sm font-semibold">Shipping Cost</label>
                        <div v-if="shippingCostMode === 'percent'" class="max-w-xs">
                            <div class="flex items-center gap-2">
                                <input
                                    type="number"
                                    class="form-input bg-gray-50 text-gray-700 cursor-not-allowed"
                                    :value="DEFAULT_SHIPPING_COST_PERCENT"
                                    disabled
                                    readonly
                                />
                                <span class="text-sm text-gray-500 shrink-0">%</span>
                            </div>
                            <p class="text-xs text-gray-500 mt-1">
                                Per unit: {{ formatMoney(shippingCostAmount) }}
                            </p>
                        </div>

                        <label class="flex items-start gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                class="form-checkbox mt-1"
                                :checked="shippingCostMode === 'custom'"
                                :disabled="savingCandidate || savingCost"
                                @change="toggleOverrideShippingCost"
                            />
                            <span class="flex-1">
                                <span class="text-sm font-medium text-gray-800">Override shipping cost or add multiple</span>
                                <span class="block text-xs text-gray-500">Replace the 10% default with custom shipping costs</span>
                            </span>
                        </label>

                        <div v-if="shippingCostMode === 'custom'">
                            <div class="rounded-lg border border-gray-200 overflow-hidden">
                                <div class="px-3 py-2.5 bg-gray-50 flex items-center justify-between gap-2">
                                    <div>
                                        <div class="text-sm font-semibold">Shipping Costs</div>
                                        <div class="text-xs text-gray-500">Shipping, handling, and other extras</div>
                                    </div>
                                    <button
                                        type="button"
                                        class="btn btn-sm btn-outline-primary gap-1"
                                        :disabled="savingCandidate || savingCost || showCostForm || !!editingCostId"
                                        @click="startAddCost"
                                    >
                                        <icon-plus class="w-3.5 h-3.5" /> Add Shipping Cost
                                    </button>
                                </div>
                                <div class="divide-y divide-gray-100">
                                    <div
                                        v-for="ac in modalAdditionalCosts"
                                        :key="ac.id"
                                        class="px-3 py-2.5 flex items-center gap-3 hover:bg-gray-50/80 transition-colors"
                                    >
                                        <template v-if="editingCostId === ac.id">
                                            <input
                                                v-model="costForm.name"
                                                class="form-input flex-1"
                                                :class="{ 'border-danger': costFormError }"
                                                placeholder="Name"
                                                :disabled="savingCost"
                                            />
                                            <input
                                                v-model.number="costForm.cost"
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                class="form-input w-28"
                                                :class="{ 'border-danger': costFormError }"
                                                placeholder="Cost"
                                                :disabled="savingCost"
                                            />
                                            <button type="button" class="btn btn-sm btn-primary" :disabled="savingCost" @click="saveCost">
                                                {{ savingCost ? '…' : 'Save' }}
                                            </button>
                                            <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="savingCost" @click="cancelCostForm">Cancel</button>
                                        </template>
                                        <template v-else>
                                            <div class="flex-1 min-w-0">
                                                <div class="text-sm font-medium truncate">{{ ac.name }}</div>
                                            </div>
                                            <div class="text-sm font-semibold tabular-nums">{{ formatMoney(ac.cost || 0) }}</div>
                                            <button
                                                type="button"
                                                class="p-1.5 rounded-md text-gray-400 hover:text-primary hover:bg-primary/10 transition-colors"
                                                title="Edit"
                                                :disabled="savingCost || showCostForm || !!editingCostId"
                                                @click="startEditCost(ac)"
                                            >
                                                <icon-edit class="w-4 h-4" />
                                            </button>
                                            <button
                                                type="button"
                                                class="p-1.5 rounded-md text-gray-400 hover:text-danger hover:bg-danger/10 transition-colors"
                                                title="Delete"
                                                :disabled="savingCost || deletingCostId === ac.id || showCostForm || !!editingCostId"
                                                @click="deleteCost(ac)"
                                            >
                                                <icon-trash-lines class="w-4 h-4" />
                                            </button>
                                        </template>
                                    </div>

                                    <div v-if="showCostForm && !editingCostId" class="px-3 py-2.5 flex items-center gap-3 bg-blue-50/40">
                                        <input
                                            v-model="costForm.name"
                                            class="form-input flex-1"
                                            :class="{ 'border-danger': costFormError }"
                                            placeholder="Name (e.g. Shipping)"
                                            :disabled="savingCost"
                                        />
                                        <input
                                            v-model.number="costForm.cost"
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            class="form-input w-28"
                                            :class="{ 'border-danger': costFormError }"
                                            placeholder="Cost"
                                            :disabled="savingCost"
                                        />
                                        <button type="button" class="btn btn-sm btn-primary" :disabled="savingCost" @click="saveCost">
                                            {{ savingCost ? '…' : 'Add' }}
                                        </button>
                                        <button type="button" class="btn btn-sm btn-outline-secondary" :disabled="savingCost" @click="cancelCostForm">Cancel</button>
                                    </div>

                                    <div v-if="!modalAdditionalCosts.length && !showCostForm" class="px-3 py-4 text-sm text-gray-500 text-center">
                                        No shipping costs yet.
                                    </div>
                                </div>
                                <p v-if="costFormError" class="px-3 py-2 text-danger text-xs">{{ costFormError }}</p>
                            </div>
                        </div>
                    </div>
                    <p class="text-xs text-gray-500">
                        Images are uploaded from the candidate card after saving (max {{ MAX_CANDIDATE_IMAGES }} per candidate).
                    </p>
                </div>
                <div class="px-5 py-3 border-t flex justify-end gap-2 sticky bottom-0 bg-white">
                    <button class="btn btn-outline-secondary" :disabled="savingCandidate" @click="closeCandidateModal">Cancel</button>
                    <button v-if="editingCandidateId && canManage" class="btn btn-secondary" :disabled="savingCandidate || !hasCataloguePermission" @click="saveCandidate(true)" :title="!hasCataloguePermission ? 'You do not have permission to sync with the catalogue.' : ''">
                        Sync with catalogue
                    </button>
                    <button class="btn btn-primary" :disabled="savingCandidate" @click="saveCandidate(false)">
                        {{ savingCandidate ? 'Saving…' : editingCandidateId ? 'Save Changes' : 'Add Candidate' }}
                    </button>
                </div>
            </div>
        </div>
    </div>
    <div v-else-if="!loading" class="p-10 text-center text-gray-500">Procurement line not found.</div>
    <div v-else class="p-10 text-center text-gray-500">
        <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
        <div class="mt-4">Loading line...</div>
    </div>

    <!-- Add Vendor (secondary modal over candidate form) -->
    <div v-if="canManage && showAddVendorModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
        <div class="bg-white rounded-xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div class="px-5 py-4 border-b flex items-center justify-between sticky top-0 bg-white z-10">
                <h3 class="font-bold text-lg">Add Vendor</h3>
                <button type="button" class="text-gray-400 hover:text-danger" :disabled="creatingVendor" @click="closeAddVendorModal">
                    <icon-x class="w-5 h-5" />
                </button>
            </div>
            <div class="p-5 space-y-3">
                <div>
                    <label class="block text-sm font-semibold mb-1">Vendor Name <span class="text-rose-500">*</span></label>
                    <input v-model="addVendorForm.name" class="form-input" :class="{ 'border-danger': addVendorError }" :disabled="creatingVendor" placeholder="e.g. Visual Comfort" />
                </div>
                <div>
                    <label class="block text-sm font-semibold mb-1">Email</label>
                    <input v-model="addVendorForm.email" type="email" class="form-input" :disabled="creatingVendor" placeholder="vendor@example.com" />
                </div>
                <div>
                    <label class="block text-sm font-semibold mb-1">Phone Number</label>
                    <input v-model="addVendorForm.phoneNumber" type="tel" class="form-input" :disabled="creatingVendor" placeholder="e.g. (800) 555-0101" />
                </div>
                <div>
                    <label class="block text-sm font-semibold mb-1">Website URL</label>
                    <input v-model="addVendorForm.websiteUrl" class="form-input" :disabled="creatingVendor" placeholder="https://" />
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block text-sm font-semibold mb-1">Discount (%)</label>
                        <input v-model.number="addVendorForm.discount" type="number" min="0" max="100" step="0.01" class="form-input" :disabled="creatingVendor" placeholder="0" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Discount Code</label>
                        <input v-model="addVendorForm.discountCode" class="form-input" :disabled="creatingVendor" placeholder="e.g. TRADE10" />
                    </div>
                </div>
                <div>
                    <label class="block text-sm font-semibold mb-1">Details</label>
                    <textarea v-model="addVendorForm.details" class="form-textarea" rows="2" :disabled="creatingVendor" placeholder="Vendor details..."></textarea>
                </div>
                <div>
                    <label class="block text-sm font-semibold mb-1">Notes</label>
                    <textarea v-model="addVendorForm.notes" class="form-textarea" rows="2" :disabled="creatingVendor" placeholder="Internal notes..."></textarea>
                </div>
                <p v-if="addVendorError" class="text-danger text-sm">{{ addVendorError }}</p>
            </div>
            <div class="px-5 py-3 border-t flex justify-end gap-2 sticky bottom-0 bg-white">
                <button type="button" class="btn btn-outline-secondary" :disabled="creatingVendor" @click="closeAddVendorModal">Cancel</button>
                <button type="button" class="btn btn-primary" :disabled="creatingVendor" @click="submitAddVendor">
                    {{ creatingVendor ? 'Saving…' : 'Add Vendor' }}
                </button>
            </div>
        </div>
    </div>

    <!-- Edit Line Modal -->
    <div v-if="showEditLine" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
        <div class="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div class="px-6 py-4 border-b flex items-center justify-between sticky top-0 bg-white">
                <h2 class="font-bold text-lg">Edit Line Item</h2>
                <button @click="showEditLine = false" class="text-gray-400 hover:text-gray-600"><icon-x class="w-5 h-5" /></button>
            </div>
            <div class="p-6 space-y-4">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-semibold mb-1">Item Name</label>
                        <input v-model="editLineForm.name" type="text" class="form-input" />
                    </div>
                    <div v-if="canManage">
                        <label class="block text-sm font-semibold mb-1">Custom Name</label>
                        <input
                            v-model="editLineForm.customName"
                            type="text"
                            class="form-input"
                            placeholder="e.g. Handshower diverter trim"
                        />
                        <p class="text-xs text-gray-400 mt-1">Shown in the room table instead of the catalogue name.</p>
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Drawing Tag</label>
                        <input v-model="editLineForm.drawingTag" type="text" class="form-input" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Quantity</label>
                        <input v-model.number="editLineForm.quantity" type="number" min="1" class="form-input" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Unit Price</label>
                        <input v-model.number="editLineForm.price" type="number" min="0" step="0.01" class="form-input" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Unit</label>
                        <input v-model="editLineForm.unit" type="text" class="form-input" placeholder="e.g. pcs" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">SKU</label>
                        <input v-model="editLineForm.sku" type="text" class="form-input" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Brand Name</label>
                        <input v-model="editLineForm.brandName" type="text" class="form-input" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Brand Product Name</label>
                        <input v-model="editLineForm.brandProductName" type="text" class="form-input" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Category</label>
                        <select v-model="editLineForm.categoryId" class="form-select" @change="editLineForm.subcategoryId = null" :disabled="loadingEditCategories">
                            <option :value="null">{{ loadingEditCategories ? 'Loading...' : '— Select category —' }}</option>
                            <optgroup v-for="svc in editCategoryTree" :key="svc.serviceType" :label="svc.serviceType">
                                <option v-for="cat in svc.categories" :key="cat.categoryId" :value="cat.categoryId">
                                    {{ cat.name }}
                                </option>
                            </optgroup>
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Subcategory</label>
                        <select v-model="editLineForm.subcategoryId" class="form-select" :disabled="!editLineForm.categoryId">
                            <option :value="null">— Select subcategory —</option>
                            <option v-for="sub in activeEditSubcategories" :key="sub.subcategoryId" :value="sub.subcategoryId">
                                {{ sub.name }}
                            </option>
                        </select>
                    </div>
                </div>
            </div>
            <div class="px-6 py-4 border-t flex justify-end gap-2 sticky bottom-0 bg-white">
                <button class="btn btn-outline-secondary" :disabled="savingLine" @click="showEditLine = false">Cancel</button>
                <button class="btn btn-primary" :disabled="savingLine" @click="saveEditLine">
                    {{ savingLine ? 'Saving…' : 'Save Changes' }}
                </button>
            </div>
        </div>
    </div>

</template>

<script lang="ts" setup>
import { computed, ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import { useMeta } from '@/composables/use-meta';
import {
    statusBadgeClass,
    exceptionBadgeClass,
    formatMoney,
    formatMoneyExact,
    fetchCategoryNameMap,
    mapProcurementItemToLine,
    mapProcurementCandidate,
    lineDisplayName,
    calcLineCompletion,
    canSplitLine,
    getApprovedCandidate,
    MAX_CANDIDATE_IMAGES,
    SHIPPING_COST_NAME,
    DEFAULT_SHIPPING_COST_PERCENT,
    isShippingCostName,
    computeShippingCostPerUnit,
    calcCandidatePricing,
    type Candidate,
    type CandidateRequest,
    type AdditionalCost,
    type ProcurementLine,
} from './mock-data';
import api from '@/services/request-interceptor';
import SecureImage from '@/components/SecureImage.vue';
import websocketService from '@/services/websocket.service';
import { formatUtcIsoForLocalDisplay } from '@/utils/utc-datetime';
import { isSkuDuplicateError, SKU_DUPLICATE_MESSAGE } from '@/utils/sku-duplicate';
import { isApiProxiedFileUrl, toApiFileRequestUrl } from '@/utils/file-url';
import {
    canManageProcurement,
    canApproveProcurementCandidate,
    canUploadProcurementItemAttachment,
    canManageCatalogue,
} from '@/utils/permissions';
import {
    DEFAULT_FIELD_VISIBILITY,
    isCandidateFieldHidden,
    isItemFieldHidden,
    normalizeFieldVisibility,
    readSafeMode,
    shouldRestrictFields,
    type FieldVisibilitySettings,
} from './field-visibility';

interface ProcurementItemHistoryEntry {
    id?: number | string;
    actionType?: string;
    description?: string;
    userId?: number;
    userName?: string;
    createdAt?: string;
}

import IconPlus from '@/components/icon/icon-plus.vue';
import IconEye from '@/components/icon/icon-eye.vue';
import IconCamera from '@/components/icon/icon-camera.vue';
import IconHorizontalDots from '@/components/icon/icon-horizontal-dots.vue';
import IconX from '@/components/icon/icon-x.vue';
import IconFolderPlus from '@/components/icon/icon-folder-plus.vue';
import IconFile from '@/components/icon/icon-file.vue';
import IconTrashLines from '@/components/icon/icon-trash-lines.vue';
import IconEdit from '@/components/icon/icon-edit.vue';
import IconCircleCheck from '@/components/icon/icon-circle-check.vue';
import VendorPickerDropdown from '@/components/VendorPickerDropdown.vue';
import InventoryProductPickerDropdown from '@/components/InventoryProductPickerDropdown.vue';
import SelectDropdown from '@/components/SelectDropdown.vue';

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
import '@suadelabs/vue3-multiselect/dist/vue3-multiselect.css';

useMeta({ title: 'Procurement Line' });

const route = useRoute();
const router = useRouter();
// Client-portal / contractor-portal mode is determined by which route we're mounted under.
// Contractor portal is detected from route path (most reliable — no inject needed).
// Each component fetches its own data directly from the public API.
const isContractorPortal = route.path.startsWith('/contractor/procurement/');
const contractorToken = isContractorPortal ? String(route.params.token || '') : '';

const isClient = !!route.params.uuid || isContractorPortal;
const isClientPortal = !!route.params.uuid && !isContractorPortal;
const safeMode = ref(false);
/** Staff write access: MANAGE_PROCUREMENT, not on client or contractor portal route. */
const isStaffManager = computed(() => canManageProcurement() && !isContractorPortal && !isClient);
/** Write operations — disabled in Safe Mode. */
const canManage = computed(() => isStaffManager.value && !safeMode.value);
const hasCataloguePermission = computed(() => canManageCatalogue() && !isContractorPortal && !isClient && !safeMode.value);
/** Clients may select (approve) candidates / upload item attachments without MANAGE. Locked in Safe Mode. */
const canApproveCandidate = computed(() => !isContractorPortal && !safeMode.value && canApproveProcurementCandidate());
/** Staff only — shortlist is an internal workflow; clients never see it. */
const canSelectCandidate = computed(() => canManage.value);
const canUploadItemAttachment = computed(() => !isContractorPortal && !safeMode.value && canUploadProcurementItemAttachment());
const workspaceId = String(route.params.workspaceId || '');
const roomId = String(route.params.roomId || route.params.roomUuid);
const lineId = String(route.params.lineId || route.params.lineUuid);
const sheetParam = isContractorPortal ? contractorToken : (isClient ? String(route.params.uuid) : workspaceId);

const workspace = ref<any>(null);
const room = ref<any>(null);
const line = ref<ProcurementLine | null>(null);
const loading = ref(true);
let messagesSubscription: { unsubscribe: () => void } | null = null;
const fieldVisibility = ref<FieldVisibilitySettings>({
    ...DEFAULT_FIELD_VISIBILITY,
    hiddenItemFields: [],
    hiddenCandidateFields: [],
});
const restrictFields = computed(() =>
    shouldRestrictFields({ isClient: isClientPortal, safeMode: safeMode.value && !isClientPortal && !isContractorPortal })
);
const showItemField = (key: string) => !restrictFields.value || !isItemFieldHidden(fieldVisibility.value, key);
const showCandidateField = (key: string) => !restrictFields.value || !isCandidateFieldHidden(fieldVisibility.value, key);
/** Margin / Discount are opaque to client, contractor, and Safe Mode; staff (normal mode) respect visibility settings. */
const showMarginField = computed(
    () => !isClientPortal && !isContractorPortal && !safeMode.value && showCandidateField('margin')
);
const showDiscountField = computed(
    () => !isClientPortal && !isContractorPortal && !safeMode.value && showCandidateField('discount')
);

const basePath = computed(() => {
    if (!workspace.value) return '';
    if (isContractorPortal) {
        return `/contractor/procurement/${contractorToken}`;
    }
    return isClient ? `/client/procurement/${workspace.value.uuid}` : `/apps/procurement/workspaces/${workspace.value.id}`;
});

const fetchLine = async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) loading.value = true;
    try {
        const fetchCategoryReq = isContractorPortal ? Promise.resolve({} as Record<number, string>) : fetchCategoryNameMap();
        let data;

        if (isContractorPortal) {
            // Always fetch directly from the public endpoint (no auth needed, no inject).
            const response = await api.get(`/api/v1/contractor/procurements/public/${contractorToken}`);
            data = response.data;
        } else if (isClient) {
            const response = await api.get(`/api/v1/clients/procurements/${sheetParam}`);
            data = response.data;
        } else {
            const response = await api.get(`/api/v1/procurements/${sheetParam}`);
            data = response.data;
        }

        const categoryNames = await fetchCategoryReq;
        fieldVisibility.value = normalizeFieldVisibility(data.clientFieldVisibility);
        safeMode.value = readSafeMode(data.id);

        outer: for (const p of data.procurementProjects || []) {
            for (const r of p.procurementRooms || []) {
                // For contractor portal, rooms come with UUIDs (same as client portal)
                if ((isClient ? String(r.uuid) : String(r.id)) !== roomId) continue;

                workspace.value = {
                    id: String(data.id),
                    uuid: data.uuid ? String(data.uuid) : '',
                    name: data.sheetName,
                    clientEmail: data.clientEmail || '',
                };
                room.value = { id: String(r.id), uuid: r.uuid ? String(r.uuid) : '', name: r.roomName };

                const items = r.procurementItems?.[0]?.procurementItems || [];
                const item = items.find((i: any) => (isClient ? String(i.uuid) : String(i.id)) === lineId);
                if (item) {
                    line.value = mapProcurementItemToLine(item, categoryNames, data.updatedAt);
                }
                break outer;
            }
        }
        if (!opts?.silent) loading.value = false;
    } catch (e: any) {
        if (e.message?.includes('Client portal session expired') || e.message?.includes('redirecting to login')) {
            return;
        }
        console.error(e);
        if (!opts?.silent) {
            workspace.value = null;
            room.value = null;
            line.value = null;
            loading.value = false;
        }
    }
};

const openSecureFile = async (url: string) => {
    if (!url) return;
    const requestUrl = toApiFileRequestUrl(url) || url;
    // External non-GCS links can open directly; everything else goes through the API proxy.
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

const candidateView = ref<'cards' | 'compare'>('cards');
const isMobileViewport = ref(false);
let lineViewportMq: MediaQueryList | null = null;
const onLineViewportChange = () => {
    isMobileViewport.value = !!lineViewportMq?.matches;
};
const showCandidatesAsCards = computed(() => candidateView.value === 'cards' || isMobileViewport.value);

onMounted(async () => {
    lineViewportMq = window.matchMedia('(max-width: 767px)');
    onLineViewportChange();
    lineViewportMq.addEventListener('change', onLineViewportChange);

    await fetchLine();
    await fetchComments();
    await subscribeProcurementMessages();

    // Deep-link from email (?tab=comments): open Comments and strip the query so refresh stays clean
    if (route.query.tab === 'comments') {
        activeTab.value = 'comments';
        await scrollCommentsToBottom();
        const { tab: _tab, ...rest } = route.query;
        router.replace({ query: rest });
    }
    if (activeTab.value === 'activity') {
        await fetchHistory();
    }
    // Always load candidates so Completion / Split visibility stay accurate
    // For contractor portal, candidates are already embedded in the public payload - skip the auth-protected call
    if (!isContractorPortal) {
        await fetchCandidates({ silent: activeTab.value !== 'candidates' });
    }

    // Room table "Edit Item" opens this page with ?edit=1
    if (route.query.edit === '1' && canManage.value) {
        openEditLine();
        const { edit: _edit, ...rest } = route.query;
        router.replace({ query: rest });
    }

    // Room table approved/candidate click opens edit dialog with ?editCandidate=<id>
    const editCandidateId = route.query.editCandidate ? String(route.query.editCandidate) : '';
    if (editCandidateId && canManage.value && line.value) {
        const candidate = line.value.candidates?.find((c) => String(c.id) === editCandidateId);
        if (candidate) {
            await openEditCandidate(candidate);
        }
        const { editCandidate: _ec, ...rest } = route.query;
        router.replace({ query: rest });
    }
    
    // Always fetch attachments on mount to initialize the tab badge count correctly
    // Contractor portal: use public endpoint (no auth needed)
    if (activeTab.value !== 'attachments') {
        fetchAttachments();
    }
    fetchCatalogueVendors();
});

onBeforeUnmount(() => {
    messagesSubscription?.unsubscribe();
    messagesSubscription = null;
    lineViewportMq?.removeEventListener('change', onLineViewportChange);
    if (attachmentSuccessTimer) clearTimeout(attachmentSuccessTimer);
    if (attachmentHighlightTimer) clearTimeout(attachmentHighlightTimer);
});


const loadingCandidates = ref(false);
const loadingHistory = ref(false);
const historyEntries = ref<ProcurementItemHistoryEntry[]>([]);

const tabs = computed(() => {
    const all = [
        { key: 'candidates', label: 'Candidates', badge: (line.value?.candidateCount ?? line.value?.candidates.length) || 0 },
        { key: 'pricing', label: 'Pricing', badge: undefined },
        { key: 'approvals', label: 'Approvals', badge: 1 },
        { key: 'comments', label: 'Comments', badge: comments.value.length },
        { key: 'attachments', label: 'Attachments', badge: attachments.value.length || line.value?.attachmentsCount || 0 },
        { key: 'activity', label: 'Activity', badge: historyEntries.value.length || undefined },
    ];
    // Contractor portal: read-only view — hide internal workflow tabs.
    if (isContractorPortal) {
        return all.filter((t) => !['approvals', 'comments', 'activity'].includes(t.key));
    }
    return all;
});
const activeTab = ref<'candidates' | 'pricing' | 'approvals' | 'comments' | 'attachments' | 'activity'>(
    route.query.tab === 'comments' ? (isContractorPortal ? 'candidates' : 'comments') : 'candidates',
);

const showCandidateModal = ref(false);
const editingCandidateId = ref<string | null>(null);
const savingCandidate = ref(false);
const skuError = ref('');
const approvingCandidateId = ref<string | null>(null);
const selectingCandidateId = ref<string | null>(null);
const uploadingCandidateId = ref<string | null>(null);
/** Per-candidate main-image zoom: false = fit (contain), true = fill (cover). */
const candidateImageZoomed = ref<Record<string, boolean>>({});
const isCandidateImageZoomed = (candidateId: string) => !!candidateImageZoomed.value[candidateId];
const toggleCandidateImageZoom = (candidateId: string) => {
    candidateImageZoomed.value = {
        ...candidateImageZoomed.value,
        [candidateId]: !candidateImageZoomed.value[candidateId],
    };
};
const deletingCandidateId = ref<string | null>(null);
const newComment = ref('');

/** Dedicated candidates list from GET /api/v1/procurements/items/{itemId}/candidates */
const applyCandidatesPayload = (raw: any[]) => {
    const candidates = (Array.isArray(raw) ? raw : []).map(mapProcurementCandidate);
    const approved = candidates.find((c) => c.isApproved);
    if (!line.value) return;
    line.value.candidates = candidates;
    line.value.candidateCount = candidates.length;
    line.value.approvedCandidateId = approved?.id;
    line.value.completion = calcLineCompletion(line.value.quantity || 0, approved?.quantity);
    line.value.selectedPrice = approved ? approved.price || 0 : 0;
    line.value.approvedVariance = approved ? (approved.variance ?? null) : null;
    line.value.approvedTotalCost = approved ? (approved.totalCost ?? null) : null;
    line.value.approvedMargin = approved ? (approved.margin ?? null) : null;
    if (approved) {
        line.value.brandName = approved.brandName || line.value.brandName;
        line.value.brandProductName = approved.brandProductName || line.value.brandProductName;
        line.value.sku = approved.sku || line.value.sku;
    }
    // Keep modal cost list in sync if the same candidate is being edited
    if (editingCandidateId.value && shippingCostMode.value === 'custom') {
        const current = candidates.find((c) => c.id === editingCandidateId.value);
        if (current) modalAdditionalCosts.value = [...(current.additionalCosts || [])];
    }
};

const fetchCandidates = async (opts?: { silent?: boolean }) => {
    const itemId = line.value?.id || lineId;
    if (!itemId || itemId === 'undefined') return;
    // Contractor portal: candidates are embedded in the public payload; skip auth-protected API call
    if (isContractorPortal) return;

    if (!opts?.silent) loadingCandidates.value = true;
    try {
        const { data } = await api.get(`/api/v1/procurements/items/${itemId}/candidates`);
        applyCandidatesPayload(Array.isArray(data) ? data : []);
    } catch (e) {
        // Keep whatever we already have (initial item payload or last good refresh)
        console.error(e);
    } finally {
        if (!opts?.silent) loadingCandidates.value = false;
    }
};

/** Activity timeline from GET /api/v1/procurements/items/{itemId}/history */
const fetchHistory = async () => {
    const itemId = line.value?.id || lineId;
    if (!itemId || itemId === 'undefined') return;

    loadingHistory.value = true;
    try {
        const { data } = await api.get(`/api/v1/procurements/items/${itemId}/history`);
        historyEntries.value = Array.isArray(data) ? data : [];
    } catch (e) {
        console.error(e);
        historyEntries.value = [];
    } finally {
        loadingHistory.value = false;
    }
};

const formatHistoryTime = (iso: string | undefined | null) =>
    formatUtcIsoForLocalDisplay(iso, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });

const historyInitials = (name?: string | null) => {
    const label = (name || '').trim();
    if (!label) return '?';
    if (label.includes('@')) return label.slice(0, 2).toUpperCase();
    return (
        label
            .split(/\s+/)
            .filter(Boolean)
            .map((n) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase() || '?'
    );
};

const formatActionType = (action?: string | null) => {
    if (!action) return '';
    return action.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
};

const historyUserName = (entry: any) => {
    const name = entry.userName || '';
    if (name.toUpperCase() === 'CLIENT' || String(entry.userRole || '').toUpperCase() === 'CLIENT') {
        // Prefer per-entry identity (email when BE sends it) over workspace-level clientEmail.
        if (name && name.toUpperCase() !== 'CLIENT') {
            return name;
        }
        return workspace.value?.clientEmail || name || 'Client';
    }
    return name || 'Unknown user';
};

const candidateStatusOptions = ['Not Started', 'Sourcing', 'Client Review Needed', 'Client Selected', 'Revision Requested', 'Approved'];
const shippingClassSelectOptions = [
    { value: 'Parcel', label: 'Parcel', description: 'Small package / standard carrier' },
    { value: 'LTL', label: 'LTL', description: 'Less-than-truckload freight' },
    { value: 'Freight', label: 'Freight', description: 'Full freight shipment' },
    { value: 'White Glove', label: 'White Glove', description: 'Delivery, unpacking & placement' },
    { value: 'Oversized', label: 'Oversized', description: 'Large or specialty handling' },
];

const DEFAULT_CANDIDATE_TAX = 10.55;

const emptyCandidateForm = (): CandidateRequest => ({
    brandName: '',
    brandProductName: '',
    status: 'Not Started',
    price: 0,
    quantity: 1,
    discount: 0,
    tax: DEFAULT_CANDIDATE_TAX,
    sku: '',
    vendorUrl: '',
    shippingClass: '',
    leadTime: null,
    vendor: '',
    syncWithCatalogue: false,
    inventoryId: null,
});

const candidateForm = ref<CandidateRequest>(emptyCandidateForm());
/** Modal cost rows — percent mode keeps a single Shipping Cost; custom mode allows multiple. */
const modalAdditionalCosts = ref<AdditionalCost[]>([]);
/** `percent` = % of unit price (default 10%); `custom` = multi-row Shipping Costs panel. */
const shippingCostMode = ref<'percent' | 'custom'>('percent');
/** Fixed at 10% — not user-editable. */
const shippingCostPercent = DEFAULT_SHIPPING_COST_PERCENT;
const shippingCostAmount = computed(() =>
    computeShippingCostPerUnit(candidateForm.value.price, shippingCostPercent)
);

const showCostForm = ref(false);
const editingCostId = ref<string | null>(null);
const savingCost = ref(false);
const deletingCostId = ref<string | null>(null);
const costFormError = ref('');
const costForm = ref<{ name: string; cost: number | null }>({ name: '', cost: null });

const resetCostForm = () => {
    showCostForm.value = false;
    editingCostId.value = null;
    costFormError.value = '';
    costForm.value = { name: '', cost: null };
    savingCost.value = false;
};

const syncShippingCostInModal = () => {
    if (shippingCostMode.value !== 'percent') return;
    const amount = shippingCostAmount.value;
    const existing = modalAdditionalCosts.value.find((ac) => isShippingCostName(ac.name));
    modalAdditionalCosts.value = [
        {
            id: existing?.id || `temp-shipping-${Date.now()}`,
            name: SHIPPING_COST_NAME,
            cost: amount,
        },
    ];
};

const onShippingCostModeChange = () => {
    resetCostForm();
    if (shippingCostMode.value === 'percent') {
        syncShippingCostInModal();
        return;
    }
    // Override mode starts empty — user adds shipping costs explicitly (no default row).
    modalAdditionalCosts.value = [];
};

/** Checkbox: checked = override 10% default with custom shipping costs. */
const toggleOverrideShippingCost = (e: Event) => {
    if (savingCandidate.value || savingCost.value) return;
    const checked = (e.target as HTMLInputElement).checked;
    shippingCostMode.value = checked ? 'custom' : 'percent';
    onShippingCostModeChange();
};

const startAddCost = () => {
    editingCostId.value = null;
    costFormError.value = '';
    costForm.value = { name: '', cost: null };
    showCostForm.value = true;
};

const startEditCost = (ac: AdditionalCost) => {
    showCostForm.value = false;
    editingCostId.value = ac.id;
    costFormError.value = '';
    costForm.value = { name: ac.name || '', cost: ac.cost ?? 0 };
};

const cancelCostForm = () => {
    if (savingCost.value) return;
    resetCostForm();
};

const saveCost = async () => {
    if (!canManage.value || shippingCostMode.value !== 'custom') return;
    const name = costForm.value.name?.trim() || '';
    const cost = costForm.value.cost;
    if (!name || cost == null || Number.isNaN(Number(cost)) || Number(cost) < 0) {
        costFormError.value = 'Enter a name and a valid cost.';
        return;
    }
    costFormError.value = '';

    const isEditCost = !!editingCostId.value;
    const numericCost = Number(cost);

    if (editingCandidateId.value) {
        savingCost.value = true;
        const payload = { name, cost: numericCost };
        try {
            if (isEditCost) {
                await api.put(`/api/v1/procurements/candidates/costs/${editingCostId.value}`, payload);
            } else {
                await api.post(`/api/v1/procurements/candidates/${editingCandidateId.value}/costs`, payload);
            }
            resetCostForm();
            await fetchCandidates({ silent: true });
            Swal.fire({
                title: isEditCost ? 'Cost updated' : 'Cost added',
                icon: 'success',
                timer: 900,
                timerProgressBar: true,
                showConfirmButton: false,
                width: 320,
            });
        } catch (e: any) {
            const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to save shipping cost.';
            Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
        } finally {
            savingCost.value = false;
        }
    } else {
        if (isEditCost) {
            const index = modalAdditionalCosts.value.findIndex((ac) => ac.id === editingCostId.value);
            if (index !== -1) {
                modalAdditionalCosts.value[index] = {
                    ...modalAdditionalCosts.value[index],
                    name,
                    cost: numericCost,
                };
            }
        } else {
            modalAdditionalCosts.value.push({
                id: 'temp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
                name,
                cost: numericCost,
            });
        }
        resetCostForm();
    }
};

const deleteCost = async (ac: AdditionalCost) => {
    if (!canManage.value || deletingCostId.value || shippingCostMode.value !== 'custom') return;
    const confirm = await Swal.fire({
        title: 'Delete shipping cost?',
        text: `Remove “${ac.name || 'this cost'}”?`,
        showCancelButton: true,
        confirmButtonText: 'Delete',
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#e7515a',
        width: 400,
    });
    if (!confirm.isConfirmed) return;

    if (!editingCandidateId.value || (ac.id && String(ac.id).startsWith('temp'))) {
        modalAdditionalCosts.value = modalAdditionalCosts.value.filter((cost) => cost.id !== ac.id);
        return;
    }

    deletingCostId.value = ac.id;
    try {
        await api.delete(`/api/v1/procurements/candidates/costs/${ac.id}`);
        await fetchCandidates({ silent: true });
        Swal.fire({
            title: 'Cost deleted',
            icon: 'success',
            timer: 900,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 320,
        });
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to delete shipping cost.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        deletingCostId.value = null;
    }
};

const catalogueVendors = ref<any[]>([]);
const creatingVendor = ref(false);
const selectedVendorId = ref<number | null>(null);
const selectedInventoryId = ref<number | null>(null);
const vendorInventoryItems = ref<InventoryProductOption[]>([]);
const loadingVendorInventory = ref(false);
const showAddVendorModal = ref(false);
const addVendorError = ref('');
const emptyAddVendorForm = () => ({
    name: '',
    email: '',
    websiteUrl: '',
    phoneNumber: '',
    details: '',
    discount: 0,
    discountCode: '',
    notes: '',
});
const addVendorForm = ref(emptyAddVendorForm());

const vendorOptions = computed(() =>
    (catalogueVendors.value || [])
        .filter((v) => v?.id != null && v?.name)
        .map((v) => ({ id: Number(v.id), name: String(v.name) }))
);

const fetchCatalogueVendors = async () => {
    if (!canManage.value) return;
    try {
        const { data } = await api.get('/api/v1/catalogue/vendors');
        catalogueVendors.value = Array.isArray(data) ? data : [];
    } catch (e) {
        console.error('Failed to load catalogue vendors', e);
    }
};

const resetVendorProductState = () => {
    selectedVendorId.value = null;
    selectedInventoryId.value = null;
    vendorInventoryItems.value = [];
    loadingVendorInventory.value = false;
};

const mapInventoryResponse = (data: any): InventoryProductOption[] => {
    const raw = Array.isArray(data) ? data : data?.inventory || data?.items || [];
    if (!Array.isArray(raw)) return [];

    const pickNumber = (value: unknown): number | undefined => {
        if (value == null || value === '') return undefined;
        const n = typeof value === 'number' ? value : Number(value);
        return Number.isFinite(n) ? n : undefined;
    };

    return raw
        .filter((item: any) => item?.id != null)
        .map((item: any) => {
            // Catalogue stores vendor cost as vendorPrice; retail/line price is a separate field.
            // Prefer a positive vendorPrice, then a positive price, then whichever is present.
            const vendorPrice = pickNumber(item.vendorPrice) ?? pickNumber(item.vendorCost);
            const listPrice = pickNumber(item.price) ?? pickNumber(item.unitPrice) ?? pickNumber(item.cost);
            const unitPrice =
                vendorPrice != null && vendorPrice > 0
                    ? vendorPrice
                    : listPrice != null && listPrice > 0
                      ? listPrice
                      : vendorPrice ?? listPrice;

            return {
                id: Number(item.id),
                name: item.name || '',
                brandProductName: item.brandProductName || item.name || '',
                brandName: item.brandName || '',
                sku: item.sku || '',
                price: unitPrice,
                vendorPrice: unitPrice,
                tax: pickNumber(item.tax) ?? null,
                vendorUrl: item.vendorUrl || '',
                shippingClass: item.shippingClass || '',
                leadTime:
                    item.leadTime == null || item.leadTime === ''
                        ? item.leadTimeDays == null || item.leadTimeDays === ''
                            ? null
                            : Number(item.leadTimeDays)
                        : Number(item.leadTime),
            };
        });
};

const fetchVendorInventory = async (vendorId: number) => {
    loadingVendorInventory.value = true;
    vendorInventoryItems.value = [];
    try {
        const { data } = await api.get(`/api/v1/inventory/vendor/${vendorId}`);
        vendorInventoryItems.value = mapInventoryResponse(data);
    } catch (e) {
        console.error('Failed to load vendor inventory', e);
        vendorInventoryItems.value = [];
    } finally {
        loadingVendorInventory.value = false;
    }
};

/** Read vendor discount as a primitive — never mutates catalogueVendors / vendor objects. */
const readVendorDiscount = (vendorId: number | null): number => {
    if (vendorId == null) return 0;
    const vendor = catalogueVendors.value.find((v) => Number(v.id) === vendorId);
    if (vendor == null || vendor.discount == null || vendor.discount === '') return 0;
    const n = typeof vendor.discount === 'number' ? vendor.discount : Number(vendor.discount);
    return Number.isFinite(n) ? n : 0;
};

const onVendorIdSelect = async (vendorId: number | null) => {
    selectedVendorId.value = vendorId;
    selectedInventoryId.value = null;
    vendorInventoryItems.value = [];
    candidateForm.value.brandProductName = '';

    if (vendorId == null) {
        candidateForm.value.vendor = '';
        return;
    }

    const vendor = catalogueVendors.value.find((v) => Number(v.id) === vendorId);
    candidateForm.value.vendor = vendor?.name || '';
    if (vendor?.websiteUrl) {
        candidateForm.value.vendorUrl = vendor.websiteUrl;
    }
    await fetchVendorInventory(vendorId);
};

const onInventoryProductSelect = (item: InventoryProductOption | null) => {
    if (!item) {
        // Cleared selection (None) — drop inventory link but leave other fields editable
        candidateForm.value.brandProductName = '';
        candidateForm.value.inventoryId = null;
        return;
    }
    candidateForm.value.inventoryId = item.id;
    candidateForm.value.brandProductName = item.brandProductName || item.name || '';
    candidateForm.value.brandName = item.brandName || '';
    const unitPrice =
        item.vendorPrice != null && Number.isFinite(Number(item.vendorPrice))
            ? Number(item.vendorPrice)
            : item.price != null && Number.isFinite(Number(item.price))
              ? Number(item.price)
              : 0;
    candidateForm.value.price = unitPrice;
    candidateForm.value.tax = DEFAULT_CANDIDATE_TAX;
    candidateForm.value.sku = item.sku || '';
    candidateForm.value.vendorUrl = item.vendorUrl || '';
    candidateForm.value.shippingClass = item.shippingClass || '';
    candidateForm.value.leadTime = item.leadTime ?? null;
    // One-way auto-fill: copy vendor discount into local candidate form only
    candidateForm.value.discount = readVendorDiscount(selectedVendorId.value);
    skuError.value = '';
};

/** Free-typed brand product name (not from inventory) — no autofill of other fields. */
const onCustomBrandProductName = (name: string) => {
    selectedInventoryId.value = null;
    candidateForm.value.inventoryId = null;
    candidateForm.value.brandProductName = name;
};

const openAddVendorModal = () => {
    addVendorError.value = '';
    addVendorForm.value = emptyAddVendorForm();
    showAddVendorModal.value = true;
};

const closeAddVendorModal = () => {
    if (creatingVendor.value) return;
    showAddVendorModal.value = false;
    addVendorError.value = '';
};

const submitAddVendor = async () => {
    const name = addVendorForm.value.name.trim();
    if (!name) {
        addVendorError.value = 'Vendor name is required.';
        return;
    }
    addVendorError.value = '';
    creatingVendor.value = true;
    try {
        const discountRaw = addVendorForm.value.discount;
        const discount =
            typeof discountRaw === 'number' && Number.isFinite(discountRaw) ? discountRaw : 0;
        const { data } = await api.post('/api/v1/catalogue/vendors', {
            name,
            email: addVendorForm.value.email.trim() || undefined,
            websiteUrl: addVendorForm.value.websiteUrl.trim() || undefined,
            phoneNumber: addVendorForm.value.phoneNumber.trim() || undefined,
            details: addVendorForm.value.details.trim() || undefined,
            discount,
            discountCode: addVendorForm.value.discountCode.trim() || undefined,
            notes: addVendorForm.value.notes.trim() || undefined,
        });
        await fetchCatalogueVendors();
        const newId = data?.id != null ? Number(data.id) : catalogueVendors.value.find((v) => String(v.name).toLowerCase() === name.toLowerCase())?.id;
        showAddVendorModal.value = false;
        if (newId != null) {
            await onVendorIdSelect(Number(newId));
        }
        Swal.fire({
            title: 'Vendor added',
            icon: 'success',
            timer: 900,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 320,
        });
    } catch (e: any) {
        addVendorError.value = e?.response?.data?.description || e?.response?.data?.message || 'Failed to add vendor.';
    } finally {
        creatingVendor.value = false;
    }
};

const resolveVendorIdByName = (vendorName: string) => {
    if (!vendorName.trim()) return null;
    const match = catalogueVendors.value.find((v) => String(v.name).toLowerCase() === vendorName.trim().toLowerCase());
    return match?.id != null ? Number(match.id) : null;
};

const approvedCandidate = computed(() => getApprovedCandidate(line.value));
/** Live completion: approved candidate qty / item qty (may exceed 100%). */
const lineCompletion = computed(() => {
    if (!line.value) return 0;
    const approved = approvedCandidate.value;
    return calcLineCompletion(line.value.quantity || 0, approved?.quantity);
});
/** Approved candidate when present; otherwise none (KPIs / pricing stay empty until approval). */
const displayCandidate = computed(() => approvedCandidate.value || null);
const canSplitCurrentLine = computed(() => canSplitLine(line.value));
const itemBasePrice = computed(() => {
    if (line.value?.price != null && line.value.price > 0) return line.value.price;
    const qty = line.value?.quantity || 0;
    if (qty > 0) return (line.value?.allowance || 0) / qty;
    return line.value?.allowance || 0;
});
const variancePercent = computed(() => {
    const v = displayCandidate.value?.variance;
    if (v == null) return null;
    const base = itemBasePrice.value || 0;
    if (!base) return null;
    return Math.round((v / base) * 100);
});

const formatSignedMoney = (amount: number) => {
    const formatted = formatMoney(Math.abs(amount || 0));
    if (amount > 0) return `+${formatted}`;
    if (amount < 0) return `-${formatted}`;
    return formatted;
};

/** Pricing tab: unit-level breakdown — Total Cost excludes discount; margin is separate. */
const pricingBreakdown = computed(() => {
    const c = displayCandidate.value;
    const pricing = calcCandidatePricing({
        price: c?.price,
        quantity: c?.quantity,
        discount: c?.discount,
        tax: c?.tax,
        additionalCosts: c?.additionalCosts,
    });
    return {
        unitPrice: pricing.unitPrice,
        qty: pricing.qtyForUnit,
        discountPercent: pricing.discountPct,
        discountPerUnit: pricing.discountPerUnit,
        taxPercent: pricing.taxPct,
        taxPerUnit: pricing.taxPerUnit,
        shippingCostPerUnit: pricing.shippingCostPerUnit,
        additionalCostPerUnit: pricing.additionalCostPerUnit,
        costPerUnit: pricing.costPerUnit,
        margin: pricing.margin,
        // Always Cost Per Unit × displayed quantity (never a stale API totalCost).
        totalPrice: Math.round(pricing.costPerUnit * pricing.qtyForUnit * 100) / 100,
    };
});

const formatRelative = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (d === 0) return 'Today';
    if (d === 1) return 'Yesterday';
    return `${d} days ago`;
};

/** BE sends UTC; display in the browser's local timezone. */
const formatCommentTime = (iso: string | undefined | null) =>
    formatUtcIsoForLocalDisplay(iso, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });

/** JWT `jti` is the current user id (same pattern as Header / timesheet). */
const getCurrentUserId = (): number | null => {
    try {
        const token = localStorage.getItem('accessToken');
        if (!token) return null;
        const payload = JSON.parse(atob(token.split('.')[1]));
        const id = parseInt(payload.jti, 10);
        return Number.isFinite(id) ? id : null;
    } catch {
        return null;
    }
};

const currentUserId = getCurrentUserId();

const isClientSender = (c: any) => String(c?.senderRole || '').toUpperCase() === 'CLIENT';

const isOwnComment = (c: any) =>
    currentUserId != null && c?.senderId != null && Number(c.senderId) === currentUserId;

/** Clients: BE puts email in senderName; prefer per-message identity over workspace-level email. */
const commentSenderLabel = (c: any) => {
    if (isClientSender(c)) {
        return c.senderEmail || c.senderName || workspace.value?.clientEmail || 'Client';
    }
    return c.senderName || 'User';
};

const senderInitials = (c: any) => {
    const label = commentSenderLabel(c);
    if (label.includes('@')) {
        return label.slice(0, 2).toUpperCase();
    }
    return label
        .split(/\s+/)
        .filter(Boolean)
        .map((n: string) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || '?';
};

const comments = ref<any[]>([]);
const loadingComments = ref(false);
const postingComment = ref(false);
const commentsScrollEl = ref<HTMLElement | null>(null);

const scrollCommentsToBottom = async () => {
    await nextTick();
    const el = commentsScrollEl.value;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
};

const fetchComments = async () => {
    if (!workspace.value?.uuid) return;
    loadingComments.value = true;
    try {
        const response = await api.get(`/api/v1/procurements/${workspace.value.uuid}/messages`, {
            params: { pageNumber: 0, pageSize: 100, roomId: room.value?.id || roomId, itemId: line.value?.id || lineId },
        });
        comments.value = response.data?.messages || [];
        await scrollCommentsToBottom();
    } catch (e) {
        console.error(e);
    } finally {
        loadingComments.value = false;
    }
};

/** Append a sheet-broadcast message only when it belongs to this line item and isn't already shown. */
const handleIncomingProcurementMessage = (payload: any) => {
    if (!payload) return;

    const payloadRoomId = String(payload.roomId ?? '');
    const payloadItemId = String(payload.itemId ?? '');
    const currentRoomId = String(room.value?.id || roomId);
    const currentLineId = String(line.value?.id || lineId);
    if (payloadRoomId !== currentRoomId || payloadItemId !== currentLineId) return;

    const messageId = payload.id;
    if (messageId != null && comments.value.some((c) => String(c.id) === String(messageId))) return;

    comments.value.push(payload);
    scrollCommentsToBottom();
};

// Tab-driven data loads: comments scroll, candidates GET, history GET
watch(
    () => [candidateForm.value.price, candidateForm.value.quantity, showCandidateModal.value, shippingCostMode.value] as const,
    () => {
        // Percent mode follows unit price; custom Shipping Costs list is user-managed.
        if (showCandidateModal.value && shippingCostMode.value === 'percent') syncShippingCostInModal();
    }
);

watch(activeTab, async (tab) => {
    if (tab === 'comments') scrollCommentsToBottom();
    if (tab === 'candidates') await fetchCandidates();
    if (tab === 'activity') await fetchHistory();
});

const subscribeProcurementMessages = async () => {
    const uuid = workspace.value?.uuid;
    if (!uuid) return;

    try {
        if (!websocketService.isConnected()) {
            await websocketService.connect();
        }
        messagesSubscription?.unsubscribe();
        messagesSubscription = websocketService.subscribe(
            `/topic/procurements/${uuid}/messages`,
            handleIncomingProcurementMessage,
        );
    } catch (e) {
        console.error('Failed to subscribe to procurement messages:', e);
    }
};

const postComment = async () => {
    if (safeMode.value || !newComment.value.trim() || postingComment.value || !workspace.value?.uuid) return;

    postingComment.value = true;
    try {
        // UI update comes from the WebSocket broadcast of ProcurementMessageResponse (deduped by id).
        await api.post(`/api/v1/procurements/${workspace.value.uuid}/messages`, {
            message: newComment.value.trim(),
            roomId: Number(room.value?.id || roomId),
            itemId: Number(line.value?.id || lineId),
        });
        newComment.value = '';
    } catch (e: any) {
        const msg = e?.response?.data?.message || e?.response?.data?.description || 'Failed to post comment.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        postingComment.value = false;
    }
};

const attachments = ref<any[]>([]);
const loadingAttachments = ref(false);
const uploadingAttachment = ref(false);
const attachmentUploadSuccess = ref(false);
const newestAttachmentId = ref<number | string | null>(null);
const lineFileInput = ref<HTMLInputElement | null>(null);
let attachmentSuccessTimer: ReturnType<typeof setTimeout> | null = null;
let attachmentHighlightTimer: ReturnType<typeof setTimeout> | null = null;

const fetchAttachments = async (opts?: { silent?: boolean }) => {
    const itemId = line.value?.id;
    if (!itemId) return;
    if (!opts?.silent) loadingAttachments.value = true;
    try {
        let res;
        if (isContractorPortal) {
            // Use public contractor endpoint — no auth required
            res = await api.get(`/api/v1/contractor/procurements/public/${contractorToken}/items/${itemId}/attachments`);
        } else {
            res = await api.get(`/api/v1/procurements/items/${itemId}/attachments`);
        }
        attachments.value = Array.isArray(res.data) ? res.data : [];
    } catch (e) {
        console.error('Failed to load attachments', e);
    } finally {
        if (!opts?.silent) loadingAttachments.value = false;
    }
};

const showAttachmentUploadSuccess = (newId?: number | string | null) => {
    if (attachmentSuccessTimer) clearTimeout(attachmentSuccessTimer);
    if (attachmentHighlightTimer) clearTimeout(attachmentHighlightTimer);

    attachmentUploadSuccess.value = true;
    newestAttachmentId.value = newId ?? null;

    attachmentSuccessTimer = setTimeout(() => {
        attachmentUploadSuccess.value = false;
    }, 1800);

    if (newId != null) {
        attachmentHighlightTimer = setTimeout(() => {
            newestAttachmentId.value = null;
        }, 2600);
    }
};

const handleLineFileChange = async (e: Event) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!canUploadItemAttachment.value) return;
    const itemId = line.value?.id;
    if (!itemId) return;

    uploadingAttachment.value = true;
    attachmentUploadSuccess.value = false;
    const previousIds = new Set(attachments.value.map((a: any) => a.id));

    try {
        const form = new FormData();
        form.append('file', file);
        await api.post(`/api/v1/procurements/items/${itemId}/attachments`, form, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        await fetchAttachments({ silent: true });
        const added = attachments.value.find((a: any) => !previousIds.has(a.id));
        showAttachmentUploadSuccess(added?.id ?? null);
    } catch (e: any) {
        const msg = e?.response?.data?.message || 'Upload failed.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        uploadingAttachment.value = false;
        if (lineFileInput.value) lineFileInput.value.value = '';
    }
};

const deleteLineAttachment = async (attachmentId: number) => {
    const r = await Swal.fire({ title: 'Delete attachment?', showCancelButton: true, confirmButtonText: 'Delete', confirmButtonColor: '#e11d48', width: 380 });
    if (!r.isConfirmed) return;
    const itemId = line.value?.id;
    if (!itemId) return;
    try {
        await api.delete(`/api/v1/procurements/items/${itemId}/attachments/${attachmentId}`);
        attachments.value = attachments.value.filter((a: any) => a.id !== attachmentId);
    } catch (e) {
        Swal.fire({ title: 'Error', text: 'Failed to delete attachment.', icon: 'error', width: 400 });
    }
};

const buildCandidatePayload = (syncWithCatalogue: boolean = false): CandidateRequest => {
    const f = candidateForm.value;
    const payload: CandidateRequest = {
        brandName: f.brandName?.trim() || '',
        brandProductName: f.brandProductName?.trim() || '',
        status: f.status?.trim() || 'Not Started',
        price: typeof f.price === 'number' && !Number.isNaN(f.price) ? f.price : 0,
        quantity: typeof f.quantity === 'number' && !Number.isNaN(f.quantity) && f.quantity > 0 ? Math.floor(f.quantity) : 1,
        discount: typeof f.discount === 'number' && !Number.isNaN(f.discount) ? f.discount : 0,
        tax: DEFAULT_CANDIDATE_TAX,
        sku: f.sku?.trim() || '',
        vendorUrl: f.vendorUrl?.trim() || '',
        shippingClass: f.shippingClass?.trim() || '',
        vendor: f.vendor?.trim() || '',
        syncWithCatalogue: syncWithCatalogue,
        inventoryId: f.inventoryId || null,
    };
    if (f.leadTime != null && f.leadTime !== ('' as any) && !Number.isNaN(Number(f.leadTime))) {
        payload.leadTime = Number(f.leadTime);
    } else {
        payload.leadTime = null;
    }
    return payload;
};

const openAddCandidate = async () => {
    if (!canManage.value) return;
    editingCandidateId.value = null;
    skuError.value = '';
    resetCostForm();
    resetVendorProductState();
    modalAdditionalCosts.value = [];
    candidateForm.value = emptyCandidateForm();
    // Prefill candidate qty from the item quantity.
    const itemQty = Number(line.value?.quantity);
    candidateForm.value.quantity =
        Number.isFinite(itemQty) && itemQty > 0 ? Math.floor(itemQty) : 1;
    shippingCostMode.value = 'percent';
    syncShippingCostInModal();
    showCandidateModal.value = true;
    await fetchCatalogueVendors();
};

const openEditCandidate = async (c: Candidate) => {
    if (!canManage.value) return;
    editingCandidateId.value = c.id;
    skuError.value = '';
    resetCostForm();
    resetVendorProductState();
    const costs = [...(c.additionalCosts || [])];
    const shipping = costs.find((ac) => isShippingCostName(ac.name));
    const storedCost = shipping ? Number(shipping.cost) || 0 : 0;
    const defaultTenPct = computeShippingCostPerUnit(c.price, DEFAULT_SHIPPING_COST_PERCENT);
    const nonShippingCount = costs.filter((ac) => !isShippingCostName(ac.name)).length;
    // Multiple rows or a non-10% Shipping Cost → open the multi-cost Shipping Costs panel.
    const looksLikePercent =
        costs.length <= 1 &&
        nonShippingCount === 0 &&
        (!shipping || Math.abs(storedCost - defaultTenPct) < 0.02 || storedCost === 0);
    if (looksLikePercent) {
        shippingCostMode.value = 'percent';
        modalAdditionalCosts.value = shipping ? [{ ...shipping }] : [];
        syncShippingCostInModal();
    } else {
        shippingCostMode.value = 'custom';
        modalAdditionalCosts.value = costs;
    }
    candidateForm.value = {
        brandName: c.brandName || '',
        brandProductName: c.brandProductName || '',
        status: c.status || 'Not Started',
        price: c.price ?? 0,
        quantity: c.quantity ?? 1,
        discount: c.discount ?? 0,
        tax: DEFAULT_CANDIDATE_TAX,
        sku: c.sku || '',
        vendorUrl: c.vendorUrl || '',
        shippingClass: c.shippingClass || '',
        leadTime: c.leadTime,
        vendor: c.vendor || '',
        syncWithCatalogue: false,
        inventoryId: c.inventoryId ?? null,
    };
    showCandidateModal.value = true;
    await fetchCatalogueVendors();
    const vendorId = resolveVendorIdByName(c.vendor || '');
    if (vendorId != null) {
        selectedVendorId.value = vendorId;
        await fetchVendorInventory(vendorId);
        const byInventoryId =
            c.inventoryId != null
                ? vendorInventoryItems.value.find((item) => item.id === c.inventoryId)
                : null;
        const match =
            byInventoryId ||
            vendorInventoryItems.value.find(
                (item) =>
                    (item.brandProductName || item.name || '').toLowerCase() === (c.brandProductName || '').toLowerCase() ||
                    (!!c.sku && (item.sku || '').toLowerCase() === c.sku.toLowerCase())
            );
        if (match) {
            selectedInventoryId.value = match.id;
            candidateForm.value.inventoryId = match.id;
        } else if (c.inventoryId != null) {
            selectedInventoryId.value = c.inventoryId;
        }
    } else if (c.inventoryId != null) {
        candidateForm.value.inventoryId = c.inventoryId;
    }
};

const closeCandidateModal = () => {
    if (savingCandidate.value || creatingVendor.value || savingCost.value) return;
    showCandidateModal.value = false;
    showAddVendorModal.value = false;
    editingCandidateId.value = null;
    skuError.value = '';
    resetCostForm();
    resetVendorProductState();
    modalAdditionalCosts.value = [];
    shippingCostMode.value = 'percent';
    candidateForm.value = emptyCandidateForm();
};

const saveCandidate = async (syncWithCatalogue: boolean = false) => {
    if (!line.value || !canManage.value) return;
    skuError.value = '';
    // Ensure vendor name string is synced from selected vendor id before submit
    if (selectedVendorId.value != null) {
        const vendor = catalogueVendors.value.find((v) => Number(v.id) === selectedVendorId.value);
        if (vendor?.name) candidateForm.value.vendor = vendor.name;
    }
    savingCandidate.value = true;
    try {
        if (shippingCostMode.value === 'percent') syncShippingCostInModal();
        const payload = buildCandidatePayload(syncWithCatalogue);
        const isEdit = !!editingCandidateId.value;
        const existingCandidateCount = Math.max(
            line.value.candidates?.length || 0,
            Number(line.value.candidateCount) || 0
        );
        const isFirstCandidate = !isEdit && existingCandidateCount === 0;

        let createdCandidateId: string | number | null = null;
        if (isEdit) {
            await api.put(`/api/v1/procurements/candidates/${editingCandidateId.value}`, payload);
            if (shippingCostMode.value === 'percent') {
                // Percent mode: keep a single Shipping Cost row; drop any extras.
                const existingCosts =
                    line.value.candidates.find((c) => c.id === editingCandidateId.value)?.additionalCosts || [];
                for (const ac of existingCosts) {
                    if (!isShippingCostName(ac.name) && ac.id && !String(ac.id).startsWith('temp')) {
                        try {
                            await api.delete(`/api/v1/procurements/candidates/costs/${ac.id}`);
                        } catch {
                            /* best-effort cleanup */
                        }
                    }
                }
                const shippingPayload = {
                    name: SHIPPING_COST_NAME,
                    cost: shippingCostAmount.value,
                };
                const existingShipping = existingCosts.find((ac) => isShippingCostName(ac.name));
                if (existingShipping?.id && !String(existingShipping.id).startsWith('temp')) {
                    await api.put(`/api/v1/procurements/candidates/costs/${existingShipping.id}`, shippingPayload);
                } else {
                    await api.post(`/api/v1/procurements/candidates/${editingCandidateId.value}/costs`, shippingPayload);
                }
            } else {
                // Custom mode: keep server costs aligned with the panel (empty panel = no shipping costs).
                const existingCosts =
                    line.value.candidates.find((c) => c.id === editingCandidateId.value)?.additionalCosts || [];
                const keptIds = new Set(
                    modalAdditionalCosts.value
                        .filter((ac) => ac.id && !String(ac.id).startsWith('temp'))
                        .map((ac) => String(ac.id))
                );
                for (const ac of existingCosts) {
                    if (ac.id && !String(ac.id).startsWith('temp') && !keptIds.has(String(ac.id))) {
                        try {
                            await api.delete(`/api/v1/procurements/candidates/costs/${ac.id}`);
                        } catch {
                            /* best-effort cleanup */
                        }
                    }
                }
                for (const ac of modalAdditionalCosts.value) {
                    if (!ac.name || ac.cost == null) continue;
                    const costPayload = { name: ac.name, cost: Number(ac.cost) };
                    if (ac.id && !String(ac.id).startsWith('temp') && keptIds.has(String(ac.id))) {
                        await api.put(`/api/v1/procurements/candidates/costs/${ac.id}`, costPayload);
                    } else {
                        await api.post(`/api/v1/procurements/candidates/${editingCandidateId.value}/costs`, costPayload);
                    }
                }
            }
        } else {
            const response = await api.post(`/api/v1/procurements/items/${line.value.id}/candidates`, payload);
            createdCandidateId = response.data?.createdId ?? response.data?.id ?? null;
            if (createdCandidateId) {
                if (shippingCostMode.value === 'percent') {
                    await api.post(`/api/v1/procurements/candidates/${createdCandidateId}/costs`, {
                        name: SHIPPING_COST_NAME,
                        cost: shippingCostAmount.value,
                    });
                } else {
                    for (const ac of modalAdditionalCosts.value) {
                        if (ac.name && ac.cost != null) {
                            await api.post(`/api/v1/procurements/candidates/${createdCandidateId}/costs`, {
                                name: ac.name,
                                cost: Number(ac.cost),
                            });
                        }
                    }
                }
            }
            // First candidate: shortlist + select (approve).
            if (isFirstCandidate && createdCandidateId) {
                try {
                    await api.put(`/api/v1/procurements/candidates/${createdCandidateId}/select`, {
                        isSelected: true,
                    });
                } catch {
                    /* shortlist best-effort; approve below may also set it */
                }
                try {
                    await api.put(`/api/v1/procurements/candidates/${createdCandidateId}/approve`);
                } catch (e: any) {
                    console.error('Auto-select first candidate failed', e);
                }
            }
        }
        showCandidateModal.value = false;
        editingCandidateId.value = null;
        skuError.value = '';
        resetCostForm();
        resetVendorProductState();
        modalAdditionalCosts.value = [];
        shippingCostMode.value = 'percent';
        candidateForm.value = emptyCandidateForm();
        if (!isEdit && isFirstCandidate && createdCandidateId) {
            await fetchLine({ silent: true });
        }
        await fetchCandidates({ silent: true });
        if (activeTab.value === 'activity') await fetchHistory();
        Swal.fire({
            title: isEdit ? 'Candidate updated' : isFirstCandidate ? 'Candidate added & selected' : 'Candidate added',
            icon: 'success',
            timer: 1000,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 360,
        });
    } catch (e: any) {
        if (isSkuDuplicateError(e)) {
            skuError.value = SKU_DUPLICATE_MESSAGE;
            return;
        }
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to save candidate.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        savingCandidate.value = false;
    }
};

const approveCandidate = async (candidateId: string) => {
    if (!line.value || approvingCandidateId.value || !canApproveCandidate.value) return;
    approvingCandidateId.value = candidateId;
    try {
        await api.put(`/api/v1/procurements/candidates/${candidateId}/approve`);
        // Parent item (brand/sku/price) + candidates list must both refresh after approve
        await fetchLine({ silent: true });
        await fetchCandidates({ silent: true });
        if (activeTab.value === 'activity') await fetchHistory();
        Swal.fire({ title: 'Candidate selected', icon: 'success', timer: 1000, timerProgressBar: true, showConfirmButton: false, width: 360 });
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to select candidate.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        approvingCandidateId.value = null;
    }
};

const toggleCandidateSelection = async (candidate: Candidate, isSelected: boolean) => {
    if (!line.value || !canSelectCandidate.value || selectingCandidateId.value) return;
    if (candidate.isApproved && !isSelected) {
        Swal.fire({
            title: 'Cannot unshortlist',
            text: 'The selected candidate cannot be removed from the shortlist.',
            icon: 'info',
            width: 400,
        });
        return;
    }
    selectingCandidateId.value = candidate.id;
    const previous = !!candidate.isSelected;
    candidate.isSelected = isSelected;
    try {
        await api.put(`/api/v1/procurements/candidates/${candidate.id}/select`, { isSelected });
        if (activeTab.value === 'activity') await fetchHistory();
    } catch (e: any) {
        candidate.isSelected = previous;
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to update shortlist.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        selectingCandidateId.value = null;
    }
};

const deleteCandidate = async (candidate: Candidate) => {
    if (!line.value || !canManage.value || deletingCandidateId.value) return;

    const label = candidate.brandProductName || candidate.brandName || 'this candidate';
    const confirm = await Swal.fire({
        title: 'Delete candidate?',
        text: `Are you sure you want to delete ${label}? This cannot be undone.`,
        showCancelButton: true,
        confirmButtonText: 'Delete',
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#e7515a',
        width: 420,
    });
    if (!confirm.isConfirmed) return;

    deletingCandidateId.value = candidate.id;
    try {
        const { data } = await api.delete(`/api/v1/procurements/candidates/${candidate.id}`);
        await fetchCandidates({ silent: true });
        if (activeTab.value === 'activity') await fetchHistory();
        Swal.fire({
            title: 'Deleted',
            text: data?.description || 'Candidate deleted successfully.',
            icon: 'success',
            timer: 1400,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 380,
        });
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to delete candidate.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        deletingCandidateId.value = null;
    }
};

const onCandidateImageSelected = async (event: Event, candidate: Candidate) => {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !line.value || !canManage.value) return;

    if ((candidate.imageUrls?.length || 0) >= MAX_CANDIDATE_IMAGES) {
        Swal.fire({
            title: 'Image limit reached',
            text: `Each candidate can have at most ${MAX_CANDIDATE_IMAGES} images.`,
            icon: 'warning',
            width: 400,
        });
        return;
    }

    uploadingCandidateId.value = candidate.id;
    try {
        const formData = new FormData();
        formData.append('file', file);
        await api.post(`/api/v1/procurements/candidates/${candidate.id}/images`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        await fetchCandidates({ silent: true });
        if (activeTab.value === 'activity') await fetchHistory();
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to upload image.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        uploadingCandidateId.value = null;
    }
};

const deleteCandidateImage = async (candidate: Candidate, imageUrl: string) => {
    if (isClient) return;
    const r = await Swal.fire({
        title: 'Delete Image?',
        text: 'Are you sure you want to delete this image?',
        showCancelButton: true,
        confirmButtonText: 'Delete',
        confirmButtonColor: '#e7515a',
    });
    if (!r.isConfirmed) return;

    try {
        await api.delete(`/api/v1/procurements/candidates/${candidate.id}/images`, {
            params: { imageUrl },
        });
        await fetchLine();
        Swal.fire({ title: 'Deleted', text: 'Image deleted successfully.', icon: 'success', timer: 1000, showConfirmButton: false });
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to delete image.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error' });
    }
};

const requestApproval = () => {
    Swal.fire({ title: 'Approval requested', text: 'Lead Designer will be notified.', icon: 'info', timer: 1300, timerProgressBar: true, showConfirmButton: false, width: 380 });
};

const markReadyToOrder = () => {
    if (!line.value) return;
    line.value.status = 'Ready to Order';
    Swal.fire({ title: 'Marked as Ready to Order', icon: 'success', timer: 1100, timerProgressBar: true, showConfirmButton: false, width: 380 });
};

watch(activeTab, (tab) => {
    if (tab === 'attachments') fetchAttachments();
    if (tab === 'activity') fetchHistory();
    if (tab === 'candidates') fetchCandidates();
});

// ── Edit / Delete Line ─────────────────────────────────────────────────────
const showEditLine = ref(false);
const savingLine = ref(false);
const editLineForm = ref<{
    name: string; customName: string; drawingTag: string; quantity: number; price: number;
    unit: string; sku: string; brandName: string; brandProductName: string;
    categoryId: number | null; subcategoryId: number | null;
}>({
    name: '', customName: '', drawingTag: '', quantity: 1, price: 0,
    unit: '', sku: '', brandName: '', brandProductName: '',
    categoryId: null, subcategoryId: null,
});

// Category tree for edit line modal (same API, cached separately)
const loadingEditCategories = ref(false);
const editCategoryTree = ref<{ serviceType: string; categories: { categoryId: number; name: string; subcategories: { subcategoryId: number; name: string }[] }[] }[]>([]);

const activeEditSubcategories = computed(() => {
    if (!editLineForm.value.categoryId) return [];
    for (const svc of editCategoryTree.value) {
        const cat = svc.categories.find((c) => c.categoryId === editLineForm.value.categoryId);
        if (cat) return cat.subcategories || [];
    }
    return [];
});

const fetchEditCategoryTree = async () => {
    if (editCategoryTree.value.length) return;
    loadingEditCategories.value = true;
    try {
        const SERVICE_TYPES = ['Construction Service', 'Furnishing Service', 'Finish Details', 'Design Project Management'];
        const qs = SERVICE_TYPES.map((s) => `serviceType=${encodeURIComponent(s)}`).join('&');
        const res = await api.get(`/api/v1/service-category?${qs}`);
        const grouped: Record<string, typeof editCategoryTree.value[0]> = {};
        for (const cat of res.data || []) {
            const sType = cat.serviceType || 'Other';
            if (!grouped[sType]) grouped[sType] = { serviceType: sType, categories: [] };
            grouped[sType].categories.push({
                categoryId: cat.categoryId,
                name: cat.name,
                subcategories: (cat.subcategories || []).map((s: any) => ({ subcategoryId: s.subcategoryId, name: s.name })),
            });
        }
        editCategoryTree.value = Object.values(grouped);
    } catch (e) {
        console.error('Failed to load categories', e);
    } finally {
        loadingEditCategories.value = false;
    }
};

const openEditLine = () => {
    if (!line.value || !canManage.value) return;
    editLineForm.value = {
        name: line.value.itemName || '',
        customName: line.value.customName || '',
        drawingTag: line.value.drawingTag === '—' ? '' : line.value.drawingTag || '',
        quantity: line.value.quantity || 1,
        price: itemBasePrice.value || 0,
        unit: line.value.unit || '',
        sku: line.value.sku || '',
        brandName: line.value.brandName || '',
        brandProductName: line.value.brandProductName || '',
        categoryId: line.value.categoryId ? Number(line.value.categoryId) : null,
        subcategoryId: line.value.subcategoryId ? Number(line.value.subcategoryId) : null,
    };
    showEditLine.value = true;
    fetchEditCategoryTree();
};

const confirmSplitCurrentLine = async () => {
    if (!line.value?.id || !canManage.value || !canSplitLine(line.value)) return;
    const approved = getApprovedCandidate(line.value);
    const remaining = (line.value.quantity || 0) - (approved?.quantity ?? 0);
    const result = await Swal.fire({
        title: 'Split remaining quantity?',
        html: `A new line item will be created for the remaining <b>${remaining}</b> unfulfilled unit${remaining === 1 ? '' : 's'} of “${lineDisplayName(line.value)}”. The original line stays with its approved candidate; unapproved candidates remain on the original item.`,
        showCancelButton: true,
        confirmButtonText: 'Split Item',
        cancelButtonText: 'Cancel',
        width: 480,
    });
    if (!result.isConfirmed) return;

    try {
        await api.post(`/api/v1/procurements/items/${line.value.id}/split`);
        await fetchLine({ silent: true });
        await fetchCandidates({ silent: true });
        if (activeTab.value === 'activity') await fetchHistory();
        Swal.fire({
            title: 'Item split',
            text: 'This line is now fully fulfilled. A new line was created for the remaining quantity.',
            icon: 'success',
            timer: 1600,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 420,
        });
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to split item.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    }
};

const saveEditLine = async () => {
    if (!line.value?.id || savingLine.value) return;
    savingLine.value = true;
    try {
        await api.put(`/api/v1/procurements/items/${line.value.id}`, {
            name: editLineForm.value.name,
            customName: editLineForm.value.customName.trim() || null,
            drawingTag: editLineForm.value.drawingTag || undefined,
            quantity: editLineForm.value.quantity || 1,
            price: editLineForm.value.price || 0,
            unit: editLineForm.value.unit || undefined,
            sku: editLineForm.value.sku || undefined,
            brandName: editLineForm.value.brandName || undefined,
            brandProductName: editLineForm.value.brandProductName || undefined,
            categoryId: editLineForm.value.categoryId || undefined,
            subcategoryId: editLineForm.value.subcategoryId || undefined,
        });
        showEditLine.value = false;
        await fetchLine({ silent: true });
        await fetchCandidates({ silent: true });
        Swal.fire({ title: 'Item updated', icon: 'success', timer: 1100, timerProgressBar: true, showConfirmButton: false, width: 360 });
    } catch (e: any) {
        const msg = e?.response?.data?.message || e?.response?.data?.description || 'Failed to update line.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        savingLine.value = false;
    }
};

const deleteLine = async () => {
    const r = await Swal.fire({
        title: 'Delete line item?',
        text: 'This will permanently delete this line and all its candidates. This cannot be undone.',
        showCancelButton: true,
        confirmButtonText: 'Delete',
        confirmButtonColor: '#e11d48',
        width: 420,
    });
    if (!r.isConfirmed || !line.value?.id) return;
    try {
        await api.delete(`/api/v1/procurements/items/${line.value.id}`);
        Swal.fire({ title: 'Line deleted', icon: 'success', timer: 1100, timerProgressBar: true, showConfirmButton: false, width: 360 });
        window.history.back();
    } catch (e: any) {
        const msg = e?.response?.data?.message || e?.response?.data?.description || 'Failed to delete line.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    }
};
</script>

<style scoped>
.badge {
    @apply inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full;
}

.attachment-dropzone {
    border: 2px dashed #d1d5db;
    border-radius: 0.75rem;
    padding: 1.5rem;
    text-align: center;
    cursor: pointer;
    transition: border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
}

.attachment-dropzone:hover:not(.is-uploading):not(.is-success) {
    border-color: #4361ee;
    background: rgba(67, 97, 238, 0.04);
}

.attachment-dropzone.is-uploading {
    border-color: #4361ee;
    background: rgba(67, 97, 238, 0.06);
}

.attachment-dropzone.is-success {
    border-style: solid;
    border-color: #10b981;
    background: linear-gradient(180deg, rgba(16, 185, 129, 0.12), rgba(16, 185, 129, 0.04));
    box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.12);
    animation: attachment-success-pop 0.45s ease;
}

.attachment-success-icon {
    width: 3rem;
    height: 3rem;
    margin: 0 auto 0.5rem;
    border-radius: 9999px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #059669;
    background: rgba(16, 185, 129, 0.15);
    animation: attachment-check-bounce 0.55s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.attachment-upload-spinner {
    width: 2rem;
    height: 2rem;
    margin: 0 auto 0.65rem;
    border-radius: 9999px;
    border: 3px solid rgba(67, 97, 238, 0.2);
    border-top-color: #4361ee;
    animation: attachment-spin 0.8s linear infinite;
}

.attachment-progress-track {
    width: min(16rem, 70%);
    height: 0.35rem;
    margin: 0.85rem auto 0;
    border-radius: 9999px;
    background: rgba(67, 97, 238, 0.15);
    overflow: hidden;
}

.attachment-progress-bar {
    height: 100%;
    width: 40%;
    border-radius: 9999px;
    background: #4361ee;
    animation: attachment-progress-slide 1.1s ease-in-out infinite;
}

.attachment-card-enter-active {
    transition: all 0.35s ease;
}

.attachment-card-enter-from {
    opacity: 0;
    transform: translateY(10px) scale(0.96);
}

.attachment-card-highlight {
    border-color: #10b981 !important;
    box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.18);
    animation: attachment-card-glow 0.7s ease;
}

@keyframes attachment-spin {
    to {
        transform: rotate(360deg);
    }
}

@keyframes attachment-progress-slide {
    0% {
        transform: translateX(-120%);
    }
    100% {
        transform: translateX(320%);
    }
}

@keyframes attachment-success-pop {
    0% {
        transform: scale(0.97);
    }
    60% {
        transform: scale(1.015);
    }
    100% {
        transform: scale(1);
    }
}

@keyframes attachment-check-bounce {
    0% {
        transform: scale(0.4);
        opacity: 0;
    }
    100% {
        transform: scale(1);
        opacity: 1;
    }
}

@keyframes attachment-card-glow {
    0% {
        transform: scale(0.98);
    }
    70% {
        transform: scale(1.01);
    }
    100% {
        transform: scale(1);
    }
}

/* Mobile-only — desktop layout unchanged */
@media (max-width: 767px) {
    .action-label-full {
        display: none;
    }

    .action-label-short {
        display: inline;
    }

    .line-meta {
        display: flex;
        flex-direction: column;
        gap: 0.15rem;
    }

    .line-meta .meta-sep {
        display: none;
    }

    .line-header-actions .btn {
        padding: 0.4rem 0.7rem;
        font-size: 0.8125rem;
        line-height: 1.25rem;
    }

    .candidate-view-switch {
        display: none;
    }
}

@media (min-width: 768px) {
    .action-label-short {
        display: none;
    }

    .action-label-full {
        display: inline;
    }
}
</style>
