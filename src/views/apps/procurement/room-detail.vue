<template>
    <div v-if="workspace && room" class="space-y-5">
        <!-- Breadcrumb -->
        <div class="flex items-center gap-2 text-sm text-gray-500 flex-wrap">
            <router-link v-if="!isClient" to="/apps/procurement/workspaces" class="hover:text-primary">Procurement Workspaces</router-link>
            <span v-if="!isClient">/</span>
            <router-link :to="basePath" class="hover:text-primary">{{ workspace.name }}</router-link>
            <span>/</span>
            <span class="text-gray-700 dark:text-white-light">{{ room.name }}</span>
        </div>

        <!-- Room header -->
        <div class="panel p-4 sm:p-6">
            <div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div class="min-w-0">
                    <div class="flex items-center gap-2 sm:gap-3 flex-wrap">
                        <h1 class="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white-light break-words">{{ room.name }}</h1>
                        <span class="badge" :class="statusBadgeClass(room.status)">{{ room.status }}</span>
                        <span class="badge bg-gray-100 text-gray-700">{{ room.type }}</span>
                        <span class="badge bg-gray-100 text-gray-700">{{ room.serviceType }}</span>
                    </div>
                    <div class="text-sm text-gray-500 mt-1">
                        Sourced from project: <b>{{ room.sourceProjectName }}</b>
                        <router-link v-if="room.sourceProjectId && !isClient" :to="`/apps/invoice/add/${room.sourceProjectId}`" class="text-primary ml-1 hover:underline text-xs">
                            (open project)
                        </router-link>
                    </div>
                </div>
                <div v-if="canManage" class="flex items-center gap-2 flex-wrap room-header-actions">
                    <button class="btn btn-outline-primary gap-2" @click="openAddLine">
                        <icon-plus class="w-4 h-4" /> Add Item
                    </button>
                    <button class="btn btn-outline-info gap-2" @click="openSyncModal">
                        <span class="sync-label-short">Sync</span>
                        <span class="sync-label-full">Sync from Catalogue</span>
                    </button>
                    <div class="dropdown">
                        <Popper placement="bottom-end" offsetDistance="0">
                            <button class="btn btn-outline-secondary">
                                <icon-horizontal-dots class="w-4 h-4" />
                            </button>
                            <template #content="{ close }">
                                <ul @click="close()">
                                    <li><a href="javascript:;" @click="openEditRoom">Edit Room</a></li>
                                    <li><a href="javascript:;" @click="deleteRoom" class="text-danger">Delete Room</a></li>
                                </ul>
                            </template>
                        </Popper>
                    </div>
                </div>
            </div>

            <!-- KPIs -->
            <div class="grid grid-cols-3 md:grid-cols-6 gap-2 sm:gap-4 mt-4 sm:mt-6">
                <div class="rounded-lg p-2.5 sm:p-3 bg-blue-50 ring-1 ring-blue-200">
                    <div class="text-[10px] sm:text-xs uppercase font-semibold text-blue-700">Lines</div>
                    <div class="text-lg sm:text-xl font-bold text-blue-900">{{ lines.length }}</div>
                </div>
                <div class="rounded-lg p-2.5 sm:p-3 bg-emerald-50 ring-1 ring-emerald-200">
                    <div class="text-[10px] sm:text-xs uppercase font-semibold text-emerald-700">Budget</div>
                    <div class="text-lg sm:text-xl font-bold text-emerald-900 truncate">{{ formatMoney(room.budget) }}</div>
                </div>
                <div class="rounded-lg p-2.5 sm:p-3 bg-violet-50 ring-1 ring-violet-200">
                    <div class="text-[10px] sm:text-xs uppercase font-semibold text-violet-700">Item Price</div>
                    <div class="text-lg sm:text-xl font-bold text-violet-900 truncate">{{ formatMoney(totalSelected) }}</div>
                </div>
                <div
                    v-if="showMarginCol"
                    class="rounded-lg p-2.5 sm:p-3 bg-teal-50 ring-1 ring-teal-200"
                >
                    <div class="text-[10px] sm:text-xs uppercase font-semibold text-teal-700">Margin</div>
                    <div class="text-lg sm:text-xl font-bold text-teal-900 truncate">
                        {{ lines.some((l) => l.approvedMargin != null) ? formatMoney(totalMargin) : '—' }}
                    </div>
                </div>
                <div class="rounded-lg p-2.5 sm:p-3" :class="totalVariance > 0 ? 'bg-rose-50 ring-1 ring-rose-200' : (totalVariance < 0 ? 'bg-emerald-50 ring-1 ring-emerald-200' : 'bg-gray-50 ring-1 ring-gray-200')">
                    <div class="text-[10px] sm:text-xs uppercase font-semibold" :class="totalVariance > 0 ? 'text-rose-700' : (totalVariance < 0 ? 'text-emerald-700' : 'text-gray-500')">Variance</div>
                    <div class="text-lg sm:text-xl font-bold truncate" :class="totalVariance > 0 ? 'text-rose-900' : (totalVariance < 0 ? 'text-emerald-900' : 'text-gray-700')">
                        {{ lines.some(l => l.approvedVariance != null) ? formatMoney(totalVariance) : '—' }}
                    </div>
                </div>
                <div class="rounded-lg p-2.5 sm:p-3 bg-amber-50 ring-1 ring-amber-200">
                    <div class="text-[10px] sm:text-xs uppercase font-semibold text-amber-700">Completion</div>
                    <div class="text-lg sm:text-xl font-bold text-amber-900">{{ roomCompletion }}%</div>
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
        </div>

        <template v-if="activeTab === 'lines'">
            <!-- Filters + Bulk actions -->
            <div class="panel p-3 sm:p-4">
                <div class="lines-toolbar">
                    <input
                        v-model="filters.search"
                        type="text"
                        class="form-input lines-toolbar-search"
                        placeholder="Search line, drawing tag, SKU..."
                    />

                    <!-- Status filter (hidden for now)
                    <div ref="statusFilterRef" class="user-picker lines-toolbar-picker lines-toolbar-picker-status" @keydown.escape="statusMenuOpen = false">
                        <button type="button" class="user-picker-button" @click="toggleStatusMenu">
                            <span class="truncate" :class="{ 'text-white-dark': !filters.status }">{{ statusFilterLabel }}</span>
                            <icon-caret-down class="w-4 h-4 text-white-dark shrink-0 ml-auto" />
                        </button>
                        <div v-if="statusMenuOpen" class="user-picker-menu">
                            <button
                                type="button"
                                class="user-picker-option"
                                :class="{ 'is-selected': !filters.status }"
                                @mousedown.prevent="selectStatusFilter('')"
                            >
                                All Statuses
                            </button>
                            <button
                                v-for="s in lineStatusOptions"
                                :key="s"
                                type="button"
                                class="user-picker-option"
                                :class="{ 'is-selected': filters.status === s }"
                                @mousedown.prevent="selectStatusFilter(s)"
                            >
                                {{ s }}
                            </button>
                        </div>
                    </div>
                    -->

                    <div ref="categoryFilterRef" class="user-picker lines-toolbar-picker lines-toolbar-picker-category" @keydown.escape="categoryMenuOpen = false">
                        <button type="button" class="user-picker-button" @click="toggleCategoryMenu">
                            <span class="truncate" :class="{ 'text-white-dark': !filters.category }">{{ categoryFilterLabel }}</span>
                            <icon-caret-down class="w-4 h-4 text-white-dark shrink-0 ml-auto" />
                        </button>
                        <div v-if="categoryMenuOpen" class="user-picker-menu">
                            <button
                                type="button"
                                class="user-picker-option"
                                :class="{ 'is-selected': !filters.category }"
                                @mousedown.prevent="selectCategoryFilter('')"
                            >
                                All Categories
                            </button>
                            <button
                                v-for="c in categoryOptions"
                                :key="c"
                                type="button"
                                class="user-picker-option"
                                :class="{ 'is-selected': filters.category === c }"
                                @mousedown.prevent="selectCategoryFilter(c)"
                            >
                                {{ c }}
                            </button>
                            <div v-if="!categoryOptions.length" class="px-3 py-2 text-sm text-white-dark">No categories found.</div>
                        </div>
                    </div>

                    <!-- Exceptions filter (hidden for now)
                    <div ref="exceptionsFilterRef" class="user-picker lines-toolbar-picker lines-toolbar-picker-exceptions" @keydown.escape="exceptionsMenuOpen = false">
                        <button type="button" class="user-picker-button" @click="toggleExceptionsMenu">
                            <span class="truncate" :class="{ 'text-white-dark': !filters.exceptions }">{{ exceptionsFilterLabel }}</span>
                            <icon-caret-down class="w-4 h-4 text-white-dark shrink-0 ml-auto" />
                        </button>
                        <div v-if="exceptionsMenuOpen" class="user-picker-menu">
                            <button
                                v-for="opt in exceptionsFilterOptions"
                                :key="opt.value || 'all'"
                                type="button"
                                class="user-picker-option"
                                :class="{ 'is-selected': filters.exceptions === opt.value }"
                                @mousedown.prevent="selectExceptionsFilter(opt.value)"
                            >
                                {{ opt.label }}
                            </button>
                        </div>
                    </div>
                    -->

                    <div v-if="canManage" class="lines-toolbar-actions">
                        <span v-if="selectedIds.length" class="text-sm text-gray-600 whitespace-nowrap">{{ selectedIds.length }} selected</span>
                        <!-- Bulk actions (hidden for now)
                        <button :disabled="!selectedIds.length" class="btn btn-sm btn-outline-primary disabled:opacity-50" @click="bulkAddCandidates">
                            Bulk Add Candidates
                        </button>
                        <button :disabled="!selectedIds.length" class="btn btn-sm btn-outline-success disabled:opacity-50" @click="bulkMarkReadyToOrder">
                            Mark Ready to Order
                        </button>
                        <button :disabled="!selectedIds.length" class="btn btn-sm btn-outline-info disabled:opacity-50" @click="bulkDuplicate">
                            Duplicate to Room…
                        </button>
                        -->
                        <button :disabled="!selectedIds.length" class="btn btn-sm btn-outline-danger disabled:opacity-50" @click="bulkDelete">
                            Delete
                        </button>
                    </div>
                </div>
            </div>

            <!-- Lines table (desktop / tablet) -->
            <div class="panel px-0 pb-2 overflow-visible hidden md:block">
                <div class="table-responsive overflow-x-auto overflow-y-visible room-lines-scroll">
                <table class="room-lines-table">
                    <thead>
                        <tr>
                            <th v-if="canManage" class="col-check">
                                <input type="checkbox" class="form-checkbox" :checked="allSelected" @change="toggleSelectAll" />
                            </th>
                            <th v-if="showItemField('drawingTag')" class="col-drawing">Drawing Tag</th>
                            <th class="col-item">Item</th>
                            <th v-if="showItemField('category')" class="col-category">Category</th>
                            <th v-if="showItemField('price')" class="col-money">Item Allowance</th>
                            <th v-if="showItemField('quantity')" class="col-qty">Qty</th>
                            <th v-if="showItemField('delta')" class="col-edit col-delta">Delta</th>
                            <th v-if="showItemField('totalItemCost')" class="col-money">Allowance Total</th>
                            <th v-if="showApprovedCol('selectedPrice')" class="col-edit col-edit--allowance">Item Price</th>
                            <th v-if="showApprovedCol('tax')" class="col-money">Tax</th>
                            <th v-if="showDiscountCol" class="col-edit">Discount %</th>
                            <th v-if="showApprovedCol('additionalCosts')" class="col-money">Shipping Cost</th>
                            <th v-if="showCostPerUnit" class="col-money">Cost Per Unit</th>
                            <th v-if="showApprovedCol('approvedCandidateQuantity')" class="col-edit col-edit--qty">Candidate Qty</th>
                            <th v-if="showApprovedCol('approvedTotalCost')" class="col-money">Total Cost</th>
                            <th v-if="showMarginCol" class="col-money">Margin</th>
                            <th v-if="showApprovedCol('approvedVariance')" class="col-money">Variance</th>
                            <th v-if="showItemField('completion')" class="col-completion">Completion</th>
                            <th class="col-actions text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="line in filteredLines" :key="line.id" class="hover:bg-gray-50">
                            <td v-if="canManage" class="col-check">
                                <input type="checkbox" class="form-checkbox" :value="line.id" v-model="selectedIds" />
                            </td>
                            <td v-if="showItemField('drawingTag')" class="col-drawing">
                                <template v-if="canManage && editingDrawingTagId === line.id">
                                    <input
                                        :ref="(el) => setDrawingTagInputRef(el)"
                                        v-model="drawingTagDraft"
                                        type="text"
                                        class="form-input font-mono text-xs py-1 px-2 min-w-[100px]"
                                        :disabled="savingDrawingTagId === line.id"
                                        @keydown.enter.prevent="saveDrawingTag(line)"
                                        @keydown.escape.prevent="cancelDrawingTagEdit"
                                        @blur="saveDrawingTag(line)"
                                    />
                                </template>
                                <button
                                    v-else-if="canManage"
                                    type="button"
                                    class="font-mono text-xs text-gray-700 hover:text-primary hover:bg-primary/5 rounded px-1.5 py-1 -mx-1.5 text-left w-full transition-colors"
                                    title="Click to edit drawing tag"
                                    @click="startDrawingTagEdit(line)"
                                >
                                    {{ line.drawingTag || '—' }}
                                </button>
                                <span v-else class="font-mono text-xs text-gray-600">{{ line.drawingTag || '—' }}</span>
                            </td>
                            <td class="col-item">
                                <div class="item-name-cell">
                                <router-link :to="`${basePath}/rooms/${isClient ? room.uuid : room.id}/lines/${isClient ? line.uuid : line.id}`" class="item-name-link font-semibold text-primary hover:underline">
                                    {{ lineDisplayName(line) }}
                                </router-link>
                                <div v-if="line.customName?.trim()" class="text-xs text-gray-500 truncate" :title="line.itemName">
                                    {{ line.itemName }}
                                </div>
                                <div class="candidate-dd" @click.stop>
                                    <button
                                        type="button"
                                        class="candidate-dd-trigger"
                                        :class="{ 'is-open': openCandidateDdId === line.id, 'is-loading': loadingCandidatesFor === line.id }"
                                        :disabled="loadingCandidatesFor === line.id"
                                        @click="toggleCandidateDropdown(line, $event)"
                                    >
                                        <span class="candidate-dd-label">{{ candidateDropdownLabel(line) }}</span>
                                        <svg class="candidate-dd-caret" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                            <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd" />
                                        </svg>
                                    </button>
                                </div>
                                </div>
                            </td>
                            <td v-if="showItemField('category')" class="col-category">{{ line.category }}</td>
                            <td v-if="showItemField('price')" class="col-money">{{ formatMoney(line.price || 0) }}</td>
                            <td v-if="showItemField('quantity')" class="col-qty">{{ line.quantity }}</td>
                            <td v-if="showItemField('delta')" class="col-edit col-delta">
                                <template v-if="canManage">
                                    <div class="room-affix-field room-affix-field--suffix">
                                        <input
                                            type="number"
                                            step="0.1"
                                            class="room-inline-input room-affix-field__input"
                                            :style="{ width: inlineNumWidthCh(deltaFieldValue(line), 2, 6) }"
                                            :value="deltaFieldValue(line)"
                                            :disabled="savingDeltaLineId === line.id"
                                            @focus="onDeltaFocus(line)"
                                            @input="onDeltaDraftInput(line, $event)"
                                            @keydown.enter.prevent="blurPricingInput($event)"
                                            @blur="commitDeltaEdit(line)"
                                        /><span class="room-affix-field__affix">%</span>
                                    </div>
                                </template>
                                <span v-else class="room-affix-field room-affix-field--readonly" :class="allowanceDeltaClass(line.delta)">
                                    {{ formatAllowanceDelta(line.delta) }}
                                </span>
                            </td>
                            <td v-if="showItemField('totalItemCost')" class="col-money font-semibold">
                                {{ formatMoney(line.totalItemCost ?? line.allowance ?? (line.price || 0) * (line.quantity || 1)) }}
                            </td>
                            <td v-if="showApprovedCol('selectedPrice')" class="col-edit col-edit--allowance">
                                <template v-if="canEditApprovedPricing(line)">
                                    <div class="room-affix-field room-affix-field--prefix">
                                        <span class="room-affix-field__affix">$</span><input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            class="room-inline-input room-affix-field__input"
                                            :style="{ width: inlineNumWidthCh(pricingFieldValue(line, 'price'), 3, 12) }"
                                            :value="pricingFieldValue(line, 'price')"
                                            :disabled="savingPricingLineId === line.id || loadingCandidatesFor === line.id"
                                            @focus="onPricingFocus(line, $event)"
                                            @input="onPricingDraftInput(line, 'price', $event)"
                                            @keydown.enter.prevent="blurPricingInput($event)"
                                            @blur="commitPricingEdit(line)"
                                        />
                                    </div>
                                </template>
                                <template v-else-if="line.approvedCandidateId">
                                    <span class="room-affix-field room-affix-field--readonly">{{ formatMoney(line.selectedPrice || 0) }}</span>
                                </template>
                                <span v-else class="room-affix-field room-affix-field--readonly text-gray-500">{{ formatMoney(0) }}</span>
                            </td>
                            <td v-if="showApprovedCol('tax')" class="col-money">
                                <template v-if="linePricingMetrics(line).hasApproved">
                                    {{ formatMoneyExact(linePricingMetrics(line).taxPerUnit) }}
                                </template>
                                <span v-else class="text-gray-500">{{ formatMoney(0) }}</span>
                            </td>
                            <td v-if="showDiscountCol" class="col-edit">
                                <template v-if="canEditApprovedPricing(line)">
                                    <div class="room-affix-field room-affix-field--suffix">
                                        <input
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="0.01"
                                            class="room-inline-input room-affix-field__input"
                                            :style="{ width: inlineNumWidthCh(pricingFieldValue(line, 'discount'), 2, 6) }"
                                            :value="pricingFieldValue(line, 'discount')"
                                            :disabled="savingPricingLineId === line.id || loadingCandidatesFor === line.id"
                                            @focus="onPricingFocus(line, $event)"
                                            @input="onPricingDraftInput(line, 'discount', $event)"
                                            @keydown.enter.prevent="blurPricingInput($event)"
                                            @blur="commitPricingEdit(line)"
                                        /><span class="room-affix-field__affix">%</span>
                                    </div>
                                </template>
                                <template v-else-if="linePricingMetrics(line).hasApproved">
                                    <span class="room-affix-field room-affix-field--readonly">{{ formatNumber(linePricingMetrics(line).discountPercent) }}%</span>
                                </template>
                                <span v-else class="room-affix-field room-affix-field--readonly text-gray-500">0%</span>
                            </td>
                            <td v-if="showApprovedCol('additionalCosts')" class="col-money">
                                <template v-if="linePricingMetrics(line).hasApproved">
                                    {{ formatMoneyExact(linePricingMetrics(line).shippingCostPerUnit) }}
                                </template>
                                <span v-else class="text-gray-500">{{ formatMoney(0) }}</span>
                            </td>
                            <td v-if="showCostPerUnit" class="col-money">
                                <template v-if="linePricingMetrics(line).hasApproved">
                                    {{ formatMoneyExact(linePricingMetrics(line).costPerUnit) }}
                                </template>
                                <span v-else class="text-gray-500">{{ formatMoney(0) }}</span>
                            </td>
                            <td v-if="showApprovedCol('approvedCandidateQuantity')" class="col-edit col-edit--qty">
                                <template v-if="canEditApprovedPricing(line)">
                                    <input
                                        type="number"
                                        min="0"
                                        step="1"
                                        class="room-inline-input room-inline-input--narrow"
                                        :value="pricingFieldValue(line, 'qty')"
                                        :disabled="savingPricingLineId === line.id || loadingCandidatesFor === line.id"
                                        @focus="onPricingFocus(line, $event)"
                                        @input="onPricingDraftInput(line, 'qty', $event)"
                                        @keydown.enter.prevent="blurPricingInput($event)"
                                        @blur="commitPricingEdit(line)"
                                    />
                                </template>
                                <template v-else-if="linePricingMetrics(line).hasApproved">
                                    {{ linePricingMetrics(line).candidateQty ?? '—' }}
                                </template>
                                <span v-else class="text-gray-500">—</span>
                            </td>
                            <td v-if="showApprovedCol('approvedTotalCost')" class="col-money font-semibold">
                                <template v-if="line.approvedCandidateId && line.approvedTotalCost != null">
                                    {{ formatMoneyExact(line.approvedTotalCost) }}
                                </template>
                                <span v-else class="text-gray-500">{{ formatMoney(0) }}</span>
                            </td>
                            <td v-if="showMarginCol" class="col-money font-semibold text-teal-700">
                                <template v-if="line.approvedCandidateId && line.approvedMargin != null">
                                    {{ formatMoneyExact(line.approvedMargin) }}
                                </template>
                                <span v-else class="text-gray-500">{{ formatMoney(0) }}</span>
                            </td>
                            <td v-if="showApprovedCol('approvedVariance')" class="col-money">
                                <span
                                    v-if="line.approvedCandidateId && line.approvedVariance != null"
                                    :class="candidateVarianceClass(line.approvedVariance)"
                                >
                                    {{ formatSignedMoney(line.approvedVariance) }}
                                </span>
                                <span v-else class="text-gray-500">{{ formatMoney(0) }}</span>
                            </td>
                            <td v-if="showItemField('completion')" class="col-completion">
                                <div class="flex items-center gap-2.5">
                                    <div class="flex-1 h-1.5 rounded-full bg-gray-200 overflow-hidden min-w-[3.5rem]">
                                        <div class="h-full" :class="completionBarColor(line.completion)" :style="{ width: Math.min(100, line.completion) + '%' }"></div>
                                    </div>
                                    <span class="text-xs font-semibold min-w-[2.5rem] text-right whitespace-nowrap">{{ line.completion }}%</span>
                                </div>
                            </td>
                            <td class="col-actions text-center">
                                <div class="flex items-center justify-center gap-3.5">
                                    <router-link :to="`${basePath}/rooms/${isClient ? room.uuid : room.id}/lines/${isClient ? line.uuid : line.id}`" class="hover:text-info" title="Open">
                                        <icon-eye class="w-4.5 h-4.5" />
                                    </router-link>
                                    <router-link
                                        v-if="!isContractorPortal"
                                        :to="{ path: `${basePath}/rooms/${isClient ? room.uuid : room.id}/lines/${isClient ? line.uuid : line.id}`, query: { tab: 'comments' } }"
                                        class="relative inline-flex hover:text-primary"
                                        :title="line.commentsCount ? `Comments (${line.commentsCount})` : 'Comments'"
                                    >
                                        <icon-chat-dots class="w-4.5 h-4.5" />
                                        <span
                                            v-if="line.commentsCount > 0"
                                            class="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-danger text-white text-[9px] leading-[16px] font-semibold text-center"
                                        >
                                            {{ line.commentsCount > 99 ? '99+' : line.commentsCount }}
                                        </span>
                                    </router-link>
                                    <div v-if="canManage" class="relative inline-flex">
                                        <button
                                            type="button"
                                            class="hover:text-danger"
                                            title="Actions"
                                            @click.stop="toggleLineMenu(line.id, $event)"
                                        >
                                            <icon-horizontal-dots class="w-4.5 h-4.5 rotate-90" />
                                        </button>
                                    </div>
                                </div>
                            </td>
                        </tr>
                        <tr v-if="filteredLines.length === 0">
                            <td :colspan="linesTableColspan" class="text-center py-8 text-gray-500">No lines match the current filters.</td>
                        </tr>
                    </tbody>
                </table>
                </div>
            </div>

            <!-- Lines cards (mobile) — key fields only, no horizontal scroll -->
            <div class="panel p-3 space-y-3 md:hidden">
                <div
                    v-for="line in filteredLines"
                    :key="'m-' + line.id"
                    class="mobile-line-card"
                >
                    <div class="flex items-start gap-3">
                        <input
                            v-if="canManage"
                            type="checkbox"
                            class="form-checkbox mt-1 shrink-0"
                            :value="line.id"
                            v-model="selectedIds"
                        />
                        <div class="min-w-0 flex-1">
                            <div class="flex items-start justify-between gap-2">
                                <div class="min-w-0">
                                    <div v-if="showItemField('drawingTag')" class="font-mono text-[11px] text-gray-500 tracking-wide">
                                        {{ line.drawingTag || '—' }}
                                    </div>
                                    <div class="item-name-cell">
                                    <router-link
                                        :to="`${basePath}/rooms/${isClient ? room.uuid : room.id}/lines/${isClient ? line.uuid : line.id}`"
                                        class="item-name-link font-semibold text-primary hover:underline text-[15px] leading-snug break-words"
                                    >
                                        {{ lineDisplayName(line) }}
                                    </router-link>
                                    <div v-if="line.customName?.trim()" class="text-xs text-gray-500 break-words">
                                        {{ line.itemName }}
                                    </div>
                                    <div class="candidate-dd" @click.stop>
                                        <button
                                            type="button"
                                            class="candidate-dd-trigger"
                                            :class="{ 'is-open': openCandidateDdId === line.id, 'is-loading': loadingCandidatesFor === line.id }"
                                            :disabled="loadingCandidatesFor === line.id"
                                            @click="toggleCandidateDropdown(line, $event)"
                                        >
                                            <span class="candidate-dd-label">{{ candidateDropdownLabel(line) }}</span>
                                            <svg class="candidate-dd-caret" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                                                <path fill-rule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clip-rule="evenodd" />
                                            </svg>
                                        </button>
                                    </div>
                                    </div>
                                </div>
                                <span v-if="showItemField('status')" class="badge shrink-0" :class="statusBadgeClass(line.status)">{{ line.status }}</span>
                            </div>

                            <div class="mobile-line-metrics">
                                <div v-if="showItemField('price')" class="mobile-line-metric">
                                    <span class="label">Item Allowance</span>
                                    <span class="value">{{ formatMoney(line.price || 0) }}</span>
                                </div>
                                <div v-if="showApprovedCol('selectedPrice')" class="mobile-line-metric">
                                    <span class="label">Item Price</span>
                                    <span class="value">{{ formatMoney(line.approvedCandidateId ? line.selectedPrice : 0) }}</span>
                                </div>
                                <div v-if="showApprovedCol('approvedTotalCost')" class="mobile-line-metric">
                                    <span class="label">Total Cost</span>
                                    <span class="value">
                                        <template v-if="line.approvedCandidateId && line.approvedTotalCost != null">
                                            {{ formatMoneyExact(line.approvedTotalCost) }}
                                        </template>
                                        <template v-else>{{ formatMoney(0) }}</template>
                                    </span>
                                </div>
                                <div v-if="showMarginCol" class="mobile-line-metric">
                                    <span class="label">Margin</span>
                                    <span class="value text-teal-700">
                                        <template v-if="line.approvedCandidateId && line.approvedMargin != null">
                                            {{ formatMoneyExact(line.approvedMargin) }}
                                        </template>
                                        <template v-else>{{ formatMoney(0) }}</template>
                                    </span>
                                </div>
                                <div v-if="showApprovedCol('approvedVariance')" class="mobile-line-metric">
                                    <span class="label">Variance</span>
                                    <span
                                        class="value"
                                        :class="
                                            line.approvedCandidateId && line.approvedVariance != null
                                                ? candidateVarianceClass(line.approvedVariance)
                                                : 'text-gray-500'
                                        "
                                    >
                                        <template v-if="line.approvedCandidateId && line.approvedVariance != null">
                                            {{ formatSignedMoney(line.approvedVariance) }}
                                        </template>
                                        <template v-else>{{ formatMoney(0) }}</template>
                                    </span>
                                </div>
                            </div>

                            <div v-if="showItemField('completion')" class="mt-3 flex items-center gap-2">
                                <div class="flex-1 h-1.5 rounded-full bg-gray-200 overflow-hidden">
                                    <div
                                        class="h-full"
                                        :class="completionBarColor(line.completion)"
                                        :style="{ width: Math.min(100, line.completion) + '%' }"
                                    ></div>
                                </div>
                                <span class="text-xs font-semibold text-gray-600 tabular-nums">{{ line.completion }}%</span>
                            </div>

                            <div class="mt-3 flex items-center justify-end gap-1 border-t border-gray-100 pt-2.5">
                                <router-link
                                    :to="`${basePath}/rooms/${isClient ? room.uuid : room.id}/lines/${isClient ? line.uuid : line.id}`"
                                    class="mobile-icon-btn hover:text-info"
                                    title="Open"
                                >
                                    <icon-eye class="w-5 h-5" />
                                </router-link>
                                <router-link
                                    v-if="!isContractorPortal"
                                    :to="{ path: `${basePath}/rooms/${isClient ? room.uuid : room.id}/lines/${isClient ? line.uuid : line.id}`, query: { tab: 'comments' } }"
                                    class="mobile-icon-btn relative hover:text-primary"
                                    :title="line.commentsCount ? `Comments (${line.commentsCount})` : 'Comments'"
                                >
                                    <icon-chat-dots class="w-5 h-5" />
                                    <span
                                        v-if="line.commentsCount > 0"
                                        class="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-danger text-white text-[9px] leading-[16px] font-semibold text-center"
                                    >
                                        {{ line.commentsCount > 99 ? '99+' : line.commentsCount }}
                                    </span>
                                </router-link>
                                <button
                                    v-if="canManage"
                                    type="button"
                                    class="mobile-icon-btn hover:text-danger"
                                    title="Actions"
                                    @click.stop="toggleLineMenu(line.id, $event)"
                                >
                                    <icon-horizontal-dots class="w-5 h-5 rotate-90" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <div v-if="filteredLines.length === 0" class="text-center py-10 text-gray-500 text-sm">
                    No lines match the current filters.
                </div>
            </div>

            <!-- Teleported candidate menus (avoids table overflow clipping) -->
            <Teleport to="body">
                <div
                    v-if="candidateFloat.open"
                    class="fixed inset-0 z-[390]"
                    @click="closeAllCandidateDropdowns"
                    @contextmenu.prevent="closeAllCandidateDropdowns"
                >
                    <div
                        class="candidate-dd-menu candidate-dd-menu--float"
                        :style="{
                            top: `${candidateFloat.top}px`,
                            left: `${candidateFloat.left}px`,
                            width: `${candidateFloat.width}px`,
                        }"
                        @click.stop
                    >
                        <div v-if="!candidateFloatItems.length" class="candidate-dd-empty">
                            No shortlisted candidates
                        </div>
                        <div
                            v-for="c in candidateFloatItems"
                            :key="'float-' + c.id"
                            class="candidate-dd-row"
                            :class="{ 'is-approved': c.isApproved, 'is-selected': c.isSelected }"
                        >
                            <button
                                type="button"
                                class="candidate-dd-name-btn"
                                :title="canManage ? 'Edit candidate' : 'Open line'"
                                @click="onFloatCandidateSelect(c)"
                            >
                                <span class="candidate-dd-item-name">{{ candidateDisplayName(c) }}</span>
                            </button>
                            <span v-if="c.isApproved" class="candidate-dd-badge">Selected</span>
                            <button
                                v-else-if="canApproveCandidate"
                                type="button"
                                class="candidate-dd-approve-btn"
                                :disabled="approvingCandidateId === c.id"
                                @click.stop="approveFloatCandidate(c)"
                            >
                                {{ approvingCandidateId === c.id ? '…' : 'Select' }}
                            </button>
                        </div>
                    </div>
                </div>
            </Teleport>

            <!-- Teleported line actions menu (avoids table overflow clipping) -->
            <Teleport to="body">
                <div
                    v-if="lineMenu.open && canManage"
                    class="fixed inset-0 z-[400]"
                    @click="closeLineMenu"
                    @contextmenu.prevent="closeLineMenu"
                >
                    <ul
                        class="absolute min-w-[220px] rounded bg-white py-2 shadow dark:bg-[#1b2e4b] text-black dark:text-white-dark border border-[#e0e6ed] dark:border-[#1b2e4b]"
                        :style="{ top: `${lineMenu.top}px`, left: `${lineMenu.left}px` }"
                        @click.stop
                    >
                        <li>
                            <a href="javascript:;" class="flex items-center px-4 py-2 hover:bg-primary/10 hover:text-primary" @click="openEditItemFromMenu(lineMenu.lineId)">
                                Edit Item
                            </a>
                        </li>
                        <li v-if="lineMenuCanSplit">
                            <a href="javascript:;" class="flex items-center px-4 py-2 hover:bg-primary/10 hover:text-primary" @click="confirmSplitLine(lineMenu.lineId)">
                                Split Remaining Quantity
                            </a>
                        </li>
                        <li>
                            <a href="javascript:;" class="flex items-center px-4 py-2 hover:bg-primary/10 hover:text-primary text-danger" @click="confirmDeleteLine(lineMenu.lineId)">
                                Delete Item
                            </a>
                        </li>
                    </ul>
                </div>
            </Teleport>
        </template>

        <!-- Attachments -->
        <div v-if="activeTab === 'attachments'" class="panel p-3 sm:p-5 space-y-3">
            <div v-if="canManage">
                <input
                    ref="roomFileInput"
                    type="file"
                    class="hidden"
                    accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                    @change="handleRoomFileChange"
                />
                <div
                    class="attachment-dropzone"
                    :class="{
                        'is-uploading': uploadingAttachment,
                        'is-success': attachmentUploadSuccess,
                        'pointer-events-none': uploadingAttachment || attachmentUploadSuccess,
                    }"
                    @click="!uploadingAttachment && !attachmentUploadSuccess && roomFileInput?.click()"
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
                    <button v-if="canManage" class="text-gray-400 hover:text-danger" @click="deleteRoomAttachment(a.id)">
                        <icon-trash-lines class="w-4 h-4" />
                    </button>
                </div>
                <div v-if="attachments.length === 0" key="empty" class="text-sm text-gray-500 col-span-full">No attachments yet.</div>
            </TransitionGroup>
        </div>

        <!-- Add item: custom or import from existing -->
        <div v-if="showAddFromRoomModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div class="bg-white rounded-2xl shadow-xl w-full max-w-6xl flex flex-col max-h-[85vh] overflow-hidden">
                <div class="px-6 py-4 border-b flex items-center justify-between">
                    <div>
                        <h2 class="font-bold text-lg">Add Item</h2>
                        <p class="text-sm text-gray-500 mt-0.5">
                            Import any item from the app items library into <b>{{ room?.name }}</b>.
                        </p>
                    </div>
                    <button type="button" @click="closeAddFromRoomModal" class="text-gray-400 hover:text-gray-600">
                        <icon-x class="w-5 h-5" />
                    </button>
                </div>

                <div class="px-6 pt-4 pb-2">
                    <input
                        v-model="addFromRoomSearch"
                        type="text"
                        class="form-input"
                        placeholder="Search by name, category, or subcategory…"
                    />
                </div>

                <div class="overflow-y-auto overflow-x-hidden flex-1" @scroll.passive="handleAppItemsListScroll">
                    <div v-if="loadingAppItems" class="text-center py-14">
                        <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
                        <div class="mt-4 text-gray-500 text-sm">Loading items…</div>
                    </div>
                    <div v-else-if="!appLibraryItems.length" class="text-center py-14 text-gray-500 text-sm">
                        No items found in the items library.
                    </div>
                    <div v-else-if="filteredAppLibraryItems.length === 0" class="text-center py-14 text-gray-500 text-sm">
                        No items match your search.
                    </div>
                    <template v-else>
                        <table class="w-full text-sm table-fixed">
                            <thead class="text-gray-500 uppercase text-xs tracking-wide sticky top-0 z-10 shadow-sm">
                                <tr>
                                    <th class="px-3 py-3 text-left font-semibold bg-gray-50 w-[22%]">Item Name</th>
                                    <th class="px-2 py-3 text-left font-semibold bg-gray-50 w-[14%]">Category</th>
                                    <th class="px-2 py-3 text-left font-semibold bg-gray-50 w-[14%]">Subcategory</th>
                                    <th class="px-2 py-3 text-right font-semibold bg-gray-50 w-[10%]">Price</th>
                                    <th class="px-2 py-3 text-center font-semibold bg-gray-50 w-[9%]">Qty</th>
                                    <th class="px-2 py-3 text-center font-semibold bg-gray-50 w-[10%]">Delta %</th>
                                    <th class="px-2 py-3 text-right font-semibold bg-gray-50 w-[12%]">Total</th>
                                    <th class="px-2 py-3 text-center font-semibold bg-gray-50 w-[9%]">Action</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100">
                                <tr v-for="item in displayedAppLibraryItems" :key="item.itemId" class="hover:bg-gray-50 transition-colors">
                                    <td class="px-3 py-2.5 font-semibold text-gray-800 truncate" :title="item.name || ''">{{ item.name || '—' }}</td>
                                    <td class="px-2 py-2.5 text-gray-600 truncate" :title="item.categoryName || ''">{{ item.categoryName || '—' }}</td>
                                    <td class="px-2 py-2.5 text-gray-600 truncate" :title="item.subcategoryName || ''">{{ item.subcategoryName || '—' }}</td>
                                    <td class="px-2 py-2.5 text-right font-semibold text-gray-800 truncate">{{ formatMoney(item.price || 0) }}</td>
                                    <td class="px-2 py-2.5 text-center">
                                        <input
                                            v-model.number="addFromRoomQty[item.itemId]"
                                            type="number"
                                            min="1"
                                            step="1"
                                            class="form-input w-full max-w-[4rem] mx-auto text-center py-1 px-1"
                                            @blur="normalizeAddQty(item.itemId)"
                                        />
                                    </td>
                                    <td class="px-2 py-2.5 text-center">
                                        <input
                                            v-model.number="addFromRoomDelta[item.itemId]"
                                            type="number"
                                            step="0.1"
                                            class="form-input w-full max-w-[4.5rem] mx-auto text-center py-1 px-1"
                                            placeholder="0"
                                            @blur="normalizeAddDelta(item.itemId)"
                                        />
                                    </td>
                                    <td class="px-2 py-2.5 text-right font-semibold text-gray-800 truncate">
                                        {{ formatMoney(addItemTotalCost(item)) }}
                                    </td>
                                    <td class="px-2 py-2.5 text-center">
                                        <button
                                            type="button"
                                            class="btn btn-sm btn-outline-primary px-2"
                                            :disabled="!!addingFromRoomItemId || !(addFromRoomQty[item.itemId] > 0)"
                                            @click="addItemFromLibrary(item)"
                                        >
                                            <span v-if="addingFromRoomItemId === String(item.itemId)" class="animate-[spin_1.5s_linear_infinite] border-2 border-primary border-r-transparent rounded-full w-3 h-3 inline-block mr-1"></span>
                                            {{ addingFromRoomItemId === String(item.itemId) ? '…' : 'Add' }}
                                        </button>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                        <div v-if="hasMoreAppLibraryItems" class="py-3 text-center text-xs text-gray-400">
                            Scroll for more…
                        </div>
                    </template>
                </div>

                <div class="px-6 py-3 border-t flex items-center justify-between gap-3">
                    <span class="text-xs text-gray-400">
                        Showing {{ displayedAppLibraryItems.length }} of {{ filteredAppLibraryItems.length }} item{{ filteredAppLibraryItems.length !== 1 ? 's' : '' }}
                        <span v-if="hasMoreAppLibraryItems"> · scroll for more</span>
                    </span>
                    <button type="button" class="btn btn-outline-secondary btn-sm" @click="closeAddFromRoomModal">
                        Close
                    </button>
                </div>
            </div>
        </div>
    </div>
    <div v-else-if="!loading" class="p-10 text-center text-gray-500">Room not found.</div>
    <div v-else class="p-10 text-center text-gray-500">
        <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
        <div class="mt-4">Loading room...</div>
    </div>

    <!-- Sync Catalogue Modal -->
    <div v-if="showSyncModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
        <div class="bg-white rounded-2xl shadow-xl w-full max-w-3xl flex flex-col max-h-[85vh]">
            <div class="px-6 py-4 border-b flex items-center justify-between">
                <div>
                    <h2 class="font-bold text-lg">Sync from Catalogue</h2>
                    <p class="text-sm text-gray-500 mt-0.5">Select an item to add it to this room as a procurement line.</p>
                </div>
                <button @click="showSyncModal = false" class="text-gray-400 hover:text-gray-600"><icon-x class="w-5 h-5" /></button>
            </div>

            <!-- Search -->
            <div class="px-6 pt-4 pb-2">
                <input v-model="syncSearch" type="text" class="form-input" placeholder="Search by name, brand, or SKU…" />
            </div>

            <div class="overflow-y-auto flex-1">
                <div v-if="loadingSync" class="text-center py-14">
                    <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
                    <div class="mt-4 text-gray-500 text-sm">Loading catalogue...</div>
                </div>
                <div v-else-if="filteredSyncItems.length === 0" class="text-center py-14 text-gray-500 text-sm">
                    No unlinked catalogue items found.
                </div>
                <table v-else class="w-full text-sm">
                    <thead class="bg-gray-50 text-gray-500 uppercase text-xs tracking-wide">
                        <tr>
                            <th class="px-6 py-3 text-left font-semibold">Item Name</th>
                            <th class="px-4 py-3 text-left font-semibold">Brand</th>
                            <th class="px-4 py-3 text-left font-semibold">SKU</th>
                            <th class="px-4 py-3 text-right font-semibold">Price</th>
                            <th class="px-4 py-3 text-center font-semibold">Action</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100">
                        <tr v-for="item in filteredSyncItems" :key="item.id" class="hover:bg-gray-50 transition-colors">
                            <td class="px-6 py-3 font-semibold text-gray-800">{{ item.name || item.title || '—' }}</td>
                            <td class="px-4 py-3 text-gray-600">{{ item.brandName || '—' }}</td>
                            <td class="px-4 py-3 text-gray-500 font-mono text-xs">{{ item.sku || '—' }}</td>
                            <td class="px-4 py-3 text-right font-semibold text-gray-800">{{ formatMoney(catalogueUnitPrice(item)) }}</td>
                            <td class="px-4 py-3 text-center">
                                <button
                                    class="btn btn-sm btn-outline-info"
                                    :disabled="syncingItemId === item.id"
                                    @click="syncCatalogueItem(item.id)"
                                >
                                    <span v-if="syncingItemId === item.id" class="animate-[spin_1.5s_linear_infinite] border-2 border-info border-r-transparent rounded-full w-3 h-3 inline-block mr-1"></span>
                                    {{ syncingItemId === item.id ? 'Syncing…' : 'Add to Room' }}
                                </button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="px-6 py-3 border-t flex items-center justify-between text-xs text-gray-400">
                <span>{{ filteredSyncItems.length }} item{{ filteredSyncItems.length !== 1 ? 's' : '' }} available</span>
                <button class="btn btn-outline-secondary btn-sm" @click="showSyncModal = false">Close</button>
            </div>
        </div>
    </div>

    <!-- Edit Room Modal -->
    <div v-if="showEditRoom" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
        <div class="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div class="px-6 py-4 border-b flex items-center justify-between">
                <h2 class="font-bold text-lg">Edit Room</h2>
                <button type="button" class="text-gray-400 hover:text-gray-600" :disabled="loadingEditRoom || savingRoom" @click="closeEditRoom">
                    <icon-x class="w-5 h-5" />
                </button>
            </div>
            <div class="p-6">
                <div v-if="loadingEditRoom" class="text-center py-10">
                    <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
                    <div class="mt-3 text-sm text-gray-500">Loading room details…</div>
                </div>
                <div v-else class="space-y-4">
                    <div>
                        <label class="block text-sm font-semibold mb-1">Room Name</label>
                        <input
                            v-model="editRoomForm.roomName"
                            type="text"
                            class="form-input"
                            placeholder="e.g. Primary Bedroom"
                            :disabled="savingRoom"
                        />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Room Type</label>
                        <input
                            v-model="editRoomForm.roomType"
                            type="text"
                            class="form-input"
                            placeholder="e.g. Bedroom"
                            :disabled="savingRoom"
                        />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Notes</label>
                        <textarea
                            v-model="editRoomForm.notes"
                            class="form-textarea"
                            rows="3"
                            placeholder="Optional notes..."
                            :disabled="savingRoom"
                        ></textarea>
                    </div>
                </div>
            </div>
            <div class="px-6 py-4 border-t flex justify-end gap-2">
                <button type="button" class="btn btn-outline-secondary" :disabled="loadingEditRoom || savingRoom" @click="closeEditRoom">
                    Cancel
                </button>
                <button type="button" class="btn btn-primary" :disabled="loadingEditRoom || savingRoom" @click="saveEditRoom">
                    {{ savingRoom ? 'Saving…' : 'Save Changes' }}
                </button>
            </div>
        </div>
    </div>

</template>

<script lang="ts" setup>
import { computed, reactive, ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import { useMeta } from '@/composables/use-meta';
import {
    statusBadgeClass,
    formatMoney,
    formatMoneyExact,
    formatAllowanceDelta,
    calcLineTotalWithDelta,
    lineStatusOptions,
    fetchCategoryNameMap,
    mapProcurementItemToLine,
    mapProcurementCandidate,
    lineDisplayName,
    canSplitLine,
    getApprovedCandidate,
    calcRoomCompletionFromLines,
    getShippingCostPerUnit,
    setShippingCostPerUnit,
    syncLinePricingFromApproved,
    calcCandidatePricing,
    computeShippingCostPerUnit,
    usesDefaultShippingPercent,
    DEFAULT_SHIPPING_COST_PERCENT,
    DEFAULT_CANDIDATE_TAX,
    SHIPPING_COST_NAME,
    isShippingCostName,
    type Candidate,
    type ProcurementLine,
} from './mock-data';
import api from '@/services/request-interceptor';
import { canApproveProcurementCandidate, canManageProcurement } from '@/utils/permissions';
import { isApiProxiedFileUrl, toApiFileRequestUrl } from '@/utils/file-url';
import {
    DEFAULT_FIELD_VISIBILITY,
    isApprovedColumnHidden,
    isCandidateFieldHidden,
    isItemFieldHidden,
    normalizeFieldVisibility,
    readSafeMode,
    shouldRestrictFields,
    type FieldVisibilitySettings,
} from './field-visibility';

import IconPlus from '@/components/icon/icon-plus.vue';
import IconEye from '@/components/icon/icon-eye.vue';
import IconChatDots from '@/components/icon/icon-chat-dots.vue';
import IconHorizontalDots from '@/components/icon/icon-horizontal-dots.vue';
import IconX from '@/components/icon/icon-x.vue';
import IconFolderPlus from '@/components/icon/icon-folder-plus.vue';
import IconFile from '@/components/icon/icon-file.vue';
import IconTrashLines from '@/components/icon/icon-trash-lines.vue';
import IconCaretDown from '@/components/icon/icon-caret-down.vue';
import IconCircleCheck from '@/components/icon/icon-circle-check.vue';

useMeta({ title: 'Procurement Room' });

const route = useRoute();
const router = useRouter();
// Client-portal mode is determined by which route we're mounted under, not the logged-in user's role
// (see workspace-detail.vue for why).
// Contractor portal mode is detected from the route path (most reliable method).
// No inject dependency — each component fetches its own data directly from the public API.
const isContractorPortal = route.path.startsWith('/contractor/procurement/');
const contractorToken = isContractorPortal ? String(route.params.token || '') : '';

const isClient = !!route.params.uuid || isContractorPortal;
const isClientPortal = !!route.params.uuid && !isContractorPortal;
const safeMode = ref(false);
const isStaffManager = computed(() => canManageProcurement() && !isContractorPortal && !isClient);
const canManage = computed(() => isStaffManager.value && !safeMode.value);
const canApproveCandidate = computed(
    () => !isContractorPortal && !safeMode.value && canApproveProcurementCandidate()
);
const workspaceId = String(route.params.workspaceId || '');
const roomId = String(route.params.roomId || route.params.roomUuid);
const sheetParam = isContractorPortal ? contractorToken : (isClient ? String(route.params.uuid) : workspaceId);

const workspace = ref<any>(null);
const room = ref<any>(null);
const lines = ref<ProcurementLine[]>([]);
const loading = ref(true);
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
const showApprovedCol = (key: string) => !restrictFields.value || !isApprovedColumnHidden(fieldVisibility.value, key);
/** Margin / Discount are opaque to client, contractor, and Safe Mode; staff (normal mode) respect visibility settings. */
const showMarginCol = computed(
    () => !isClientPortal && !isContractorPortal && !safeMode.value && showApprovedCol('approvedMargin')
);
const showDiscountCol = computed(
    () => !isClientPortal && !isContractorPortal && !safeMode.value && showApprovedCol('discount')
);
const candidatesByLineId = ref<Record<string, any[]>>({});
const loadingCandidatesFor = ref<string | null>(null);

/** Fixed-position candidate menu (teleported) so table overflow cannot clip it */
const candidateFloat = reactive({
    open: false,
    lineId: '' as string,
    top: 0,
    left: 0,
    width: 280,
});

const openCandidateDdId = computed(() => (candidateFloat.open ? candidateFloat.lineId : null));
const approvingCandidateId = ref<string | null>(null);

const candidateDisplayName = (c: any) => c?.brandProductName || c?.brandName || c?.vendor || 'Untitled candidate';

const lineCandidates = (line: ProcurementLine) => {
    if (Array.isArray(line.candidates) && line.candidates.length) return line.candidates;
    return candidatesByLineId.value[line.id] || [];
};

const selectedCandidatesForLine = (line: ProcurementLine) =>
    lineCandidates(line).filter((c: any) => !!c.isSelected);

const candidateFloatLine = computed(() => lines.value.find((l) => l.id === candidateFloat.lineId) || null);
/** Room dropdown lists shortlisted candidates only. */
const candidateFloatItems = computed(() => {
    const line = candidateFloatLine.value;
    if (!line) return [] as any[];
    return selectedCandidatesForLine(line);
});

const candidateDropdownLabel = (line: ProcurementLine) => {
    const selectedCount = selectedCandidatesForLine(line).length;
    if (loadingCandidatesFor.value === line.id && openCandidateDdId.value === line.id) return 'Loading candidates...';
    if (selectedCount === 0) return 'No shortlist';
    return `${selectedCount} shortlisted`;
};

const positionCandidateFloat = (trigger: HTMLElement) => {
    const rect = trigger.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 280), Math.max(280, window.innerWidth - 16));
    const estimatedHeight = 260;
    let top = rect.bottom + 4;
    let left = rect.left;
    if (left + width > window.innerWidth - 8) left = window.innerWidth - width - 8;
    if (left < 8) left = 8;
    if (top + estimatedHeight > window.innerHeight - 8) {
        top = Math.max(8, rect.top - estimatedHeight - 4);
    }
    candidateFloat.top = top;
    candidateFloat.left = left;
    candidateFloat.width = width;
};

const ensureLineCandidates = async (line: ProcurementLine, opts?: { force?: boolean }) => {
    if (!line?.id) return;
    if (
        !opts?.force &&
        ((Array.isArray(line.candidates) && line.candidates.length) ||
            (Array.isArray(candidatesByLineId.value[line.id]) && candidatesByLineId.value[line.id].length))
    ) {
        return;
    }
    if (isContractorPortal) return;
    loadingCandidatesFor.value = line.id;
    try {
        const { data } = await api.get(`/api/v1/procurements/items/${line.id}/candidates`);
        const mapped = Array.isArray(data) ? data.map(mapProcurementCandidate) : [];
        candidatesByLineId.value = { ...candidatesByLineId.value, [line.id]: mapped };
        line.candidates = mapped;
        const approved = getApprovedCandidate(line);
        if (approved) syncLinePricingFromApproved(line, approved);
    } catch (e) {
        console.error(e);
        candidatesByLineId.value = { ...candidatesByLineId.value, [line.id]: [] };
    } finally {
        loadingCandidatesFor.value = null;
    }
};

/** Load candidates for approved lines so room-table pricing editors have full data. */
const prefetchApprovedLineCandidates = async () => {
    if (!canManage.value || isContractorPortal) return;
    const targets = lines.value.filter((l) => l.approvedCandidateId && !getApprovedCandidate(l));
    const concurrency = 4;
    for (let i = 0; i < targets.length; i += concurrency) {
        await Promise.all(targets.slice(i, i + concurrency).map((l) => ensureLineCandidates(l)));
    }
};

const canEditApprovedPricing = (line: ProcurementLine) =>
    canManage.value && !!(line.approvedCandidateId || getApprovedCandidate(line));

const closeAllCandidateDropdowns = () => {
    candidateFloat.open = false;
    candidateFloat.lineId = '';
};

const openCandidateFloat = async (line: ProcurementLine, event?: Event) => {
    const trigger = (event?.currentTarget as HTMLElement | null) || null;
    if (candidateFloat.open && candidateFloat.lineId === line.id) {
        closeAllCandidateDropdowns();
        return;
    }
    closeLineMenu();
    candidateFloat.lineId = line.id;
    candidateFloat.open = true;
    if (trigger) positionCandidateFloat(trigger);
    await ensureLineCandidates(line);
    if (trigger && candidateFloat.open && candidateFloat.lineId === line.id) {
        positionCandidateFloat(trigger);
    }
};

const toggleCandidateDropdown = async (line: ProcurementLine, event?: Event) => {
    event?.stopPropagation?.();
    await openCandidateFloat(line, event);
};

const lineDetailPath = (line: ProcurementLine) =>
    `${basePath.value}/rooms/${isClient ? room.value.uuid : room.value.id}/lines/${isClient ? line.uuid : line.id}`;

const onCandidateMenuSelect = (line: ProcurementLine, c: any) => {
    closeAllCandidateDropdowns();
    if (canManage.value) {
        router.push({ path: lineDetailPath(line), query: { editCandidate: String(c.id) } });
    } else {
        router.push(lineDetailPath(line));
    }
};

const onFloatCandidateSelect = (c: any) => {
    const line = candidateFloatLine.value;
    if (!line) {
        closeAllCandidateDropdowns();
        return;
    }
    onCandidateMenuSelect(line, c);
};

const approveFloatCandidate = async (candidate: any) => {
    const line = candidateFloatLine.value;
    if (!line || !canApproveCandidate.value || approvingCandidateId.value) return;
    approvingCandidateId.value = String(candidate.id);
    try {
        await api.put(`/api/v1/procurements/candidates/${candidate.id}/approve`);
        await ensureLineCandidates(line, { force: true });
        const approved = getApprovedCandidate(line);
        if (approved) {
            syncLinePricingFromApproved(line, approved);
            const draft = buildPricingDraftFromApproved(approved);
            pricingDraftByLine.value = { ...pricingDraftByLine.value, [line.id]: { ...draft } };
            pricingBaselineByLine.value = { ...pricingBaselineByLine.value, [line.id]: { ...draft } };
        }
        Swal.fire({
            title: 'Candidate approved',
            icon: 'success',
            timer: 900,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 320,
        });
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to approve candidate.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        approvingCandidateId.value = null;
    }
};

const onDocumentClickCloseCandidateDd = () => closeAllCandidateDropdowns();


const showCostPerUnit = computed(
    () => showCandidateField('price') || showCandidateField('tax') || showDiscountCol.value || showCandidateField('additionalCosts')
);
const linesTableColspan = computed(() => {
    let n = 2; // Item name + Actions always
    if (canManage.value) n += 1;
    if (showItemField('drawingTag')) n += 1;
    if (showItemField('category')) n += 1;
    if (showItemField('price')) n += 1;
    if (showItemField('quantity')) n += 1;
    if (showItemField('delta')) n += 1;
    if (showItemField('totalItemCost')) n += 1;
    if (showApprovedCol('selectedPrice')) n += 1;
    if (showApprovedCol('tax')) n += 1;
    if (showDiscountCol.value) n += 1;
    if (showApprovedCol('additionalCosts')) n += 1;
    if (showCostPerUnit.value) n += 1;
    if (showApprovedCol('approvedCandidateQuantity')) n += 1;
    if (showApprovedCol('approvedTotalCost')) n += 1;
    if (showMarginCol.value) n += 1;
    if (showApprovedCol('approvedVariance')) n += 1;
    if (showItemField('completion')) n += 1;
    return n;
});

const basePath = computed(() => {
    if (!workspace.value) return '';
    if (isContractorPortal) {
        return `/contractor/procurement/${contractorToken}`;
    }
    return isClient ? `/client/procurement/${workspace.value.uuid}` : `/apps/procurement/workspaces/${workspace.value.id}`;
});

const activeTab = ref<'lines' | 'attachments'>('lines');
const attachments = ref<any[]>([]);
const loadingAttachments = ref(false);
const uploadingAttachment = ref(false);
const attachmentUploadSuccess = ref(false);
const newestAttachmentId = ref<number | string | null>(null);
const roomFileInput = ref<HTMLInputElement | null>(null);
let attachmentSuccessTimer: ReturnType<typeof setTimeout> | null = null;
let attachmentHighlightTimer: ReturnType<typeof setTimeout> | null = null;

const showSyncModal = ref(false);
const syncItems = ref<any[]>([]);
const loadingSync = ref(false);
const syncingItemId = ref<number | null>(null);
const syncSearch = ref('');

interface AppLibraryItem {
    itemId: number;
    name: string;
    price: number;
    categoryId?: number;
    subcategoryId?: number;
    categoryName?: string;
    subcategoryName?: string;
    serviceType?: string;
}

const showAddFromRoomModal = ref(false);
const addFromRoomSearch = ref('');
const addFromRoomQty = ref<Record<string | number, number>>({});
/** Optional delta % per library item — same formula as project room allowances. */
const addFromRoomDelta = ref<Record<string | number, number | null>>({});
const addingFromRoomItemId = ref<string | null>(null);
const loadingAppItems = ref(false);
const appLibraryItems = ref<AppLibraryItem[]>([]);
const APP_ITEMS_PAGE_SIZE = 10;
const visibleAppItemsCount = ref(APP_ITEMS_PAGE_SIZE);

const APP_ITEM_SERVICE_TYPES = [
    'Construction Service',
    'Furnishing Service',
    'Finish Details',
    'Design Project Management',
];

const filteredSyncItems = computed(() => {
    const q = syncSearch.value.toLowerCase().trim();
    if (!q) return syncItems.value;
    return syncItems.value.filter((i: any) =>
        (i.name || i.title || '').toLowerCase().includes(q) ||
        (i.brandName || '').toLowerCase().includes(q) ||
        (i.sku || '').toLowerCase().includes(q)
    );
});

const filteredAppLibraryItems = computed(() => {
    const items = appLibraryItems.value;
    const q = addFromRoomSearch.value.toLowerCase().trim();
    if (!q) return items;
    return items.filter((item) => {
        const hay = `${item.name} ${item.categoryName || ''} ${item.subcategoryName || ''} ${item.serviceType || ''}`.toLowerCase();
        return hay.includes(q);
    });
});

const displayedAppLibraryItems = computed(() =>
    filteredAppLibraryItems.value.slice(0, visibleAppItemsCount.value)
);

const hasMoreAppLibraryItems = computed(
    () => displayedAppLibraryItems.value.length < filteredAppLibraryItems.value.length
);

const loadMoreAppLibraryItems = () => {
    if (!hasMoreAppLibraryItems.value) return;
    visibleAppItemsCount.value += APP_ITEMS_PAGE_SIZE;
};

const handleAppItemsListScroll = (event: Event) => {
    if (!hasMoreAppLibraryItems.value || loadingAppItems.value) return;
    const el = event.target as HTMLElement | null;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight <= 28) {
        loadMoreAppLibraryItems();
    }
};

watch(addFromRoomSearch, () => {
    visibleAppItemsCount.value = APP_ITEMS_PAGE_SIZE;
});

const flattenServiceCategoryItems = (categories: any[]): AppLibraryItem[] => {
    const out: AppLibraryItem[] = [];
    const seen = new Set<number>();
    for (const cat of categories || []) {
        const categoryId = cat?.categoryId != null ? Number(cat.categoryId) : undefined;
        const categoryName = String(cat?.name || '').trim();
        const serviceType = String(cat?.serviceType || '').trim() || undefined;
        for (const sub of cat?.subcategories || []) {
            const subcategoryId = sub?.subcategoryId != null ? Number(sub.subcategoryId) : undefined;
            const subcategoryName = String(sub?.name || '').trim();
            for (const item of sub?.items || []) {
                const itemId = Number(item?.itemId);
                if (!Number.isFinite(itemId) || seen.has(itemId)) continue;
                seen.add(itemId);
                out.push({
                    itemId,
                    name: String(item?.name || '').trim() || `Item ${itemId}`,
                    price: Number(item?.price) || 0,
                    categoryId,
                    subcategoryId,
                    categoryName: categoryName || undefined,
                    subcategoryName: subcategoryName || undefined,
                    serviceType,
                });
            }
        }
    }
    return out.sort((a, b) => a.name.localeCompare(b.name));
};

/** Load all Item-table rows via service-category (same source as proposal builder). */
const fetchAppLibraryItems = async () => {
    loadingAppItems.value = true;
    try {
        const qs = APP_ITEM_SERVICE_TYPES.map((s) => `serviceType=${encodeURIComponent(s)}`).join('&');
        const res = await api.get(`/api/v1/service-category?${qs}`);
        appLibraryItems.value = flattenServiceCategoryItems(Array.isArray(res.data) ? res.data : []);
        for (const item of appLibraryItems.value) {
            if (addFromRoomQty.value[item.itemId] == null) addFromRoomQty.value[item.itemId] = 1;
            if (addFromRoomDelta.value[item.itemId] == null) addFromRoomDelta.value[item.itemId] = null;
        }
    } catch (e) {
        console.error('Failed to load app items', e);
        appLibraryItems.value = [];
        Swal.fire({
            title: 'Error',
            text: 'Could not load items from the library. Please try again.',
            icon: 'error',
        });
    } finally {
        loadingAppItems.value = false;
    }
};

const openAddLine = async () => {
    addFromRoomSearch.value = '';
    addFromRoomQty.value = {};
    addFromRoomDelta.value = {};
    addingFromRoomItemId.value = null;
    visibleAppItemsCount.value = APP_ITEMS_PAGE_SIZE;
    showAddFromRoomModal.value = true;
    await fetchAppLibraryItems();
};

const closeAddFromRoomModal = () => {
    if (addingFromRoomItemId.value) return;
    showAddFromRoomModal.value = false;
    addFromRoomSearch.value = '';
    addingFromRoomItemId.value = null;
    addFromRoomDelta.value = {};
    visibleAppItemsCount.value = APP_ITEMS_PAGE_SIZE;
};

const normalizeAddQty = (itemId: string | number) => {
    addFromRoomQty.value[itemId] = Math.max(1, Math.floor(Number(addFromRoomQty.value[itemId]) || 1));
};

/** Same as project rooms: empty/invalid delta → 0%. */
const normalizeAddDelta = (itemId: string | number) => {
    const raw = addFromRoomDelta.value[itemId];
    if (raw === null || raw === undefined || (raw as unknown) === '') {
        addFromRoomDelta.value[itemId] = null;
        return;
    }
    const n = Number(raw);
    addFromRoomDelta.value[itemId] = Number.isFinite(n) ? n : null;
};

const resolveAddDelta = (itemId: string | number): number => {
    const raw = addFromRoomDelta.value[itemId];
    if (raw === null || raw === undefined || (raw as unknown) === '') return 0;
    const n = Number(raw);
    return Number.isFinite(n) ? n : 0;
};

/** (price × qty) + delta% — same as invoice/project allowances tab. */
const addItemTotalCost = (item: AppLibraryItem): number => {
    const quantity = Math.max(1, Math.floor(Number(addFromRoomQty.value[item.itemId]) || 1));
    return calcLineTotalWithDelta(Number(item.price) || 0, quantity, resolveAddDelta(item.itemId));
};

const addItemFromLibrary = async (item: AppLibraryItem) => {
    const quantity = Math.max(1, Math.floor(Number(addFromRoomQty.value[item.itemId]) || 1));
    addFromRoomQty.value[item.itemId] = quantity;
    const delta = resolveAddDelta(item.itemId);
    const totalItemCost = calcLineTotalWithDelta(Number(item.price) || 0, quantity, delta);
    if (!room.value?.id || addingFromRoomItemId.value) return;

    addingFromRoomItemId.value = String(item.itemId);
    try {
        await api.post(`/api/v1/procurements/${workspaceId}/rooms/${room.value.id}/items`, {
            itemId: item.itemId,
            name: item.name,
            price: item.price,
            quantity,
            delta,
            totalItemCost,
            categoryId: item.categoryId || undefined,
            subcategoryId: item.subcategoryId || undefined,
        });
        Swal.fire({
            title: 'Item added',
            text: `"${item.name}" added (qty ${quantity}${delta ? `, delta ${delta}%` : ''}).`,
            icon: 'success',
            timer: 1600,
            showConfirmButton: false,
        });
        await fetchRoom({ silent: true });
    } catch (e: any) {
        console.error(e);
        Swal.fire({
            title: 'Error',
            text: e.response?.data?.message || e.response?.data?.description || 'Failed to add item.',
            icon: 'error',
        });
    } finally {
        addingFromRoomItemId.value = null;
    }
};

const openSyncModal = async () => {
    showSyncModal.value = true;
    syncSearch.value = '';
    loadingSync.value = true;
    try {
        const res = await api.get('/api/v1/inventory', { params: { pageNumber: 0, pageSize: 500 } });
        syncItems.value = (res.data.inventory || []).filter((i: any) => i.syncStatus !== 'SYNCED');
    } catch (e) {
        console.error(e);
        Swal.fire({ title: 'Error', text: 'Failed to load catalogue.', icon: 'error' });
    } finally {
        loadingSync.value = false;
    }
};

/** Catalogue cost for display — prefer vendorPrice (vendor cost) over retail/line price. */
const catalogueUnitPrice = (item: any): number => {
    const vendorPrice = item?.vendorPrice != null && item.vendorPrice !== '' ? Number(item.vendorPrice) : NaN;
    const price = item?.price != null && item.price !== '' ? Number(item.price) : NaN;
    if (Number.isFinite(vendorPrice) && vendorPrice > 0) return vendorPrice;
    if (Number.isFinite(price) && price > 0) return price;
    if (Number.isFinite(vendorPrice)) return vendorPrice;
    if (Number.isFinite(price)) return price;
    return 0;
};

const syncCatalogueItem = async (inventoryId: number) => {
    syncingItemId.value = inventoryId;
    try {
        await api.post(`/api/v1/procurements/${workspaceId}/rooms/${room.value.id}/sync-inventory/${inventoryId}`);
        Swal.fire({ title: 'Success', text: 'Item synced to room.', icon: 'success', timer: 2000, showConfirmButton: false });
        syncItems.value = syncItems.value.filter(i => i.id !== inventoryId);
        await fetchRoom({ silent: true });
    } catch (e: any) {
        console.error(e);
        Swal.fire({ title: 'Error', text: e.response?.data?.message || 'Failed to sync item.', icon: 'error' });
    } finally {
        syncingItemId.value = null;
    }
};

const fetchAttachments = async (opts?: { silent?: boolean }) => {
    if (!room.value?.id) return;
    if (!opts?.silent) loadingAttachments.value = true;
    try {
        const res = await api.get(`/api/v1/procurements/rooms/${room.value.id}/attachments`);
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

const handleRoomFileChange = async (e: Event) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    uploadingAttachment.value = true;
    attachmentUploadSuccess.value = false;
    const previousIds = new Set(attachments.value.map((a: any) => a.id));

    try {
        const form = new FormData();
        form.append('file', file);
        await api.post(`/api/v1/procurements/rooms/${room.value.id}/attachments`, form, {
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
        if (roomFileInput.value) roomFileInput.value.value = '';
    }
};

const openSecureFile = async (url: string) => {
    if (!url) return;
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

const deleteRoomAttachment = async (attachmentId: number) => {
    const r = await Swal.fire({ title: 'Delete attachment?', showCancelButton: true, confirmButtonText: 'Delete', confirmButtonColor: '#e11d48', width: 380 });
    if (!r.isConfirmed) return;
    try {
        await api.delete(`/api/v1/procurements/rooms/${room.value.id}/attachments/${attachmentId}`);
        attachments.value = attachments.value.filter((a: any) => a.id !== attachmentId);
    } catch (e) {
        Swal.fire({ title: 'Error', text: 'Failed to delete attachment.', icon: 'error', width: 400 });
    }
};

const tabs = computed(() => [
    { key: 'lines', label: 'Lines', badge: lines.value.length },
    { key: 'attachments', label: 'Attachments', badge: attachments.value.length },
]);

const fetchRoom = async (opts?: { silent?: boolean }) => {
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

        workspace.value = { id: String(data.id), uuid: data.uuid ? String(data.uuid) : '', name: data.sheetName };
        fieldVisibility.value = normalizeFieldVisibility(data.clientFieldVisibility);
        safeMode.value = readSafeMode(data.id);

        for (const p of data.procurementProjects || []) {
            const match = (p.procurementRooms || []).find((r: any) => isClient ? String(r.uuid) === roomId : String(r.id) === roomId);
            if (!match) continue;

            const items = match.procurementItems?.[0]?.procurementItems || [];
            const roomBudget = items.reduce((sum: number, item: any) => {
                const qty = item.quantity || 0;
                const price = item.price || 0;
                const delta =
                    item.delta != null && item.delta !== ''
                        ? Number(item.delta)
                        : null;
                return sum + calcLineTotalWithDelta(price, qty, delta);
            }, 0);
            const mappedLines = items.map((item: any) => mapProcurementItemToLine(item, categoryNames, data.updatedAt));
            lines.value = mappedLines;
            const avgCompletion = calcRoomCompletionFromLines(mappedLines);

            room.value = {
                id: String(match.id),
                uuid: match.uuid ? String(match.uuid) : '',
                name: match.roomName,
                type: match.roomType,
                serviceType: 'Full Service',
                sourceProjectId: String(p.projectId),
                sourceProjectName: p.projectName,
                linesCount: items.length,
                completion: match.completion != null && match.completion !== '' ? Number(match.completion) : avgCompletion,
                budget: roomBudget,
                spent: 0,
                exceptions: 0,
                status: 'Active',
            };
            break;
        }
        if (!opts?.silent) loading.value = false;
    } catch (e: any) {
        const msg = e.message || '';
        if (msg.includes('Client portal session expired') || msg.includes('redirecting to login')) {
            loading.value = false;
            return;
        }
        console.error('[room-detail] fetchRoom error:', e);
        workspace.value = null;
        room.value = null;
        lines.value = [];
        loading.value = false;
    }
};

onMounted(async () => {
    document.addEventListener('click', onDocumentClickCloseCandidateDd);
    await fetchRoom();
    if (activeTab.value !== 'attachments') {
        fetchAttachments();
    }
});

watch(activeTab, (tab) => {
    if (tab === 'attachments') fetchAttachments();
});

const filters = reactive({ search: '', status: '', category: '', exceptions: '' });

const statusMenuOpen = ref(false);
const categoryMenuOpen = ref(false);
const exceptionsMenuOpen = ref(false);
const statusFilterRef = ref<HTMLElement | null>(null);
const categoryFilterRef = ref<HTMLElement | null>(null);
const exceptionsFilterRef = ref<HTMLElement | null>(null);

const exceptionsFilterOptions = [
    { value: '', label: 'All' },
    { value: 'yes', label: 'With Exceptions' },
    { value: 'no', label: 'Clean' },
];

const statusFilterLabel = computed(() => filters.status || 'All Statuses');
const categoryFilterLabel = computed(() => filters.category || 'All Categories');
const exceptionsFilterLabel = computed(
    () => exceptionsFilterOptions.find((o) => o.value === filters.exceptions)?.label || 'All'
);

const closeLineFilterMenus = () => {
    statusMenuOpen.value = false;
    categoryMenuOpen.value = false;
    exceptionsMenuOpen.value = false;
};

const toggleStatusMenu = () => {
    const next = !statusMenuOpen.value;
    closeLineFilterMenus();
    statusMenuOpen.value = next;
};

const toggleCategoryMenu = () => {
    const next = !categoryMenuOpen.value;
    closeLineFilterMenus();
    categoryMenuOpen.value = next;
};

const toggleExceptionsMenu = () => {
    const next = !exceptionsMenuOpen.value;
    closeLineFilterMenus();
    exceptionsMenuOpen.value = next;
};

const selectStatusFilter = (value: string) => {
    filters.status = value;
    statusMenuOpen.value = false;
};

const selectCategoryFilter = (value: string) => {
    filters.category = value;
    categoryMenuOpen.value = false;
};

const selectExceptionsFilter = (value: string) => {
    filters.exceptions = value;
    exceptionsMenuOpen.value = false;
};

const handleLineFilterClickOutside = (event: MouseEvent) => {
    const target = event.target as Node;
    if (statusFilterRef.value && !statusFilterRef.value.contains(target)) statusMenuOpen.value = false;
    if (categoryFilterRef.value && !categoryFilterRef.value.contains(target)) categoryMenuOpen.value = false;
    if (exceptionsFilterRef.value && !exceptionsFilterRef.value.contains(target)) exceptionsMenuOpen.value = false;
};
const selectedIds = ref<string[]>([]);

/** Fixed-position line actions menu (teleported) so it isn't clipped by table overflow */
const lineMenu = reactive({
    open: false,
    lineId: '' as string,
    top: 0,
    left: 0,
});

const lineMenuLine = computed(() => lines.value.find((l) => l.id === lineMenu.lineId));
const lineMenuCanSplit = computed(() => canSplitLine(lineMenuLine.value));
const roomCompletion = computed(() => {
    if (lines.value.length) return calcRoomCompletionFromLines(lines.value);
    return room.value?.completion ?? 0;
});

const closeLineMenu = () => {
    lineMenu.open = false;
    lineMenu.lineId = '';
};

const toggleLineMenu = (lineId: string, event: MouseEvent) => {
    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;
    closeAllCandidateDropdowns();
    if (lineMenu.open && lineMenu.lineId === lineId) {
        closeLineMenu();
        return;
    }
    const rect = target.getBoundingClientRect();
    const menuWidth = 220;
    const menuHeight = canSplitLine(lines.value.find((l) => l.id === lineId)) ? 120 : 88;
    let top = rect.bottom + 4;
    let left = rect.right - menuWidth;
    if (left < 8) left = 8;
    if (top + menuHeight > window.innerHeight - 8) {
        top = rect.top - menuHeight - 4;
    }
    lineMenu.lineId = lineId;
    lineMenu.top = Math.max(8, top);
    lineMenu.left = left;
    lineMenu.open = true;
};

const openEditItemFromMenu = (lineId: string) => {
    closeLineMenu();
    if (!lineId || !room.value || !canManage.value) return;
    const line = lines.value.find((l) => l.id === lineId);
    if (!line) return;
    router.push({
        path: `${basePath.value}/rooms/${isClient ? room.value.uuid : room.value.id}/lines/${isClient ? line.uuid : line.id}`,
        query: { edit: '1' },
    });
};

const confirmSplitLine = async (lineId: string) => {
    closeLineMenu();
    if (!lineId || !canManage.value) return;
    const line = lines.value.find((l) => l.id === lineId);
    if (!line || !canSplitLine(line)) return;

    const approved = getApprovedCandidate(line);
    const remaining = (line.quantity || 0) - (approved?.quantity ?? 0);
    const result = await Swal.fire({
        title: 'Split remaining quantity?',
        html: `A new line item will be created for the remaining <b>${remaining}</b> unfulfilled unit${remaining === 1 ? '' : 's'} of “${lineDisplayName(line)}”. The original line stays with its approved candidate; unapproved candidates remain on the original item.`,
        showCancelButton: true,
        confirmButtonText: 'Split Item',
        cancelButtonText: 'Cancel',
        width: 480,
    });
    if (!result.isConfirmed) return;

    try {
        await api.post(`/api/v1/procurements/items/${lineId}/split`);
        await fetchRoom({ silent: true });
        Swal.fire({
            title: 'Item split',
            text: 'The original line and the new remaining-quantity line are now listed.',
            icon: 'success',
            timer: 1400,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 400,
        });
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to split item.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    }
};

const onWindowScrollOrResize = () => {
    if (lineMenu.open) closeLineMenu();
    if (candidateFloat.open) closeAllCandidateDropdowns();
};

onMounted(() => {
    window.addEventListener('scroll', onWindowScrollOrResize, true);
    window.addEventListener('resize', onWindowScrollOrResize);
    document.addEventListener('mousedown', handleLineFilterClickOutside);
});

onBeforeUnmount(() => {
    document.removeEventListener('click', onDocumentClickCloseCandidateDd);
    window.removeEventListener('scroll', onWindowScrollOrResize, true);
    window.removeEventListener('resize', onWindowScrollOrResize);
    document.removeEventListener('mousedown', handleLineFilterClickOutside);
    if (attachmentSuccessTimer) clearTimeout(attachmentSuccessTimer);
    if (attachmentHighlightTimer) clearTimeout(attachmentHighlightTimer);
});

const confirmDeleteLine = async (lineId: string) => {
    closeLineMenu();
    if (!lineId || !canManage.value) return;

    const line = lines.value.find((l) => l.id === lineId);
    const label = line ? lineDisplayName(line) : 'this item';
    const result = await Swal.fire({
        title: 'Delete item?',
        text: `Are you sure you want to delete "${label}"? This cannot be undone.`,
        showCancelButton: true,
        confirmButtonText: 'Delete',
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#e11d48',
        width: 420,
    });
    if (!result.isConfirmed) return;

    try {
        const { data } = await api.delete(`/api/v1/procurements/items/${lineId}`);
        await fetchRoom();
        selectedIds.value = selectedIds.value.filter((id) => id !== lineId);
        Swal.fire({
            title: 'Deleted',
            text: data?.description || 'Item deleted successfully.',
            icon: 'success',
            timer: 1400,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 380,
        });
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to delete item.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    }
};

const categoryOptions = computed(() => Array.from(new Set(lines.value.map((l) => l.category))));

const totalSelected = computed(() => lines.value.reduce((s, l) => s + (l.selectedPrice || 0), 0));

/** Sum of per-line approvedVariance — matches the Variance column in the lines table. */
const totalVariance = computed(() =>
    lines.value.reduce((s, l) => s + (l.approvedVariance ?? 0), 0)
);

/** Sum of per-line approved margin (internal only). */
const totalMargin = computed(() =>
    lines.value.reduce((s, l) => s + (l.approvedMargin ?? 0), 0)
);

const filteredLines = computed(() => {
    const q = filters.search.trim().toLowerCase();
    return lines.value.filter((l) => {
        if (q) {
            const hay = `${l.customName || ''} ${l.itemName} ${l.drawingTag} ${l.category} ${l.candidates.map((c) => c.sku).join(' ')}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        if (filters.status && l.status !== filters.status) return false;
        if (filters.category && l.category !== filters.category) return false;
        if (filters.exceptions === 'yes' && l.exceptions.length === 0) return false;
        if (filters.exceptions === 'no' && l.exceptions.length > 0) return false;
        return true;
    });
});

const allSelected = computed(() => filteredLines.value.length > 0 && filteredLines.value.every((l) => selectedIds.value.includes(l.id)));

const toggleSelectAll = () => {
    if (allSelected.value) {
        selectedIds.value = selectedIds.value.filter((id) => !filteredLines.value.find((l) => l.id === id));
    } else {
        const ids = new Set(selectedIds.value);
        filteredLines.value.forEach((l) => ids.add(l.id));
        selectedIds.value = Array.from(ids);
    }
};

const completionBarColor = (pct: number) => {
    if (pct >= 80) return 'bg-emerald-500';
    if (pct >= 50) return 'bg-blue-500';
    if (pct >= 25) return 'bg-amber-500';
    return 'bg-gray-400';
};

/** BE variance = item_price - candidate_price → positive savings (green), negative overage (red). */
const candidateVarianceClass = (variance: number) =>
    variance >= 0 ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold';

const allowanceDeltaClass = (delta?: number | null) => {
    const d = delta == null ? 0 : Number(delta);
    if (!Number.isFinite(d) || d === 0) return 'text-gray-500';
    return d > 0 ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold';
};

const formatSignedMoney = (amount: number) => {
    const formatted = formatMoney(Math.abs(amount || 0));
    if (amount > 0) return `+${formatted}`;
    if (amount < 0) return `-${formatted}`;
    return formatted;
};

/** Per-unit pricing from the approved candidate for table columns. */
const linePricingMetrics = (line: ProcurementLine) => {
    const approved = getApprovedCandidate(line);
    if (!approved) {
        return {
            discountPercent: 0,
            discountPerUnit: 0,
            taxPerUnit: 0,
            shippingCostPerUnit: 0,
            additionalCostPerUnit: 0,
            costPerUnit: 0,
            margin: 0,
            candidateQty: null as number | null,
            hasApproved: false,
        };
    }
    const pricing = calcCandidatePricing(approved);
    return {
        discountPercent: pricing.discountPct,
        discountPerUnit: pricing.discountPerUnit,
        taxPerUnit: pricing.taxPerUnit,
        shippingCostPerUnit: pricing.shippingCostPerUnit,
        additionalCostPerUnit: pricing.additionalCostPerUnit,
        costPerUnit: pricing.costPerUnit,
        margin: pricing.margin,
        candidateQty: approved.quantity ?? line.approvedCandidateQuantity ?? null,
        hasApproved: true,
    };
};

type PricingField = 'price' | 'discount' | 'qty';
type PricingDraft = { price: number; discount: number; shipping: number; qty: number };

const pricingDraftByLine = ref<Record<string, PricingDraft>>({});
const pricingDirtyByLine = ref<Record<string, boolean>>({});
const pricingBaselineByLine = ref<Record<string, PricingDraft>>({});
const savingPricingLineId = ref<string | null>(null);

const formatNumber = (n: number) => {
    const v = Number(n) || 0;
    return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
};

/** Width in `ch` so $/% sit flush against the digits (no fixed-box gap). */
const inlineNumWidthCh = (value: number | string, minCh = 2, maxCh = 10) => {
    const raw = String(value ?? '0');
    const digits = raw.replace(/[^\d.]/g, '') || '0';
    const len = Math.max(minCh, Math.min(maxCh, digits.length + (digits.includes('.') ? 0 : 0) + 1));
    return `${len}ch`;
};

const blurPricingInput = (event: Event) => {
    (event.target as HTMLInputElement | null)?.blur();
};

const buildPricingDraftFromApproved = (approved: Candidate): PricingDraft => ({
    price: Number(approved.price) || 0,
    discount: Number(approved.discount) || 0,
    shipping: getShippingCostPerUnit(approved.additionalCosts),
    qty: approved.quantity == null ? 1 : Number(approved.quantity) || 0,
});

const pricingFieldValue = (line: ProcurementLine, field: PricingField) => {
    const draft = pricingDraftByLine.value[line.id];
    if (draft) return draft[field];
    const approved = getApprovedCandidate(line);
    if (approved) return buildPricingDraftFromApproved(approved)[field];
    if (field === 'price') return Number(line.selectedPrice) || 0;
    if (field === 'qty') return Number(line.approvedCandidateQuantity) || 0;
    return 0;
};

/** Apply draft locally. Shipping is read-only on the room table — only auto-refreshes to 10% in default mode. */
const applyDraftToApproved = (line: ProcurementLine, draft: PricingDraft, opts?: { autoShippingFromPrice?: boolean }) => {
    const approved = getApprovedCandidate(line);
    if (!approved) return null;
    approved.price = Math.max(0, Number(draft.price) || 0);
    approved.discount = Math.max(0, Math.min(100, Number(draft.discount) || 0));
    approved.quantity = Math.max(0, Math.round(Number(draft.qty) || 0));
    approved.tax = DEFAULT_CANDIDATE_TAX;
    const defaultShipping = usesDefaultShippingPercent(approved.additionalCosts);
    if (opts?.autoShippingFromPrice && defaultShipping) {
        const shipping = computeShippingCostPerUnit(approved.price, DEFAULT_SHIPPING_COST_PERCENT);
        draft.shipping = shipping;
        setShippingCostPerUnit(approved, shipping);
    } else {
        draft.shipping = getShippingCostPerUnit(approved.additionalCosts);
    }
    syncLinePricingFromApproved(line, approved);
    return approved;
};

const onPricingFocus = async (line: ProcurementLine, event?: Event) => {
    if (!canManage.value) return;
    event?.stopPropagation?.();
    await ensureLineCandidates(line);
    const approved = getApprovedCandidate(line);
    if (!approved) return;
    if (!pricingDraftByLine.value[line.id]) {
        const draft = buildPricingDraftFromApproved(approved);
        pricingDraftByLine.value = { ...pricingDraftByLine.value, [line.id]: { ...draft } };
        pricingBaselineByLine.value = { ...pricingBaselineByLine.value, [line.id]: { ...draft } };
    }
};

const onPricingDraftInput = (line: ProcurementLine, field: PricingField, event: Event) => {
    if (!canManage.value) return;
    const approved = getApprovedCandidate(line);
    if (!approved) return;
    const raw = (event.target as HTMLInputElement).value;
    const num = raw === '' ? 0 : Number(raw);
    const safe = Number.isFinite(num) ? num : 0;
    const draft = pricingDraftByLine.value[line.id]
        ? { ...pricingDraftByLine.value[line.id] }
        : buildPricingDraftFromApproved(approved);

    if (field === 'price') {
        draft.price = Math.max(0, safe);
        applyDraftToApproved(line, draft, { autoShippingFromPrice: true });
    } else if (field === 'discount') {
        draft.discount = Math.max(0, Math.min(100, safe));
        applyDraftToApproved(line, draft);
    } else {
        draft.qty = Math.max(0, Math.round(safe));
        applyDraftToApproved(line, draft);
    }

    pricingDraftByLine.value = { ...pricingDraftByLine.value, [line.id]: { ...draft } };
    pricingDirtyByLine.value = { ...pricingDirtyByLine.value, [line.id]: true };
};

const commitPricingEdit = async (line: ProcurementLine) => {
    if (!canManage.value || savingPricingLineId.value === line.id) return;
    if (!pricingDirtyByLine.value[line.id]) return;

    await ensureLineCandidates(line);
    const approved = getApprovedCandidate(line);
    const draft = pricingDraftByLine.value[line.id];
    if (!approved || !draft) return;

    const baseline = pricingBaselineByLine.value[line.id];
    const sameAsBaseline =
        baseline &&
        baseline.price === draft.price &&
        baseline.discount === draft.discount &&
        baseline.shipping === draft.shipping &&
        baseline.qty === draft.qty;
    if (sameAsBaseline) {
        pricingDirtyByLine.value = { ...pricingDirtyByLine.value, [line.id]: false };
        return;
    }

    savingPricingLineId.value = line.id;
    try {
        applyDraftToApproved(line, draft);
        const payload = {
            brandName: approved.brandName || '',
            brandProductName: approved.brandProductName || '',
            status: approved.status || 'Not Started',
            price: draft.price,
            quantity: draft.qty,
            discount: draft.discount,
            tax: DEFAULT_CANDIDATE_TAX,
            sku: approved.sku || '',
            vendorUrl: approved.vendorUrl || '',
            shippingClass: approved.shippingClass || '',
            leadTime: approved.leadTime,
            vendor: approved.vendor || '',
            inventoryId: approved.inventoryId,
            syncWithCatalogue: false,
        };
        await api.put(`/api/v1/procurements/candidates/${approved.id}`, payload);

        // Shipping is read-only on the room table. Persist only the auto 10% Shipping Cost when still in default mode.
        if (usesDefaultShippingPercent(approved.additionalCosts) && baseline?.shipping !== draft.shipping) {
            const shippingPayload = { name: SHIPPING_COST_NAME, cost: draft.shipping };
            const existingShipping = (approved.additionalCosts || []).find((ac) => isShippingCostName(ac.name));
            const shippingId = existingShipping?.id;
            const isTemp = !shippingId || String(shippingId).startsWith('temp');
            if (!isTemp) {
                await api.put(`/api/v1/procurements/candidates/costs/${shippingId}`, shippingPayload);
            } else {
                await api.post(`/api/v1/procurements/candidates/${approved.id}/costs`, shippingPayload);
            }
        }

        // Refresh candidates so ids/totals match BE
        loadingCandidatesFor.value = line.id;
        try {
            const { data } = await api.get(`/api/v1/procurements/items/${line.id}/candidates`);
            const mapped = Array.isArray(data) ? data.map(mapProcurementCandidate) : [];
            candidatesByLineId.value = { ...candidatesByLineId.value, [line.id]: mapped };
            line.candidates = mapped;
            const refreshed = getApprovedCandidate(line);
            if (refreshed) {
                syncLinePricingFromApproved(line, refreshed);
                const nextDraft = buildPricingDraftFromApproved(refreshed);
                pricingDraftByLine.value = { ...pricingDraftByLine.value, [line.id]: { ...nextDraft } };
                pricingBaselineByLine.value = { ...pricingBaselineByLine.value, [line.id]: { ...nextDraft } };
            }
        } finally {
            loadingCandidatesFor.value = null;
        }
        pricingDirtyByLine.value = { ...pricingDirtyByLine.value, [line.id]: false };
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to update pricing.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
        // Reload candidates to restore server values
        try {
            await ensureLineCandidates(line);
            // force refetch
            const { data } = await api.get(`/api/v1/procurements/items/${line.id}/candidates`);
            const mapped = Array.isArray(data) ? data.map(mapProcurementCandidate) : [];
            candidatesByLineId.value = { ...candidatesByLineId.value, [line.id]: mapped };
            line.candidates = mapped;
            const refreshed = getApprovedCandidate(line);
            if (refreshed) {
                syncLinePricingFromApproved(line, refreshed);
                const nextDraft = buildPricingDraftFromApproved(refreshed);
                pricingDraftByLine.value = { ...pricingDraftByLine.value, [line.id]: { ...nextDraft } };
                pricingBaselineByLine.value = { ...pricingBaselineByLine.value, [line.id]: { ...nextDraft } };
            }
        } catch {
            /* ignore secondary failure */
        }
        pricingDirtyByLine.value = { ...pricingDirtyByLine.value, [line.id]: false };
    } finally {
        savingPricingLineId.value = null;
    }
};

const editingDrawingTagId = ref<string | null>(null);
const drawingTagDraft = ref('');
const savingDrawingTagId = ref<string | null>(null);
const drawingTagInputEl = ref<HTMLInputElement | null>(null);
let drawingTagSkipBlur = false;

/** Inline delta % edit (item allowance total). */
const deltaDraftByLine = ref<Record<string, number>>({});
const deltaDirtyByLine = ref<Record<string, boolean>>({});
const deltaBaselineByLine = ref<Record<string, number>>({});
const savingDeltaLineId = ref<string | null>(null);

const deltaFieldValue = (line: ProcurementLine) => {
    if (deltaDraftByLine.value[line.id] != null) return deltaDraftByLine.value[line.id];
    const d = line.delta == null || line.delta === ('' as unknown as number) ? 0 : Number(line.delta);
    return Number.isFinite(d) ? d : 0;
};

const onDeltaFocus = (line: ProcurementLine) => {
    if (!canManage.value) return;
    if (deltaDraftByLine.value[line.id] == null) {
        const current = deltaFieldValue(line);
        deltaDraftByLine.value = { ...deltaDraftByLine.value, [line.id]: current };
        deltaBaselineByLine.value = { ...deltaBaselineByLine.value, [line.id]: current };
    }
};

const onDeltaDraftInput = (line: ProcurementLine, event: Event) => {
    if (!canManage.value) return;
    const raw = (event.target as HTMLInputElement).value;
    const num = raw === '' ? 0 : Number(raw);
    const safe = Number.isFinite(num) ? num : 0;
    deltaDraftByLine.value = { ...deltaDraftByLine.value, [line.id]: safe };
    deltaDirtyByLine.value = { ...deltaDirtyByLine.value, [line.id]: true };
    // Live-update Allowance Total while typing
    const nextTotal = calcLineTotalWithDelta(Number(line.price) || 0, line.quantity || 0, safe);
    line.delta = safe;
    line.totalItemCost = nextTotal;
    line.allowance = nextTotal;
    refreshRoomBudgetFromLines();
};

const refreshRoomBudgetFromLines = () => {
    if (!room.value) return;
    room.value.budget = lines.value.reduce(
        (sum, l) => sum + calcLineTotalWithDelta(Number(l.price) || 0, l.quantity || 0, l.delta),
        0
    );
};

const commitDeltaEdit = async (line: ProcurementLine) => {
    if (!canManage.value || savingDeltaLineId.value === line.id) return;
    if (!deltaDirtyByLine.value[line.id]) return;

    const draft = deltaFieldValue(line);
    const baseline = deltaBaselineByLine.value[line.id];
    if (baseline != null && baseline === draft) {
        deltaDirtyByLine.value = { ...deltaDirtyByLine.value, [line.id]: false };
        return;
    }

    savingDeltaLineId.value = line.id;
    try {
        await api.put(`/api/v1/procurements/items/${line.id}`, { delta: draft });
        const nextTotal = calcLineTotalWithDelta(Number(line.price) || 0, line.quantity || 0, draft);
        line.delta = draft;
        line.totalItemCost = nextTotal;
        line.allowance = nextTotal;
        deltaBaselineByLine.value = { ...deltaBaselineByLine.value, [line.id]: draft };
        deltaDirtyByLine.value = { ...deltaDirtyByLine.value, [line.id]: false };
        refreshRoomBudgetFromLines();
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to update delta.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
        const restore = baseline != null ? baseline : 0;
        line.delta = restore;
        const restoreTotal = calcLineTotalWithDelta(Number(line.price) || 0, line.quantity || 0, restore);
        line.totalItemCost = restoreTotal;
        line.allowance = restoreTotal;
        deltaDraftByLine.value = { ...deltaDraftByLine.value, [line.id]: restore };
        deltaDirtyByLine.value = { ...deltaDirtyByLine.value, [line.id]: false };
        refreshRoomBudgetFromLines();
    } finally {
        savingDeltaLineId.value = null;
    }
};

const setDrawingTagInputRef = (el: unknown) => {
    drawingTagInputEl.value = (el as HTMLInputElement | null) || null;
};

const startDrawingTagEdit = async (line: ProcurementLine) => {
    if (!canManage.value || savingDrawingTagId.value) return;
    editingDrawingTagId.value = line.id;
    drawingTagDraft.value = line.drawingTag || '';
    await nextTick();
    drawingTagInputEl.value?.focus();
    drawingTagInputEl.value?.select();
};

const cancelDrawingTagEdit = () => {
    drawingTagSkipBlur = true;
    editingDrawingTagId.value = null;
    drawingTagDraft.value = '';
    nextTick(() => {
        drawingTagSkipBlur = false;
    });
};

const saveDrawingTag = async (line: ProcurementLine) => {
    if (drawingTagSkipBlur) return;
    if (editingDrawingTagId.value !== line.id || savingDrawingTagId.value === line.id) return;

    const nextTag = drawingTagDraft.value.trim();
    const prevTag = (line.drawingTag || '').trim();
    if (nextTag === prevTag) {
        editingDrawingTagId.value = null;
        drawingTagDraft.value = '';
        return;
    }

    savingDrawingTagId.value = line.id;
    try {
        await api.put(`/api/v1/procurements/items/${line.id}/drawingTag`, {
            drawingTag: nextTag,
        });
        line.drawingTag = nextTag;
        editingDrawingTagId.value = null;
        drawingTagDraft.value = '';
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to update drawing tag.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
        await nextTick();
        drawingTagInputEl.value?.focus();
    } finally {
        savingDrawingTagId.value = null;
    }
};

const bulkAddCandidates = () => {
    Swal.fire({ title: `Add candidates to ${selectedIds.value.length} lines`, text: 'You can paste vendor URLs or pick from catalogue.', icon: 'info', width: 380 });
};
const bulkMarkReadyToOrder = async () => {
    const r = await Swal.fire({ title: `Mark ${selectedIds.value.length} lines as Ready to Order?`, showCancelButton: true, confirmButtonText: 'Mark Ready', width: 400 });
    if (r.isConfirmed) {
        lines.value.forEach((l) => {
            if (selectedIds.value.includes(l.id)) l.status = 'Ready to Order';
        });
        selectedIds.value = [];
    }
};
const bulkDuplicate = () => {
    Swal.fire({ title: `Duplicate ${selectedIds.value.length} candidates`, text: 'Pick destination room(s) to copy these candidates into.', icon: 'info', width: 400 });
};
const bulkDelete = async () => {
    const r = await Swal.fire({ title: `Delete ${selectedIds.value.length} lines?`, showCancelButton: true, confirmButtonText: 'Delete', confirmButtonColor: '#e11d48', width: 380 });
    if (r.isConfirmed) {
        lines.value = lines.value.filter((l) => !selectedIds.value.includes(l.id));
        selectedIds.value = [];
    }
};

// ── Edit / Delete Room ─────────────────────────────────────────────────────
const showEditRoom = ref(false);
const savingRoom = ref(false);
const loadingEditRoom = ref(false);
const editRoomForm = ref({ roomName: '', roomType: '', notes: '' });

const closeEditRoom = () => {
    if (loadingEditRoom.value || savingRoom.value) return;
    showEditRoom.value = false;
};

const openEditRoom = async () => {
    if (!room.value?.id) return;
    editRoomForm.value = { roomName: '', roomType: '', notes: '' };
    showEditRoom.value = true;
    loadingEditRoom.value = true;
    try {
        const { data } = await api.get(`/api/v1/procurements/rooms/${room.value.id}`);
        editRoomForm.value = {
            roomName: data?.roomName || '',
            roomType: data?.roomType || '',
            notes: data?.notes || '',
        };
    } catch (e: any) {
        showEditRoom.value = false;
        const msg = e?.response?.data?.message || e?.response?.data?.description || 'Failed to load room details.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        loadingEditRoom.value = false;
    }
};

const saveEditRoom = async () => {
    if (!room.value?.id || savingRoom.value || loadingEditRoom.value) return;
    savingRoom.value = true;
    try {
        await api.put(`/api/v1/procurements/rooms/${room.value.id}`, {
            roomName: editRoomForm.value.roomName,
            procurementRoomName: editRoomForm.value.roomName,
            roomType: editRoomForm.value.roomType,
            notes: editRoomForm.value.notes,
        });
        showEditRoom.value = false;
        await fetchRoom();
        Swal.fire({ title: 'Room updated', icon: 'success', timer: 1100, timerProgressBar: true, showConfirmButton: false, width: 360 });
    } catch (e: any) {
        const msg = e?.response?.data?.message || e?.response?.data?.description || 'Failed to update room.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        savingRoom.value = false;
    }
};

const deleteRoom = async () => {
    const r = await Swal.fire({
        title: 'Delete room?',
        text: 'This will permanently delete the room and all its items. This cannot be undone.',
        showCancelButton: true,
        confirmButtonText: 'Delete',
        confirmButtonColor: '#e11d48',
        width: 420,
    });
    if (!r.isConfirmed || !room.value?.id) return;
    try {
        await api.delete(`/api/v1/procurements/rooms/${room.value.id}`);
        Swal.fire({ title: 'Room deleted', icon: 'success', timer: 1100, timerProgressBar: true, showConfirmButton: false, width: 360 });
        // Navigate back to workspace
        window.history.back();
    } catch (e: any) {
        const msg = e?.response?.data?.message || e?.response?.data?.description || 'Failed to delete room.';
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

.lines-toolbar {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
}

.lines-toolbar-search {
    width: 16rem !important;
    min-width: 12rem;
    max-width: 20rem;
    flex: 0 1 16rem;
    height: 38px;
}

.lines-toolbar-picker {
    flex: 0 0 auto;
}

.lines-toolbar-picker-status {
    width: 11rem;
}

.lines-toolbar-picker-category {
    width: 12rem;
}

.lines-toolbar-picker-exceptions {
    width: 10.5rem;
}

.lines-toolbar-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-left: auto;
    flex-shrink: 0;
    flex-wrap: wrap;
    justify-content: flex-end;
}

@media (max-width: 1100px) {
    .lines-toolbar {
        flex-wrap: wrap;
    }

    .lines-toolbar-actions {
        margin-left: 0;
        width: 100%;
    }
}

/* Mobile-only: stack filters, card layout — desktop rules above stay unchanged */
@media (max-width: 767px) {
    .sync-label-full {
        display: none;
    }

    .sync-label-short {
        display: inline;
    }

    .room-header-actions .btn {
        padding: 0.4rem 0.7rem;
        font-size: 0.8125rem;
        line-height: 1.25rem;
    }

    .lines-toolbar {
        flex-wrap: wrap;
        gap: 0.5rem;
    }

    .lines-toolbar-search {
        width: 100% !important;
        max-width: none;
        min-width: 0;
        flex: 1 1 100%;
    }

    .lines-toolbar-picker-status,
    .lines-toolbar-picker-category,
    .lines-toolbar-picker-exceptions {
        width: calc(50% - 0.25rem);
        flex: 1 1 calc(50% - 0.25rem);
        min-width: 0;
    }

    .lines-toolbar-actions {
        margin-left: 0;
        width: 100%;
        justify-content: flex-start;
        gap: 0.4rem;
    }

    .lines-toolbar-actions .btn {
        flex: 1 1 auto;
        font-size: 0.75rem;
        padding: 0.4rem 0.55rem;
        white-space: nowrap;
    }
}

@media (min-width: 768px) {
    .sync-label-short {
        display: none;
    }

    .sync-label-full {
        display: inline;
    }
}


.room-lines-scroll {
    padding: 0 0.25rem;
}

.room-lines-table {
    width: max-content;
    min-width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    table-layout: fixed;
}

.room-lines-table thead th {
    padding: 0.85rem 0.65rem;
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: #6b7280;
    white-space: nowrap;
    vertical-align: middle;
    border-bottom: 1px solid #e5e7eb;
    background: #fafafa;
    overflow: hidden;
    text-overflow: ellipsis;
}

.room-lines-table tbody td {
    padding: 0.95rem 0.65rem;
    vertical-align: middle;
    border-bottom: 1px solid #f3f4f6;
    overflow: hidden;
}

.room-lines-table tbody tr:last-child td {
    border-bottom: 0;
}

.room-lines-table .col-check {
    width: 2.75rem;
    min-width: 2.75rem;
    max-width: 2.75rem;
    padding-left: 0.75rem;
    padding-right: 0.35rem;
    text-align: center !important;
}

.room-lines-table .col-drawing {
    width: 7.5rem;
    min-width: 7.5rem;
    white-space: nowrap;
    text-align: left !important;
}

.room-lines-table .col-item {
    width: 14rem;
    min-width: 12rem;
    text-align: left !important;
}

.room-lines-table .col-category {
    width: 9rem;
    min-width: 8rem;
    white-space: nowrap;
    text-align: left !important;
}

.room-lines-table .col-money {
    width: 7.5rem;
    min-width: 7rem;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    text-align: right !important;
}

.room-lines-table thead th.col-money,
.room-lines-table tbody td.col-money {
    text-align: right !important;
}

.room-lines-table thead th.col-edit,
.room-lines-table tbody td.col-edit {
    width: 7.5rem;
    min-width: 6.75rem;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    text-align: right !important;
    vertical-align: middle;
}

.room-lines-table .col-edit--qty {
    width: 6.5rem;
    min-width: 6rem;
}

/* Push editable controls to the right so whole $value / value% groups share a right edge */
.room-lines-table .col-edit .room-inline-input,
.room-lines-table .col-edit .room-inline-input-wrap,
.room-lines-table .col-edit .room-allowance-field,
.room-lines-table .col-edit .room-affix-field {
    display: inline-flex;
    margin-left: auto;
    margin-right: 0;
}

/* Headers + values share the same right edge */
.room-lines-table thead th.col-money,
.room-lines-table thead th.col-edit,
.room-lines-table thead th.col-qty,
.room-lines-table thead th.col-delta,
.room-lines-table tbody td.col-money,
.room-lines-table tbody td.col-edit,
.room-lines-table tbody td.col-qty,
.room-lines-table tbody td.col-delta {
    text-align: right !important;
}

.room-inline-input {
    display: block;
    width: 5.75rem;
    max-width: 100%;
    min-height: 1.75rem;
    margin: 0 0 0 auto;
    padding: 0.25rem 0.4rem;
    border: 0;
    border-radius: 0.375rem;
    background: transparent;
    color: #374151;
    font-size: 0.8125rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1.25;
    text-align: right;
    box-shadow: none;
    cursor: text;
    transition: color 0.15s ease, background-color 0.15s ease;
    -moz-appearance: textfield;
}

.room-inline-input--narrow {
    width: 4.25rem;
}

.room-inline-input::-webkit-outer-spin-button,
.room-inline-input::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
}

.room-inline-input:hover:not(:disabled) {
    color: #2563eb;
    background: rgba(37, 99, 235, 0.05);
}

.room-inline-input:focus {
    outline: none;
    color: #111827;
    background: rgba(37, 99, 235, 0.05);
    box-shadow: none;
}

.room-inline-input:disabled {
    opacity: 0.55;
    cursor: wait;
    background: transparent;
}

/* Compact $value / value% groups — affix flush to digits; whole group right-aligned in cell */
.room-affix-field {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0;
    width: fit-content;
    max-width: 100%;
    margin: 0 0 0 auto;
    padding: 0.1rem 0.15rem;
    border-radius: 0.375rem;
    vertical-align: middle;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    transition: background-color 0.15s ease;
}

.room-affix-field--readonly {
    padding: 0.1rem 0;
    font-size: 0.8125rem;
    font-weight: 600;
    color: #374151;
}

.room-affix-field:hover:not(.room-affix-field--readonly) {
    background: rgba(37, 99, 235, 0.05);
}

.room-affix-field:focus-within {
    background: rgba(37, 99, 235, 0.05);
}

.room-affix-field__affix {
    flex: 0 0 auto;
    margin: 0;
    padding: 0;
    color: #6b7280;
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.25;
    letter-spacing: 0;
    pointer-events: none;
}

.room-affix-field__input.room-inline-input {
    display: inline-block;
    flex: 0 0 auto;
    width: auto;
    min-width: 1.5ch;
    max-width: 12ch;
    margin: 0 !important;
    padding: 0.25rem 0 !important;
    border: 0;
    text-align: left;
    font-variant-numeric: tabular-nums;
}

.room-affix-field--suffix .room-affix-field__input.room-inline-input {
    text-align: right;
}

.room-lines-table thead th.col-edit--allowance,
.room-lines-table tbody td.col-edit--allowance {
    text-align: right !important;
}

.room-lines-table tbody td.col-edit {
    text-align: right !important;
}

.room-lines-table tbody td.col-edit > .room-affix-field,
.room-lines-table tbody td.col-edit > .room-inline-input {
    display: inline-flex;
    justify-content: flex-end;
    align-items: center;
    vertical-align: middle;
    gap: 0;
    margin-left: auto;
    margin-right: 0;
}

.room-affix-field__input.room-inline-input:hover:not(:disabled),
.room-affix-field__input.room-inline-input:focus {
    background: transparent;
}

/* legacy class names kept for any leftover markup */
.room-inline-input-wrap,
.room-allowance-field {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0;
    width: fit-content;
    margin: 0 0 0 auto;
    padding: 0.1rem 0.15rem;
    border-radius: 0.375rem;
}

.room-inline-prefix,
.room-inline-suffix,
.room-allowance-field__prefix {
    flex-shrink: 0;
    margin: 0;
    padding: 0;
    color: #6b7280;
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.25;
    pointer-events: none;
}

.room-lines-table .col-qty {
    width: 4.5rem;
    min-width: 4.25rem;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    text-align: right !important;
}

.room-lines-table thead th.col-qty {
    text-align: right !important;
}

.room-lines-table .col-delta {
    width: 6.25rem;
    min-width: 6rem;
    white-space: nowrap;
    text-align: right !important;
}

.room-lines-table thead th.col-delta {
    text-align: right !important;
}

.room-lines-table .col-completion {
    width: 9.5rem;
    min-width: 8.5rem;
    text-align: left !important;
}

.room-lines-table .col-actions {
    width: 7rem;
    min-width: 6.5rem;
    padding-left: 0.75rem;
    padding-right: 1rem;
    text-align: center !important;
}

.item-name-cell {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.35rem;
    min-width: 0;
}

.item-name-link {
    display: block;
    max-width: 100%;
    word-break: break-word;
}

.candidate-dd {
    position: relative;
    display: block;
    max-width: 260px;
}

.candidate-dd-trigger {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    max-width: 100%;
    min-height: auto;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: #6b7280;
    font-size: 0.75rem;
    font-weight: 500;
    line-height: 1.25;
    text-align: left;
    box-shadow: none;
    cursor: pointer;
    transition: color 0.15s ease;
}

.candidate-dd-trigger:hover:not(:disabled) {
    color: #2563eb;
    background: transparent;
    border: 0;
    box-shadow: none;
}

.candidate-dd-trigger.is-open {
    color: #2563eb;
    background: transparent;
    border: 0;
    box-shadow: none;
}

.candidate-dd-trigger:disabled,
.candidate-dd-trigger.is-loading {
    opacity: 0.65;
    cursor: wait;
}

.candidate-dd-label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.candidate-dd-caret {
    width: 0.85rem;
    height: 0.85rem;
    flex-shrink: 0;
    color: currentColor;
    opacity: 0.75;
    transition: transform 0.15s ease;
}

.candidate-dd-trigger.is-open .candidate-dd-caret {
    transform: rotate(180deg);
    opacity: 1;
}

.candidate-dd-menu {
    position: absolute;
    z-index: 40;
    top: calc(100% + 0.25rem);
    left: 0;
    right: 0;
    min-width: 200px;
    max-height: 220px;
    overflow-y: auto;
    padding: 0.3rem;
    border: 1px solid #e5e7eb;
    border-radius: 0.65rem;
    background: #fff;
    box-shadow: 0 10px 24px rgba(15, 23, 42, 0.12);
}

.candidate-dd-menu--float {
    position: fixed;
    z-index: 391;
    top: auto;
    left: auto;
    right: auto;
    min-width: 280px;
    max-height: 280px;
}

.candidate-dd-empty {
    padding: 0.65rem 0.7rem;
    font-size: 0.75rem;
    color: #9ca3af;
}

.candidate-dd-row {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    width: 100%;
    padding: 0.4rem 0.5rem;
    border-radius: 0.45rem;
    color: #1f2937;
    font-size: 0.75rem;
    transition: background 0.12s ease;
}

.candidate-dd-row:hover {
    background: #f8fafc;
}

.candidate-dd-row.is-selected {
    background: #f5f3ff;
}

.candidate-dd-row.is-approved {
    background: #ecfdf5;
}

.candidate-dd-name-btn {
    flex: 1 1 auto;
    min-width: 0;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
}

.candidate-dd-name-btn:hover .candidate-dd-item-name {
    color: #2563eb;
    text-decoration: underline;
    text-underline-offset: 2px;
}

.candidate-dd-item-name {
    display: block;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 500;
}

.candidate-dd-badge {
    flex-shrink: 0;
    padding: 0.1rem 0.4rem;
    border-radius: 999px;
    background: #059669;
    color: #fff;
    font-size: 0.65rem;
    font-weight: 600;
    line-height: 1.2;
}

.candidate-dd-approve-btn {
    flex-shrink: 0;
    min-width: 4.25rem;
    padding: 0.2rem 0.5rem;
    border: 1px solid #059669;
    border-radius: 0.375rem;
    background: #fff;
    color: #047857;
    font-size: 0.7rem;
    font-weight: 600;
    line-height: 1.2;
    cursor: pointer;
    transition: background 0.12s ease, color 0.12s ease;
}

.candidate-dd-approve-btn:hover:not(:disabled) {
    background: #059669;
    color: #fff;
}

.candidate-dd-approve-btn:disabled {
    opacity: 0.55;
    cursor: wait;
}

.mobile-line-card {
    border: 1px solid #e5e7eb;
    border-radius: 0.75rem;
    background: #fff;
    padding: 0.875rem;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}

.mobile-line-metrics {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
    margin-top: 0.75rem;
}

.mobile-line-metric {
    background: #f9fafb;
    border-radius: 0.5rem;
    padding: 0.5rem 0.625rem;
    min-width: 0;
}

.mobile-line-metric .label {
    display: block;
    font-size: 0.65rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #6b7280;
    margin-bottom: 0.15rem;
}

.mobile-line-metric .value {
    display: block;
    font-size: 0.8125rem;
    font-weight: 700;
    color: #111827;
    font-variant-numeric: tabular-nums;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.mobile-icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 0.5rem;
    color: #4b5563;
    transition: background-color 0.15s ease, color 0.15s ease;
}

.mobile-icon-btn:hover,
.mobile-icon-btn:focus-visible {
    background: #f3f4f6;
    outline: none;
}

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
    height: 38px;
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
    z-index: 60;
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

.user-picker-menu-tall {
    max-height: 18rem;
    z-index: 70;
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
