<template>
    <div class="crm-bids-page">
        <div v-if="!canAccessBids" class="panel border-[#e0e6ed] dark:border-[#1b2e4b]">
            <div class="rounded-xl border border-danger/25 bg-danger/5 text-danger px-4 py-3">
                You do not have permission to access bids.
            </div>
        </div>
        <template v-else>
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-4">
            <div>
                <h2 class="text-2xl font-bold">Bids</h2>
                <p class="text-white-dark text-sm mt-0.5 max-w-3xl">
                    Lead-to-bid pipeline with owner assignment, milestones, timeline activity, reminders, and attachments.
                </p>
            </div>
        </div>

        <div class="flex flex-wrap gap-4 mb-8">
            <div class="panel stat-summary-card stat-summary-card-matching border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none min-w-[180px] flex-1 basis-[180px] p-4">
                <div class="bid-filter-card-body">
                    <div class="text-white-dark text-sm font-semibold uppercase">Search</div>
                    <input v-model="searchTerm" type="text" class="form-input mt-2 !mb-0" placeholder="Bid ID, contact/lead..." />
                </div>
            </div>
            <div class="panel stat-summary-card stat-summary-card-website border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none min-w-[180px] flex-1 basis-[180px] p-4">
                <div class="bid-filter-card-body">
                    <div class="text-white-dark text-sm font-semibold uppercase">Client</div>
                    <div ref="bidClientFilterRootRef" class="relative mt-2" @keydown.escape="bidClientFilterOpen = false">
                        <input
                            v-model.trim="bidClientSearchTerm"
                            type="text"
                            class="form-input !mb-0 pr-9"
                            :placeholder="selectedBidClient ? selectedBidClient.clientName : 'Search or select client'"
                            :readonly="!!selectedBidClient"
                            @focus="openBidClientFilter"
                            @click="openBidClientFilter"
                        />
                        <button
                            v-if="selectedBidClient"
                            type="button"
                            class="absolute right-2 top-1/2 -translate-y-1/2 text-white-dark hover:text-danger"
                            title="Clear selected client"
                            @click="clearSelectedBidClient"
                        >
                            <icon-x class="w-4 h-4" />
                        </button>

                        <div
                            v-if="bidClientFilterOpen"
                            class="absolute z-50 mt-1 w-full rounded-xl border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white dark:bg-[#0e1726] shadow-xl overflow-hidden"
                        >
                            <div
                                ref="bidClientFilterScrollRef"
                                class="max-h-56 overflow-y-auto"
                                @scroll.passive="handleBidClientFilterScroll"
                            >
                                <button
                                    v-for="client in bidClientOptions"
                                    :key="client.id"
                                    type="button"
                                    class="w-full text-left px-3 py-2.5 border-b border-[#f1f3f6] dark:border-[#1b2e4b] hover:bg-primary/5 dark:hover:bg-primary/10 transition-colors"
                                    @click="selectBidClient(client)"
                                >
                                    <div class="font-medium truncate">{{ client.clientName }}</div>
                                    <div v-if="client.website || client.address" class="text-xs text-white-dark truncate">
                                        {{ client.website || client.address }}
                                    </div>
                                </button>

                                <div v-if="bidClientFilterLoading" class="px-3 py-3 text-sm text-white-dark">Loading clients...</div>
                                <div v-else-if="!bidClientOptions.length" class="px-3 py-3 text-sm text-white-dark">No clients found.</div>
                                <div v-if="bidClientFilterLoadingMore" class="px-3 py-2 text-xs text-white-dark">Loading more...</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="panel stat-summary-card stat-summary-card-website border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none min-w-[180px] flex-1 basis-[180px] p-4">
                <div class="bid-filter-card-body">
                    <div class="text-white-dark text-sm font-semibold uppercase">Stage</div>
                    <div ref="filterStagePickerRef" class="compact-picker mt-2" @keydown.escape="filterStagePickerOpen = false">
                        <button type="button" class="form-select compact-picker-button text-left w-full" @click="toggleFilterStagePicker">
                            <span class="truncate">{{ filterStageLabel }}</span>
                        </button>
                        <div v-if="filterStagePickerOpen" ref="filterStagePickerMenuRef" class="compact-picker-menu">
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': stageFilter === '' }" @mousedown.prevent="selectStageFilter('')">All stages</button>
                            <button v-for="item in BID_STAGES" :key="item.value" type="button" class="compact-picker-option" :class="{ 'is-selected': stageFilter === item.value }" @mousedown.prevent="selectStageFilter(item.value)">{{ item.label }}</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="panel stat-summary-card stat-summary-card-email border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none min-w-[180px] flex-1 basis-[180px] p-4">
                <div class="bid-filter-card-body">
                    <div class="text-white-dark text-sm font-semibold uppercase">Outcome</div>
                    <div ref="filterOutcomePickerRef" class="compact-picker mt-2" @keydown.escape="filterOutcomePickerOpen = false">
                        <button type="button" class="form-select compact-picker-button text-left w-full" @click="toggleFilterOutcomePicker">
                            <span class="truncate">{{ filterOutcomeLabel }}</span>
                        </button>
                        <div v-if="filterOutcomePickerOpen" ref="filterOutcomePickerMenuRef" class="compact-picker-menu">
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': outcomeFilter === '' }" @mousedown.prevent="selectOutcomeFilter('')">All outcomes</button>
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': outcomeFilter === 'WON' }" @mousedown.prevent="selectOutcomeFilter('WON')">Won</button>
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': outcomeFilter === 'LOST' }" @mousedown.prevent="selectOutcomeFilter('LOST')">Lost</button>
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': outcomeFilter === 'OPEN' }" @mousedown.prevent="selectOutcomeFilter('OPEN')">Open</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="panel stat-summary-card stat-summary-card-email border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none min-w-[180px] flex-1 basis-[180px] p-4">
                <div class="bid-filter-card-body">
                    <div class="text-white-dark text-sm font-semibold uppercase">Priority</div>
                    <div ref="filterPriorityPickerRef" class="compact-picker mt-2" @keydown.escape="filterPriorityPickerOpen = false">
                        <button type="button" class="form-select compact-picker-button text-left w-full" @click="toggleFilterPriorityPicker">
                            <span class="truncate">{{ filterPriorityLabel }}</span>
                        </button>
                        <div v-if="filterPriorityPickerOpen" ref="filterPriorityPickerMenuRef" class="compact-picker-menu">
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': priorityFilter === '' }" @mousedown.prevent="selectPriorityFilter('')">All priorities</button>
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': priorityFilter === 'HIGH' }" @mousedown.prevent="selectPriorityFilter('HIGH')">High</button>
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': priorityFilter === 'NORMAL' }" @mousedown.prevent="selectPriorityFilter('NORMAL')">Normal</button>
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': priorityFilter === 'LOW' }" @mousedown.prevent="selectPriorityFilter('LOW')">Low</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="panel stat-summary-card stat-summary-card-unread border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none min-w-[180px] flex-1 basis-[180px] p-4">
                <div class="bid-filter-card-body">
                    <div class="text-white-dark text-sm font-semibold uppercase">SLA status</div>
                    <div ref="filterSlaPickerRef" class="compact-picker mt-2" @keydown.escape="filterSlaPickerOpen = false">
                        <button type="button" class="form-select compact-picker-button text-left w-full" @click="toggleFilterSlaPicker">
                            <span class="truncate">{{ filterSlaLabel }}</span>
                        </button>
                        <div v-if="filterSlaPickerOpen" ref="filterSlaPickerMenuRef" class="compact-picker-menu">
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': slaFilter === '' }" @mousedown.prevent="selectSlaFilter('')">All</button>
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': slaFilter === 'BREACHED' }" @mousedown.prevent="selectSlaFilter('BREACHED')">Breached</button>
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': slaFilter === 'OK' }" @mousedown.prevent="selectSlaFilter('OK')">On track</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="panel stat-summary-card stat-summary-card-matching border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none min-w-[180px] flex-1 basis-[180px] p-4">
                <div class="bid-filter-card-body">
                    <div class="text-white-dark text-sm font-semibold uppercase whitespace-nowrap">SLA threshold</div>
                    <div class="relative mt-2">
                        <span class="absolute inset-y-0 left-3 flex items-center text-xs text-white-dark font-semibold uppercase">days</span>
                        <input v-model.number="slaThresholdDays" type="number" min="1" class="form-input !mb-0 ltr:pl-16 rtl:pr-16" />
                    </div>
                </div>
            </div>
        </div>

        <div class="crm-bids-layout grid grid-cols-1 xl:grid-cols-12 gap-6 xl:gap-7 items-start">
            <div v-if="!isDetailsExpanded" class="xl:col-span-5 xl:sticky xl:top-4 self-start">
                <div class="crm-queue-panel panel px-0 border-[#e0e6ed] dark:border-[#1b2e4b]">
                    <div class="crm-queue-header flex items-center justify-between gap-3 border-b border-[#e0e6ed] bg-white px-5 py-3.5 dark:border-[#1b2e4b] dark:bg-[#0b1220]">
                        <div class="flex items-center gap-3">
                            <h5 class="font-semibold text-lg m-0">Bid queue</h5>
                            <button
                                type="button"
                                class="crm-queue-sort-toggle"
                                :class="{ 'is-active': sortByPriority }"
                                :aria-pressed="sortByPriority"
                                @click="sortByPriority = !sortByPriority"
                            >
                                <span class="crm-queue-sort-switch">
                                    <span class="crm-queue-sort-knob"></span>
                                </span>
                                <span>Sort high to low</span>
                            </button>
                        </div>
                        <span class="text-sm text-white-dark tabular-nums">{{ totalBids }} {{ totalBids === 1 ? 'bid' : 'bids' }}</span>
                    </div>
                    <div class="crm-queue-body relative">
                    <div v-if="loadingBids" class="p-5 text-white-dark">Loading bids...</div>
                    <div v-else-if="!filteredBids.length" class="p-5 text-white-dark">No bids found for current filters.</div>
                    <div v-else class="crm-queue-list max-h-[calc(100vh-190px)] overflow-y-auto">
                        <button
                            v-for="item in filteredBids"
                            :key="item.id"
                            type="button"
                            class="crm-queue-item w-full text-left px-4 py-3.5 text-[#515365] transition-all focus:outline-none focus:ring-2 focus:ring-primary/30 dark:text-[#bfc9d4]"
                            :class="[queueOutcomeToneClass(item.outcome), activeBidId === item.id ? 'crm-bid-active-row' : '']"
                            @click="selectBid(item.id)"
                        >
                            <div class="flex items-start justify-between gap-3">
                                <div class="flex items-start gap-3 min-w-0">
                                    <div class="crm-queue-avatar w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-xs font-bold">
                                        {{ ownerInitials(item.ownerId) }}
                                    </div>
                                    <div class="min-w-0">
                                        <div class="crm-queue-title font-semibold truncate">{{ bidQueueTitle(item) }}</div>
                                        <div class="crm-queue-meta text-xs truncate">
                                            {{ bidQueueSubtitle(item) }}
                                        </div>
                                    </div>
                                </div>
                                <span class="badge crm-status-badge shrink-0" :class="stageBadgeClass(item.currentStage)">{{ stageLabel(item.currentStage) }}</span>
                            </div>
                            <div class="crm-queue-meta grid grid-cols-2 gap-x-3 gap-y-1 text-xs mt-3">
                                <div class="truncate">Bid #{{ item.id }}</div>
                                <div class="truncate text-right">{{ bidQueueLeadLine(item) }}</div>
                                <div class="whitespace-normal break-words leading-5">
                                    <div>{{ bidQueueContactLine(item) }}</div>
                                    <div class="text-white-dark break-all">Email: {{ bidQueueContactEmail(item) }}</div>
                                    <div class="text-white-dark">Phone: {{ bidQueueContactPhone(item) }}</div>
                                </div>
                                <div
                                    v-if="item.secondaryContacts?.length"
                                    class="md:col-span-2 whitespace-normal break-words leading-5 text-white-dark"
                                >
                                    Secondary: {{ bidSecondaryContactsSummary(item) }}
                                </div>
                                <div class="truncate text-right">Owner: {{ ownerShort(item.ownerId) }}</div>
                            </div>
                            <div class="crm-stage-track mt-3 overflow-x-auto pb-1">
                                <div class="inline-flex items-center min-w-max">
                                    <template v-for="(stage, idx) in BID_STAGES" :key="stage.value">
                                        <div class="flex flex-col items-center">
                                            <div
                                                class="w-2.5 h-2.5 rounded-full border transition-colors"
                                                :class="
                                                    isCurrentStage(item.currentStage, stage.value)
                                                        ? 'bg-primary border-primary shadow-[0_0_0_3px_rgba(67,97,238,0.2)]'
                                                        : isStageReached(item.currentStage, stage.value)
                                                          ? 'bg-primary/70 border-primary/70'
                                                          : 'bg-white dark:bg-dark border-[#d3d8e0] dark:border-[#2b3c56]'
                                                "
                                            />
                                            <div
                                                class="text-[10px] mt-1 whitespace-nowrap"
                                                :class="isCurrentStage(item.currentStage, stage.value) ? 'text-primary font-semibold' : 'crm-queue-meta'"
                                            >
                                                {{ stageShortLabel(stage.value) }}
                                            </div>
                                        </div>
                                        <div
                                            v-if="idx < BID_STAGES.length - 1"
                                            class="w-5 h-[2px] mx-1 -mt-3"
                                            :class="isStageReached(item.currentStage, BID_STAGES[idx + 1].value) ? 'bg-primary/70' : 'bg-[#d3d8e0] dark:bg-[#2b3c56]'"
                                        ></div>
                                    </template>
                                </div>
                            </div>
                            <div class="mt-3 space-y-1.5">
                                <div class="flex flex-wrap items-center gap-2">
                                    <span class="badge crm-status-badge" :class="outcomeBadgeClass(item.outcome)">
                                        {{ item.outcome || 'OPEN' }}
                                    </span>
                                    <span class="badge crm-status-badge" :class="priorityBadgeClass(item.priorityLevel)">
                                        {{ priorityLabel(item.priorityLevel) }}
                                    </span>
                                    <span class="badge crm-status-badge" :class="slaBadgeClass(item)">
                                        {{ slaStatusLabel(item) }}
                                    </span>
                                    <span class="crm-queue-meta text-[11px] ltr:ml-auto rtl:mr-auto">
                                        Updated {{ formatRelative(item.updatedAt || item.createdAt) }}
                                    </span>
                                </div>
                                <div class="crm-queue-meta text-[11px] flex flex-wrap items-center gap-x-3 gap-y-1">
                                    <span>Created: {{ formatDateTime(item.createdAt) }}</span>
                                    <span>Updated: {{ formatDateTime(item.updatedAt) }}</span>
                                </div>
                            </div>
                        </button>
                    </div>
                    <div class="px-5 py-3 border-t border-[#e0e6ed] dark:border-[#1b2e4b] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div class="text-xs text-white-dark">
                            Showing {{ bidRangeStart }} to {{ bidRangeEnd }} of {{ totalBids }} bids
                        </div>
                        <div class="flex items-center gap-2">
                            <button type="button" class="btn btn-outline-primary btn-sm" :disabled="pageNumber <= 0 || loadingBids" @click="goToBidPage(pageNumber - 1)">Previous</button>
                            <button type="button" class="btn btn-outline-primary btn-sm" :disabled="!canGoNextBidPage || loadingBids" @click="goToBidPage(pageNumber + 1)">Next</button>
                        </div>
                    </div>
                    </div>
                </div>
            </div>

            <div :class="isDetailsExpanded ? 'xl:col-span-12' : 'xl:col-span-7'">
                <div v-if="loadingBidDetails" class="panel border-[#e0e6ed] dark:border-[#1b2e4b] text-white-dark">Loading bid details...</div>
                <div v-else-if="!activeBid" class="panel border-[#e0e6ed] dark:border-[#1b2e4b] text-white-dark">Select a bid from the queue.</div>
                <template v-else>
                    <div class="crm-section-panel panel border-[#e0e6ed] dark:border-[#1b2e4b] mb-6">
                        <div class="flex flex-col gap-3 border-b border-[#e0e6ed] pb-4 dark:border-[#1b2e4b] lg:flex-row lg:items-center lg:justify-between">
                            <div>
                                <h5 class="font-semibold text-xl m-0">Bid #{{ activeBid.id }}</h5>
                                <p class="mb-0 mt-1 text-sm text-white-dark">{{ bidQueueTitle(activeBid) }}</p>
                            </div>
                            <div class="flex flex-wrap items-center gap-2">
                                <span class="badge crm-status-badge" :class="outcomeBadgeClass(activeBid.outcome)">{{ activeBid.outcome || 'OPEN' }}</span>
                                <span class="badge crm-status-badge" :class="priorityBadgeClass(activeBid.priorityLevel)">{{ priorityLabel(activeBid.priorityLevel) }}</span>
                                <span class="badge crm-status-badge" :class="slaBadgeClass(activeBid)">{{ slaStatusLabel(activeBid) }}</span>
                                <router-link :to="{ path: `/apps/crm/bids/${activeBid.id}/history`, query: { slaDays: slaThresholdDays } }" class="btn btn-outline-primary btn-sm">
                                    Timeline History
                                </router-link>
                                <button type="button" class="btn btn-outline-primary btn-sm" @click="toggleDetailsExpanded">
                                    {{ isDetailsExpanded ? 'Minimize View' : 'Expand View' }}
                                </button>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
                            <div class="crm-milestone-item p-4 text-sm space-y-2">
                                <div class="flex items-center justify-between gap-2 mb-2">
                                    <div class="text-xs font-semibold uppercase text-white-dark tracking-wide">Primary Details</div>
                                    <button
                                        v-if="activeBid.leadId"
                                        type="button"
                                        class="btn btn-outline-primary btn-sm !py-1 !px-2 inline-flex items-center gap-1"
                                        title="View lead details"
                                        @click="openLeadDetailsFromBid"
                                    >
                                        <icon-eye class="w-4 h-4" />
                                        <span>View Lead</span>
                                    </button>
                                </div>
                                <div v-if="bidLeadDisplay(activeBid)"><span class="crm-info-label">Lead:</span> {{ bidLeadDisplay(activeBid) }}</div>
                                <div v-if="hasClientName(activeBid)"><span class="crm-info-label">Client:</span> {{ bidClientDisplay(activeBid) }}</div>
                                <div v-if="bidContactDisplay(activeBid)"><span class="crm-info-label">Contact:</span> {{ bidContactDisplay(activeBid) }}</div>
                                <div><span class="crm-info-label">Owner:</span> {{ ownerDisplay(activeBid.ownerId) }}</div>
                                <div class="flex items-center flex-wrap gap-x-2 gap-y-1">
                                    <input
                                        type="checkbox"
                                        class="form-checkbox shrink-0"
                                        :checked="activeBid.receivedPinterestImages"
                                        :disabled="updatingReceivedPinterestImages"
                                        @change="requestReceivedPinterestImagesChange"
                                    />
                                    <span class="crm-info-label">Pinterest images received:</span>
                                    <span>{{ booleanDisplay(activeBid.receivedPinterestImages) }}</span>
                                </div>
                            </div>
                            <div class="crm-milestone-item p-4 text-sm space-y-2">
                                <div class="text-xs font-semibold uppercase text-white-dark tracking-wide mb-2">References & Timeline</div>
                                <div><span class="crm-info-label">Lead Ref:</span> {{ activeBid.leadId ?? '—' }}</div>
                                <div v-if="activeBid.clientId">
                                    <span class="crm-info-label">Client Ref:</span> 
                                    {{ bidClientDisplay(activeBid) || activeBid.clientId }}
                                </div>
                                <div class="flex items-center flex-wrap gap-2">
                                    <span class="crm-info-label !mb-0">Project:</span>
                                    <template v-if="activeBid.projectId">
                                        <button type="button" class="text-primary hover:underline" @click="openProjectDetailsFromBid">
                                            {{ linkedProjectName || activeBid.projectId }}
                                        </button>
                                        <button
                                            type="button"
                                            class="btn btn-outline-primary btn-sm !py-0.5 !px-2 !h-6 inline-flex items-center shrink-0"
                                            @click="openLinkProjectModal"
                                        >
                                            Change Project
                                        </button>
                                    </template>
                                    <template v-else>
                                        <span class="text-white-dark mr-2">Not linked yet</span>
                                        <button type="button" class="btn btn-outline-primary btn-sm !py-1 !px-2 inline-flex items-center" @click="openLinkProjectModal">Link Project</button>
                                        <button type="button" class="btn btn-outline-success btn-sm !py-1 !px-2 inline-flex items-center ml-2" @click="openCreateProjectModal">Create Project</button>
                                    </template>
                                </div>
                                <div><span class="crm-info-label">Created:</span> {{ formatDateTime(activeBid.createdAt) }}</div>
                                <div><span class="crm-info-label">Updated:</span> {{ formatDateTime(activeBid.updatedAt) }}</div>
                            </div>
                        </div>

                        <div v-if="activeBid.secondaryContacts?.length" class="grid grid-cols-1 gap-3 pb-4">
                            <div class="crm-milestone-item p-4 text-sm">
                                <div class="text-xs font-semibold uppercase text-white-dark tracking-wide mb-3">Secondary Contacts</div>
                                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div
                                        v-for="contact in activeBid.secondaryContacts"
                                        :key="contact.id"
                                        class="rounded-lg border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/20 dark:bg-dark/20 px-3 py-2.5"
                                    >
                                        <div class="font-semibold text-[#0e1726] dark:text-white-light">{{ secondaryContactName(contact) || `Contact #${contact.id}` }}</div>
                                        <div v-if="contact.email" class="text-white-dark mt-1 break-all">Email: {{ contact.email }}</div>
                                        <div v-if="contact.phone" class="text-white-dark mt-1">Phone: {{ contact.phone }}</div>
                                        <div v-if="contact.jobTitle" class="text-white-dark mt-1">Job title: {{ contact.jobTitle }}</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-4 border-t border-[#e0e6ed] dark:border-[#1b2e4b]">
                            <div class="lg:col-span-3">
                                <label class="text-sm font-semibold mb-1 block">Current stage</label>
                                <div ref="stagePickerRef" class="compact-picker" @keydown.escape="stagePickerOpen = false">
                                    <button
                                        type="button"
                                        class="form-select compact-picker-button text-left"
                                        @click="toggleStagePicker"
                                    >
                                        <span class="truncate">{{ selectedStageLabel }}</span>
                                    </button>
                                    <div v-if="stagePickerOpen" ref="stagePickerMenuRef" class="compact-picker-menu">
                                        <button
                                            v-for="item in BID_STAGES"
                                            :key="item.value"
                                            type="button"
                                            class="compact-picker-option"
                                            :class="{ 'is-selected': stageDraft === item.value }"
                                            @mousedown.prevent="selectStage(item.value)"
                                        >
                                            {{ item.label }}
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div class="lg:col-span-3">
                                <label class="text-sm font-semibold mb-1 block">Priority level</label>
                                <div class="grid grid-cols-3 gap-2">
                                    <button
                                        type="button"
                                        class="btn btn-outline-danger btn-sm !justify-center"
                                        :class="priorityOptionClass('HIGH')"
                                        :disabled="updatingPriority || normalizePriority(priorityDraft) === 'HIGH'"
                                        @click="requestPriorityChange('HIGH')"
                                    >
                                        High
                                    </button>
                                    <button
                                        type="button"
                                        class="btn btn-outline-primary btn-sm !justify-center"
                                        :class="priorityOptionClass('NORMAL')"
                                        :disabled="updatingPriority || normalizePriority(priorityDraft) === 'NORMAL'"
                                        @click="requestPriorityChange('NORMAL')"
                                    >
                                        Normal
                                    </button>
                                    <button
                                        type="button"
                                        class="btn btn-outline-warning btn-sm !justify-center"
                                        :class="priorityOptionClass('LOW')"
                                        :disabled="updatingPriority || normalizePriority(priorityDraft) === 'LOW'"
                                        @click="requestPriorityChange('LOW')"
                                    >
                                        Low
                                    </button>
                                </div>
                            </div>
                            <div class="lg:col-span-3">
                                <label class="text-sm font-semibold mb-1 block">Bid owner <span class="text-danger">*</span></label>
                                <div ref="ownerPickerRef" class="compact-picker" @keydown.escape="ownerPickerOpen = false">
                                    <button
                                        type="button"
                                        class="form-select compact-picker-button text-left"
                                        @click="toggleOwnerPicker"
                                    >
                                        <span class="truncate">{{ selectedOwnerLabel }}</span>
                                    </button>
                                    <div v-if="ownerPickerOpen" ref="ownerPickerMenuRef" class="compact-picker-menu">
                                        <input
                                            v-model="ownerSearch"
                                            type="text"
                                            class="form-input compact-picker-search"
                                            placeholder="Search owner..."
                                            @click.stop
                                        />
                                        <button
                                            type="button"
                                            class="compact-picker-option"
                                            :class="{ 'is-selected': ownerDraft === 0 }"
                                            @mousedown.prevent="selectOwner(0)"
                                        >
                                            Unassigned
                                        </button>
                                        <button
                                            v-for="owner in filteredOwnerOptions"
                                            :key="owner.id"
                                            type="button"
                                            class="compact-picker-option"
                                            :class="{ 'is-selected': ownerDraft === owner.id }"
                                            @mousedown.prevent="selectOwner(owner.id)"
                                        >
                                            <span class="font-medium">{{ owner.fullName }}</span>
                                            <span v-if="owner.email" class="text-xs text-white-dark truncate">{{ owner.email }}</span>
                                        </button>
                                        <div v-if="!filteredOwnerOptions.length" class="px-3 py-2 text-sm text-white-dark">
                                            No owners found.
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div class="lg:col-span-3 flex items-end gap-2">
                                <button type="button" class="btn btn-outline-primary w-full" :disabled="updatingOwner || ownerDraft === activeBid.ownerId" @click="updateOwner">
                                    {{ updatingOwner ? 'Saving...' : 'Save Owner' }}
                                </button>
                                <button
                                    type="button"
                                    class="btn btn-primary w-full"
                                    :disabled="updatingStage || stageDraft === normalizeStage(activeBid.currentStage)"
                                    @click="updateStage"
                                >
                                    {{ updatingStage ? 'Saving...' : 'Update Stage' }}
                                </button>
                            </div>
                        </div>
                    </div>

                    <div class="crm-section-panel panel border-[#e0e6ed] dark:border-[#1b2e4b] mb-6">
                        <h5 class="crm-section-title font-semibold text-lg mb-4">Milestones</h5>
                        <div class="crm-milestone-grid grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                            <div class="crm-milestone-item"><span class="text-white-dark">Inquiry received:</span> {{ formatDateTime(activeBid.inquiryReceivedAt) }}</div>
                            <div class="crm-milestone-item"><span class="text-white-dark">Bid sent:</span> {{ formatDateTime(activeBid.bidSentAt) }}</div>
                            <div class="crm-milestone-item"><span class="text-white-dark">Bid signed:</span> {{ formatDateTime(activeBid.bidSignedAt) }}</div>
                            <div class="crm-milestone-item"><span class="text-white-dark">Bid hours:</span> {{ activeBid.bidHours ?? '—' }}</div>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                            <div>
                                <label class="text-sm font-semibold mb-1 block">Outcome</label>
                                <div ref="outcomePickerRef" class="compact-picker" @keydown.escape="outcomePickerOpen = false">
                                    <button
                                        type="button"
                                        class="form-select compact-picker-button text-left"
                                        @click="toggleOutcomePicker"
                                    >
                                        <span class="truncate">{{ selectedOutcomeLabel }}</span>
                                    </button>
                                    <div v-if="outcomePickerOpen" ref="outcomePickerMenuRef" class="compact-picker-menu">
                                        <button type="button" class="compact-picker-option" :class="{ 'is-selected': outcomeDraft === 'OPEN' }" @mousedown.prevent="selectOutcome('OPEN')">Open</button>
                                        <button type="button" class="compact-picker-option" :class="{ 'is-selected': outcomeDraft === 'WON' }" @mousedown.prevent="selectOutcome('WON')">Won</button>
                                        <button type="button" class="compact-picker-option" :class="{ 'is-selected': outcomeDraft === 'LOST' }" @mousedown.prevent="selectOutcome('LOST')">Lost</button>
                                    </div>
                                </div>
                            </div>
                            <div>
                                <label class="text-sm font-semibold mb-1 block" :class="outcomeDraft !== 'LOST' ? 'text-white-dark' : ''">Loss reason (required if Lost)</label>
                                <div ref="lossReasonPickerRef" class="compact-picker" :class="{ 'crm-disabled-control': outcomeDraft !== 'LOST' }" @keydown.escape="lossReasonPickerOpen = false">
                                    <button
                                        type="button"
                                        class="form-select compact-picker-button text-left"
                                        :class="{ 'crm-disabled-picker-button': outcomeDraft !== 'LOST' }"
                                        :disabled="outcomeDraft !== 'LOST'"
                                        @click="toggleLossReasonPicker"
                                    >
                                        <span class="truncate">{{ selectedLossReasonLabel }}</span>
                                    </button>
                                    <div v-if="lossReasonPickerOpen && outcomeDraft === 'LOST'" ref="lossReasonPickerMenuRef" class="compact-picker-menu">
                                        <button type="button" class="compact-picker-option" :class="{ 'is-selected': !lossReasonDraft }" @mousedown.prevent="selectLossReason('')">Select reason</button>
                                        <button
                                            v-for="reason in LOSS_REASONS"
                                            :key="reason"
                                            type="button"
                                            class="compact-picker-option"
                                            :class="{ 'is-selected': lossReasonDraft === reason }"
                                            @mousedown.prevent="selectLossReason(reason)"
                                        >
                                            {{ reason }}
                                        </button>
                                    </div>
                                </div>
                                <div v-if="outcomeDraft !== 'LOST'" class="text-[11px] text-white-dark mt-1.5">
                                    Select <span class="font-semibold">Lost</span> to enable this field.
                                </div>
                            </div>
                            <div>
                                <label class="text-sm font-semibold mb-1 block">Bid hours</label>
                                <input v-model.number="bidHoursDraft" type="number" min="0" step="0.25" class="form-input" placeholder="0.0" />
                            </div>
                        </div>
                        <button type="button" class="btn btn-outline-primary mt-4" :disabled="savingOutcome" @click="saveOutcome">Save Outcome</button>
                    </div>

                    <div class="crm-section-panel panel border-[#e0e6ed] dark:border-[#1b2e4b] mb-6">
                        <h5 class="crm-section-title font-semibold text-lg mb-4">Create Activity Reminder</h5>
                        <div class="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
                            <input v-model="newActivityType" type="text" class="form-input" placeholder="Activity type" />
                            <input v-model="newActivityDescription" type="text" class="form-input md:col-span-2" placeholder="Description" />
                            <input v-model="newActivityReminderDate" type="datetime-local" class="form-input" />
                        </div>
                        <button type="button" class="btn btn-primary mb-4" :disabled="addingActivity" @click="addActivity">Add Activity / Reminder</button>
                        <div v-if="loadingActivities" class="text-white-dark">Loading timeline...</div>
                        <div v-else-if="!activities.length" class="text-white-dark">No timeline activity yet.</div>
                        <div v-else class="space-y-2">
                            <div v-for="entry in activities" :key="entry.id" class="crm-activity-card rounded-xl p-3 text-sm">
                                <div class="flex flex-wrap items-center justify-between gap-2">
                                    <div class="font-semibold">{{ entry.activityType }}</div>
                                    <div class="flex items-center gap-3">
                                        <button
                                            v-if="!entry.isCompleted"
                                            type="button"
                                            class="text-xs text-primary hover:underline"
                                            :disabled="completingActivityIds.includes(entry.id)"
                                            @click="completeActivity(entry)"
                                        >
                                            {{ completingActivityIds.includes(entry.id) ? 'Marking...' : 'Mark as Done' }}
                                        </button>
                                    </div>
                                </div>
                                <div class="mt-1">{{ entry.description || '—' }}</div>
                                <div v-if="entry.reminderDate" class="text-xs mt-1" :class="entry.isCompleted ? 'text-success' : 'text-warning'">
                                    Reminder: {{ formatDateTime(entry.reminderDate) }} · {{ entry.isCompleted ? 'Completed' : 'Pending' }}
                                </div>
                            </div>
                            <div class="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                <div class="text-xs text-white-dark">
                                    Showing {{ activityRangeStart }} to {{ activityRangeEnd }} of {{ activitiesTotalItems }} activities
                        </div>
                                <div class="flex items-center gap-2">
                                    <button
                                        type="button"
                                        class="btn btn-outline-primary btn-sm"
                                        :disabled="loadingActivities || activityPageNumber <= 0"
                                        @click="goToActivityPage(activityPageNumber - 1)"
                                    >
                                        Previous
                                    </button>
                                    <button
                                        type="button"
                                        class="btn btn-outline-primary btn-sm"
                                        :disabled="loadingActivities || !canGoNextActivityPage"
                                        @click="goToActivityPage(activityPageNumber + 1)"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div v-if="activeBid && normalizeStage(stageDraft) === 'DocuSign & Contract'" class="panel border-[#e0e6ed] dark:border-[#1b2e4b] mb-6">
                        <h5 class="font-semibold text-lg mb-4">Send Contract via DocuSign</h5>
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                            <input :value="docusignName" type="text" class="form-input" readonly placeholder="Recipient name" />
                            <div ref="docusignEmailPickerRef" class="compact-picker" @keydown.escape="docusignEmailPickerOpen = false">
                                <button
                                    type="button"
                                    class="form-select compact-picker-button text-left ltr:pr-10 rtl:pl-10"
                                    :title="selectedDocusignRecipientLabel"
                                    @click="toggleDocusignEmailPicker"
                                >
                                    <span class="truncate">{{ selectedDocusignRecipientLabel }}</span>
                                </button>
                                <div v-if="docusignEmailPickerOpen" ref="docusignEmailPickerMenuRef" class="compact-picker-menu">
                                    <div v-if="docusignRecipientOptions.length" class="space-y-1">
                                        <button
                                            v-for="recipient in docusignRecipientOptions"
                                            :key="recipient.key"
                                            type="button"
                                            class="compact-picker-option text-left"
                                            :class="{ 'is-selected': selectedDocusignRecipientKey === recipient.key }"
                                            @mousedown.prevent="selectDocusignRecipient(recipient.key)"
                                        >
                                            <div class="font-semibold">{{ recipient.name || 'Unnamed contact' }}</div>
                                            <div class="text-xs text-white-dark">{{ recipient.email }}</div>
                                        </button>
                                    </div>
                                    <div v-else class="px-3 py-2 text-sm text-white-dark">No recipient found for this bid.</div>
                                    <div class="mt-2 flex items-center gap-2">
                                        <input
                                            v-model="docusignAdditionalEmail"
                                            type="email"
                                            class="form-input compact-picker-search !mb-0"
                                            placeholder="Add another email"
                                            @click.stop
                                            @keydown.enter.prevent="addDocusignEmail"
                                        />
                                        <button type="button" class="btn btn-outline-primary btn-sm shrink-0" @mousedown.prevent="addDocusignEmail">Add</button>
                                    </div>
                                </div>
                            </div>
                            <input type="file" accept="application/pdf" class="form-input" @change="onDocusignFileChange" />
                        </div>
                        <div v-if="!canSendDocusign" class="text-xs text-warning mb-3">
                            Contract PDF, recipient name, and one recipient email are required before sending.
                        </div>
                        <button type="button" class="btn btn-primary inline-flex items-center gap-2 min-w-[220px] justify-center" :disabled="sendingDocusign || !canSendDocusign" @click="sendDocusign">
                            <IconRefresh v-if="sendingDocusign" class="w-4 h-4 animate-spin" />
                            <span>{{ sendingDocusign ? 'Sending...' : 'Send Contract via DocuSign' }}</span>
                        </button>
                    </div>

                    <div class="crm-section-panel panel border-[#e0e6ed] dark:border-[#1b2e4b] mb-6">
                        <h5 class="crm-section-title font-semibold text-lg mb-4">Attachments</h5>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                            <input v-model="newAttachmentName" type="text" class="form-input" placeholder="Optional display name" />
                            <input type="file" class="form-input" @change="onAttachmentFileChange" />
                        </div>
                        <div v-if="newAttachmentFile" class="text-xs text-white-dark mb-3">
                            Selected file: {{ newAttachmentFile.name }}
                        </div>
                        <button type="button" class="btn btn-outline-primary mb-4" :disabled="addingAttachment" @click="addAttachment">Upload Attachment</button>
                        <div v-if="loadingAttachments" class="text-white-dark">Loading attachments...</div>
                        <div v-else-if="!attachments.length" class="text-white-dark">No attachments yet.</div>
                        <div v-else class="table-responsive">
                            <table class="min-w-[680px]">
                                <thead>
                                    <tr>
                                        <th>File</th>
                                        <th>Created</th>
                                        <th>Open</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr v-for="file in attachments" :key="file.id">
                                        <td>{{ file.fileName }}</td>
                                        <td>{{ formatDateTime(file.createdAt) }}</td>
                                        <td>
                                            <a href="#" class="text-primary hover:underline" @click.prevent="openFile(file.fileUrl)">Open</a>
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                            <div class="pt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                <div class="text-xs text-white-dark">
                                    Showing {{ attachmentRangeStart }} to {{ attachmentRangeEnd }} of {{ attachmentsTotalItems }} attachments
                                </div>
                                <div class="flex items-center gap-2">
                                    <button
                                        type="button"
                                        class="btn btn-outline-primary btn-sm"
                                        :disabled="loadingAttachments || attachmentPageNumber <= 0"
                                        @click="goToAttachmentPage(attachmentPageNumber - 1)"
                                    >
                                        Previous
                                    </button>
                                    <button
                                        type="button"
                                        class="btn btn-outline-primary btn-sm"
                                        :disabled="loadingAttachments || !canGoNextAttachmentPage"
                                        @click="goToAttachmentPage(attachmentPageNumber + 1)"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div ref="crmEmailSectionRef" class="crm-section-panel panel border-[#e0e6ed] dark:border-[#1b2e4b]">
                        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                            <h5 class="crm-section-title font-semibold text-lg m-0">Email Communications</h5>
                            <button
                                v-if="activeBid?.leadId"
                                type="button"
                                class="btn btn-outline-primary btn-sm"
                                @click="openNewEmailComposer"
                            >
                                Send Email
                            </button>
                        </div>

                        <div v-if="!activeBid?.leadId" class="text-sm text-white-dark">
                            This bid is not linked to a lead yet. Assign a lead to load email history.
                        </div>
                        <template v-else>
                            <div v-if="emailComposerOpen" ref="crmEmailComposerRef" class="crm-email-composer mb-4 scroll-mt-24">
                                <div v-if="activeEmailThreadId" class="text-xs text-white-dark mb-2">
                                    Replying in thread #{{ activeEmailThreadId }}
                                </div>
                                <div class="flex items-center justify-between gap-2 mb-3">
                                    <span class="text-xs text-white-dark">Compose your message or start from a template.</span>
                                    <button type="button" class="btn btn-outline-primary btn-sm shrink-0" @click="openTemplatePicker">
                                        Use Template
                                    </button>
                                </div>
                                <div class="grid grid-cols-1 gap-3">
                                    <input v-model.trim="emailSubject" type="text" class="form-input" placeholder="Email subject" />
                                    <textarea ref="crmEmailBodyRef" v-model="emailBody" rows="6" class="form-textarea" placeholder="Write your message..."></textarea>
                                    <div class="mb-3">
                                        <label class="flex items-center gap-2 text-sm font-semibold mb-2 cursor-pointer">
                                            <input 
                                                type="checkbox" 
                                                class="form-checkbox" 
                                                :disabled="!activeBid?.projectId" 
                                                :checked="!!selectedTemplateProject"
                                                @change="selectedTemplateProject ? (selectedTemplateProject = null) : selectTemplateProject({ id: activeBid.projectId, projectName: linkedProjectName || 'Linked Project #' + activeBid.projectId })"
                                            />
                                            Attach proposal with the email
                                        </label>
                                        <div v-if="!activeBid?.projectId" class="text-xs text-warning mt-1 flex flex-wrap items-center gap-2">
                                            <span>Please link a project to this bid first.</span>
                                            <button type="button" class="btn btn-outline-primary btn-sm !py-1 !px-2" @click="openLinkProjectModal">Link</button>
                                            <button type="button" class="btn btn-outline-success btn-sm !py-1 !px-2" @click="openCreateProjectModal">Create</button>
                                        </div>
                                        <div v-if="selectedTemplateProject" class="mt-3 flex items-center gap-3 p-3 border border-[#e0e6ed] dark:border-[#1b2e4b] rounded-md overflow-x-auto whitespace-nowrap">
                                            <label class="flex items-center gap-1.5 mb-0 text-sm cursor-pointer shrink-0">
                                                <input type="checkbox" class="form-checkbox" v-model="templateOptions.showNotes"> Show Notes
                                            </label>
                                            <label class="flex items-center gap-1.5 mb-0 text-sm cursor-pointer shrink-0">
                                                <input type="checkbox" class="form-checkbox" v-model="templateOptions.showQuantity"> Show Quantity
                                            </label>
                                            <label class="flex items-center gap-1.5 mb-0 text-sm cursor-pointer shrink-0">
                                                <input type="checkbox" class="form-checkbox" v-model="templateOptions.addHours"> Add Hours
                                            </label>
                                            <label class="flex items-center gap-1.5 mb-0 text-sm cursor-pointer shrink-0">
                                                <input type="checkbox" class="form-checkbox" v-model="templateOptions.addAllowances"> Add Allowances
                                            </label>
                                            <div class="ml-auto flex items-center gap-2 shrink-0">
                                                <button type="button" class="btn btn-sm btn-primary" @click="generateAndAttachReport" :disabled="generatingReport">
                                                    {{ generatingReport ? 'Generating...' : 'Generate Report' }}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <label class="text-sm font-semibold mb-1 block">Attachments</label>
                                        <input
                                            ref="crmEmailFileInputRef"
                                            type="file"
                                            class="form-input"
                                            multiple
                                            @change="onCrmEmailFilesChange"
                                        />
                                        <div v-if="emailComposerAttachments.length" class="mt-3 space-y-2">
                                            <div v-for="(file, index) in emailComposerAttachments" :key="index" class="flex items-center gap-2 bg-white-light/30 dark:bg-dark/30 p-2 rounded border border-[#e0e6ed] dark:border-[#1b2e4b]">
                                                <div class="flex-1 min-w-0">
                                                    <div v-if="editingAttachmentIndex !== index" class="truncate text-sm font-medium">
                                                        {{ file.name }}
                                                    </div>
                                                    <input 
                                                        v-else
                                                        type="text" 
                                                        class="form-input form-input-sm w-full" 
                                                        v-model="editingAttachmentName"
                                                        @keyup.enter="saveAttachmentName(index)"
                                                        @keyup.escape="cancelEditingAttachment"
                                                    />
                                                </div>
                                                <div class="flex items-center gap-1 shrink-0">
                                                    <button 
                                                        v-if="editingAttachmentIndex !== index"
                                                        type="button" 
                                                        class="btn btn-sm btn-outline-primary !py-1 !px-2" 
                                                        @click="startEditingAttachment(index, file)">
                                                        Rename
                                                    </button>
                                                    <template v-else>
                                                        <button 
                                                            type="button" 
                                                            class="btn btn-sm btn-outline-success !py-1 !px-2" 
                                                            @click="saveAttachmentName(index)">
                                                            Save
                                                        </button>
                                                        <button 
                                                            type="button" 
                                                            class="btn btn-sm btn-outline-danger !py-1 !px-2" 
                                                            @click="cancelEditingAttachment">
                                                            Cancel
                                                        </button>
                                                    </template>
                                                    <button type="button" class="btn btn-sm btn-outline-danger !py-1 !px-2" @click="removeAttachment(index)">
                                                        <icon-x class="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div class="flex items-center flex-wrap gap-2 mt-3">
                                    <button type="button" class="btn btn-primary btn-sm" :disabled="sendingCrmEmail" @click="sendCrmEmail">
                                        {{ sendingCrmEmail ? 'Sending...' : 'Send' }}
                                    </button>
                                    <button type="button" class="btn btn-outline-primary btn-sm" :disabled="sendingCrmEmail" @click="clearEmailComposer">
                                        Clear
                                    </button>
                                    <button
                                        type="button"
                                        class="btn btn-outline-primary btn-sm"
                                        :disabled="sendingCrmEmail"
                                        @click="cancelEmailComposer"
                                    >
                                        {{ activeEmailThreadId ? 'Cancel Reply' : 'Close' }}
                                    </button>
                                </div>
                            </div>

                            <div v-if="loadingEmailThreads" class="text-white-dark">Loading email threads...</div>
                            <div v-else-if="!emailThreads.length" class="text-white-dark">No email communications yet.</div>
                            <div v-else class="space-y-3">
                                <div
                                    v-for="conversation in groupedEmailConversations"
                                    :key="conversation.key"
                                    class="crm-email-thread"
                                >
                                    <div class="crm-email-thread-header flex items-center justify-between gap-2">
                                        <button type="button" class="crm-email-thread-subject text-left min-w-0" @click="toggleConversation(conversation.key)">
                                            <div class="font-semibold truncate">{{ conversation.subject }}</div>
                                            <div class="crm-email-thread-meta">
                                                {{ conversation.messages.length }} messages
                                                <span class="mx-1">•</span>
                                                Last activity {{ formatDateTime(conversation.lastActivity) }}
                                            </div>
                                        </button>
                                        <div class="flex items-center gap-2">
                                            <button type="button" class="btn btn-outline-primary btn-sm" @click="toggleConversation(conversation.key)">
                                                {{ isConversationExpanded(conversation.key) ? 'Collapse' : 'Expand' }}
                                            </button>
                                            <button
                                                v-if="canReplyToEmailConversation(conversation)"
                                                type="button"
                                                class="btn btn-outline-primary btn-sm"
                                                @click="startReplyToConversation(conversation)"
                                            >
                                                Reply
                                            </button>
                                        </div>
                                    </div>
                                    <div v-if="isConversationExpanded(conversation.key)" class="crm-email-thread-body mt-3">
                                        <div class="crm-email-thread-timeline">
                                        <div
                                            v-for="message in conversation.messages"
                                            :key="`${conversation.key}-${message.threadId}-${message.id}`"
                                            class="crm-email-message"
                                            :class="message.isIncoming ? 'crm-email-incoming' : 'crm-email-outgoing'"
                                        >
                                            <div class="crm-email-message-meta mb-2">
                                                <div class="flex items-center gap-2 min-w-0">
                                                    <span class="crm-email-direction-badge" :class="message.isIncoming ? 'crm-email-direction-incoming' : 'crm-email-direction-outgoing'">
                                                        {{ message.isIncoming ? 'Client Reply' : 'Sent from CRM' }}
                                                    </span>
                                                    <span class="crm-email-from-label">From:</span>
                                                    <span class="crm-email-sender-name truncate">{{ messageSenderLabel(message) }}</span>
                                                </div>
                                                <span class="crm-email-time">{{ formatDateTime(message.sentAt) }}</span>
                                            </div>
                                            <div v-if="message.senderEmail" class="crm-email-sender mb-1.5">
                                                {{ message.senderEmail }}
                                            </div>
                                            <div class="crm-email-message-body whitespace-pre-wrap break-words">{{ messageMainBody(message) }}</div>
                                            <div v-if="message.attachments?.length" class="crm-email-attachments mt-2">
                                                <a
                                                    v-for="attachment in message.attachments"
                                                    :key="attachment.id"
                                                    href="#"
                                                    class="crm-email-attachment-link"
                                                    @click.prevent="openFile(attachment.fileUrl)"
                                                >
                                                    {{ attachment.fileName }}
                                                </a>
                                            </div>
                                            <details v-if="messageQuotedBody(message)" class="crm-email-quoted mt-2">
                                                <summary>View quoted earlier conversation</summary>
                                                <div class="mt-2 whitespace-pre-wrap break-words text-xs text-white-dark">
                                                    {{ messageQuotedBody(message) }}
                                                </div>
                                            </details>
                                        </div>
                                    </div>
                                    </div>
                                </div>
                            </div>
                        </template>
                    </div>
                </template>
            </div>
        </div>
        <!-- Link Project Modal -->
        <div class="fixed inset-0 z-[60] bg-[black]/60 flex items-center justify-center px-4" v-if="linkProjectModalOpen" @click.self="closeLinkProjectModal">
            <div class="bg-white dark:bg-[#0e1726] rounded-lg w-full max-w-md shadow-lg border border-[#e0e6ed] dark:border-[#1b2e4b]">
                <div class="flex items-center justify-between p-4 border-b border-[#e0e6ed] dark:border-[#1b2e4b]">
                    <h5 class="font-semibold text-lg">{{ activeBid?.projectId ? 'Update Linked Project' : 'Link Project to Bid' }}</h5>
                    <button type="button" class="text-white-dark hover:text-dark dark:hover:text-white" @click="closeLinkProjectModal">
                        <icon-x />
                    </button>
                </div>
                <div class="p-4">
                    <input type="text" class="form-input mb-4" placeholder="Search projects..." v-model="projectSearchTerm" @input="debouncedSearchProjects" />
                    
                    <div class="max-h-[300px] overflow-y-auto border border-[#e0e6ed] dark:border-[#1b2e4b] rounded-md">
                        <div v-if="loadingProjects" class="p-4 text-center text-sm text-white-dark">Loading projects...</div>
                        <template v-else>
                            <div v-if="!projectOptions.length" class="p-4 text-center text-sm text-white-dark">No projects found.</div>
                            <label
                                v-for="p in projectOptions"
                                :key="p.id"
                                class="flex items-center gap-3 p-3 border-b border-[#e0e6ed] dark:border-[#1b2e4b] last:border-b-0 cursor-pointer hover:bg-gray-50 dark:hover:bg-dark/50 m-0"
                            >
                                <input type="radio" class="form-radio" name="project_link" :value="p.id" v-model="selectedProjectToLinkId" />
                                <div>
                                    <div class="font-semibold">{{ p.projectName || `Project #${p.id}` }}</div>
                                    <div class="text-xs text-white-dark">{{ p.clientName || 'No client' }}</div>
                                </div>
                            </label>
                        </template>
                    </div>
                    
                    <div class="flex justify-between items-center mt-3" v-if="projectTotalItems > 0">
                        <div class="text-xs text-white-dark">
                            Showing {{ projectPageNumber * projectPageSize + 1 }} to {{ Math.min((projectPageNumber + 1) * projectPageSize, projectTotalItems) }} of {{ projectTotalItems }}
                        </div>
                        <div class="flex gap-2">
                            <button
                                type="button"
                                class="btn btn-outline-primary btn-sm !py-1"
                                :disabled="projectPageNumber === 0"
                                @click="loadProjectOptions(projectPageNumber - 1)"
                            >
                                Prev
                            </button>
                            <button
                                type="button"
                                class="btn btn-outline-primary btn-sm !py-1"
                                :disabled="(projectPageNumber + 1) * projectPageSize >= projectTotalItems"
                                @click="loadProjectOptions(projectPageNumber + 1)"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                </div>
                <div class="flex items-center justify-end gap-3 p-4 border-t border-[#e0e6ed] dark:border-[#1b2e4b]">
                    <button type="button" class="btn btn-outline-danger" @click="closeLinkProjectModal">Cancel</button>
                    <button type="button" class="btn btn-primary" :disabled="!selectedProjectToLinkId || linkingProject" @click="submitLinkProject">
                        {{ linkingProject ? 'Saving...' : activeBid?.projectId ? 'Update Project' : 'Link Project' }}
                    </button>
                </div>
            </div>
        </div>
        <!-- Create Project Modal -->
        <div class="fixed inset-0 z-[60] bg-[black]/60 flex items-center justify-center px-4" v-if="createProjectModalOpen" @click.self="closeCreateProjectModal">
            <div class="bg-white dark:bg-[#0e1726] rounded-lg w-full max-w-md shadow-lg border border-[#e0e6ed] dark:border-[#1b2e4b]">
                <div class="flex items-center justify-between p-4 border-b border-[#e0e6ed] dark:border-[#1b2e4b]">
                    <h5 class="font-semibold text-lg">Create New Project</h5>
                    <button type="button" class="text-white-dark hover:text-dark dark:hover:text-white" @click="closeCreateProjectModal">
                        <icon-x />
                    </button>
                </div>
                <div class="p-4 space-y-4">
                    <div>
                        <label class="text-sm font-semibold mb-1 block">Project Name <span class="text-danger">*</span></label>
                        <input type="text" class="form-input" placeholder="Project Name" v-model="createProjectPayload.projectName" />
                    </div>
                    <div>
                        <label class="text-sm font-semibold mb-1 block">Client Name</label>
                        <input type="text" class="form-input" placeholder="Client Name" v-model="createProjectPayload.clientName" />
                    </div>
                    <div>
                        <label class="text-sm font-semibold mb-1 block">Client Email</label>
                        <input type="email" class="form-input" placeholder="Client Email" v-model="createProjectPayload.clientEmail" />
                    </div>
                    <div>
                        <label class="text-sm font-semibold mb-1 block">Client Phone</label>
                        <input type="text" class="form-input" placeholder="Client Phone" v-model="createProjectPayload.clientPhone" />
                    </div>
                </div>
                <div class="flex items-center justify-end gap-3 p-4 border-t border-[#e0e6ed] dark:border-[#1b2e4b]">
                    <button type="button" class="btn btn-outline-danger" @click="closeCreateProjectModal">Cancel</button>
                    <button type="button" class="btn btn-success" :disabled="!createProjectPayload.projectName || creatingProject" @click="submitCreateProject">
                        {{ creatingProject ? 'Creating...' : 'Create & Link' }}
                    </button>
                </div>
            </div>
        </div>
        </template>

        <!-- Email template picker modal -->
        <div v-if="templatePickerOpen" class="fixed inset-0 z-[80]" @keydown.escape="templatePickerOpen = false">
            <div class="absolute inset-0 bg-black/60" @click="templatePickerOpen = false"></div>
            <div class="absolute inset-0 flex items-start justify-center p-4 pt-16 overflow-y-auto pointer-events-none">
                <div class="pointer-events-auto bg-white dark:bg-[#1b2e4b] rounded-lg shadow-xl w-full max-w-lg">
                    <div class="flex items-center justify-between px-5 py-4 border-b border-[#e0e6ed] dark:border-[#253b5e]">
                        <div>
                            <h6 class="font-semibold text-base m-0">Select Email Template</h6>
                            <p class="text-xs text-white-dark mt-0.5 mb-0">Variables will be filled from this bid's data.</p>
                        </div>
                        <button type="button" class="text-white-dark hover:text-danger" @click="templatePickerOpen = false">
                            <icon-x class="w-5 h-5" />
                        </button>
                    </div>

                    <div class="px-5 pt-4 pb-2">
                        <input
                            v-model="templatePickerSearch"
                            type="text"
                            class="form-input form-input-sm"
                            placeholder="Search templates…"
                            @input="filterPickerTemplates"
                        />
                    </div>

                    <div class="px-5 pb-5 max-h-[420px] overflow-y-auto space-y-2 mt-2">
                        <div v-if="emailTemplatesLoading" class="text-sm text-white-dark py-4 text-center">Loading templates…</div>
                        <div v-else-if="!filteredPickerTemplates.length" class="text-sm text-white-dark py-4 text-center">No templates found.</div>
                        <div
                            v-for="t in filteredPickerTemplates"
                            :key="t.id"
                            class="rounded-md border border-[#e0e6ed] dark:border-[#253b5e] p-3 cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors"
                            @click="applyTemplate(t)"
                        >
                            <div class="font-semibold text-sm">{{ t.templateName }}</div>
                            <div class="text-xs text-white-dark mt-0.5 truncate">{{ t.subjectTemplate }}</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script lang="ts">
export default {
    name: 'Bids'
};
</script>
<script lang="ts" setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, reactive } from 'vue';
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router';
import Swal from 'sweetalert2';
import api from '@/services/request-interceptor';
import {
    getApiErrorDescription,
    getApiMessageCode,
    isSmtpCredentialsMissingCode,
} from '@/services/smtp-settings.service';
import websocketService from '@/services/websocket.service';
import { useMeta } from '@/composables/use-meta';
import { canCreateBids } from '@/utils/permissions';
import { booleanDisplay } from '@/utils/bid-display';
import { parseBackendUtcInstant } from '@/utils/utc-datetime';
import IconRefresh from '@/components/icon/icon-refresh.vue';
import IconEye from '@/components/icon/icon-eye.vue';
import IconX from '@/components/icon/icon-x.vue';
import type {
    Bid,
    BidActivity,
    BidActivityListingResponse,
    BidAttachment,
    BidAttachmentListingResponse,
    BidOutcome,
    BidSecondaryContact,
    PriorityLevel,
    BidStage,
    EmailMessageAttachment,
    EmailMessageResponse,
    EmailThreadResponse,
    SendCrmEmailRequest,
    UpdateBidRequest,
} from '@/types/bid';

useMeta({ title: 'CRM · Bids' });
const router = useRouter();
const route = useRoute();
const canAccessBids = canCreateBids();

const BID_STAGES: Array<{ value: BidStage; label: string }> = [
    { value: 'New Inquiry', label: 'New Inquiry' },
    { value: 'Reach Out', label: 'Reach Out' },
    { value: 'Intro Call Scheduled', label: 'Intro Call Scheduled' },
    { value: 'Prelim Prep', label: 'Prelim Prep' },
    { value: 'Prelim Sent', label: 'Prelim Sent' },
    { value: 'Consult Scheduling', label: 'Consult Scheduling' },
    { value: 'Consult', label: 'Consult' },
    { value: 'Proposal Prep', label: 'Proposal Prep' },
    { value: 'Proposal', label: 'Proposal' },
    { value: 'DocuSign & Contract', label: 'DocuSign & Contract' },
    { value: 'Onboarding', label: 'Onboarding' },
    { value: 'Measuring', label: 'Measuring' },
    { value: 'Design Prep', label: 'Design Prep' },
    { value: 'Inspo', label: 'Inspo' },
    { value: 'Kick Off', label: 'Kick Off' },
    { value: 'Active', label: 'Active' },
];

const LOSS_REASONS = ['Too expensive', 'Went with competitor', 'No budget', 'Timing not right', 'No response'];
const SLA_STAGE_DAYS = 4;
type OwnerOption = { id: number; fullName: string; email?: string };
type ClientFilterOption = { id: number; clientName: string; website: string | null; address: string | null };

const toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3500,
    customClass: { container: 'toast' },
});

const bids = ref<Bid[]>([]);
const activeBid = ref<Bid | null>(null);
const loadingBids = ref(false);
const loadingBidDetails = ref(false);
const searchTerm = ref('');
const stageFilter = ref('');
const outcomeFilter = ref('');
const priorityFilter = ref('');
const sortByPriority = ref(false);
const slaFilter = ref('');
const slaThresholdDays = ref(SLA_STAGE_DAYS);
const filterStagePickerOpen = ref(false);
const filterStagePickerRef = ref<HTMLElement | null>(null);
const filterStagePickerMenuRef = ref<HTMLElement | null>(null);
const filterOutcomePickerOpen = ref(false);
const filterOutcomePickerRef = ref<HTMLElement | null>(null);
const filterOutcomePickerMenuRef = ref<HTMLElement | null>(null);
const filterSlaPickerOpen = ref(false);
const filterSlaPickerRef = ref<HTMLElement | null>(null);
const filterSlaPickerMenuRef = ref<HTMLElement | null>(null);
const filterPriorityPickerOpen = ref(false);
const filterPriorityPickerRef = ref<HTMLElement | null>(null);
const filterPriorityPickerMenuRef = ref<HTMLElement | null>(null);
const BID_CLIENT_PAGE_SIZE = 10;
const bidClientFilterRootRef = ref<HTMLElement | null>(null);
const bidClientFilterScrollRef = ref<HTMLElement | null>(null);
const bidClientFilterOpen = ref(false);
const bidClientSearchTerm = ref('');
const bidClientOptions = ref<ClientFilterOption[]>([]);
const bidClientTotalItems = ref(0);
const bidClientPageNumber = ref(0);
const bidClientFilterLoading = ref(false);
const bidClientFilterLoadingMore = ref(false);
const selectedBidClient = ref<ClientFilterOption | null>(null);
const pageNumber = ref(0);
const pageSize = ref(10);
const totalBids = ref(0);
const ownerOptions = ref<OwnerOption[]>([]);
const activeBidId = ref<number | null>(null);
const pinSelectedBidInQueueOnce = ref(false);
const LAST_SELECTED_BID_KEY = 'crm_last_selected_bid_id';

const stageDraft = ref<BidStage>('New Inquiry');
const updatingStage = ref(false);
const stagePickerOpen = ref(false);
const stagePickerRef = ref<HTMLElement | null>(null);
const stagePickerMenuRef = ref<HTMLElement | null>(null);
const priorityDraft = ref<PriorityLevel>('NORMAL');
const updatingPriority = ref(false);
const updatingReceivedPinterestImages = ref(false);
const ownerDraft = ref<number>(0);
const updatingOwner = ref(false);
const ownerPickerOpen = ref(false);
const ownerSearch = ref('');
const ownerPickerRef = ref<HTMLElement | null>(null);
const ownerPickerMenuRef = ref<HTMLElement | null>(null);
const outcomePickerOpen = ref(false);
const outcomePickerRef = ref<HTMLElement | null>(null);
const outcomePickerMenuRef = ref<HTMLElement | null>(null);
const lossReasonPickerOpen = ref(false);
const lossReasonPickerRef = ref<HTMLElement | null>(null);
const lossReasonPickerMenuRef = ref<HTMLElement | null>(null);

const outcomeDraft = ref<BidOutcome>('OPEN');
const lossReasonDraft = ref('');
const bidHoursDraft = ref<number | null>(null);
const savingOutcome = ref(false);

const activities = ref<BidActivity[]>([]);
const attachments = ref<BidAttachment[]>([]);
const loadingActivities = ref(false);
const loadingAttachments = ref(false);
const activityPageNumber = ref(0);
const activityPageSize = ref(5);
const activitiesTotalItems = ref(0);
const attachmentPageNumber = ref(0);
const attachmentPageSize = ref(5);
const attachmentsTotalItems = ref(0);

const newActivityType = ref('');
const newActivityDescription = ref('');
const newActivityReminderDate = ref('');
const addingActivity = ref(false);
const completingActivityIds = ref<number[]>([]);

const newAttachmentName = ref('');
const newAttachmentFile = ref<File | null>(null);
const addingAttachment = ref(false);
const isDetailsExpanded = ref(false);
const emailThreads = ref<EmailThreadResponse[]>([]);
const loadingEmailThreads = ref(false);
const emailComposerOpen = ref(false);
const emailSubject = ref('');
const emailBody = ref('');

interface EmailTemplateItem { id: number; templateName: string; subjectTemplate: string; bodyTemplate: string; isActive: boolean }
const templatePickerOpen = ref(false);
const emailTemplates = ref<EmailTemplateItem[]>([]);
const emailTemplatesLoading = ref(false);
const templatePickerSearch = ref('');
const filteredPickerTemplates = ref<EmailTemplateItem[]>([]);
const emailComposerAttachments = ref<File[]>([]);
const editingAttachmentIndex = ref<number | null>(null);
const editingAttachmentName = ref<string>('');

function startEditingAttachment(index: number, file: File) {
    editingAttachmentIndex.value = index;
    editingAttachmentName.value = file.name;
}

function saveAttachmentName(index: number) {
    if (editingAttachmentIndex.value === index && editingAttachmentName.value.trim()) {
        const file = emailComposerAttachments.value[index];
        let newName = editingAttachmentName.value.trim();
        const newFile = new File([file], newName, { type: file.type, lastModified: file.lastModified });
        emailComposerAttachments.value.splice(index, 1, newFile);
        syncFileInput();
    }
    editingAttachmentIndex.value = null;
    editingAttachmentName.value = '';
}

function cancelEditingAttachment() {
    editingAttachmentIndex.value = null;
    editingAttachmentName.value = '';
}

const crmEmailFileInputRef = ref<HTMLInputElement | null>(null);
const crmEmailSectionRef = ref<HTMLElement | null>(null);
const crmEmailComposerRef = ref<HTMLElement | null>(null);
const crmEmailBodyRef = ref<HTMLTextAreaElement | null>(null);
const sendingCrmEmail = ref(false);
const activeEmailThreadId = ref<number | null>(null);
let leadEmailSubscription: { unsubscribe: () => void } | null = null;
let subscribedLeadTopicId: number | null = null;

const docusignFile = ref<File | null>(null);
const sendingDocusign = ref(false);
const docusignAdditionalEmail = ref('');
const customDocusignRecipients = ref<DocusignRecipientOption[]>([]);
const selectedDocusignRecipientKey = ref('primary');
const docusignEmailPickerOpen = ref(false);
const docusignEmailPickerRef = ref<HTMLElement | null>(null);
const docusignEmailPickerMenuRef = ref<HTMLElement | null>(null);

interface DocusignRecipientOption {
    key: string;
    name: string;
    email: string;
    subtitle: string;
    isPrimary: boolean;
}
let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let bidClientSearchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

const linkProjectModalOpen = ref(false);
const projectSearchTerm = ref('');
const projectOptions = ref<any[]>([]);
const projectTotalItems = ref(0);
const projectPageNumber = ref(0);
const projectPageSize = 5;
const loadingProjects = ref(false);
const loadingMoreProjects = ref(false);
const hasMoreProjects = computed(() => projectOptions.value.length < projectTotalItems.value);
const selectedProjectToLinkId = ref<number | null>(null);
const linkingProject = ref(false);
let projectSearchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

const templateProjectSearchTerm = ref('');
const templateProjectOptions = ref<any[]>([]);
const templateProjectPageNumber = ref(0);
const templateProjectTotalItems = ref(0);
const loadingTemplateProjects = ref(false);
const loadingMoreTemplateProjects = ref(false);
const hasMoreTemplateProjects = computed(() => templateProjectOptions.value.length < templateProjectTotalItems.value);
const selectedTemplateProject = ref<any>(null);
const templateOptions = reactive({
    showNotes: false,
    showQuantity: false,
    addHours: false,
    addAllowances: false,
    customName: '',
    isEditingName: false
});
const generatingReport = ref(false);
const templateProjectPickerOpen = ref(false);
const templateProjectPickerRef = ref<HTMLElement | null>(null);
const templateProjectPickerMenuRef = ref<HTMLElement | null>(null);
let templateProjectSearchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

const linkedProjectName = ref('');

watch(
    () => activeBid.value?.projectId,
    async (projectId) => {
        if (!projectId) {
            linkedProjectName.value = '';
            return;
        }
        try {
            const { data } = await api.get<any>(`/api/v1/projects/${projectId}`);
            if (data && data.projectName) {
                linkedProjectName.value = data.projectName;
            }
        } catch (err) {
            console.error('Error fetching project name:', err);
        }
    },
    { immediate: true }
);

async function loadProjectOptions(page = 0) {
    loadingProjects.value = true;
    try {
        const params: Record<string, string | number> = { pageNumber: page, pageSize: projectPageSize };
        const term = projectSearchTerm.value.trim();
        if (term) params.searchTerm = term;
        
        const { data } = await api.get<any>('/api/v1/projects', { params });
        const list = Array.isArray(data?.projects) ? data.projects : Array.isArray(data?.content) ? data.content : Array.isArray(data?.items) ? data.items : [];
        const total = data?.totalItems ?? data?.totalElements ?? list.length;

        // Keep the currently linked/selected project visible and preselected when opening the modal.
        if (selectedProjectToLinkId.value && !list.some((project: any) => Number(project?.id) === selectedProjectToLinkId.value)) {
            try {
                const { data: selectedProjectData } = await api.get<any>(`/api/v1/projects/${selectedProjectToLinkId.value}`);
                if (selectedProjectData && selectedProjectData.id) {
                    list.unshift(selectedProjectData);
                }
            } catch (error) {
                console.error('Could not load selected project for preselection:', error);
            }
        }

        projectTotalItems.value = total;
        projectOptions.value = list;
        projectPageNumber.value = page;
    } catch (err) {
        console.error('Error loading projects:', err);
        toast.fire({ icon: 'error', title: 'Could not load projects.' });
    } finally {
        loadingProjects.value = false;
    }
}

function debouncedSearchProjects() {
    if (projectSearchDebounceTimer) clearTimeout(projectSearchDebounceTimer);
    projectSearchDebounceTimer = setTimeout(() => {
        void loadProjectOptions(0);
    }, 400);
}

function openLinkProjectModal() {
    selectedProjectToLinkId.value = Number(activeBid.value?.projectId) || null;
    projectSearchTerm.value = '';
    linkProjectModalOpen.value = true;
    void loadProjectOptions(0);
}

function closeLinkProjectModal() {
    linkProjectModalOpen.value = false;
}

async function submitLinkProject() {
    if (!selectedProjectToLinkId.value || !activeBid.value) return;
    const wasProjectLinked = !!activeBid.value.projectId;
    linkingProject.value = true;
    try {
        await updateBidDetails({ projectId: selectedProjectToLinkId.value });
        toast.fire({ icon: 'success', title: wasProjectLinked ? 'Linked project updated successfully.' : 'Project linked successfully.' });
        closeLinkProjectModal();
    } catch (err) {
        console.error('Error linking project:', err);
        toast.fire({ icon: 'error', title: wasProjectLinked ? 'Could not update linked project.' : 'Could not link project.' });
    } finally {
        linkingProject.value = false;
    }
}

const createProjectModalOpen = ref(false);
const creatingProject = ref(false);
const createProjectPayload = reactive({
    projectName: '',
    clientName: '',
    clientEmail: '',
    clientPhone: ''
});

function openCreateProjectModal() {
    createProjectPayload.projectName = '';
    createProjectPayload.clientName = '';
    createProjectPayload.clientEmail = '';
    createProjectPayload.clientPhone = '';
    createProjectModalOpen.value = true;
}

function closeCreateProjectModal() {
    createProjectModalOpen.value = false;
}

async function submitCreateProject() {
    if (!createProjectPayload.projectName.trim()) {
        toast.fire({ icon: 'warning', title: 'Project name is required' });
        return;
    }
    creatingProject.value = true;
    try {
        const { data } = await api.post('/api/v1/projects', {
            projectName: createProjectPayload.projectName,
            clientName: createProjectPayload.clientName,
            clientEmail: createProjectPayload.clientEmail,
            clientPhone: createProjectPayload.clientPhone,
            hourlyRate: 0,
            rooms: []
        });
        if (data && data.id) {
            await updateBidDetails({ projectId: data.id });
            toast.fire({ icon: 'success', title: 'Project created and linked successfully.' });
            closeCreateProjectModal();
        } else {
            throw new Error('Project ID not returned');
        }
    } catch (err) {
        console.error('Error creating project:', err);
        toast.fire({ icon: 'error', title: 'Could not create project.' });
    } finally {
        creatingProject.value = false;
    }
}

async function loadTemplateProjectOptions(reset = false) {
    if (reset) {
        templateProjectPageNumber.value = 0;
        loadingTemplateProjects.value = true;
    } else {
        if (loadingTemplateProjects.value || loadingMoreTemplateProjects.value || !hasMoreTemplateProjects.value) return;
        loadingMoreTemplateProjects.value = true;
    }
    
    const nextPage = reset ? 0 : templateProjectPageNumber.value + 1;
    try {
        const params: Record<string, string | number> = { pageNumber: nextPage, pageSize: 10 };
        const term = templateProjectSearchTerm.value.trim();
        if (term) params.searchTerm = term;
        
        const { data } = await api.get<any>('/api/v1/projects', { params });
        const list = Array.isArray(data?.projects) ? data.projects : Array.isArray(data?.content) ? data.content : Array.isArray(data?.items) ? data.items : [];
        const total = data?.totalItems ?? data?.totalElements ?? list.length;
        
        templateProjectTotalItems.value = total;
        if (reset) {
            templateProjectOptions.value = list;
        } else {
            templateProjectOptions.value = [...templateProjectOptions.value, ...list];
        }
        templateProjectPageNumber.value = nextPage;
    } catch (err) {
        console.error('Error loading template projects:', err);
    } finally {
        loadingTemplateProjects.value = false;
        loadingMoreTemplateProjects.value = false;
    }
}

function debouncedSearchTemplateProjects() {
    if (templateProjectSearchDebounceTimer) clearTimeout(templateProjectSearchDebounceTimer);
    templateProjectSearchDebounceTimer = setTimeout(() => {
        void loadTemplateProjectOptions(true);
    }, 400);
}

function handleTemplateProjectScroll(event: Event) {
    const el = event.target as HTMLElement;
    if (el.scrollHeight - el.scrollTop - el.clientHeight <= 24) {
        void loadTemplateProjectOptions(false);
    }
}

function toggleTemplateProjectPicker() {
    templateProjectPickerOpen.value = !templateProjectPickerOpen.value;
    if (templateProjectPickerOpen.value && !templateProjectOptions.value.length) {
        void loadTemplateProjectOptions(true);
    }
}

function selectTemplateProject(p: any) {
    selectedTemplateProject.value = p;
    templateProjectPickerOpen.value = false;
    templateOptions.customName = `Proposal_${p.projectName || p.id}`;
}

async function generateAndAttachReport() {
    if (!selectedTemplateProject.value || generatingReport.value) return;
    generatingReport.value = true;
    try {
        const pId = selectedTemplateProject.value.id;
        const addNotes = templateOptions.showNotes;
        const addQuantity = templateOptions.showQuantity;
        const addHours = templateOptions.addHours;
        const addPricing = templateOptions.addAllowances;
        
        const response = await api.get(
            `/api/v1/projects/${pId}/generate-invoice?addNotes=${addNotes}&addQuantity=${addQuantity}&addHours=${addHours}&addPricing=${addPricing}`,
            { responseType: 'blob' }
        );
        
        const blob = new Blob([response.data], { type: response.headers['content-type'] });
        const defaultName = `Proposal_${selectedTemplateProject.value.projectName || pId}`;
        const nameInput = templateOptions.customName?.trim() || defaultName;
        const fileName = nameInput.toLowerCase().endsWith('.pdf') ? nameInput : `${nameInput}.pdf`;
        const file = new File([blob], fileName, { type: blob.type });
        
        emailComposerAttachments.value.push(file);
        
        const dataTransfer = new DataTransfer();
        emailComposerAttachments.value.forEach((f) => dataTransfer.items.add(f));
        if (crmEmailFileInputRef.value) {
            crmEmailFileInputRef.value.files = dataTransfer.files;
        }
        
        toast.fire({ icon: 'success', title: 'Report generated and attached.' });
    } catch (err) {
        console.error('Error generating report:', err);
        toast.fire({ icon: 'error', title: 'Failed to generate report.' });
    } finally {
        generatingReport.value = false;
    }
}

function toggleDetailsExpanded() {
    isDetailsExpanded.value = !isDetailsExpanded.value;
}

const sampleBids: Array<Partial<Bid> & { id: number }> = [
    { id: 7001, clientId: 110, contactId: 211, leadId: 9101, ownerId: 0, projectId: null, currentStage: 'NEW_INQUIRY', outcome: null, lossReason: null, bidHours: null, inquiryReceivedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), bidSentAt: null, bidSignedAt: null, createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
    { id: 7002, clientId: 111, contactId: 212, leadId: 9102, ownerId: 2, projectId: null, currentStage: 'REACH_OUT', outcome: null, lossReason: null, bidHours: null, inquiryReceivedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), bidSentAt: null, bidSignedAt: null, createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },
    { id: 7003, clientId: 112, contactId: 213, leadId: 9103, ownerId: 3, projectId: null, currentStage: 'INTRO_CALL_SCHEDULED', outcome: null, lossReason: null, bidHours: null, inquiryReceivedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(), bidSentAt: null, bidSignedAt: null, createdAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(), updatedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString() },
    { id: 7004, clientId: 113, contactId: 214, leadId: 9104, ownerId: 3, projectId: null, currentStage: 'PRELIM_PREP', outcome: null, lossReason: null, bidHours: 4.5, inquiryReceivedAt: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString(), bidSentAt: null, bidSignedAt: null, createdAt: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString(), updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() },
    { id: 7005, clientId: 114, contactId: 215, leadId: 9105, ownerId: 4, projectId: null, currentStage: 'PRELIM_SENT', outcome: null, lossReason: null, bidHours: 8, inquiryReceivedAt: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString(), bidSentAt: null, bidSignedAt: null, createdAt: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString(), updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
    { id: 7006, clientId: 115, contactId: 216, leadId: 9106, ownerId: 2, projectId: null, currentStage: 'CONSULT_SCHEDULING', outcome: null, lossReason: null, bidHours: 11, inquiryReceivedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(), bidSentAt: null, bidSignedAt: null, createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(), updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
    { id: 7007, clientId: 116, contactId: 217, leadId: 9107, ownerId: 2, projectId: null, currentStage: 'CONSULT', outcome: null, lossReason: null, bidHours: 13.5, inquiryReceivedAt: new Date(Date.now() - 16 * 24 * 60 * 60 * 1000).toISOString(), bidSentAt: null, bidSignedAt: null, createdAt: new Date(Date.now() - 16 * 24 * 60 * 60 * 1000).toISOString(), updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
    { id: 7008, clientId: 117, contactId: 218, leadId: 9108, ownerId: 3, projectId: null, currentStage: 'PROPOSAL_PREP', outcome: null, lossReason: null, bidHours: 17, inquiryReceivedAt: new Date(Date.now() - 19 * 24 * 60 * 60 * 1000).toISOString(), bidSentAt: null, bidSignedAt: null, createdAt: new Date(Date.now() - 19 * 24 * 60 * 60 * 1000).toISOString(), updatedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString() },
    { id: 7009, clientId: 118, contactId: 219, leadId: 9109, ownerId: 2, projectId: null, currentStage: 'PROPOSAL', outcome: null, lossReason: null, bidHours: 21, inquiryReceivedAt: new Date(Date.now() - 22 * 24 * 60 * 60 * 1000).toISOString(), bidSentAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(), bidSignedAt: null, createdAt: new Date(Date.now() - 22 * 24 * 60 * 60 * 1000).toISOString(), updatedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() },
    { id: 7010, clientId: 119, contactId: 220, leadId: 9110, ownerId: 3, projectId: null, currentStage: 'DOCUSIGN_CONTRACT', outcome: null, lossReason: null, bidHours: 24.5, inquiryReceivedAt: new Date(Date.now() - 24 * 24 * 60 * 60 * 1000).toISOString(), bidSentAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(), bidSignedAt: null, createdAt: new Date(Date.now() - 24 * 24 * 60 * 60 * 1000).toISOString(), updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
    { id: 7011, clientId: 120, contactId: 221, leadId: 9111, ownerId: 4, projectId: 1301, currentStage: 'DOCUSIGN_CONTRACT', outcome: 'WON', lossReason: null, bidHours: 27, inquiryReceivedAt: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString(), bidSentAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(), bidSignedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), createdAt: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString(), updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() },
    { id: 7012, clientId: 121, contactId: 222, leadId: 9112, ownerId: 4, projectId: null, currentStage: 'PROPOSAL_PREP', outcome: 'LOST', lossReason: 'Went with competitor', bidHours: 10, inquiryReceivedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(), bidSentAt: null, bidSignedAt: null, createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(), updatedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString() },
];

const sampleActivitiesByBid: Record<number, BidActivity[]> = {
    7001: [{ id: 1, bidId: 7001, userId: 4, activityType: 'LEAD_CONVERTED', description: 'Lead converted to client and contact records. Bid opened.', reminderDate: null, isCompleted: true, createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() }],
    7002: [
        { id: 2, bidId: 7002, userId: 6, activityType: 'EMAIL', description: 'Intro email sent to procurement contact.', reminderDate: null, isCompleted: true, createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString() },
        { id: 3, bidId: 7002, userId: 6, activityType: 'FOLLOW_UP', description: 'Reminder to call Tuesday 2:00 PM.', reminderDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), isCompleted: false, createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() },
    ],
    7003: [{ id: 4, bidId: 7003, userId: 8, activityType: 'CALL', description: 'Intro call booked with client stakeholders.', reminderDate: null, isCompleted: true, createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString() }],
    7004: [{ id: 5, bidId: 7004, userId: 3, activityType: 'PRELIM_REVIEW', description: 'Internal rough estimate calculation in progress.', reminderDate: null, isCompleted: true, createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() }],
    7005: [{ id: 6, bidId: 7005, userId: 5, activityType: 'EMAIL', description: 'Preliminary estimate sent to client for directional approval.', reminderDate: null, isCompleted: true, createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() }],
    7006: [{ id: 7, bidId: 7006, userId: 7, activityType: 'SCHEDULING', description: 'Technical consult scheduling with engineer and client PM.', reminderDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), isCompleted: false, createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() }],
    7007: [{ id: 8, bidId: 7007, userId: 2, activityType: 'CONSULT', description: 'Deep-dive consult completed. Final requirements captured.', reminderDate: null, isCompleted: true, createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() }],
    7008: [{ id: 9, bidId: 7008, userId: 9, activityType: 'DRAFTING', description: 'Commercial proposal draft and costing matrix under preparation.', reminderDate: null, isCompleted: true, createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() }],
    7009: [{ id: 10, bidId: 7009, userId: 6, activityType: 'PROPOSAL_SENT', description: 'Official proposal issued and awaiting commercial feedback.', reminderDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(), isCompleted: false, createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() }],
    7010: [{ id: 11, bidId: 7010, userId: 8, activityType: 'DOCUSIGN_SENT', description: 'Contract uploaded to DocuSign and sent for legal signature.', reminderDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), isCompleted: false, createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() }],
    7011: [{ id: 12, bidId: 7011, userId: 5, activityType: 'DOCUSIGN_COMPLETED', description: 'Signed contract received. Project was created in bridge system.', reminderDate: null, isCompleted: true, createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() }],
    7012: [{ id: 13, bidId: 7012, userId: 4, activityType: 'LOSS_REVIEW', description: 'Client selected competitor due to better final price.', reminderDate: null, isCompleted: true, createdAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString() }],
};

const sampleAttachmentsByBid: Record<number, BidAttachment[]> = {
    7001: [{ id: 1, bidId: 7001, fileUrl: 'https://example.com/files/inquiry-brief-7001.pdf', fileName: 'Inquiry Brief.pdf', createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() }],
    7002: [{ id: 2, bidId: 7002, fileUrl: 'https://example.com/files/discovery-notes-7002.docx', fileName: 'Discovery Notes.docx', createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString() }],
    7003: [{ id: 3, bidId: 7003, fileUrl: 'https://example.com/files/intro-call-agenda-7003.pdf', fileName: 'Intro Call Agenda.pdf', createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString() }],
    7004: [{ id: 4, bidId: 7004, fileUrl: 'https://example.com/files/prelim-cost-sheet-7004.xlsx', fileName: 'Prelim Cost Sheet.xlsx', createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() }],
    7005: [{ id: 5, bidId: 7005, fileUrl: 'https://example.com/files/prelim-estimate-7005.pdf', fileName: 'Prelim Estimate.pdf', createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() }],
    7006: [{ id: 6, bidId: 7006, fileUrl: 'https://example.com/files/consult-availability-7006.pdf', fileName: 'Consult Availability.pdf', createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() }],
    7007: [{ id: 7, bidId: 7007, fileUrl: 'https://example.com/files/consult-requirements-7007.docx', fileName: 'Consult Requirements.docx', createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() }],
    7008: [{ id: 8, bidId: 7008, fileUrl: 'https://example.com/files/proposal-draft-v2-7008.pdf', fileName: 'Proposal Draft V2.pdf', createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() }],
    7009: [{ id: 9, bidId: 7009, fileUrl: 'https://example.com/files/final-proposal-7009.pdf', fileName: 'Final Proposal.pdf', createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() }],
    7010: [{ id: 10, bidId: 7010, fileUrl: 'https://example.com/files/docusign-envelope-7010.pdf', fileName: 'DocuSign Envelope.pdf', createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() }],
    7011: [{ id: 11, bidId: 7011, fileUrl: 'https://example.com/files/signed-contract-7011.pdf', fileName: 'Signed Contract.pdf', createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() }],
    7012: [{ id: 12, bidId: 7012, fileUrl: 'https://example.com/files/loss-analysis-7012.pdf', fileName: 'Loss Analysis.pdf', createdAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString() }],
};

const sampleLeadDirectory: Record<number, { name: string; email: string; phone: string; source: string }> = {
    9101: { name: 'Ahsan Tariq', email: 'ahsan.tariq@liffeylogics.ie', phone: '+353 87 210 4401', source: 'Website' },
    9102: { name: 'Sarah Nolan', email: 'sarah@nline.ie', phone: '+353 86 100 1000', source: 'Email' },
    9103: { name: 'John Doe', email: 'john@stonebridge.ie', phone: '+353 83 321 0000', source: 'Website' },
    9104: { name: 'Hassan Riaz', email: 'hassan@crescentbuild.ie', phone: '+353 85 220 4300', source: 'Email' },
    9105: { name: 'Niamh Byrne', email: 'niamh@apexreno.com', phone: '+353 86 550 1122', source: 'Website' },
    9106: { name: 'Patrick Finn', email: 'patrick@urbancraft.ie', phone: '+353 83 190 2200', source: 'Website' },
    9107: { name: 'Leah Murphy', email: 'leah@northharbour.ie', phone: '+353 87 404 8801', source: 'Email' },
    9108: { name: 'Bilal Aslam', email: 'bilal@greenlinefinishers.ie', phone: '+353 85 990 3300', source: 'Website' },
    9109: { name: 'Adeel Khan', email: 'adeel@vertexrooms.ie', phone: '+353 89 114 7720', source: 'Email' },
    9110: { name: 'Hina Yusuf', email: 'hina@oakline.ie', phone: '+353 87 330 7711', source: 'Email' },
    9111: { name: 'Noel Ahmed', email: 'noel@asterbuild.ie', phone: '+353 83 441 8800', source: 'Website' },
    9112: { name: 'Imran Shah', email: 'imran@pioneer.ie', phone: '+353 86 660 3300', source: 'Email' },
};

const sampleClientDirectory: Record<number, { companyName: string }> = {
    110: { companyName: 'Liffey Logics' },
    111: { companyName: 'Northline Fitouts' },
    112: { companyName: 'Stonebridge Interiors' },
    113: { companyName: 'Crescent Build Group' },
    114: { companyName: 'Apex Renovations' },
    115: { companyName: 'Urban Craft Joinery' },
    116: { companyName: 'North Harbour Interiors' },
    117: { companyName: 'Greenline Finishers' },
    118: { companyName: 'Vertex Rooms' },
    119: { companyName: 'Oakline Projects' },
    120: { companyName: 'Aster Build' },
    121: { companyName: 'Pioneer Facades' },
};

const sampleContactDirectory: Record<number, { fullName: string; email: string; phone: string }> = {
    211: { fullName: 'Ahsan Tariq', email: 'ahsan.tariq@liffeylogics.ie', phone: '+353 87 210 4401' },
    212: { fullName: 'Sarah Nolan', email: 'sarah@nline.ie', phone: '+353 86 100 1000' },
    213: { fullName: 'John Doe', email: 'john@stonebridge.ie', phone: '+353 83 321 0000' },
    214: { fullName: 'Hassan Riaz', email: 'hassan@crescentbuild.ie', phone: '+353 85 220 4300' },
    215: { fullName: 'Niamh Byrne', email: 'niamh@apexreno.com', phone: '+353 86 550 1122' },
    216: { fullName: 'Patrick Finn', email: 'patrick@urbancraft.ie', phone: '+353 83 190 2200' },
    217: { fullName: 'Leah Murphy', email: 'leah@northharbour.ie', phone: '+353 87 404 8801' },
    218: { fullName: 'Bilal Aslam', email: 'bilal@greenlinefinishers.ie', phone: '+353 85 990 3300' },
    219: { fullName: 'Adeel Khan', email: 'adeel@vertexrooms.ie', phone: '+353 89 114 7720' },
    220: { fullName: 'Hina Yusuf', email: 'hina@oakline.ie', phone: '+353 87 330 7711' },
    221: { fullName: 'Noel Ahmed', email: 'noel@asterbuild.ie', phone: '+353 83 441 8800' },
    222: { fullName: 'Imran Shah', email: 'imran@pioneer.ie', phone: '+353 86 660 3300' },
};

const sampleOwnerDirectory: Record<number, { fullName: string; role: string }> = {
    2: { fullName: 'Ali', role: 'Sales Owner' },
    3: { fullName: 'Osama', role: 'Sales Owner' },
    4: { fullName: 'Arsil', role: 'Sales Owner' },
};

const filteredBids = computed(() => {
    return bids.value;
});

const bidRangeStart = computed(() => (totalBids.value === 0 ? 0 : pageNumber.value * pageSize.value + 1));
const bidRangeEnd = computed(() => Math.min((pageNumber.value + 1) * pageSize.value, totalBids.value));
const canGoNextBidPage = computed(() => (pageNumber.value + 1) * pageSize.value < totalBids.value);
const activityRangeStart = computed(() => (activitiesTotalItems.value === 0 ? 0 : activityPageNumber.value * activityPageSize.value + 1));
const activityRangeEnd = computed(() => Math.min((activityPageNumber.value + 1) * activityPageSize.value, activitiesTotalItems.value));
const canGoNextActivityPage = computed(() => (activityPageNumber.value + 1) * activityPageSize.value < activitiesTotalItems.value);
const attachmentRangeStart = computed(() => (attachmentsTotalItems.value === 0 ? 0 : attachmentPageNumber.value * attachmentPageSize.value + 1));
const attachmentRangeEnd = computed(() => Math.min((attachmentPageNumber.value + 1) * attachmentPageSize.value, attachmentsTotalItems.value));
const canGoNextAttachmentPage = computed(() => (attachmentPageNumber.value + 1) * attachmentPageSize.value < attachmentsTotalItems.value);
const requestedBidId = computed<number | null>(() => {
    const rawBidId = route.params.id;
    const value = Array.isArray(rawBidId) ? rawBidId[0] : rawBidId;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
});

const docusignRecipientOptions = computed(() => {
    const bid = activeBid.value;
    if (!bid) return [];

    const options: DocusignRecipientOption[] = [];
    const primaryName = bid.contactName?.trim() || bid.leadName?.trim() || '';
    const primaryEmail =
        normalizeRecipientEmail(bid.contactEmail) ||
        normalizeRecipientEmail(bid.leadEmail);
    if (primaryName || primaryEmail) {
        options.push({
            key: 'primary',
            name: primaryName,
            email: primaryEmail,
            subtitle: 'Primary contact',
            isPrimary: true,
        });
    }

    (bid.secondaryContacts || []).forEach((contact) => {
        const name = secondaryContactName(contact);
        const email = normalizeRecipientEmail(contact.email);
        if (!name && !email) return;
        options.push({
            key: `secondary-${contact.id}`,
            name,
            email,
            subtitle: 'Secondary contact',
            isPrimary: false,
        });
    });

    customDocusignRecipients.value.forEach((recipient) => {
        if (!options.some((item) => item.key === recipient.key)) {
            options.push(recipient);
        }
    });

    return options.filter((item) => item.email);
});

const selectedDocusignRecipient = computed(() => {
    const options = docusignRecipientOptions.value;
    if (!options.length) return null;
    return (
        options.find((item) => item.key === selectedDocusignRecipientKey.value) ||
        options.find((item) => item.isPrimary) ||
        options[0]
    );
});

const docusignName = computed(() => selectedDocusignRecipient.value?.name || '');
const canSendDocusign = computed(() => !!(activeBid.value && docusignFile.value && selectedDocusignRecipient.value?.name && selectedDocusignRecipient.value?.email));
const selectedDocusignRecipientLabel = computed(() => formatDocusignRecipientLabel(selectedDocusignRecipient.value));
const selectedStageLabel = computed(() => stageLabel(stageDraft.value));
const filterStageLabel = computed(() => (stageFilter.value ? stageLabel(stageFilter.value as BidStage) : 'All stages'));
const filterOutcomeLabel = computed(() => (outcomeFilter.value ? outcomeFilter.value : 'All outcomes'));
const filterPriorityLabel = computed(() => (priorityFilter.value ? priorityLabel(priorityFilter.value as PriorityLevel) : 'All priorities'));
const filterSlaLabel = computed(() => (slaFilter.value === 'BREACHED' ? 'Breached' : slaFilter.value === 'OK' ? 'On track' : 'All'));
const selectedOutcomeLabel = computed(() => {
    if (outcomeDraft.value === 'WON') return 'Won';
    if (outcomeDraft.value === 'LOST') return 'Lost';
    return 'Open';
});
const selectedLossReasonLabel = computed(() => lossReasonDraft.value || 'Select reason');
const selectedOwnerLabel = computed(() => {
    if (!ownerDraft.value) return 'Unassigned';
    return ownerOptions.value.find((owner) => owner.id === ownerDraft.value)?.fullName || ownerDisplay(ownerDraft.value);
});
const filteredOwnerOptions = computed(() => {
    const term = ownerSearch.value.trim().toLowerCase();
    if (!term) return ownerOptions.value;
    return ownerOptions.value.filter((owner) => [owner.fullName, owner.email || ''].join(' ').toLowerCase().includes(term));
});

const LEGACY_STAGE_LABELS: Record<string, BidStage> = {
    NEW_INQUIRY: 'New Inquiry',
    REACH_OUT: 'Reach Out',
    INTRO_CALL_SCHEDULED: 'Intro Call Scheduled',
    PRELIM_PREP: 'Prelim Prep',
    PRELIM_SENT: 'Prelim Sent',
    CONSULT_SCHEDULING: 'Consult Scheduling',
    CONSULT: 'Consult',
    PROPOSAL_PREP: 'Proposal Prep',
    PROPOSAL: 'Proposal',
    DOCUSIGN_CONTRACT: 'DocuSign & Contract',
};

function normalizeStage(stage: unknown): BidStage {
    const raw = String(stage || '').trim();
    return (LEGACY_STAGE_LABELS[raw] || raw || 'New Inquiry') as BidStage;
}

function normalizeOutcome(outcome: unknown): BidOutcome {
    const raw = String(outcome || '').trim().toUpperCase();
    if (raw === 'WON' || raw === 'LOST') return raw;
    return 'OPEN';
}

function normalizePriority(priority: unknown): PriorityLevel {
    const raw = String(priority || '').trim().toUpperCase();
    if (raw === 'HIGH' || raw === 'LOW') return raw;
    return 'NORMAL';
}

function priorityLabel(priority: PriorityLevel): string {
    const normalized = normalizePriority(priority);
    if (normalized === 'HIGH') return 'High';
    if (normalized === 'LOW') return 'Low';
    return 'Normal';
}

function stageLabel(stage: BidStage): string {
    const normalized = normalizeStage(stage);
    return BID_STAGES.find((item) => item.value === normalized)?.label || normalized;
}

function scrollPickerToSelected(menuElement: HTMLElement | null) {
    if (!menuElement) return;
    const selectedOption = menuElement.querySelector<HTMLElement>('.compact-picker-option.is-selected');
    if (!selectedOption) {
        menuElement.scrollTop = 0;
        return;
    }
    selectedOption.scrollIntoView({ block: 'nearest' });
}

function toggleStagePicker() {
    stagePickerOpen.value = !stagePickerOpen.value;
    if (stagePickerOpen.value) {
        nextTick(() => scrollPickerToSelected(stagePickerMenuRef.value));
    }
}

function toggleFilterStagePicker() {
    filterStagePickerOpen.value = !filterStagePickerOpen.value;
    if (filterStagePickerOpen.value) {
        nextTick(() => scrollPickerToSelected(filterStagePickerMenuRef.value));
    }
}

function selectStageFilter(value: string) {
    stageFilter.value = value;
    filterStagePickerOpen.value = false;
}

function toggleFilterOutcomePicker() {
    filterOutcomePickerOpen.value = !filterOutcomePickerOpen.value;
    if (filterOutcomePickerOpen.value) {
        nextTick(() => scrollPickerToSelected(filterOutcomePickerMenuRef.value));
    }
}

function selectOutcomeFilter(value: string) {
    outcomeFilter.value = value;
    filterOutcomePickerOpen.value = false;
}

function toggleFilterSlaPicker() {
    filterSlaPickerOpen.value = !filterSlaPickerOpen.value;
    if (filterSlaPickerOpen.value) {
        nextTick(() => scrollPickerToSelected(filterSlaPickerMenuRef.value));
    }
}

function selectSlaFilter(value: string) {
    slaFilter.value = value;
    filterSlaPickerOpen.value = false;
}

function toggleFilterPriorityPicker() {
    filterPriorityPickerOpen.value = !filterPriorityPickerOpen.value;
    if (filterPriorityPickerOpen.value) {
        nextTick(() => scrollPickerToSelected(filterPriorityPickerMenuRef.value));
    }
}

function selectPriorityFilter(value: string) {
    priorityFilter.value = value;
    filterPriorityPickerOpen.value = false;
}

function priorityOptionClass(value: PriorityLevel): string {
    const selected = normalizePriority(priorityDraft.value) === value;
    if (!selected) return '';
    if (value === 'HIGH') return '!bg-danger !text-white !border-danger';
    if (value === 'LOW') return '!bg-warning !text-white !border-warning';
    return '!bg-primary !text-white !border-primary';
}

async function requestPriorityChange(value: PriorityLevel) {
    if (!activeBid.value) return;
    const target = normalizePriority(value);
    const current = normalizePriority(activeBid.value.priorityLevel);
    if (target === current) return;

    const confirmation = await Swal.fire({
        title: 'Are you sure?',
        text: `Priority will be changed to ${priorityLabel(target)}.`,
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, change it!',
    });
    if (!confirmation.isConfirmed) return;

    updatingPriority.value = true;
    try {
        const updated = await updateBidDetails({ priorityLevel: target });
        if (!updated) return;
        priorityDraft.value = normalizePriority(updated.priorityLevel);
        toast.fire({ icon: 'success', title: 'Priority updated.' });
    } catch (error) {
        console.error('Error updating priority:', error);
        toast.fire({ icon: 'error', title: 'Could not update priority.' });
    } finally {
        updatingPriority.value = false;
    }
}

function mapClientFilterOption(raw: Record<string, unknown>): ClientFilterOption {
    const r = raw as Record<string, any>;
    return {
        id: Number(r.id),
        clientName: String(r.clientName ?? r.client_name ?? '').trim(),
        website: r.website ? String(r.website).trim() : null,
        address: r.address ? String(r.address).trim() : null,
    };
}

function parseClientFilterListing(data: unknown): { clients: ClientFilterOption[]; totalItems: number } {
    if (Array.isArray(data)) {
        const clients = data
            .map((item) => mapClientFilterOption(item as Record<string, unknown>))
            .filter((item) => Number.isFinite(item.id) && item.id > 0 && item.clientName);
        return { clients, totalItems: clients.length };
    }
    if (!data || typeof data !== 'object') return { clients: [], totalItems: 0 };
    const root = data as Record<string, any>;
    const rawList =
        (Array.isArray(root.clients) && root.clients) ||
        (Array.isArray(root.items) && root.items) ||
        (Array.isArray(root.content) && root.content) ||
        [];
    const clients = rawList
        .map((item: unknown) => mapClientFilterOption(item as Record<string, unknown>))
        .filter((item: ClientFilterOption) => Number.isFinite(item.id) && item.id > 0 && item.clientName);
    const totalRaw = root.totalItems ?? root.total_elements ?? root.totalElements ?? root.total ?? clients.length;
    const totalItems = Number(totalRaw);
    return { clients, totalItems: Number.isFinite(totalItems) ? totalItems : clients.length };
}

const hasMoreBidClientOptions = computed(() => bidClientOptions.value.length < bidClientTotalItems.value);

async function loadBidClientOptions(reset = false, silent = false) {
    if (reset) {
        bidClientPageNumber.value = 0;
    } else if (bidClientFilterLoading.value || bidClientFilterLoadingMore.value || !hasMoreBidClientOptions.value) {
        return;
    }

    const nextPage = reset ? 0 : bidClientPageNumber.value + 1;
    if (reset) bidClientFilterLoading.value = true;
    else bidClientFilterLoadingMore.value = true;

    try {
        const params: Record<string, string | number> = { pageNumber: nextPage, pageSize: BID_CLIENT_PAGE_SIZE };
        const term = bidClientSearchTerm.value.trim();
        if (term) params.searchTerm = term;
        const { data } = await api.get<unknown>('/api/v1/clients', { params });
        const parsed = parseClientFilterListing(data);
        bidClientTotalItems.value = parsed.totalItems;
        if (reset) {
            bidClientOptions.value = parsed.clients;
        } else {
            const seen = new Set(bidClientOptions.value.map((item) => item.id));
            const appended = parsed.clients.filter((item) => !seen.has(item.id));
            bidClientOptions.value = [...bidClientOptions.value, ...appended];
        }
        bidClientPageNumber.value = nextPage;
    } catch (error) {
        console.error('Error loading bid client filters:', error);
        if (!silent) {
            toast.fire({ icon: 'error', title: 'Could not load clients list.' });
        }
    } finally {
        bidClientFilterLoading.value = false;
        bidClientFilterLoadingMore.value = false;
    }
}

async function openBidClientFilter() {
    if (selectedBidClient.value) return;
    bidClientFilterOpen.value = true;
    if (!bidClientOptions.value.length) {
        await loadBidClientOptions(true, true);
    }
}

function selectBidClient(client: ClientFilterOption) {
    selectedBidClient.value = client;
    bidClientSearchTerm.value = client.clientName;
    bidClientFilterOpen.value = false;
    syncBidClientIdInUrl(client.id);
    pageNumber.value = 0;
    void loadBids();
}

function clearSelectedBidClient() {
    selectedBidClient.value = null;
    bidClientSearchTerm.value = '';
    bidClientFilterOpen.value = false;
    syncBidClientIdInUrl(null);
    bidClientOptions.value = [];
    bidClientTotalItems.value = 0;
    bidClientPageNumber.value = 0;
    pageNumber.value = 0;
    void loadBids();
}

function handleBidClientFilterScroll(event: Event) {
    if (bidClientFilterLoading.value || bidClientFilterLoadingMore.value || !hasMoreBidClientOptions.value) return;
    const element = event.target as HTMLElement | null;
    if (!element) return;
    const threshold = 24;
    const distanceToBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
    if (distanceToBottom <= threshold) {
        void loadBidClientOptions(false, true);
    }
}

function parseClientIdQuery(value: unknown): number | null {
    const raw = Array.isArray(value) ? value[0] : value;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function syncBidClientIdInUrl(clientId: number | null) {
    const nextQuery: LocationQueryRaw = { ...route.query };
    if (clientId && Number.isFinite(clientId) && clientId > 0) {
        nextQuery.clientId = String(clientId);
    } else {
        delete nextQuery.clientId;
    }
    void router.replace({ path: route.path, query: nextQuery });
}

function selectStage(stage: BidStage) {
    stageDraft.value = stage;
    stagePickerOpen.value = false;
}

function toggleOutcomePicker() {
    outcomePickerOpen.value = !outcomePickerOpen.value;
    if (outcomePickerOpen.value) {
        nextTick(() => scrollPickerToSelected(outcomePickerMenuRef.value));
    }
}

function selectOutcome(value: BidOutcome) {
    outcomeDraft.value = value || 'OPEN';
    if (outcomeDraft.value !== 'LOST') {
        lossReasonDraft.value = '';
        lossReasonPickerOpen.value = false;
    }
    outcomePickerOpen.value = false;
}

function toggleLossReasonPicker() {
    if (outcomeDraft.value !== 'LOST') return;
    lossReasonPickerOpen.value = !lossReasonPickerOpen.value;
    if (lossReasonPickerOpen.value) {
        nextTick(() => scrollPickerToSelected(lossReasonPickerMenuRef.value));
    }
}

function selectLossReason(value: string) {
    lossReasonDraft.value = value;
    lossReasonPickerOpen.value = false;
}

function toggleOwnerPicker() {
    ownerPickerOpen.value = !ownerPickerOpen.value;
    if (ownerPickerOpen.value) ownerSearch.value = '';
    if (ownerPickerOpen.value) {
        nextTick(() => scrollPickerToSelected(ownerPickerMenuRef.value));
    }
}

function toggleDocusignEmailPicker() {
    docusignEmailPickerOpen.value = !docusignEmailPickerOpen.value;
    if (docusignEmailPickerOpen.value) {
        nextTick(() => scrollPickerToSelected(docusignEmailPickerMenuRef.value));
    }
}

function selectDocusignRecipient(key: string) {
    selectedDocusignRecipientKey.value = key;
    docusignEmailPickerOpen.value = false;
}

function selectOwner(ownerId: number) {
    ownerDraft.value = ownerId;
    ownerPickerOpen.value = false;
    ownerSearch.value = '';
}

function handleOwnerPickerOutsideClick(event: MouseEvent) {
    const target = event.target as Node | null;
    if (filterStagePickerOpen.value && !(target && filterStagePickerRef.value?.contains(target))) {
        filterStagePickerOpen.value = false;
    }
    if (filterOutcomePickerOpen.value && !(target && filterOutcomePickerRef.value?.contains(target))) {
        filterOutcomePickerOpen.value = false;
    }
    if (filterSlaPickerOpen.value && !(target && filterSlaPickerRef.value?.contains(target))) {
        filterSlaPickerOpen.value = false;
    }
    if (filterPriorityPickerOpen.value && !(target && filterPriorityPickerRef.value?.contains(target))) {
        filterPriorityPickerOpen.value = false;
    }
    if (bidClientFilterOpen.value && !(target && bidClientFilterRootRef.value?.contains(target))) {
        bidClientFilterOpen.value = false;
    }
    if (stagePickerOpen.value && !(target && stagePickerRef.value?.contains(target))) {
        stagePickerOpen.value = false;
    }
    if (outcomePickerOpen.value && !(target && outcomePickerRef.value?.contains(target))) {
        outcomePickerOpen.value = false;
    }
    if (lossReasonPickerOpen.value && !(target && lossReasonPickerRef.value?.contains(target))) {
        lossReasonPickerOpen.value = false;
    }
    if (ownerPickerOpen.value && !(target && ownerPickerRef.value?.contains(target))) {
        ownerPickerOpen.value = false;
        ownerSearch.value = '';
    }
    if (docusignEmailPickerOpen.value && !(target && docusignEmailPickerRef.value?.contains(target))) {
        docusignEmailPickerOpen.value = false;
    }
    if (templateProjectPickerOpen.value && !(target && templateProjectPickerRef.value?.contains(target))) {
        templateProjectPickerOpen.value = false;
    }
}

const displayPart = (value: string | null | undefined) => String(value ?? '').trim();

function humanizeLeadSource(value: string | null | undefined): string {
    const raw = String(value ?? '').trim();
    if (!raw) return '';
    const normalized = raw.toUpperCase();
    if (normalized.includes('EMAIL')) return 'Email';
    if (normalized.includes('WEB')) return 'Website';
    return raw
        .toLowerCase()
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function joinNonEmpty(parts: Array<string | null | undefined>, separator = ' · '): string {
    return parts.map((part) => String(part ?? '').trim()).filter(Boolean).join(separator);
}

function bidLeadDisplay(bid: Bid): string {
    const leadCore = joinNonEmpty([displayPart(bid.leadName), displayPart(bid.leadEmail), displayPart(bid.leadPhone)]);
    const source = humanizeLeadSource(bid.leadSource);
    return joinNonEmpty([leadCore, source]);
}

function hasClientName(bid: Bid): boolean {
    return !!bid.clientName?.trim();
}

function bidClientDisplay(bid: Bid): string {
    return displayPart(bid.clientName);
}

function formatDocusignRecipientLabel(recipient: DocusignRecipientOption | null | undefined): string {
    if (!recipient) return 'Select recipient';
    if (recipient.name) return `${recipient.name} · ${recipient.email}`;
    return recipient.email;
}

function bidSecondaryContactsSummary(bid: Bid): string {
    return (bid.secondaryContacts || [])
        .map((contact) => secondaryContactDisplay(contact))
        .filter(Boolean)
        .join(' · ');
}

function extractPrimaryEmail(value?: string | null): string {
    const source = String(value || '').trim();
    if (!source) return '';

    const strictMatcher = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
    const strictMatch = source.match(strictMatcher);
    if (strictMatch?.[0]) return strictMatch[0].trim().toLowerCase();

    const relaxedMatcher = /[A-Z0-9._%+-]+@[A-Z0-9._-]+/gi;
    const relaxedMatch = source.match(relaxedMatcher);
    if (relaxedMatch?.[0]) return relaxedMatch[0].trim().toLowerCase();

    return '';
}

function normalizeRecipientEmail(value?: string | null): string {
    const extracted = extractPrimaryEmail(value);
    if (extracted) return extracted;

    const trimmed = String(value || '').trim().toLowerCase();
    return trimmed.includes('@') ? trimmed : '';
}

function secondaryContactName(contact: BidSecondaryContact): string {
    return [contact.firstName, contact.lastName].map((part) => part?.trim()).filter(Boolean).join(' ').trim();
}

function secondaryContactDisplay(contact: BidSecondaryContact): string {
    return joinNonEmpty([displayPart(secondaryContactName(contact)), displayPart(contact.email), displayPart(contact.phone)]);
}

function mapSecondaryContact(raw: Record<string, unknown>): BidSecondaryContact {
    const r = raw as Record<string, any>;
    const client = r.client && typeof r.client === 'object' ? (r.client as Record<string, any>) : null;
    return {
        id: Number(r.id),
        clientId: r.clientId ?? r.client_id ?? null,
        client: client
            ? {
                  id: Number(client.id),
                  clientName: client.clientName ?? client.client_name ?? null,
                  website: client.website ?? null,
                  address: client.address ?? null,
                  createdAt: client.createdAt ?? client.created_at ?? null,
                  updatedAt: client.updatedAt ?? client.updated_at ?? null,
              }
            : null,
        firstName: r.firstName ?? r.first_name ?? null,
        lastName: r.lastName ?? r.last_name ?? null,
        email: r.email ?? null,
        phone: r.phone ?? null,
        duplicateId: r.duplicateId ?? r.duplicate_id ?? null,
        jobTitle: r.jobTitle ?? r.job_title ?? null,
        leadId: r.leadId ?? r.lead_id ?? null,
        notes: r.notes ?? null,
        createdAt: r.createdAt ?? r.created_at ?? null,
        updatedAt: r.updatedAt ?? r.updated_at ?? null,
    };
}

function bidContactDisplay(bid: Bid): string {
    return joinNonEmpty([displayPart(bid.contactName), displayPart(bid.contactEmail), displayPart(bid.contactPhone)]);
}

function bidPrimaryName(bid: Bid): string {
    return bid.clientName?.trim() || bid.leadName?.trim() || bid.contactName?.trim() || (bid.leadId ? `Lead #${bid.leadId}` : `Bid #${bid.id}`);
}

function bidQueueTitle(bid: Bid): string {
    return bidPrimaryName(bid);
}

function bidQueueSubtitle(bid: Bid): string {
    const contact = bid.contactName?.trim() || bid.leadName?.trim();
    const owner = ownerDisplay(bid.ownerId);
    return [contact ? `Contact: ${contact}` : '', owner].filter(Boolean).join(' · ');
}

function bidQueueLeadLine(bid: Bid): string {
    return bid.leadEmail?.trim() || bid.leadName?.trim() || (bid.leadId ? `Lead #${bid.leadId}` : 'Lead: N/A');
}

function bidQueueContactLine(bid: Bid): string {
    return bid.contactName?.trim() || bid.leadName?.trim() || 'Contact: N/A';
}

function bidQueueContactEmail(bid: Bid): string {
    return bid.contactEmail?.trim() || bid.leadEmail?.trim() || '—';
}

function bidQueueContactPhone(bid: Bid): string {
    return bid.contactPhone?.trim() || bid.leadPhone?.trim() || '—';
}

function leadDisplay(leadId: number | null): string {
    if (!leadId) return '—';
    const lead = sampleLeadDirectory[leadId];
    if (!lead) return `Lead #${leadId}`;
    return `${lead.name} · ${lead.email} · ${lead.phone} (${lead.source})`;
}

function clientDisplay(clientId: number | null): string {
    if (!clientId) return 'Client: —';
    const client = sampleClientDirectory[clientId];
    return client ? client.companyName : `Client #${clientId}`;
}

function contactDisplay(contactId: number | null): string {
    if (!contactId) return '—';
    const contact = sampleContactDirectory[contactId];
    if (!contact) return `Contact #${contactId}`;
    return `${contact.fullName} · ${contact.email} · ${contact.phone}`;
}

function contactCompactDisplay(contactId: number | null): string {
    if (!contactId) return 'Contact: —';
    const contact = sampleContactDirectory[contactId];
    return contact ? `${contact.fullName} (${contact.phone})` : `Contact #${contactId}`;
}

function ownerDisplay(ownerId: number): string {
    if (activeBid.value?.ownerId === ownerId && activeBid.value.ownerName?.trim()) return activeBid.value.ownerName;
    if (!ownerId) return 'Unassigned';
    const liveOwner = ownerOptions.value.find((owner) => owner.id === ownerId);
    if (liveOwner) return liveOwner.fullName;
    const owner = sampleOwnerDirectory[ownerId];
    return owner ? `${owner.fullName} (${owner.role})` : `Owner #${ownerId}`;
}

function ownerShort(ownerId: number): string {
    if (!ownerId) return 'Unassigned';
    const liveOwner = ownerOptions.value.find((owner) => owner.id === ownerId);
    if (liveOwner) return liveOwner.fullName;
    return sampleOwnerDirectory[ownerId]?.fullName || `#${ownerId}`;
}

function ownerInitials(ownerId: number): string {
    if (!ownerId) return 'NA';
    const name = ownerOptions.value.find((owner) => owner.id === ownerId)?.fullName || sampleOwnerDirectory[ownerId]?.fullName || 'Owner';
    return name
        .split(' ')
        .filter(Boolean)
        .map((part) => part[0]?.toUpperCase() || '')
        .join('')
        .slice(0, 2);
}

function clientName(clientId: number | null): string {
    if (!clientId) return 'Unknown client';
    return sampleClientDirectory[clientId]?.companyName || `Client #${clientId}`;
}

function contactName(contactId: number | null): string {
    if (!contactId) return 'Unknown contact';
    return sampleContactDirectory[contactId]?.fullName || `Contact #${contactId}`;
}

function contactPhone(contactId: number | null): string {
    if (!contactId) return '—';
    return sampleContactDirectory[contactId]?.phone || '—';
}

function leadEmail(leadId: number | null): string {
    if (!leadId) return '—';
    return sampleLeadDirectory[leadId]?.email || `Lead #${leadId}`;
}

function stageProgress(stage: BidStage): number {
    const index = BID_STAGES.findIndex((item) => item.value === normalizeStage(stage));
    if (index < 0) return 0;
    return Math.round(((index + 1) / BID_STAGES.length) * 100);
}

function stageIndex(stage: BidStage): number {
    return BID_STAGES.findIndex((item) => item.value === normalizeStage(stage));
}

function isStageReached(current: BidStage, check: BidStage): boolean {
    const currentIdx = stageIndex(current);
    const checkIdx = stageIndex(check);
    return currentIdx >= 0 && checkIdx >= 0 && currentIdx >= checkIdx;
}

function isCurrentStage(current: BidStage, check: BidStage): boolean {
    return normalizeStage(current) === normalizeStage(check);
}

function stageShortLabel(stage: BidStage): string {
    const normalized = normalizeStage(stage);
    if (normalized === 'New Inquiry') return 'Inquiry';
    if (normalized === 'Reach Out') return 'Reach';
    if (normalized === 'Intro Call Scheduled') return 'Intro';
    if (normalized === 'Prelim Prep') return 'Prep';
    if (normalized === 'Prelim Sent') return 'Sent';
    if (normalized === 'Consult Scheduling') return 'Sched';
    if (normalized === 'Consult') return 'Consult';
    if (normalized === 'Proposal Prep') return 'P-Prep';
    if (normalized === 'Proposal') return 'Proposal';
    if (normalized === 'DocuSign & Contract') return 'DocuSign';
    if (normalized === 'Onboarding') return 'Onboard';
    if (normalized === 'Measuring') return 'Measure';
    if (normalized === 'Design Prep') return 'D-Prep';
    if (normalized === 'Inspo') return 'Inspo';
    if (normalized === 'Kick Off') return 'Kickoff';
    if (normalized === 'Active') return 'Active';
    return normalized;
}

function formatRelative(input: string | null): string {
    const date = parseDate(input);
    if (!date) return '—';
    const diffMs = Date.now() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) return 'just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
}

async function updateOwner() {
    if (!activeBid.value) return;
    const bidId = selectedBidId();
    if (!bidId) return;
    if (ownerDraft.value === activeBid.value.ownerId) return;
    if (!ownerDraft.value) {
        toast.fire({ icon: 'warning', title: 'Select a bid owner before saving.' });
        return;
    }
    updatingOwner.value = true;
    try {
        const updated = await updateBidDetails({ ownerId: ownerDraft.value });
        if (!updated) return;
        toast.fire({ icon: 'success', title: 'Owner updated.' });
    } catch (error) {
        console.error('Error updating owner:', error);
        toast.fire({ icon: 'error', title: 'Could not update owner.' });
    } finally {
        updatingOwner.value = false;
    }
}

function stageBadgeClass(stage: BidStage): string {
    const normalized = normalizeStage(stage);
    if (normalized === 'New Inquiry' || normalized === 'Reach Out') return 'badge-outline-info';
    if (normalized === 'Proposal' || normalized === 'DocuSign & Contract') return 'badge-outline-warning';
    return 'badge-outline-primary';
}

function outcomeBadgeClass(outcome: BidOutcome): string {
    if (outcome === 'WON') return 'badge-outline-success';
    if (outcome === 'LOST') return 'badge-outline-danger';
    return 'badge-outline-info';
}

function priorityBadgeClass(priority: PriorityLevel): string {
    const normalized = normalizePriority(priority);
    if (normalized === 'HIGH') return 'badge-outline-danger';
    if (normalized === 'LOW') return 'badge-outline-warning';
    return 'badge-outline-primary';
}

function queueOutcomeToneClass(outcome: BidOutcome): string {
    if (outcome === 'WON') return 'crm-bid-row-won';
    if (outcome === 'LOST') return 'crm-bid-row-lost';
    return 'crm-bid-row-open';
}

function parseDate(value: string | null): Date | null {
    if (!value) return null;
    const date = parseBackendUtcInstant(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function isSlaBreachedByThreshold(item: Bid): boolean {
    if (item.outcome) return false;
    const pivot = parseDate(item.updatedAt) || parseDate(item.createdAt);
    if (!pivot) return false;
    const elapsedMs = Date.now() - pivot.getTime();
    const elapsedDays = elapsedMs / (1000 * 60 * 60 * 24);
    return elapsedDays > Math.max(1, Number(slaThresholdDays.value) || SLA_STAGE_DAYS);
}

function getSlaStatus(item: Bid): 'BREACHED' | 'OK' {
    const serverStatus = item.slaStatus?.toUpperCase() || '';
    if (serverStatus.includes('BREACH')) return 'BREACHED';
    if (serverStatus.includes('TRACK') || serverStatus === 'OK') return 'OK';
    return isSlaBreachedByThreshold(item) ? 'BREACHED' : 'OK';
}

function isSlaBreached(item: Bid): boolean {
    return getSlaStatus(item) === 'BREACHED';
}

function slaStatusLabel(item: Bid): string {
    if (item.slaStatus?.trim()) return item.slaStatus;
    return isSlaBreached(item) ? 'SLA breached' : 'SLA on track';
}

function slaBadgeClass(item: Bid): string {
    const serverStatus = item.slaStatus?.toUpperCase() || '';
    if (serverStatus.includes('BREACH')) return 'badge-outline-danger';
    if (serverStatus.includes('TRACK') || serverStatus === 'OK') return 'badge-outline-success';
    return isSlaBreached(item) ? 'badge-outline-danger' : 'badge-outline-success';
}

function formatDateTime(input: string | null): string {
    if (!input) return '—';
    const date = parseDate(input);
    return date ? date.toLocaleString() : input;
}

function mapBid(raw: Record<string, unknown>, fallbackId?: number, existing?: Bid): Bid {
    const r = raw as Record<string, any>;
    const id = Number(r.id ?? r.bidId ?? r.bid_id ?? fallbackId ?? existing?.id);
    const ownerRaw = r.ownerId ?? r.owner_id;
    const ownerId = ownerRaw === null || ownerRaw === undefined ? existing?.ownerId ?? 0 : Number(ownerRaw);
    const stageRaw = r.currentStage ?? r.current_stage ?? r.stage ?? r.status;
    const outcomeRaw = r.outcome;
    return {
        id: Number.isFinite(id) ? id : 0,
        clientId: r.clientId ?? r.client_id ?? existing?.clientId ?? null,
        clientName: r.clientName ?? r.client_name ?? existing?.clientName ?? null,
        contactId: r.contactId ?? r.contact_id ?? existing?.contactId ?? null,
        contactName: r.contactName ?? r.contact_name ?? existing?.contactName ?? null,
        contactEmail: r.contactEmail ?? r.contact_email ?? existing?.contactEmail ?? null,
        contactPhone: r.contactPhone ?? r.contact_phone ?? existing?.contactPhone ?? null,
        leadId: r.leadId ?? r.lead_id ?? existing?.leadId ?? null,
        leadName: r.leadName ?? r.lead_name ?? existing?.leadName ?? null,
        leadEmail: r.leadEmail ?? r.lead_email ?? existing?.leadEmail ?? null,
        leadPhone: r.leadPhone ?? r.lead_phone ?? existing?.leadPhone ?? null,
        leadSource: r.leadSource ?? r.lead_source ?? existing?.leadSource ?? null,
        ownerId: Number.isFinite(ownerId) ? ownerId : 0,
        ownerName: r.ownerName ?? r.owner_name ?? existing?.ownerName ?? null,
        projectId: r.projectId ?? r.project_id ?? existing?.projectId ?? null,
        currentStage: stageRaw === null || stageRaw === undefined ? existing?.currentStage ?? 'New Inquiry' : normalizeStage(stageRaw),
        outcome: outcomeRaw === null || outcomeRaw === undefined ? existing?.outcome ?? 'OPEN' : normalizeOutcome(outcomeRaw),
        priorityLevel: normalizePriority(r.priorityLevel ?? r.priority_level ?? existing?.priorityLevel ?? 'NORMAL'),
        slaStatus: r.slaStatus ?? r.sla_status ?? existing?.slaStatus ?? null,
        lossReason: r.lossReason ?? r.loss_reason ?? existing?.lossReason ?? null,
        bidHours: r.bidHours ?? r.bid_hours ?? existing?.bidHours ?? null,
        inquiryReceivedAt: r.inquiryReceivedAt ?? r.inquiry_received_at ?? existing?.inquiryReceivedAt ?? null,
        bidSentAt: r.bidSentAt ?? r.bid_sent_at ?? existing?.bidSentAt ?? null,
        bidSignedAt: r.bidSignedAt ?? r.bid_signed_at ?? existing?.bidSignedAt ?? null,
        createdAt: String(r.createdAt ?? r.created_at ?? existing?.createdAt ?? new Date().toISOString()),
        updatedAt: r.updatedAt ?? r.updated_at ?? existing?.updatedAt ?? null,
        receivedPinterestImages: Boolean(
            r.receivedPinterestImages ?? r.received_pinterest_images ?? existing?.receivedPinterestImages ?? false,
        ),
        secondaryContacts: Array.isArray(r.secondaryContacts)
            ? r.secondaryContacts.map((item: Record<string, unknown>) => mapSecondaryContact(item))
            : existing?.secondaryContacts ?? [],
    };
}

function mapActivity(raw: Record<string, unknown>): BidActivity {
    const r = raw as Record<string, any>;
    return {
        id: Number(r.id),
        bidId: Number(r.bidId ?? r.bid_id),
        userId: Number(r.userId ?? r.user_id),
        userName: r.userName ?? r.user_name ?? null,
        activityType: String(r.activityType ?? r.activity_type ?? 'NOTE'),
        description: r.description ?? null,
        reminderDate: r.reminderDate ?? r.reminder_date ?? null,
        isCompleted: Boolean(r.isCompleted ?? r.is_completed ?? false),
        createdAt: String(r.createdAt ?? r.created_at ?? new Date().toISOString()),
    };
}

function mapAttachment(raw: Record<string, unknown>): BidAttachment {
    const r = raw as Record<string, any>;
    return {
        id: Number(r.id),
        bidId: Number(r.bidId ?? r.bid_id),
        fileUrl: String(r.fileUrl ?? r.file_url ?? ''),
        fileName: String(r.displayName ?? r.display_name ?? r.fileName ?? r.file_name ?? 'Attachment'),
        createdAt: String(r.createdAt ?? r.created_at ?? new Date().toISOString()),
    };
}

function parseActivityListing(data: unknown): BidActivityListingResponse {
    if (Array.isArray(data)) {
        return { totalItems: data.length, activities: data.map((row) => mapActivity(row as Record<string, unknown>)) };
    }
    if (!data || typeof data !== 'object') return { totalItems: 0, activities: [] };

    const r = data as Record<string, any>;
    const list =
        (Array.isArray(r.activities) && r.activities) ||
        (Array.isArray(r.items) && r.items) ||
        (Array.isArray(r.content) && r.content) ||
        [];
    const total =
        typeof r.totalItems === 'number'
            ? r.totalItems
            : typeof r.totalElements === 'number'
              ? r.totalElements
              : typeof r.total === 'number'
                ? r.total
                : list.length;

    return { totalItems: total, activities: list.map((row: unknown) => mapActivity(row as Record<string, unknown>)) };
}

function parseAttachmentListing(data: unknown): BidAttachmentListingResponse {
    if (Array.isArray(data)) {
        return { totalItems: data.length, attachments: data.map((row) => mapAttachment(row as Record<string, unknown>)) };
    }
    if (!data || typeof data !== 'object') return { totalItems: 0, attachments: [] };

    const r = data as Record<string, any>;
    const list =
        (Array.isArray(r.attachments) && r.attachments) ||
        (Array.isArray(r.items) && r.items) ||
        (Array.isArray(r.content) && r.content) ||
        [];
    const total =
        typeof r.totalItems === 'number'
            ? r.totalItems
            : typeof r.totalElements === 'number'
              ? r.totalElements
              : typeof r.total === 'number'
                ? r.total
                : list.length;

    return { totalItems: total, attachments: list.map((row: unknown) => mapAttachment(row as Record<string, unknown>)) };
}

function mapEmailMessageAttachment(raw: Record<string, unknown>): EmailMessageAttachment | null {
    const r = raw as Record<string, any>;
    const id = Number(r.id ?? 0);
    const fileName = String(r.fileName ?? r.file_name ?? '').trim();
    const fileUrl = String(r.fileUrl ?? r.file_url ?? '').trim();
    if (!fileName || !fileUrl) return null;
    return {
        id: Number.isFinite(id) ? id : 0,
        fileName,
        fileUrl,
    };
}

function mapEmailMessage(raw: Record<string, unknown>, fallbackThreadId?: number | null): EmailMessageResponse {
    const r = raw as Record<string, any>;
    const id = Number(r.id ?? r.messageId ?? r.message_id ?? 0);
    const threadIdRaw = r.threadId ?? r.thread_id ?? fallbackThreadId;
    const threadId = Number(threadIdRaw);
    const messageIdRaw = r.messageId ?? r.message_id ?? null;
    const senderName = r.senderName ?? r.sender_name ?? null;
    const senderEmail = r.senderEmail ?? r.sender_email ?? null;
    const body = String(r.body ?? r.messageBody ?? r.message_body ?? '');
    const sentAt = String(r.sentAt ?? r.sent_at ?? r.createdAt ?? r.created_at ?? new Date().toISOString());
    const isIncoming = Boolean(r.isIncoming ?? r.incoming ?? false);
    const attachmentsRaw = Array.isArray(r.attachments) ? r.attachments : [];
    const attachments = attachmentsRaw
        .map((row: unknown) => mapEmailMessageAttachment(row as Record<string, unknown>))
        .filter((item): item is EmailMessageAttachment => item !== null);

    return {
        id: Number.isFinite(id) ? id : 0,
        threadId: Number.isFinite(threadId) ? threadId : null,
        messageId: messageIdRaw ? String(messageIdRaw) : null,
        senderName: senderName ? String(senderName) : null,
        senderEmail: senderEmail ? String(senderEmail) : null,
        body,
        sentAt,
        isIncoming,
        ...(attachments.length ? { attachments } : {}),
    };
}

function mapEmailThread(raw: Record<string, unknown>): EmailThreadResponse {
    const r = raw as Record<string, any>;
    const id = Number(r.id ?? r.threadId ?? r.thread_id ?? 0);
    const contactIdRaw = r.contactId ?? r.contact_id ?? null;
    const contactId = Number(contactIdRaw);
    const leadIdRaw = r.leadId ?? r.lead_id ?? null;
    const leadId = Number(leadIdRaw);
    const messagesRaw = Array.isArray(r.messages) ? r.messages : [];
    const subject = r.subject ?? r.threadSubject ?? r.thread_subject ?? null;

    return {
        id: Number.isFinite(id) ? id : 0,
        subject: subject ? String(subject) : null,
        contactId: Number.isFinite(contactId) ? contactId : null,
        leadId: Number.isFinite(leadId) ? leadId : null,
        messages: messagesRaw
            .map((row) => mapEmailMessage(row as Record<string, unknown>, Number.isFinite(id) ? id : null))
            .sort((a, b) => {
                const timeA = parseDate(a.sentAt)?.getTime() || 0;
                const timeB = parseDate(b.sentAt)?.getTime() || 0;
                return timeA - timeB;
            }),
    };
}

function hasSameEmailMessage(existing: EmailMessageResponse, incoming: EmailMessageResponse): boolean {
    const existingMessageId = existing.messageId?.trim();
    const incomingMessageId = incoming.messageId?.trim();
    if (existingMessageId && incomingMessageId) return existingMessageId === incomingMessageId;
    return existing.id > 0 && incoming.id > 0 && existing.id === incoming.id && existing.threadId === incoming.threadId;
}

function normalizeRealtimePayload(payload: unknown): unknown {
    if (typeof payload !== 'string') return payload;
    const trimmed = payload.trim();
    if (!trimmed) return payload;
    try {
        return JSON.parse(trimmed);
    } catch {
        return payload;
    }
}

function lastThreadActivity(thread: EmailThreadResponse): string {
    let latestSentAt = '';
    let latestTime = 0;
    for (const message of thread.messages) {
        const messageTime = parseDate(message.sentAt)?.getTime() || 0;
        if (messageTime >= latestTime) {
            latestTime = messageTime;
            latestSentAt = message.sentAt;
        }
    }
    return latestSentAt;
}

function sortEmailThreadsByActivity(threads: EmailThreadResponse[]): EmailThreadResponse[] {
    return [...threads].sort((a, b) => {
        const timeA = parseDate(lastThreadActivity(a))?.getTime() || 0;
        const timeB = parseDate(lastThreadActivity(b))?.getTime() || 0;
        return timeB - timeA;
    });
}

function commitEmailThreadsState(threads: EmailThreadResponse[]) {
    emailThreads.value = sortEmailThreadsByActivity(threads);
}

function mergeRealtimeThread(thread: EmailThreadResponse) {
    const existingThreadIndex = emailThreads.value.findIndex((item) => item.id === thread.id);
    const nextThreads =
        existingThreadIndex < 0
            ? [thread, ...emailThreads.value]
            : [thread, ...emailThreads.value.filter((_, index) => index !== existingThreadIndex)];

    commitEmailThreadsState(nextThreads);
}

function upsertRealtimeEmailMessage(payload: unknown) {
    const normalizedPayload = normalizeRealtimePayload(payload);
    if (!normalizedPayload || typeof normalizedPayload !== 'object') return;
    const root = normalizedPayload as Record<string, unknown>;

    // Bid email threads only — must NOT trigger GET /api/v1/leads (pipeline uses /topic/leads).
    // Backend contract: /topic/leads/{leadId}/emails pushes full EmailThreadResponse.
    if (Array.isArray(root.messages)) {
        mergeRealtimeThread(mapEmailThread(root));
        return;
    }
    if (Array.isArray(root.threads) || Array.isArray(root.items) || Array.isArray(root.content)) {
        const incomingThreads = parseEmailThreads(root);
        for (const thread of incomingThreads) mergeRealtimeThread(thread);
        return;
    }

    const source =
        root.message && typeof root.message === 'object'
            ? (root.message as Record<string, unknown>)
            : root.data && typeof root.data === 'object'
              ? (root.data as Record<string, unknown>)
              : root;

    if (Array.isArray(source.messages)) {
        mergeRealtimeThread(mapEmailThread(source));
        return;
    }

    const fallbackThreadIdRaw = source.threadId ?? source.thread_id ?? activeEmailThreadId.value;
    const fallbackThreadId = Number(fallbackThreadIdRaw);
    const normalizedFallbackThreadId = Number.isFinite(fallbackThreadId) && fallbackThreadId > 0 ? fallbackThreadId : null;
    const incomingMessage = mapEmailMessage(source, normalizedFallbackThreadId);

    const targetThreadId = incomingMessage.threadId;
    const subjectRaw = source.subject ?? source.threadSubject ?? source.thread_subject ?? null;
    const subject = typeof subjectRaw === 'string' && subjectRaw.trim() ? subjectRaw.trim() : null;

    if (targetThreadId) {
        const existingThreadIndex = emailThreads.value.findIndex((thread) => thread.id === targetThreadId);
        if (existingThreadIndex >= 0) {
            const existingThread = emailThreads.value[existingThreadIndex];
            const exists = existingThread.messages.some((message) => hasSameEmailMessage(message, incomingMessage));
            if (exists) return;
            const updatedThread: EmailThreadResponse = {
                ...existingThread,
                subject: existingThread.subject || subject,
                messages: [...existingThread.messages, incomingMessage].sort((a, b) => (parseDate(a.sentAt)?.getTime() || 0) - (parseDate(b.sentAt)?.getTime() || 0)),
            };
            commitEmailThreadsState([
                updatedThread,
                ...emailThreads.value.filter((thread) => thread.id !== targetThreadId),
            ]);
            return;
        }

        const newThread: EmailThreadResponse = {
            id: targetThreadId,
            subject,
            contactId: Number(activeBid.value?.contactId) || null,
            leadId: Number(activeBid.value?.leadId) || null,
            messages: [incomingMessage],
        };
        commitEmailThreadsState([newThread, ...emailThreads.value]);
        return;
    }

    if (!emailThreads.value.length) {
        commitEmailThreadsState([
            {
                id: Date.now(),
                subject,
                contactId: Number(activeBid.value?.contactId) || null,
                leadId: Number(activeBid.value?.leadId) || null,
                messages: [incomingMessage],
            },
        ]);
        return;
    }

    const latestThread = emailThreads.value[0];
    const exists = latestThread.messages.some((message) => hasSameEmailMessage(message, incomingMessage));
    if (exists) return;
    const updatedLatest: EmailThreadResponse = {
        ...latestThread,
        messages: [...latestThread.messages, incomingMessage].sort((a, b) => (parseDate(a.sentAt)?.getTime() || 0) - (parseDate(b.sentAt)?.getTime() || 0)),
    };
    commitEmailThreadsState([updatedLatest, ...emailThreads.value.filter((thread) => thread.id !== latestThread.id)]);
}

function unsubscribeLeadEmailTopic() {
    leadEmailSubscription?.unsubscribe();
    leadEmailSubscription = null;
    subscribedLeadTopicId = null;
}

async function subscribeLeadEmailTopic(leadId: number) {
    if (!Number.isFinite(leadId) || leadId <= 0) {
        unsubscribeLeadEmailTopic();
        return;
    }
    if (subscribedLeadTopicId === leadId && leadEmailSubscription) return;
    try {
        if (!websocketService.isConnected()) {
            await websocketService.connect();
        }
        unsubscribeLeadEmailTopic();
        leadEmailSubscription = websocketService.subscribe(`/topic/leads/${leadId}/emails`, (message: unknown) => {
            upsertRealtimeEmailMessage(message);
        });
        subscribedLeadTopicId = leadId;
    } catch (error) {
        console.error('Failed to subscribe realtime lead emails:', error);
    }
}

function parseEmailThreads(data: unknown): EmailThreadResponse[] {
    if (Array.isArray(data)) {
        return data.map((row) => mapEmailThread(row as Record<string, unknown>));
    }
    if (!data || typeof data !== 'object') return [];
    const r = data as Record<string, any>;
    const list = (Array.isArray(r.threads) && r.threads) || (Array.isArray(r.items) && r.items) || (Array.isArray(r.content) && r.content) || [];
    return list.map((row: unknown) => mapEmailThread(row as Record<string, unknown>));
}

function sortedThreadMessages(thread: EmailThreadResponse): EmailMessageResponse[] {
    return [...thread.messages].sort((a, b) => {
        const timeA = parseDate(a.sentAt)?.getTime() || 0;
        const timeB = parseDate(b.sentAt)?.getTime() || 0;
        return timeA - timeB;
    });
}

type EmailConversation = {
    key: string;
    subject: string;
    messages: EmailMessageResponse[];
    lastActivity: string;
    replyThreadId: number | null;
};

function canonicalThreadSubject(subject: string | null | undefined): string {
    const raw = String(subject ?? '').trim();
    if (!raw) return 'no-subject';
    return raw.replace(/^(re|fw|fwd)\s*:\s*/i, '').trim().toLowerCase() || 'no-subject';
}

function readableThreadSubject(subject: string | null | undefined): string {
    const raw = String(subject ?? '').trim();
    if (!raw) return 'No subject';
    return raw;
}

const orderedEmailThreads = computed(() => {
    return [...emailThreads.value].sort((a, b) => {
        const timeA = parseDate(lastThreadActivity(a))?.getTime() || 0;
        const timeB = parseDate(lastThreadActivity(b))?.getTime() || 0;
        return timeB - timeA;
    });
});

const expandedConversationKeys = ref<string[]>([]);

const groupedEmailConversations = computed<EmailConversation[]>(() => {
    const groups = new Map<string, EmailConversation>();

    for (const thread of orderedEmailThreads.value) {
        const key = canonicalThreadSubject(thread.subject);
        const threadMessages = sortedThreadMessages(thread);
        const threadLastActivity = lastThreadActivity(thread);
        const existing = groups.get(key);

        if (!existing) {
            groups.set(key, {
                key,
                subject: readableThreadSubject(thread.subject),
                messages: [...threadMessages],
                lastActivity: threadLastActivity,
                replyThreadId: thread.id,
            });
            continue;
        }

        existing.messages.push(...threadMessages);
        const existingTime = parseDate(existing.lastActivity)?.getTime() || 0;
        const threadTime = parseDate(threadLastActivity)?.getTime() || 0;
        if (threadTime >= existingTime) {
            existing.lastActivity = threadLastActivity;
            existing.replyThreadId = thread.id;
            const updatedSubject = readableThreadSubject(thread.subject);
            if (updatedSubject && updatedSubject !== 'No subject') existing.subject = updatedSubject;
        }
    }

    return [...groups.values()]
        .map((conversation) => ({
            ...conversation,
            messages: [...conversation.messages].sort((a, b) => (parseDate(a.sentAt)?.getTime() || 0) - (parseDate(b.sentAt)?.getTime() || 0)),
        }))
        .sort((a, b) => (parseDate(b.lastActivity)?.getTime() || 0) - (parseDate(a.lastActivity)?.getTime() || 0));
});

watch(
    groupedEmailConversations,
    (conversations) => {
        const validKeys = new Set(conversations.map((conversation) => conversation.key));
        expandedConversationKeys.value = expandedConversationKeys.value.filter((key) => validKeys.has(key));
    },
    { immediate: true },
);

function isAutomatedFormSubmissionConversation(conversation: EmailConversation): boolean {
    const subject = conversation.subject.trim().toLowerCase();
    if (subject.includes('form submission')) return true;

    return conversation.messages.some((message) =>
        String(message.body ?? '').includes('Sent via form submission'),
    );
}

function canReplyToEmailConversation(conversation: EmailConversation): boolean {
    return !isAutomatedFormSubmissionConversation(conversation);
}

function startReplyToConversation(conversation: EmailConversation) {
    if (conversation.replyThreadId) {
        const thread = emailThreads.value.find((item) => item.id === conversation.replyThreadId);
        if (thread) {
            startReplyToThread(thread);
            return;
        }
    }
    activeEmailThreadId.value = null;
    emailComposerOpen.value = true;
    const current = emailSubject.value.trim();
    if (!current) {
        const baseSubject = conversation.subject.trim();
        emailSubject.value = baseSubject ? (baseSubject.toLowerCase().startsWith('re:') ? baseSubject : `Re: ${baseSubject}`) : '';
    }
    void scrollToEmailComposer();
}

function parseEmailBodySections(body: string | null | undefined): { main: string; quoted: string | null } {
    const raw = String(body ?? '').replace(/\r\n/g, '\n').trim();
    if (!raw) return { main: '', quoted: null };

    const lines = raw.split('\n');
    const quotedStart = lines.findIndex((line) => {
        const trimmed = line.trim();
        return /^On .+wrote:$/i.test(trimmed) || /^From:\s/i.test(trimmed) || /^Sent:\s/i.test(trimmed) || /^>\s?/.test(trimmed);
    });

    if (quotedStart < 0) return { main: raw, quoted: null };

    const main = lines.slice(0, quotedStart).join('\n').trim();
    const quoted = lines.slice(quotedStart).join('\n').trim();
    if (!main) return { main: quoted, quoted: null };
    return { main, quoted: quoted || null };
}

function messageMainBody(message: EmailMessageResponse): string {
    return parseEmailBodySections(message.body).main || '—';
}

function messageQuotedBody(message: EmailMessageResponse): string | null {
    return parseEmailBodySections(message.body).quoted;
}

function messageSenderLabel(message: EmailMessageResponse): string {
    const senderName = String(message.senderName ?? '').trim();
    if (senderName) return senderName;
    return message.isIncoming ? 'Client' : 'CRM System';
}

function normalizeMessageText(value: string | null | undefined): string {
    return String(value ?? '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

function hasRecentOutgoingMessage(expectedBody: string, expectedSubject: string | null, sinceMs: number): boolean {
    const expected = normalizeMessageText(expectedBody);
    if (!expected) return false;
    const normalizedExpectedSubject = normalizeMessageText(expectedSubject);
    for (const thread of emailThreads.value) {
        if (normalizedExpectedSubject && normalizeMessageText(thread.subject) !== normalizedExpectedSubject) {
            continue;
        }
        for (const message of thread.messages) {
            if (message.isIncoming) continue;
            const sentAtMs = parseDate(message.sentAt)?.getTime() || 0;
            if (sentAtMs < sinceMs) continue;
            if (normalizeMessageText(message.body) === expected) return true;
        }
    }
    return false;
}

async function waitForRealtimeEmailDelivery(maxWaitMs = 1500): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, maxWaitMs));
}

async function refreshEmailCommunicationAfterSend(
    leadId: number,
    expectedBody: string,
    expectedSubject: string,
    sinceMs: number,
): Promise<void> {
    const retryDelaysMs = [0, 800, 1800, 3200, 5200, 7600];
    for (const delayMs of retryDelaysMs) {
        if (delayMs > 0) {
            await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
        await loadEmailThreads(leadId, {
            silent: true,
            bypassCache: true,
            preserveOnEmpty: true,
            preserveOnError: true,
        });
        if (hasRecentOutgoingMessage(expectedBody, expectedSubject, sinceMs)) {
            return;
        }
    }
}

function isConversationExpanded(conversationKey: string): boolean {
    return expandedConversationKeys.value.includes(conversationKey);
}

function toggleConversation(conversationKey: string) {
    if (isConversationExpanded(conversationKey)) {
        expandedConversationKeys.value = expandedConversationKeys.value.filter((key) => key !== conversationKey);
        return;
    }
    expandedConversationKeys.value = [...expandedConversationKeys.value, conversationKey];
}

function onCrmEmailFilesChange(event: Event) {
    const target = event.target as HTMLInputElement;
    emailComposerAttachments.value = target.files ? Array.from(target.files) : [];
}

function clearEmailComposerAttachments() {
    emailComposerAttachments.value = [];
    syncFileInput();
}

function syncFileInput() {
    const dataTransfer = new DataTransfer();
    emailComposerAttachments.value.forEach((f) => dataTransfer.items.add(f));
    if (crmEmailFileInputRef.value) {
        crmEmailFileInputRef.value.files = dataTransfer.files;
    }
}

function removeAttachment(index: number) {
    emailComposerAttachments.value.splice(index, 1);
    syncFileInput();
}

function clearEmailComposer() {
    emailSubject.value = '';
    emailBody.value = '';
    clearEmailComposerAttachments();
}

function cancelEmailComposer() {
    emailComposerOpen.value = false;
    activeEmailThreadId.value = null;
    clearEmailComposer();
}

function openNewEmailComposer() {
    activeEmailThreadId.value = null;
    emailComposerOpen.value = true;
    clearEmailComposer();
    void scrollToEmailComposer();
}

async function openTemplatePicker() {
    templatePickerSearch.value = '';
    templatePickerOpen.value = true;
    if (!emailTemplates.value.length) {
        emailTemplatesLoading.value = true;
        try {
            const { data } = await api.get<EmailTemplateItem[]>('/api/v1/email-templates');
            emailTemplates.value = Array.isArray(data) ? data.filter((t) => t.isActive) : [];
        } catch {
            toast.fire({ icon: 'error', title: 'Could not load email templates.' });
        } finally {
            emailTemplatesLoading.value = false;
        }
    }
    filteredPickerTemplates.value = emailTemplates.value;
}

function filterPickerTemplates() {
    const term = templatePickerSearch.value.trim().toLowerCase();
    filteredPickerTemplates.value = term
        ? emailTemplates.value.filter((t) => t.templateName.toLowerCase().includes(term) || t.subjectTemplate.toLowerCase().includes(term))
        : emailTemplates.value;
}

function resolveTemplateVariables(text: string, lead: Record<string, unknown> | null): string {
    const bid = activeBid.value;
    if (!bid) return text;

    const [contactFirst = '', ...contactRest] = (bid.contactName ?? '').trim().split(' ');
    const contactLast = contactRest.join(' ');

    const senderToken = localStorage.getItem('accessToken');
    let senderFirst = '', senderLast = '', senderEmail = '';
    if (senderToken) {
        try {
            const payload = JSON.parse(atob(senderToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as Record<string, unknown>;
            senderEmail = String(payload.sub ?? '');
            const nameParts = String(payload.name ?? senderEmail).trim().split(' ');
            senderFirst = nameParts[0] ?? '';
            senderLast = nameParts.slice(1).join(' ');
        } catch { /* ignore */ }
    }

    const str = (v: unknown) => (v != null && String(v).trim() ? String(v).trim() : null);
    const placeholder = (_key: string, val: string | null | undefined) =>
        val && String(val).trim() ? String(val).trim() : 'N/A';

    const vars: Record<string, string> = {
        '{{contact.firstName}}':      placeholder('contact.firstName', contactFirst),
        '{{contact.lastName}}':       placeholder('contact.lastName', contactLast),
        '{{contact.fullName}}':       placeholder('contact.fullName', bid.contactName),
        '{{contact.email}}':          placeholder('contact.email', bid.contactEmail),
        '{{contact.phone}}':          placeholder('contact.phone', bid.contactPhone),
        '{{contact.jobTitle}}':       'N/A',
        '{{client.name}}':            placeholder('client.name', bid.clientName),
        '{{client.website}}':         'N/A',
        '{{client.address}}':         'N/A',
        '{{lead.number}}':            placeholder('lead.number', bid.leadId != null ? String(bid.leadId) : null),
        '{{lead.name}}':              placeholder('lead.name', str(lead?.name) ?? bid.leadName),
        '{{lead.email}}':             placeholder('lead.email', str(lead?.email) ?? bid.leadEmail),
        '{{lead.phone}}':             placeholder('lead.phone', str(lead?.phone) ?? bid.leadPhone),
        '{{lead.location}}':          placeholder('lead.location',        str(lead?.location)),
        '{{lead.projectBudget}}':     placeholder('lead.projectBudget',   str(lead?.projectBudget)),
        '{{lead.projectStartDate}}':  placeholder('lead.projectStartDate',str(lead?.projectStartDate)),
        '{{lead.referralSource}}':    placeholder('lead.referralSource',  str(lead?.referralSource)),
        '{{lead.source}}':            placeholder('lead.source',          str(lead?.source) ?? bid.leadSource),
        '{{lead.note}}':              placeholder('lead.note',            str(lead?.note)),
        '{{bid.number}}':             placeholder('bid.number', String(bid.id)),
        '{{bid.currentStage}}':       placeholder('bid.currentStage', bid.currentStage),
        '{{bid.outcome}}':            placeholder('bid.outcome', bid.outcome),
        '{{bid.priorityLevel}}':      placeholder('bid.priorityLevel', bid.priorityLevel),
        '{{bid.bidHours}}':           placeholder('bid.bidHours', bid.bidHours != null ? String(bid.bidHours) : null),
        '{{bid.ownerName}}':          placeholder('bid.ownerName', bid.ownerName),
        '{{bid.inquiryReceivedAt}}':  placeholder('bid.inquiryReceivedAt', bid.inquiryReceivedAt),
        '{{bid.bidSentAt}}':          placeholder('bid.bidSentAt', bid.bidSentAt),
        '{{bid.bidSignedAt}}':        placeholder('bid.bidSignedAt', bid.bidSignedAt),
        '{{sender.firstName}}':       placeholder('sender.firstName', senderFirst),
        '{{sender.lastName}}':        placeholder('sender.lastName', senderLast),
        '{{sender.fullName}}':        placeholder('sender.fullName', `${senderFirst} ${senderLast}`.trim()),
        '{{sender.email}}':           placeholder('sender.email', senderEmail),
    };

    return Object.entries(vars).reduce((acc, [key, val]) => acc.replaceAll(key, val), text);
}

async function applyTemplate(template: EmailTemplateItem) {
    templatePickerOpen.value = false;

    let lead: Record<string, unknown> | null = null;
    const leadId = activeBid.value?.leadId;
    if (leadId) {
        try {
            const { data } = await api.get<unknown>(`/api/v1/leads/${leadId}`);
            lead = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
        } catch {
            // proceed without lead data — variables will show no-value placeholders
        }
    }

    emailSubject.value = resolveTemplateVariables(template.subjectTemplate, lead);
    emailBody.value    = resolveTemplateVariables(template.bodyTemplate, lead);
    toast.fire({ icon: 'success', title: `Template "${template.templateName}" applied.` });
}

function startReplyToThread(thread: EmailThreadResponse) {
    activeEmailThreadId.value = thread.id;
    emailComposerOpen.value = true;
    const current = emailSubject.value.trim();
    if (!current) {
        const baseSubject = thread.subject?.trim() || '';
        emailSubject.value = baseSubject ? (baseSubject.toLowerCase().startsWith('re:') ? baseSubject : `Re: ${baseSubject}`) : '';
    }
    void scrollToEmailComposer();
}

async function scrollToEmailComposer() {
    await nextTick();
    const target = crmEmailComposerRef.value ?? crmEmailSectionRef.value;
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
        crmEmailBodyRef.value?.focus();
    }, 350);
}

function latestIncomingMessageId(thread: EmailThreadResponse): string | null {
    const latestIncoming = [...thread.messages]
        .filter((message) => message.isIncoming)
        .sort((a, b) => (parseDate(b.sentAt)?.getTime() || 0) - (parseDate(a.sentAt)?.getTime() || 0))[0];
    const messageId = latestIncoming?.messageId?.trim();
    return messageId || null;
}

async function loadEmailThreads(
    leadId: number,
    options: { silent?: boolean; bypassCache?: boolean; preserveOnEmpty?: boolean; preserveOnError?: boolean } = {},
): Promise<boolean> {
    if (!Number.isFinite(leadId) || leadId <= 0) {
        emailThreads.value = [];
        return true;
    }
    loadingEmailThreads.value = true;
    try {
        const { data } = await api.get<unknown>(`/api/v1/leads/${leadId}/emails`, {
            params: options.bypassCache ? { _t: Date.now() } : undefined,
            headers: options.bypassCache
                ? {
                      'Cache-Control': 'no-cache',
                      Pragma: 'no-cache',
                  }
                : undefined,
        });
        const parsedThreads = parseEmailThreads(data);
        if (options.preserveOnEmpty && parsedThreads.length === 0 && emailThreads.value.length > 0) {
            return false;
        }
        emailThreads.value = parsedThreads;
        return true;
    } catch (error) {
        console.error('Error loading CRM emails:', error);
        if (!options.preserveOnError) {
            emailThreads.value = [];
        }
        if (!options.silent) {
            toast.fire({ icon: 'error', title: 'Could not load email communications.' });
        }
        return false;
    } finally {
        loadingEmailThreads.value = false;
    }
}

async function sendCrmEmail() {
    const leadId = Number(activeBid.value?.leadId);
    const contactId = Number(activeBid.value?.contactId);
    if (!Number.isFinite(leadId) || leadId <= 0) {
        toast.fire({ icon: 'warning', title: 'This bid has no linked lead.' });
        return;
    }
    if (!Number.isFinite(contactId) || contactId <= 0) {
        toast.fire({ icon: 'warning', title: 'This bid has no linked contact.' });
        return;
    }

    const subject = emailSubject.value.trim();
    const body = emailBody.value.trim();
    if (!subject) {
        toast.fire({ icon: 'warning', title: 'Email subject is required.' });
        return;
    }
    if (!body) {
        toast.fire({ icon: 'warning', title: 'Email body is required.' });
        return;
    }

    sendingCrmEmail.value = true;
    try {
        const replyThread = activeEmailThreadId.value ? emailThreads.value.find((thread) => thread.id === activeEmailThreadId.value) : null;
        const payload: SendCrmEmailRequest = {
            contactId,
            leadId,
            subject,
            body,
            inReplyToMessageId: replyThread ? latestIncomingMessageId(replyThread) : null,
        };
        const formData = new FormData();
        formData.append('request', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
        for (const file of emailComposerAttachments.value) {
            formData.append('attachments', file);
        }
        await api.post('/api/v1/emails/send', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        clearEmailComposer();
        activeEmailThreadId.value = null;
        emailComposerOpen.value = false;
        toast.fire({ icon: 'success', title: 'Email sent successfully.' });

        if (!replyThread) {
            window.location.reload();
            return;
        }

        // Reply flow (with or without attachments): keep page intact and let realtime update the thread.
        await waitForRealtimeEmailDelivery();
    } catch (error) {
        console.error('Error sending CRM email:', error);
        const messageCode = getApiMessageCode(error);
        if (isSmtpCredentialsMissingCode(messageCode)) {
            toast.fire({
                icon: 'warning',
                title:
                    getApiErrorDescription(error) ||
                    'SMTP credentials missing. Go to Settings and connect your email to send messages.',
                timer: 5500,
            });
            return;
        }
        const apiDescription = getApiErrorDescription(error);
        toast.fire({
            icon: 'error',
            title: apiDescription || 'Could not send email.',
        });
    } finally {
        sendingCrmEmail.value = false;
    }
}

async function loadBids() {
    loadingBids.value = true;
    try {
        const params: Record<string, string | number | boolean> = {
            pageNumber: pageNumber.value,
            pageSize: pageSize.value,
            slaThreshold: Math.max(1, Number(slaThresholdDays.value) || SLA_STAGE_DAYS),
        };
        const term = searchTerm.value.trim();
        const clientTerm = bidClientSearchTerm.value.trim();
        if (term) params.searchTerm = term;
        if (selectedBidClient.value?.id) {
            params.clientId = selectedBidClient.value.id;
        } else if (clientTerm) {
            params.clientName = clientTerm;
        }
        if (stageFilter.value) params.stage = stageFilter.value;
        if (outcomeFilter.value) params.outcome = outcomeFilter.value;
        if (priorityFilter.value) params.priorityLevel = priorityFilter.value;
        if (slaFilter.value) params.slaStatus = slaFilter.value;
        if (sortByPriority.value) params.sortByPriority = true;
        const { data } = await api.get<unknown>('/api/v1/bids', { params });

        const parsed = parseBidListing(data);
        bids.value = parsed.bids;
        totalBids.value = parsed.totalItems;
        if (selectedBidClient.value) {
            const resolvedClientName = String(parsed.bids[0]?.clientName ?? '').trim();
            if (resolvedClientName) {
                selectedBidClient.value = {
                    ...selectedBidClient.value,
                    clientName: resolvedClientName,
                };
                bidClientSearchTerm.value = resolvedClientName;
            }
        }

        if (!bids.value.length) {
            activeBidId.value = null;
            activeBid.value = null;
            syncSelectedBidInUrl(null);
        } else if (!activeBidId.value) {
            await selectBid(bids.value[0].id);
        } else if (!bids.value.some((item) => item.id === activeBidId.value)) {
            await loadBidDetails(activeBidId.value);
            if (!activeBid.value) {
                await selectBid(bids.value[0].id);
            }
        } else {
            await selectBid(activeBidId.value);
        }
    } catch (error) {
        console.error('Error fetching bids:', error);
        bids.value = [];
        totalBids.value = 0;
        activeBidId.value = null;
        activeBid.value = null;
        syncSelectedBidInUrl(null);
        toast.fire({ icon: 'error', title: 'Could not load bids.' });
    } finally {
        loadingBids.value = false;
    }
}

async function refreshBidsView() {
    if (loadingBids.value) return;
    await loadBids();
    const bidId = Number(activeBid.value?.id);
    if (!Number.isFinite(bidId) || bidId <= 0) return;

    activityPageNumber.value = 0;
    attachmentPageNumber.value = 0;
    await Promise.all([loadActivities(bidId), loadAttachments(bidId)]);

    const leadId = Number(activeBid.value?.leadId);
    if (Number.isFinite(leadId) && leadId > 0) {
        await loadEmailThreads(leadId);
    } else {
        emailThreads.value = [];
    }
}

function parseBidListing(data: unknown): { bids: Bid[]; totalItems: number } {
    if (Array.isArray(data)) {
        return { bids: data.map((row) => mapBid(row as Record<string, unknown>)), totalItems: data.length };
    }
    if (!data || typeof data !== 'object') return { bids: [], totalItems: 0 };

    const r = data as Record<string, any>;
    const list =
        (Array.isArray(r.bids) && r.bids) ||
        (Array.isArray(r.items) && r.items) ||
        (Array.isArray(r.content) && r.content) ||
        [];
    const total =
        typeof r.totalItems === 'number'
            ? r.totalItems
            : typeof r.totalElements === 'number'
              ? r.totalElements
              : typeof r.total === 'number'
                ? r.total
                : list.length;

    return { bids: list.map((row: unknown) => mapBid(row as Record<string, unknown>)), totalItems: total };
}

async function selectBid(id: number) {
    activeBidId.value = id;
    localStorage.setItem(LAST_SELECTED_BID_KEY, String(id));
    syncSelectedBidInUrl(id);
    await loadBidDetails(id);
}

function syncSelectedBidInUrl(id: number | null) {
    if (id && Number.isFinite(id) && id > 0) {
        const nextPath = `/apps/crm/bids/${id}`;
        if (route.path === nextPath) return;
        void router.replace({ path: nextPath, query: route.query });
        return;
    }

    const basePath = '/apps/crm/bids';
    if (route.path === basePath) return;
    void router.replace({ path: basePath, query: route.query });
}

function consumeFromLeadsQueryFlag() {
    const fromLeadsRaw = route.query.fromLeads;
    const fromLeads = Array.isArray(fromLeadsRaw) ? fromLeadsRaw[0] : fromLeadsRaw;
    if (fromLeads !== '1' && fromLeads !== 'true') return;

    pinSelectedBidInQueueOnce.value = true;
    const nextQuery = { ...route.query };
    delete nextQuery.fromLeads;
    void router.replace({ path: route.path, query: nextQuery });
}

async function loadBidDetails(id: number) {
    loadingBidDetails.value = true;
    try {
        const { data } = await api.get<unknown>(`/api/v1/bids/${id}`);
        const existing = bids.value.find((item) => item.id === id);
        const updated = mapBid(data as Record<string, unknown>, id, existing);
        if (!Array.isArray((data as Record<string, unknown>).secondaryContacts) && existing?.secondaryContacts?.length) {
            updated.secondaryContacts = existing.secondaryContacts;
        }
        activeBid.value = updated;
        const existingIdx = bids.value.findIndex((item) => item.id === updated.id);
        if (existingIdx >= 0) {
            bids.value = bids.value.map((item) => (item.id === updated.id ? updated : item));
        } else if (pinSelectedBidInQueueOnce.value) {
            // Keep this behavior only for one-time Leads -> Bids deep-link navigation.
            const nextQueue = [updated, ...bids.value];
            bids.value = nextQueue.slice(0, pageSize.value);
        }
        if (pinSelectedBidInQueueOnce.value) {
            pinSelectedBidInQueueOnce.value = false;
        }
        syncDraftsFromBid(updated);
    } catch (error) {
        console.error('Error fetching bid details:', error);
        toast.fire({ icon: 'error', title: 'Could not load bid details.' });
        activeBid.value = bids.value.find((item) => item.id === id) || null;
        if (activeBid.value) syncDraftsFromBid(activeBid.value);
    } finally {
        loadingBidDetails.value = false;
    }
}

function goToBidPage(next: number) {
    if (next < 0) return;
    if (totalBids.value > 0 && next * pageSize.value >= totalBids.value) return;
    pageNumber.value = next;
    void loadBids();
}

function syncDraftsFromBid(bid: Bid) {
    stageDraft.value = normalizeStage(bid.currentStage);
    priorityDraft.value = normalizePriority(bid.priorityLevel);
    ownerDraft.value = bid.ownerId || 0;
    outcomeDraft.value = normalizeOutcome(bid.outcome);
    lossReasonDraft.value = bid.lossReason || '';
    bidHoursDraft.value = bid.bidHours;
}

function openLeadDetailsFromBid() {
    const leadId = Number(activeBid.value?.leadId);
    const bidId = Number(activeBid.value?.id);
    if (!Number.isFinite(leadId) || leadId <= 0) {
        toast.fire({ icon: 'warning', title: 'This bid has no linked lead.' });
        return;
    }
    void router.push({
        path: `/apps/crm/leads/${leadId}`,
        query: Number.isFinite(bidId) && bidId > 0 ? { fromBidId: String(bidId) } : undefined,
    });
}

function openProjectDetailsFromBid() {
    const projectId = Number(activeBid.value?.projectId);
    if (!Number.isFinite(projectId) || projectId <= 0) return;
    void router.push({ path: `/apps/invoice/add/${projectId}` });
}

function selectedBidId(): number | null {
    const id = Number(activeBid.value?.id || activeBidId.value);
    return Number.isFinite(id) && id > 0 ? id : null;
}

function applyPayloadToBid(baseBid: Bid, payload: UpdateBidRequest): Bid {
    const nextOutcome = typeof payload.outcome === 'string' ? normalizeOutcome(payload.outcome) : baseBid.outcome;
    return {
        ...baseBid,
        currentStage: payload.status ? normalizeStage(payload.status) : baseBid.currentStage,
        priorityLevel: payload.priorityLevel ? normalizePriority(payload.priorityLevel) : baseBid.priorityLevel,
        ownerId: typeof payload.ownerId === 'number' ? payload.ownerId : baseBid.ownerId,
        outcome: nextOutcome,
        lossReason: typeof payload.lossReason === 'string' ? payload.lossReason : nextOutcome === 'LOST' ? baseBid.lossReason : null,
        bidHours: typeof payload.bidHours === 'number' && Number.isFinite(payload.bidHours) ? payload.bidHours : baseBid.bidHours,
        projectId: payload.projectId !== undefined ? payload.projectId : baseBid.projectId,
        receivedPinterestImages:
            typeof payload.receivedPinterestImages === 'boolean'
                ? payload.receivedPinterestImages
                : baseBid.receivedPinterestImages,
    };
}

async function updateBidDetails(payload: UpdateBidRequest): Promise<Bid | null> {
    const bidId = selectedBidId();
    const currentBid = activeBid.value;
    if (!bidId || !currentBid) return null;

    const { data } = await api.put<unknown>(`/api/v1/bids/${bidId}`, payload);
    const mapped = mapBid(data as Record<string, unknown>, bidId, currentBid);
    const updated = applyPayloadToBid(mapped, payload);

    bids.value = bids.value.map((item) => (item.id === updated.id ? updated : item));
    activeBid.value = updated;
    syncDraftsFromBid(updated);
    return updated;
}

async function loadOwners() {
    try {
        const { data } = await api.get<unknown>('/api/v1/users/all');
        const list = Array.isArray(data) ? data : [];
        ownerOptions.value = list
            .map((row) => {
                const r = row as Record<string, any>;
                return {
                    id: Number(r.id),
                    fullName: String(r.name ?? r.fullName ?? r.full_name ?? r.email ?? ''),
                    email: typeof r.email === 'string' ? r.email : undefined,
                };
            })
            .filter((owner) => Number.isFinite(owner.id) && owner.id > 0 && owner.fullName.trim());
    } catch (error) {
        console.error('Error fetching bid owners:', error);
        ownerOptions.value = [];
    }
}

async function loadActivities(bidId: number) {
    loadingActivities.value = true;
    try {
        const { data } = await api.get<unknown>(`/api/v1/bids/${bidId}/activities`, {
            params: {
                pageNumber: activityPageNumber.value,
                pageSize: activityPageSize.value,
            },
        });
        const parsed = parseActivityListing(data);
        activities.value = parsed.activities;
        activitiesTotalItems.value = parsed.totalItems;
    } catch {
        activities.value = [];
        activitiesTotalItems.value = 0;
    } finally {
        loadingActivities.value = false;
    }
}

async function loadAttachments(bidId: number) {
    loadingAttachments.value = true;
    try {
        const { data } = await api.get<unknown>(`/api/v1/bids/${bidId}/attachments`, {
            params: {
                pageNumber: attachmentPageNumber.value,
                pageSize: attachmentPageSize.value,
            },
        });
        const parsed = parseAttachmentListing(data);
        attachments.value = parsed.attachments;
        attachmentsTotalItems.value = parsed.totalItems;
    } catch {
        attachments.value = [];
        attachmentsTotalItems.value = 0;
    } finally {
        loadingAttachments.value = false;
    }
}

function goToActivityPage(next: number) {
    if (next < 0) return;
    if (activitiesTotalItems.value > 0 && next * activityPageSize.value >= activitiesTotalItems.value) return;
    const bidId = selectedBidId();
    if (!bidId) return;
    activityPageNumber.value = next;
    void loadActivities(bidId);
}

function goToAttachmentPage(next: number) {
    if (next < 0) return;
    if (attachmentsTotalItems.value > 0 && next * attachmentPageSize.value >= attachmentsTotalItems.value) return;
    const bidId = selectedBidId();
    if (!bidId) return;
    attachmentPageNumber.value = next;
    void loadAttachments(bidId);
}

const MIME_BY_EXT: Record<string, string> = {
    pdf: 'application/pdf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',
    txt: 'text/plain',
    csv: 'text/csv',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

function mimeFromUrl(url: string): string {
    // Extension may be in the path query param (e.g. ?path=uploads/.../file.pdf)
    const [base, query] = url.split('?');
    const pathParam = new URLSearchParams(query ?? '').get('path') ?? '';
    const candidate = pathParam || base;
    const ext = candidate.split('.').pop()?.toLowerCase() ?? '';
    return MIME_BY_EXT[ext] ?? 'application/octet-stream';
}

async function openFile(fileUrl: string) {
    try {
        const { toApiFileRequestUrl } = await import('@/utils/file-url');
        const requestUrl = toApiFileRequestUrl(fileUrl) || fileUrl;
        const response = await api.get(requestUrl, { responseType: 'blob' });
        const serverType = response.headers['content-type']?.split(';')[0].trim();
        const type = (serverType && serverType !== 'application/octet-stream') ? serverType : mimeFromUrl(requestUrl);
        const blob = new Blob([response.data], { type });
        const objectUrl = URL.createObjectURL(blob);
        window.open(objectUrl, '_blank');
        setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    } catch {
        toast.fire({ icon: 'error', title: 'Could not open file.' });
    }
}

async function requestReceivedPinterestImagesChange(event: Event) {
    const target = event.target as HTMLInputElement;
    if (!activeBid.value) return;

    const current = !!activeBid.value.receivedPinterestImages;
    const requested = target.checked;

    if (requested === current) {
        target.checked = current;
        return;
    }

    target.checked = current;

    const confirmation = await Swal.fire({
        title: requested ? 'Confirm Pinterest images' : 'Uncheck Pinterest images',
        text: requested
            ? 'Confirm that Pinterest images were received from the client?'
            : 'Confirm that Pinterest images were not received from the client?',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: requested ? 'Yes, confirm' : 'Yes, uncheck',
    });
    if (!confirmation.isConfirmed) return;

    updatingReceivedPinterestImages.value = true;
    try {
        const updated = await updateBidDetails({ receivedPinterestImages: requested });
        if (!updated) return;
        target.checked = requested;
        toast.fire({
            icon: 'success',
            title: requested ? 'Pinterest images marked as received.' : 'Pinterest images marked as not received.',
        });
    } catch (error) {
        console.error('Error updating Pinterest images status:', error);
        toast.fire({ icon: 'error', title: 'Could not update Pinterest images status.' });
    } finally {
        updatingReceivedPinterestImages.value = false;
    }
}

async function updateStage() {
    if (!activeBid.value) return;
    if (stageDraft.value !== 'New Inquiry' && !ownerDraft.value) {
        toast.fire({ icon: 'warning', title: 'Assign owner before leaving New Inquiry.' });
        return;
    }
    updatingStage.value = true;
    try {
        const updated = await updateBidDetails({ status: stageDraft.value });
        if (!updated) return;
        toast.fire({ icon: 'success', title: 'Stage updated.' });
    } catch (error) {
        console.error('Error updating stage:', error);
        toast.fire({ icon: 'error', title: 'Could not update stage.' });
    } finally {
        updatingStage.value = false;
    }
}

async function saveOutcome() {
    if (!activeBid.value) return;
    if (outcomeDraft.value === 'LOST' && !lossReasonDraft.value) {
        toast.fire({ icon: 'warning', title: 'Select a loss reason for lost outcome.' });
        return;
    }
    savingOutcome.value = true;
    try {
        const requestedOutcome = String(outcomeDraft.value || 'OPEN').toUpperCase();
        const requestedLossReason = outcomeDraft.value === 'LOST' ? lossReasonDraft.value.trim() : '';
        const requestedBidHours = bidHoursDraft.value;
        const payload: UpdateBidRequest = {
            outcome: requestedOutcome,
            ...(requestedOutcome === 'LOST' ? { lossReason: requestedLossReason } : {}),
            ...(typeof requestedBidHours === 'number' && Number.isFinite(requestedBidHours) ? { bidHours: requestedBidHours } : {}),
        };
        const updated = await updateBidDetails(payload);
        if (!updated) return;
        toast.fire({ icon: 'success', title: 'Outcome saved.' });
    } catch (error) {
        console.error('Error saving outcome:', error);
        toast.fire({ icon: 'error', title: 'Could not save outcome.' });
    } finally {
        savingOutcome.value = false;
    }
}

async function addActivity() {
    if (!activeBid.value) return;
    const bidId = selectedBidId();
    if (!bidId) {
        toast.fire({ icon: 'warning', title: 'Select a valid bid before adding activity.' });
        return;
    }
    if (!newActivityType.value.trim()) {
        toast.fire({ icon: 'warning', title: 'Activity type is required.' });
        return;
    }
    addingActivity.value = true;
    try {
        await api.post(`/api/v1/bids/${bidId}/activities`, {
            activityType: newActivityType.value.trim(),
            description: newActivityDescription.value.trim() || null,
            reminderDate: toUtcIso(newActivityReminderDate.value),
        });
        newActivityType.value = '';
        newActivityDescription.value = '';
        newActivityReminderDate.value = '';
        await loadActivities(bidId);
        toast.fire({ icon: 'success', title: 'Activity added.' });
    } catch (error) {
        console.error('Error adding activity:', error);
        toast.fire({ icon: 'error', title: 'Could not add activity.' });
    } finally {
        addingActivity.value = false;
    }
}

function toUtcIso(localDateTime: string): string | null {
    if (!localDateTime) return null;
    const date = new Date(localDateTime);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

async function completeActivity(entry: BidActivity) {
    if (entry.isCompleted || completingActivityIds.value.includes(entry.id)) return;
    completingActivityIds.value = [...completingActivityIds.value, entry.id];
    try {
        await api.put(`/api/v1/activities/${entry.id}/complete`);
        if (activeBid.value) await loadActivities(activeBid.value.id);
        toast.fire({ icon: 'success', title: 'Activity marked complete.' });
    } catch (error) {
        console.error('Error completing activity:', error);
        toast.fire({ icon: 'error', title: 'Could not complete activity.' });
    } finally {
        completingActivityIds.value = completingActivityIds.value.filter((id) => id !== entry.id);
    }
}

async function addAttachment() {
    if (!activeBid.value) return;
    const bidId = selectedBidId();
    if (!bidId) return;
    if (!newAttachmentFile.value) {
        toast.fire({ icon: 'warning', title: 'Select a file first.' });
        return;
    }
    addingAttachment.value = true;
    try {
        const formData = new FormData();
        formData.append('file', newAttachmentFile.value);
        formData.append('displayName', newAttachmentName.value.trim() || newAttachmentFile.value.name);
        await api.post(`/api/v1/bids/${bidId}/attachments`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        newAttachmentName.value = '';
        newAttachmentFile.value = null;
        await loadAttachments(bidId);
        toast.fire({ icon: 'success', title: 'Attachment added.' });
    } catch (error) {
        console.error('Error adding attachment:', error);
        toast.fire({ icon: 'error', title: 'Could not add attachment.' });
    } finally {
        addingAttachment.value = false;
    }
}

function onAttachmentFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;
    newAttachmentFile.value = file;
}

function onDocusignFileChange(event: Event) {
    const input = event.target as HTMLInputElement;
    docusignFile.value = input.files?.[0] || null;
}

function addDocusignEmail() {
    const value = docusignAdditionalEmail.value.trim().toLowerCase();
    const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    if (!isValid) {
        toast.fire({ icon: 'warning', title: 'Enter a valid email address.' });
        return;
    }
    const key = `custom-${value}`;
    if (!customDocusignRecipients.value.some((recipient) => recipient.key === key)) {
        customDocusignRecipients.value = [
            ...customDocusignRecipients.value,
            {
                key,
                name: docusignName.value || value,
                email: value,
                subtitle: 'Custom recipient',
                isPrimary: false,
            },
        ];
    }
    selectedDocusignRecipientKey.value = key;
    docusignAdditionalEmail.value = '';
    docusignEmailPickerOpen.value = false;
}

async function sendDocusign() {
    const recipient = selectedDocusignRecipient.value;
    if (!activeBid.value || !docusignFile.value || !recipient?.name || !recipient?.email) {
        toast.fire({ icon: 'warning', title: 'Contract PDF, recipient name, and recipient email are required.' });
        return;
    }
    const bidId = selectedBidId();
    if (!bidId) return;
    sendingDocusign.value = true;
    try {
        const formData = new FormData();
        formData.append('file', docusignFile.value);
        formData.append('email', recipient.email);
        formData.append('name', recipient.name);
        await api.post(`/api/v1/bids/${bidId}/docusign/send`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        docusignFile.value = null;
        toast.fire({ icon: 'success', title: 'Contract sent via DocuSign.' });
        await loadActivities(bidId);
        await loadAttachments(bidId);
    } catch (error) {
        console.error('Error sending DocuSign contract:', error);
        toast.fire({ icon: 'error', title: 'Could not send contract via DocuSign.' });
    } finally {
        sendingDocusign.value = false;
    }
}

watch(
    () => activeBid.value?.id,
    (id) => {
        if (!id || !activeBid.value) {
            emailThreads.value = [];
            emailComposerOpen.value = false;
            activeEmailThreadId.value = null;
            clearEmailComposer();
            return;
        }
        syncDraftsFromBid(activeBid.value);
        docusignFile.value = null;
        docusignAdditionalEmail.value = '';
        customDocusignRecipients.value = [];
        selectedDocusignRecipientKey.value = 'primary';
        docusignEmailPickerOpen.value = false;
        activityPageNumber.value = 0;
        attachmentPageNumber.value = 0;
        void loadActivities(id);
        void loadAttachments(id);
        const leadId = Number(activeBid.value.leadId);
        if (Number.isFinite(leadId) && leadId > 0) {
            void loadEmailThreads(leadId);
        } else {
            emailThreads.value = [];
            emailComposerOpen.value = false;
            activeEmailThreadId.value = null;
            clearEmailComposer();
        }
    },
    { immediate: true },
);

watch(docusignRecipientOptions, (options) => {
    if (!options.length) {
        selectedDocusignRecipientKey.value = '';
        return;
    }
    const current = options.find((item) => item.key === selectedDocusignRecipientKey.value);
    if (!current) {
        selectedDocusignRecipientKey.value = options.find((item) => item.isPrimary)?.key || options[0].key;
    }
});

watch(
    () => searchTerm.value,
    () => {
        if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            searchDebounceTimer = null;
            pageNumber.value = 0;
            void loadBids();
        }, 400);
    },
);

watch(
    () => bidClientSearchTerm.value,
    () => {
        if (bidClientSearchDebounceTimer) clearTimeout(bidClientSearchDebounceTimer);
        bidClientSearchDebounceTimer = setTimeout(() => {
            bidClientSearchDebounceTimer = null;
            if (selectedBidClient.value) return;
            pageNumber.value = 0;
            void loadBids();
            if (bidClientFilterOpen.value) {
                void loadBidClientOptions(true, true);
            }
        }, 300);
    },
);

watch([stageFilter, outcomeFilter, priorityFilter, slaFilter, slaThresholdDays, sortByPriority], () => {
    pageNumber.value = 0;
    void loadBids();
});

watch(pageSize, () => {
    pageNumber.value = 0;
    void loadBids();
});

watch(
    () => Number(activeBid.value?.leadId || 0),
    (leadId) => {
        if (!Number.isFinite(leadId) || leadId <= 0) {
            unsubscribeLeadEmailTopic();
            return;
        }
        void subscribeLeadEmailTopic(leadId);
    },
    { immediate: true },
);

onBeforeUnmount(() => {
    if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
    if (bidClientSearchDebounceTimer) clearTimeout(bidClientSearchDebounceTimer);
    document.removeEventListener('mousedown', handleOwnerPickerOutsideClick);
    unsubscribeLeadEmailTopic();
});

onMounted(() => {
    document.addEventListener('mousedown', handleOwnerPickerOutsideClick);

    consumeFromLeadsQueryFlag();

    const legacyBidId = route.query.bidId;
    const legacyValue = Array.isArray(legacyBidId) ? legacyBidId[0] : legacyBidId;
    const legacyParsed = Number(legacyValue);
    if (Number.isFinite(legacyParsed) && legacyParsed > 0) {
        const nextQuery = { ...route.query };
        delete nextQuery.bidId;
        void router.replace({ path: `/apps/crm/bids/${legacyParsed}`, query: nextQuery });
        activeBidId.value = legacyParsed;
    } else if (requestedBidId.value) {
        activeBidId.value = requestedBidId.value;
    }

    if (!activeBidId.value) {
        const stored = localStorage.getItem(LAST_SELECTED_BID_KEY);
        const storedId = Number(stored);
        if (Number.isFinite(storedId) && storedId > 0) {
            activeBidId.value = storedId;
        }
    }

    const initialClientId = parseClientIdQuery(route.query.clientId);
    if (initialClientId) {
        selectedBidClient.value = {
            id: initialClientId,
            clientName: `Client #${initialClientId}`,
            website: null,
            address: null,
        };
        bidClientSearchTerm.value = selectedBidClient.value.clientName;
    }

    void loadOwners();
    void loadBids();
});

watch(
    () => route.params.id,
    async (nextRaw) => {
        // The Bids component is kept alive, so this watch fires for ALL route changes,
        // including lead-details, projects, etc. Ignore everything outside /apps/crm/bids.
        if (!route.path.startsWith('/apps/crm/bids')) return;
        consumeFromLeadsQueryFlag();

        const value = Array.isArray(nextRaw) ? nextRaw[0] : nextRaw;
        const parsed = Number(value);
        const nextId = Number.isFinite(parsed) && parsed > 0 ? parsed : null;

        if (nextId === activeBidId.value) return;

        if (!nextId) {
            // No bid ID in the URL — restore the last selected bid from localStorage.
            const stored = localStorage.getItem(LAST_SELECTED_BID_KEY);
            const storedId = Number(stored);
            if (Number.isFinite(storedId) && storedId > 0) {
                void router.replace({ path: `/apps/crm/bids/${storedId}` });
                return;
            }
            activeBidId.value = null;
            activeBid.value = null;
            return;
        }

        activeBidId.value = nextId;
        const existing = bids.value.find((item) => item.id === nextId);
        if (existing) {
            activeBid.value = existing;
            syncDraftsFromBid(existing);
        }
        await loadBidDetails(nextId);
    },
);
</script>

<style scoped>
.badge {
    @apply px-2 py-1 text-xs rounded-full;
}

.crm-bids-page {
    @apply space-y-0;
}

.crm-top-btn {
    @apply min-h-[2.5rem] rounded-xl px-4 text-[0.9rem] font-semibold tracking-[0.01em] transition-all duration-200;
}

.crm-top-btn-outline {
    @apply border-primary/70 bg-white text-primary hover:bg-primary/10 dark:bg-transparent dark:text-primary-light dark:hover:bg-primary/15;
}

.crm-bids-page .panel {
    @apply rounded-2xl border border-[#e0e6ed] bg-white shadow-sm dark:border-[#1b2e4b] dark:bg-[#0b1220]/55;
}

.crm-bids-page .crm-section-panel.panel {
    @apply !shadow-sm;
}

.crm-bids-page .crm-section-panel.panel:hover {
    @apply !shadow-sm;
}

.crm-queue-panel {
    @apply relative overflow-hidden;
}

.crm-queue-body::before {
    content: '';
    @apply absolute inset-0 pointer-events-none;
    background: linear-gradient(142deg, rgba(14, 165, 233, 0.14), rgba(14, 165, 233, 0.05) 45%, rgba(14, 165, 233, 0));
}

.crm-queue-body > * {
    @apply relative z-[1];
}

.bid-filter-card-body {
    @apply relative z-[1];
}

.stat-summary-card {
    @apply relative overflow-visible rounded-2xl bg-white dark:bg-[#0b1220];
}

.crm-bids-page .stat-summary-card .compact-picker-menu {
    z-index: 120;
}

.stat-summary-card-matching {
    background-image: linear-gradient(135deg, rgba(67, 97, 238, 0.12), rgba(67, 97, 238, 0.02));
}

.stat-summary-card-website {
    background-image: linear-gradient(135deg, rgba(14, 165, 233, 0.13), rgba(14, 165, 233, 0.02));
}

.stat-summary-card-email {
    background-image: linear-gradient(135deg, rgba(16, 185, 129, 0.14), rgba(16, 185, 129, 0.02));
}

.stat-summary-card-unread {
    background-image: linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(245, 158, 11, 0.02));
}

.dark .stat-summary-card-matching {
    background-image: linear-gradient(135deg, rgba(67, 97, 238, 0.24), rgba(67, 97, 238, 0.04));
}

.dark .stat-summary-card-website {
    background-image: linear-gradient(135deg, rgba(14, 165, 233, 0.26), rgba(14, 165, 233, 0.04));
}

.dark .stat-summary-card-email {
    background-image: linear-gradient(135deg, rgba(16, 185, 129, 0.28), rgba(16, 185, 129, 0.05));
}

.dark .stat-summary-card-unread {
    background-image: linear-gradient(135deg, rgba(245, 158, 11, 0.3), rgba(245, 158, 11, 0.05));
}

.crm-bids-layout {
    @apply mt-6 pt-2;
}

.crm-queue-header {
    @apply relative z-[2] bg-white dark:bg-[#0b1220];
}

.crm-queue-sort-toggle {
    @apply inline-flex items-center gap-2 rounded-full border border-[#d3d8e0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#515365] transition-colors hover:border-primary/40 hover:text-primary dark:border-[#2b3c56] dark:bg-[#0f172a] dark:text-[#c8d1db];
}

.crm-queue-sort-switch {
    @apply relative inline-flex h-4 w-7 items-center rounded-full bg-[#d3d8e0] transition-colors dark:bg-[#334155];
}

.crm-queue-sort-knob {
    @apply inline-block h-3 w-3 rounded-full bg-white shadow transition-transform;
    transform: translateX(2px);
}

.crm-queue-sort-toggle.is-active {
    @apply border-primary/50 text-primary dark:border-primary/60 dark:text-primary-light;
}

.crm-queue-sort-toggle.is-active .crm-queue-sort-switch {
    @apply bg-primary;
}

.crm-queue-sort-toggle.is-active .crm-queue-sort-knob {
    transform: translateX(13px);
}

.crm-queue-list {
    @apply flex flex-col gap-2.5 p-3;
}

.crm-queue-item {
    @apply rounded-lg border border-[#e0e6ed] bg-white shadow-sm dark:border-[#1b2e4b] dark:bg-[#0e1726];
    border-left-width: 3px;
}

.crm-bid-row-open {
    @apply border-l-primary bg-primary/[0.06] hover:border-[#d6dce8] hover:bg-primary/[0.1] dark:hover:border-[#2b3c56] dark:hover:bg-primary/15;
}

.crm-bid-row-won {
    @apply border-l-success bg-success/[0.08] hover:border-[#d6dce8] hover:bg-success/[0.12] dark:hover:border-[#2b3c56] dark:hover:bg-success/15;
}

.crm-bid-row-lost {
    @apply border-l-danger bg-danger/[0.08] hover:border-[#d6dce8] hover:bg-danger/[0.12] dark:hover:border-[#2b3c56] dark:hover:bg-danger/15;
}

.crm-queue-title {
    @apply text-[#0e1726] dark:text-white-light;
}

.crm-queue-meta {
    @apply text-[#515365] dark:text-[#bfc9d4];
}

.crm-queue-item.crm-bid-active-row .crm-queue-title {
    @apply text-[#0e1726] dark:text-white;
}

.crm-queue-item.crm-bid-active-row .crm-queue-meta {
    @apply text-[#3b3f5c] dark:text-[#d1d5db];
}

.crm-queue-avatar {
    @apply bg-primary/15 text-primary ring-2 ring-primary/15 dark:bg-primary/25 dark:ring-primary/25;
}

.crm-queue-item.crm-bid-active-row {
    @apply border-l-4 border-l-primary shadow-md ring-2 ring-primary/30;
}

.crm-queue-item.crm-bid-active-row.crm-bid-row-open {
    @apply bg-primary/10 dark:bg-primary/15;
}

.crm-queue-item.crm-bid-active-row.crm-bid-row-won {
    @apply bg-success/15 dark:bg-success/20;
}

.crm-queue-item.crm-bid-active-row.crm-bid-row-lost {
    @apply bg-danger/15 dark:bg-danger/20;
}

.crm-status-badge {
    @apply px-2.5 py-1 text-[11px] font-semibold shadow-sm;
}

.crm-info-label {
    @apply font-semibold text-primary;
}

.crm-section-panel {
    @apply relative overflow-visible;
}

.crm-section-panel .compact-picker-menu {
    z-index: 100;
}

.crm-section-title {
    @apply flex items-center gap-2;
}

.crm-section-title::before {
    content: '';
    @apply h-5 w-1 rounded-full bg-primary;
}

.crm-milestone-item {
    @apply rounded-lg border border-[#e0e6ed] bg-white-light/40 px-3 py-2.5 dark:border-[#1b2e4b] dark:bg-dark/30;
}

.crm-stage-track {
    @apply rounded-lg border border-[#e0e6ed] bg-white-light/40 px-3 py-2 dark:border-[#1b2e4b] dark:bg-dark/30;
}

.crm-activity-card {
    @apply border border-[#e0e6ed] bg-white/70 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md dark:border-[#1b2e4b] dark:bg-[#0b1220]/45 dark:hover:border-primary/40;
}

.crm-email-composer {
    @apply rounded-xl border border-[#e0e6ed] bg-white-light/30 p-4 dark:border-[#1b2e4b] dark:bg-dark/30;
}

.crm-email-thread {
    @apply rounded-xl border border-[#e0e6ed] bg-white-light/40 p-3.5 dark:border-[#1b2e4b] dark:bg-dark/30;
}

.crm-email-thread-body {
    @apply rounded-lg border border-[#e0e6ed] bg-white/55 p-3 dark:border-[#1b2e4b] dark:bg-[#0b1220]/45;
}

.crm-email-thread-header {
    @apply border-b border-[#e0e6ed] pb-2 text-sm dark:border-[#1b2e4b];
}

.crm-email-thread-subject {
    @apply flex-1 min-w-0;
}

.crm-email-thread-meta {
    @apply mt-0.5 text-[11px] text-white-dark;
}

.crm-email-thread-timeline {
    @apply space-y-3;
}

.crm-email-message {
    @apply max-w-[90%] rounded-xl border px-3.5 py-3 shadow-sm;
}

.crm-email-message-meta {
    @apply flex items-center justify-between gap-2;
}

.crm-email-time {
    @apply text-[11px] text-[#6b7280] dark:text-[#9ca3af];
}

.crm-email-sender {
    @apply text-xs text-primary dark:text-primary-light;
}

.crm-email-sender-name {
    @apply font-semibold text-primary dark:text-primary-light;
}

.crm-email-from-label {
    @apply text-[11px] font-medium uppercase tracking-wide text-primary/80 dark:text-primary-light/90;
}

.crm-email-message-body {
    @apply text-sm leading-6 text-[#1f2937] dark:text-[#e2e8f0];
}

.crm-email-direction-badge {
    @apply inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide;
}

.crm-email-direction-incoming {
    @apply bg-[#eaf2ff] text-[#2f53d2] border border-[#b9cdf5] dark:bg-[#1b2a46] dark:text-[#9fc0ff] dark:border-[#355285];
}

.crm-email-direction-outgoing {
    @apply bg-[#eef4ff] text-[#3b5ccc] border border-[#c8d8fa] dark:bg-[#1f2d47] dark:text-[#a9c0ff] dark:border-[#3b5585];
}

.crm-email-incoming {
    @apply mr-auto border-l-4 border-l-[#4f7edc] border-[#c8daf6] bg-[#f6faff] dark:border-[#4c6ca2] dark:bg-[#12223d];
}

.crm-email-outgoing {
    @apply ml-auto border-l-4 border-l-[#6b8ff0] border-[#cfddf8] bg-[#eff5ff] dark:border-[#5d7db8] dark:bg-[#182844];
}

.crm-email-quoted {
    @apply rounded-lg border border-[#d6dce8] bg-white/70 px-3 py-2 dark:border-[#2b3c56] dark:bg-[#0e1726]/55;
}

.crm-email-quoted summary {
    @apply cursor-pointer text-[11px] font-medium text-primary;
}

.crm-email-attachments {
    @apply flex flex-wrap gap-2;
}

.crm-email-attachment-link {
    @apply inline-flex items-center rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:border-primary/50 hover:bg-primary/20 dark:border-primary/40 dark:bg-primary/15 dark:text-primary-light dark:hover:bg-primary/25;
}

.crm-bids-page :deep(thead tr) {
    @apply bg-white-light/60 dark:bg-dark/45;
}

.crm-bids-page :deep(.table-responsive table) {
    @apply overflow-hidden rounded-xl;
}

.dark .crm-queue-body::before {
    background: linear-gradient(142deg, rgba(14, 165, 233, 0.22), rgba(14, 165, 233, 0.08) 45%, rgba(14, 165, 233, 0));
}

.crm-bids-page :deep(.form-input),
.crm-bids-page :deep(.form-select),
.crm-bids-page :deep(.compact-picker-button) {
    @apply rounded-xl border-[#d6dce8] bg-white/85 shadow-sm focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-[#243957] dark:bg-[#0b1220]/70;
}

.compact-picker {
    position: relative;
}

.crm-disabled-control {
    opacity: 0.62;
}

.crm-disabled-picker-button {
    cursor: not-allowed;
}

.compact-picker-button {
    display: flex;
    align-items: center;
    appearance: none;
    background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='%238898aa' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3e%3cpath d='m6 8 4 4 4-4'/%3e%3c/svg%3e");
    background-position: right 0.75rem center;
    background-repeat: no-repeat;
    background-size: 1rem 1rem;
    padding-inline-end: 2.25rem;
}

.compact-picker-menu {
    position: absolute;
    z-index: 80;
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

.dark .compact-picker-menu {
    border-color: #1b2e4b;
    background: #0e1726;
}

.compact-picker-search {
    margin-bottom: 0.35rem;
    min-height: 2.25rem;
}

.compact-picker-option {
    display: flex;
    width: 100%;
    flex-direction: column;
    gap: 0.1rem;
    border-radius: 0.3rem;
    padding: 0.5rem 0.65rem;
    text-align: left;
    font-size: 0.875rem;
}

.compact-picker-option:hover,
.compact-picker-option.is-selected {
    background: rgba(67, 97, 238, 0.1);
    color: #4361ee;
}
</style>
