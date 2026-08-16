<template>
    <div class="crm-leads-page">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-4">
            <div>
                <h2 class="text-2xl font-bold">Leads</h2>
                <p class="text-white-dark text-sm mt-0.5 max-w-3xl">
                    Inbound prospects and inquiries. Newest leads appear first.
                </p>
            </div>
            <div class="crm-top-actions flex flex-wrap items-center gap-2 shrink-0">
                <button type="button" class="btn crm-top-btn crm-top-btn-primary" @click="openCreateLeadModal">
                    Add New Lead
                </button>
                <router-link to="/apps/crm/merge-audit-history" class="btn crm-top-btn crm-top-btn-primary">
                    Lead History
                </router-link>
                <router-link to="/apps/crm/duplicate-resolution" class="btn crm-top-btn crm-top-btn-outline">
                    Duplicate Resolution
                </router-link>
            </div>
        </div>

        <div class="flex flex-wrap items-stretch gap-4 mb-8 crm-leads-filters">
            <div class="lead-filter-card stat-summary-card stat-summary-card-matching border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none min-w-[180px] flex-1 basis-[180px]">
                <div class="lead-filter-card-body">
                    <div class="lead-filter-card-label">Search</div>
                    <div class="lead-filter-control-wrap relative">
                        <input
                            v-model="search"
                            type="text"
                            class="form-input !mb-0 ltr:pr-9 rtl:pl-9"
                            placeholder="Name, email, phone…"
                        />
                        <button
                            v-if="search.trim()"
                            type="button"
                            class="lead-filter-clear-btn"
                            title="Clear search"
                            aria-label="Clear search"
                            @click="clearSearchFilter"
                        >
                            <span class="lead-filter-clear-icon" aria-hidden="true">×</span>
                        </button>
                    </div>
                </div>
            </div>
            <div class="lead-filter-card stat-summary-card stat-summary-card-website border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none min-w-[180px] flex-1 basis-[180px]">
                <div class="lead-filter-card-body">
                    <div class="lead-filter-card-label">Client</div>
                    <div ref="toolbarClientFilterRootRef" class="lead-filter-control-wrap relative" @keydown.escape="toolbarClientFilterOpen = false">
                        <input
                            v-model.trim="clientNameFilter"
                            type="text"
                            class="form-input !mb-0 ltr:pr-9 rtl:pl-9"
                            :class="{ 'font-medium text-dark dark:text-white-light': !!selectedToolbarClient }"
                            :placeholder="hasActiveClientFilter ? '' : 'Search or select client'"
                            :readonly="!!selectedToolbarClient"
                            @focus="openToolbarClientFilterDropdown"
                            @click="openToolbarClientFilterDropdown"
                        />
                        <button
                            v-if="hasActiveClientFilter"
                            type="button"
                            class="lead-filter-clear-btn"
                            title="Clear client filter"
                            aria-label="Clear client filter"
                            @click.stop="clearToolbarClientSelection"
                        >
                            <span class="lead-filter-clear-icon" aria-hidden="true">×</span>
                        </button>
                        <div
                            v-if="toolbarClientFilterOpen"
                            class="lead-filter-dropdown-menu lead-client-filter-menu absolute w-full rounded-xl border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white dark:bg-[#0e1726] shadow-xl overflow-hidden"
                        >
                            <div
                                ref="toolbarClientFilterScrollRef"
                                class="max-h-56 overflow-y-auto"
                                @scroll.passive="handleToolbarClientFilterScroll"
                            >
                                <button
                                    v-for="client in toolbarClientFilterOptions"
                                    :key="client.id"
                                    type="button"
                                    class="w-full text-left px-3 py-2.5 border-b border-[#f1f3f6] dark:border-[#1b2e4b] hover:bg-primary/5 dark:hover:bg-primary/10 transition-colors"
                                    @click="selectToolbarClient(client)"
                                >
                                    <div class="font-medium truncate">{{ client.clientName }}</div>
                                    <div v-if="client.website || client.address" class="text-xs text-white-dark truncate">
                                        {{ client.website || client.address }}
                                    </div>
                                </button>
                                <div v-if="toolbarClientFilterLoading" class="px-3 py-3 text-sm text-white-dark">Loading clients...</div>
                                <div v-else-if="!toolbarClientFilterOptions.length" class="px-3 py-3 text-sm text-white-dark">No clients found.</div>
                                <div v-if="toolbarClientFilterLoadingMore" class="px-3 py-2 text-xs text-white-dark">Loading more...</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="lead-filter-card stat-summary-card stat-summary-card-email border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none min-w-[180px] flex-1 basis-[180px]">
                <div class="lead-filter-card-body">
                    <div class="lead-filter-card-label">Read</div>
                    <div ref="filterReadPickerRef" class="compact-picker lead-filter-control-wrap relative" @keydown.escape="filterReadPickerOpen = false">
                        <button
                            type="button"
                            class="form-input compact-picker-button text-left w-full ltr:pr-9 rtl:pl-9"
                            @click="toggleFilterReadPicker"
                        >
                            <span class="truncate" :class="hasActiveReadFilter ? 'text-dark dark:text-white-light font-medium' : 'text-white-dark'">
                                {{ filterReadLabel }}
                            </span>
                        </button>
                        <button
                            v-if="hasActiveReadFilter"
                            type="button"
                            class="lead-filter-clear-btn"
                            title="Clear read filter"
                            aria-label="Clear read filter"
                            @click.stop="clearReadFilter"
                        >
                            <span class="lead-filter-clear-icon" aria-hidden="true">×</span>
                        </button>
                        <div v-if="filterReadPickerOpen" ref="filterReadPickerMenuRef" class="compact-picker-menu lead-filter-dropdown-menu">
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': readFilter === '' }" @mousedown.prevent="selectReadFilter('')">All leads</button>
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': readFilter === 'unread' }" @mousedown.prevent="selectReadFilter('unread')">Unread only</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="lead-filter-card stat-summary-card stat-summary-card-unread border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none min-w-[180px] flex-1 basis-[180px]">
                <div class="lead-filter-card-body">
                    <div class="lead-filter-card-label">Priority</div>
                    <div ref="filterPriorityPickerRef" class="compact-picker lead-filter-control-wrap relative" @keydown.escape="filterPriorityPickerOpen = false">
                        <button
                            type="button"
                            class="form-input compact-picker-button text-left w-full ltr:pr-9 rtl:pl-9"
                            @click="toggleFilterPriorityPicker"
                        >
                            <span class="truncate" :class="hasActivePriorityFilter ? 'text-dark dark:text-white-light font-medium' : 'text-white-dark'">
                                {{ filterPriorityLabel }}
                            </span>
                        </button>
                        <button
                            v-if="hasActivePriorityFilter"
                            type="button"
                            class="lead-filter-clear-btn"
                            title="Clear priority filter"
                            aria-label="Clear priority filter"
                            @click.stop="clearPriorityFilter"
                        >
                            <span class="lead-filter-clear-icon" aria-hidden="true">×</span>
                        </button>
                        <div v-if="filterPriorityPickerOpen" ref="filterPriorityPickerMenuRef" class="compact-picker-menu lead-filter-dropdown-menu">
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': priorityFilter === '' }" @mousedown.prevent="selectPriorityFilter('')">All priorities</button>
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': priorityFilter === 'HIGH' }" @mousedown.prevent="selectPriorityFilter('HIGH')">High</button>
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': priorityFilter === 'NORMAL' }" @mousedown.prevent="selectPriorityFilter('NORMAL')">Normal</button>
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': priorityFilter === 'LOW' }" @mousedown.prevent="selectPriorityFilter('LOW')">Low</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="lead-filter-card stat-summary-card stat-summary-card-matching border border-[#e0e6ed] dark:border-[#1b2e4b] !shadow-none min-w-[180px] flex-1 basis-[180px]">
                <div class="lead-filter-card-body">
                    <div class="lead-filter-card-label">Source</div>
                    <div ref="filterSourcePickerRef" class="compact-picker lead-filter-control-wrap relative" @keydown.escape="filterSourcePickerOpen = false">
                        <button
                            type="button"
                            class="form-input compact-picker-button text-left w-full ltr:pr-9 rtl:pl-9"
                            @click="toggleFilterSourcePicker"
                        >
                            <span class="truncate" :class="hasActiveSourceFilter ? 'text-dark dark:text-white-light font-medium' : 'text-white-dark'">
                                {{ filterSourceLabel }}
                            </span>
                        </button>
                        <button
                            v-if="hasActiveSourceFilter"
                            type="button"
                            class="lead-filter-clear-btn"
                            title="Clear source filter"
                            aria-label="Clear source filter"
                            @click.stop="clearSourceFilter"
                        >
                            <span class="lead-filter-clear-icon" aria-hidden="true">×</span>
                        </button>
                        <div v-if="filterSourcePickerOpen" ref="filterSourcePickerMenuRef" class="compact-picker-menu lead-filter-dropdown-menu">
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': sourceFilter === '' }" @mousedown.prevent="selectSourceFilter('')">All sources</button>
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': sourceFilter === 'WEBSITE' }" @mousedown.prevent="selectSourceFilter('WEBSITE')">Website</button>
                            <button type="button" class="compact-picker-option" :class="{ 'is-selected': sourceFilter === 'EMAIL' }" @mousedown.prevent="selectSourceFilter('EMAIL')">Email</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <div class="panel crm-leads-pipeline px-0 pb-1.5 border-[#e0e6ed] dark:border-[#1b2e4b]">
            <div class="datatable">
                <div class="crm-leads-pipeline-header px-5 py-3 border-b border-[#e0e6ed] dark:border-[#1b2e4b]">
                    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div class="flex flex-wrap items-center gap-2 min-w-0">
                            <h5 class="font-semibold text-lg dark:text-white-light m-0">Pipeline</h5>
                            <span class="badge badge-outline-primary">{{ listSummaryLabel }}</span>
                        </div>
                        <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white-dark">
                            <span>
                                <span class="font-semibold text-primary tabular-nums">{{ totalItems }}</span> total
                            </span>
                            <span>
                                <span v-if="websiteAllLoading" class="text-white-dark">…</span>
                                <span v-else class="font-semibold text-info tabular-nums">{{ websiteCountDisplay }}</span>
                                website
                            </span>
                            <span>
                                <span v-if="emailAllLoading" class="text-white-dark">…</span>
                                <span v-else class="font-semibold text-success tabular-nums">{{ emailCountDisplay }}</span>
                                email
                            </span>
                            <span>
                                <span v-if="loading && newScope === 'all'" class="text-white-dark">…</span>
                                <span v-else class="font-semibold text-warning tabular-nums">{{ newCountDisplay }}</span>
                                unread
                            </span>
                        </div>
                    </div>
                </div>

                <div class="table-responsive crm-leads-table-wrap">
                    <table class="min-w-[1220px]">
                        <thead>
                            <tr>
                                <th>Lead Number</th>
                                <th>Name</th>
                                <th>Date &amp; Time</th>
                                <th>Client</th>
                                <th>Email</th>
                                <th>Phone</th>
                                <th>Location</th>
                                <th>Status</th>
                                <th>Priority</th>
                                <th>Source</th>
                                <th>Note</th>
                                <th>Bid</th>
                                <th class="text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-if="loading">
                                <td colspan="13" class="text-center py-10 text-white-dark">Loading leads…</td>
                            </tr>
                            <tr v-else-if="!leads.length">
                                <td colspan="13" class="text-center py-10 text-white-dark">
                                    {{ totalItems > 0 ? 'No leads on this page.' : 'No leads yet.' }}
                                </td>
                            </tr>
                            <template v-else>
                                <tr
                                    v-for="lead in leads"
                                    :key="lead.id"
                                    :class="[leadStatusRowClass(lead), { 'unread-lead-row': !lead.isOpened }]"
                                >
                                    <td class="whitespace-nowrap text-primary" :class="lead.isOpened ? 'font-semibold' : 'font-bold'">
                                        <button
                                            type="button"
                                            class="lead-number-link"
                                            :class="{ 'lead-number-link-unread': !lead.isOpened }"
                                            @click="openLeadDetailsPage(lead)"
                                        >
                                            #{{ lead.id }}
                                        </button>
                                    </td>
                                    <td class="whitespace-nowrap">
                                        <div class="flex items-start gap-2 min-w-[200px]">
                                            <div class="p-0.5 bg-white-dark/30 rounded-full w-max shrink-0">
                                                <img class="h-8 w-8 rounded-full object-cover" src="/assets/images/iconuser.png" alt="" />
                                            </div>
                                            <div class="min-w-0 flex-1">
                                                <div class="flex items-center gap-2" :class="lead.isOpened ? 'font-medium' : 'font-bold'">
                                                    <span class="truncate">{{ display(lead.name) }}</span>
                                                    <span v-if="!lead.isOpened" class="unread-dot" aria-label="Unread lead"></span>
                                                </div>
                                                <div class="mt-1.5">
                                                    <span class="badge lead-priority-pill" :class="priorityBadgeClass(lead.priorityLevel)">
                                                        {{ priorityLabel(lead.priorityLevel) }}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td class="whitespace-nowrap" :class="{ 'font-semibold': !lead.isOpened }">{{ leadDateTimeLabel(lead) }}</td>
                                    <td class="whitespace-nowrap" :class="{ 'font-semibold': !lead.isOpened }">{{ display(lead.clientName) }}</td>
                                    <td class="whitespace-nowrap">
                                        <a
                                            v-if="lead.email"
                                            :href="'mailto:' + lead.email"
                                            class="text-primary hover:underline"
                                            :class="{ 'font-semibold': !lead.isOpened }"
                                        >
                                            {{ lead.email }}
                                        </a>
                                        <span v-else class="text-white-dark">—</span>
                                    </td>
                                    <td class="whitespace-nowrap" :class="{ 'font-semibold': !lead.isOpened }">{{ display(lead.phone) }}</td>
                                    <td class="max-w-[160px]">
                                        <span class="line-clamp-2" :title="lead.location || ''" :class="{ 'font-semibold': !lead.isOpened }">{{ display(lead.location) }}</span>
                                    </td>
                                    <td class="whitespace-nowrap">
                                        <span class="badge crm-status-badge" :class="statusBadgeClass(lead.status)">{{ statusLabel(lead) }}</span>
                                    </td>
                                    <td class="whitespace-nowrap">
                                        <select
                                            class="form-select lead-priority-select"
                                            :value="normalizePriority(lead.priorityLevel)"
                                            :disabled="isUpdatingLeadPriority(lead.id)"
                                            @change="handleLeadPrioritySelect(lead, $event)"
                                        >
                                            <option value="HIGH">High</option>
                                            <option value="NORMAL">Normal</option>
                                            <option value="LOW">Low</option>
                                        </select>
                                    </td>
                                    <td class="whitespace-nowrap">
                                        <span class="badge badge-outline-dark">{{ sourceLabel(lead.source) }}</span>
                                    </td>
                                    <td class="max-w-[220px]">
                                        <template v-if="hasLeadPreviewContent(lead)">
                                            <button
                                                type="button"
                                                class="text-left w-full text-sm text-primary hover:underline line-clamp-2 focus:outline-none focus:ring-2 focus:ring-primary/40 rounded px-0.5 -mx-0.5"
                                                @click="openNoteModal(lead)"
                                                :class="{ 'font-semibold': !lead.isOpened }"
                                            >
                                                {{ lead.note }}
                                            </button>
                                            <span class="text-xs text-white-dark block mt-0.5">{{ notePreviewHint(lead) }}</span>
                                        </template>
                                        <span v-else class="text-sm text-white-dark">—</span>
                                    </td>
                                    <td class="whitespace-nowrap">
                                        <button
                                            v-if="lead.bidId"
                                            type="button"
                                            class="text-primary hover:underline"
                                            :class="{ 'font-semibold': !lead.isOpened }"
                                            @click="openBidDetailsPage(lead.bidId)"
                                        >
                                            {{ lead.bidName || `Bid #${lead.bidId}` }}
                                        </button>
                                        <span v-else class="text-white-dark">—</span>
                                    </td>
                                    <td class="whitespace-nowrap text-center">
                                        <button
                                            v-if="canConvertLeadToBid(lead)"
                                            type="button"
                                            class="btn btn-outline-primary btn-sm"
                                            :disabled="isConvertingLead(lead.id)"
                                            @click="openCreateBidModal(lead)"
                                        >
                                            {{ isConvertingLead(lead.id) ? 'Converting...' : 'Convert to Bid' }}
                                        </button>
                                        <span v-else class="text-sm text-white-dark">—</span>
                                    </td>
                                </tr>
                            </template>
                        </tbody>
                    </table>
                </div>

                <div class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mt-4 px-5 pb-1">
                    <div class="text-sm text-white-dark">
                        Showing {{ rangeStart }} to {{ rangeEnd }} of {{ totalItems }} entries
                    </div>
                    <div class="flex flex-wrap gap-2">
                        <button
                            type="button"
                            class="btn btn-outline-primary px-3 py-1.5"
                            :disabled="pageNumber <= 0 || loading"
                            @click="goToPage(pageNumber - 1)"
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            class="btn btn-outline-primary px-3 py-1.5"
                            :disabled="!canGoNext || loading"
                            @click="goToPage(pageNumber + 1)"
                        >
                            Next
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Note / message viewer -->
        <TransitionRoot appear :show="!!noteModalLead" as="template">
            <Dialog as="div" class="relative z-[51]" @close="closeNoteModal">
                <TransitionChild
                    as="template"
                    enter="duration-300 ease-out"
                    enter-from="opacity-0"
                    enter-to="opacity-100"
                    leave="duration-200 ease-in"
                    leave-from="opacity-100"
                    leave-to="opacity-0"
                >
                    <DialogOverlay class="fixed inset-0 bg-[black]/60" />
                </TransitionChild>

                <div class="fixed inset-0 overflow-hidden">
                    <div class="flex min-h-full items-center justify-center px-4 py-6">
                        <TransitionChild
                            as="template"
                            enter="duration-300 ease-out"
                            enter-from="opacity-0 scale-95"
                            enter-to="opacity-100 scale-100"
                            leave="duration-200 ease-in"
                            leave-from="opacity-100 scale-100"
                            leave-to="opacity-0 scale-95"
                        >
                            <DialogPanel
                                class="panel border border-[#e0e6ed] dark:border-[#1b2e4b] p-0 rounded-lg overflow-hidden w-full max-w-3xl max-h-[calc(100vh-3rem)] flex flex-col text-black dark:text-white-dark shadow-lg"
                            >
                                <div class="flex items-start justify-between gap-3 bg-[#fbfbfb] dark:bg-[#121c2c] px-5 py-3 border-b border-[#e0e6ed] dark:border-[#1b2e4b]">
                                    <div>
                                        <h3 class="text-lg font-semibold m-0">{{ noteModalTitle }}</h3>
                                        <p class="text-sm text-white-dark m-0 mt-0.5">
                                            {{ noteModalSubtitle }}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        class="shrink-0 text-gray-400 hover:text-primary dark:hover:text-white-light outline-none p-1"
                                        aria-label="Close"
                                        @click="closeNoteModal"
                                    >
                                        <icon-x class="w-5 h-5" />
                                    </button>
                                </div>

                                <div class="p-5 flex-1 min-h-0 overflow-y-auto">
                                    <!-- Email layout -->
                                    <div v-if="noteModalKind === 'email'" class="space-y-4">
                                        <div class="grid gap-2 text-sm">
                                            <div class="flex flex-wrap gap-x-2 border-b border-[#ebedf2] dark:border-[#191e3a] pb-2">
                                                <span class="text-white-dark font-semibold uppercase w-14 shrink-0">From</span>
                                                <span class="text-dark dark:text-white-light break-all">{{ emailFromLine }}</span>
                                            </div>
                                            <div class="flex flex-wrap gap-x-2 border-b border-[#ebedf2] dark:border-[#191e3a] pb-2">
                                                <span class="text-white-dark font-semibold uppercase w-14 shrink-0">To</span>
                                                <span class="text-dark dark:text-white-light">Company (inbound lead)</span>
                                            </div>
                                            <div class="flex flex-wrap gap-x-2 items-baseline">
                                                <span class="text-white-dark font-semibold uppercase w-14 shrink-0">Subject</span>
                                                <span class="font-semibold text-dark dark:text-white-light break-words">{{ emailSubjectLine }}</span>
                                            </div>
                                        </div>
                                        <div>
                                            <div class="text-xs font-semibold uppercase text-white-dark mb-2">Message</div>
                                            <div
                                                class="rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/30 dark:bg-dark/40 p-4 text-sm leading-relaxed whitespace-pre-wrap break-words overflow-x-auto"
                                            >
                                                {{ emailMessageBody || '—' }}
                                            </div>
                                        </div>
                                    </div>

                                    <!-- Website / generic message -->
                                    <div v-else-if="noteModalKind === 'website'" class="space-y-3">
                                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                            <div>
                                                <div class="text-xs font-semibold uppercase text-white-dark mb-1">Name</div>
                                                <div class="break-words">{{ displayLeadField(noteModalLead?.name) }}</div>
                                            </div>
                                            <div>
                                                <div class="text-xs font-semibold uppercase text-white-dark mb-1">Email</div>
                                                <div class="break-words">{{ displayLeadField(noteModalLead?.email) }}</div>
                                            </div>
                                            <div>
                                                <div class="text-xs font-semibold uppercase text-white-dark mb-1">Phone</div>
                                                <div class="break-words">{{ displayLeadField(noteModalLead?.phone) }}</div>
                                            </div>
                                            <div>
                                                <div class="text-xs font-semibold uppercase text-white-dark mb-1">Where is your home located?</div>
                                                <div class="break-words">{{ displayLeadField(noteModalLead?.location) }}</div>
                                            </div>
                                            <div>
                                                <div class="text-xs font-semibold uppercase text-white-dark mb-1">Do you have a budget in mind for the project?</div>
                                                <div class="break-words">{{ displayLeadField(noteModalLead?.projectBudget) }}</div>
                                            </div>
                                            <div>
                                                <div class="text-xs font-semibold uppercase text-white-dark mb-1">When are you hoping to begin the project?</div>
                                                <div class="break-words">{{ displayLeadField(noteModalLead?.projectStartDate) }}</div>
                                            </div>
                                            <div>
                                                <div class="text-xs font-semibold uppercase text-white-dark mb-1">Do you have a contractor secured?</div>
                                                <div class="break-words">{{ booleanDisplay(noteModalLead?.hasContractor) }}</div>
                                            </div>
                                            <div>
                                                <div class="text-xs font-semibold uppercase text-white-dark mb-1">How did you hear about us?</div>
                                                <div class="break-words">{{ displayLeadField(noteModalLead?.referralSource) }}</div>
                                            </div>
                                            <div class="md:col-span-2">
                                                <div class="text-xs font-semibold uppercase text-white-dark mb-1">Email Subject</div>
                                                <div class="break-words">{{ displayLeadField(noteModalLead?.subject) }}</div>
                                            </div>
                                        </div>
                                        <div>
                                            <div class="text-xs font-semibold uppercase text-white-dark mb-1">Tell us a little bit about your project.</div>
                                            <div
                                                class="rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/30 dark:bg-dark/40 p-4 text-sm leading-relaxed whitespace-pre-wrap break-words overflow-x-auto"
                                            >
                                                {{ displayLeadField(noteModalLead?.note) }}
                                            </div>
                                        </div>
                                    </div>
                                    <div v-else class="space-y-2">
                                        <div class="text-xs font-semibold uppercase text-white-dark">Note</div>
                                        <div
                                            class="rounded-md border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white-light/30 dark:bg-dark/40 p-4 text-sm leading-relaxed whitespace-pre-wrap break-words overflow-x-auto"
                                        >
                                            {{ websiteOrGenericBody }}
                                        </div>
                                    </div>
                                </div>

                                <div class="px-5 py-3 border-t border-[#e0e6ed] dark:border-[#1b2e4b] bg-[#fbfbfb] dark:bg-[#121c2c] flex justify-end shrink-0">
                                    <button type="button" class="btn btn-primary" @click="closeNoteModal">Close</button>
                                </div>
                            </DialogPanel>
                        </TransitionChild>
                    </div>
                </div>
            </Dialog>
        </TransitionRoot>

        <TransitionRoot appear :show="createLeadModalOpen" as="template">
            <Dialog as="div" class="relative z-[52]" @close="closeCreateLeadModal">
                <TransitionChild
                    as="template"
                    enter="duration-300 ease-out"
                    enter-from="opacity-0"
                    enter-to="opacity-100"
                    leave="duration-200 ease-in"
                    leave-from="opacity-100"
                    leave-to="opacity-0"
                >
                    <DialogOverlay class="fixed inset-0 bg-[black]/60" />
                </TransitionChild>

                <div class="fixed inset-0 overflow-y-auto">
                    <div class="flex min-h-full items-center justify-center px-4 py-8">
                        <TransitionChild
                            as="template"
                            enter="duration-300 ease-out"
                            enter-from="opacity-0 scale-95"
                            enter-to="opacity-100 scale-100"
                            leave="duration-200 ease-in"
                            leave-from="opacity-100 scale-100"
                            leave-to="opacity-0 scale-95"
                        >
                            <DialogPanel class="panel border border-[#e0e6ed] dark:border-[#1b2e4b] p-0 rounded-lg overflow-hidden w-full max-w-4xl max-h-[calc(100vh-3rem)] flex flex-col text-black dark:text-white-dark shadow-lg">
                                <div class="flex items-start justify-between gap-3 bg-[#fbfbfb] dark:bg-[#121c2c] px-5 py-3 border-b border-[#e0e6ed] dark:border-[#1b2e4b]">
                                    <div>
                                        <h3 class="text-lg font-semibold m-0">Create Lead</h3>
                                        <p class="text-sm text-white-dark m-0 mt-0.5">Add a new lead to the pipeline.</p>
                                    </div>
                                    <button
                                        type="button"
                                        class="shrink-0 text-gray-400 hover:text-primary dark:hover:text-white-light outline-none p-1"
                                        aria-label="Close"
                                        :disabled="creatingLead"
                                        @click="closeCreateLeadModal"
                                    >
                                        <icon-x class="w-5 h-5" />
                                    </button>
                                </div>

                                <div class="create-lead-body p-5 overflow-y-auto space-y-4">
                                    <section class="create-lead-section">
                                        <h4 class="create-lead-section-title">Contact</h4>
                                        <div class="create-lead-grid">
                                            <div class="create-lead-field">
                                                <label class="create-lead-label" for="create-lead-name">Name</label>
                                                <input
                                                    id="create-lead-name"
                                                    v-model.trim="createLeadForm.name"
                                                    type="text"
                                                    class="form-input"
                                                    placeholder="Full name"
                                                />
                                            </div>
                                            <div class="create-lead-field">
                                                <label class="create-lead-label" for="create-lead-email">
                                                    Email <span class="text-danger">*</span>
                                                </label>
                                                <input
                                                    id="create-lead-email"
                                                    v-model.trim="createLeadForm.email"
                                                    type="email"
                                                    class="form-input"
                                                    placeholder="email@example.com"
                                                    required
                                                />
                                            </div>
                                            <div class="create-lead-field">
                                                <label class="create-lead-label" for="create-lead-phone">Phone</label>
                                                <input
                                                    id="create-lead-phone"
                                                    v-model.trim="createLeadForm.phone"
                                                    type="text"
                                                    class="form-input"
                                                    placeholder="Phone number"
                                                />
                                            </div>
                                            <div class="create-lead-field">
                                                <label class="create-lead-label">
                                                    Client <span class="text-danger">*</span>
                                                </label>
                                                <div v-if="!manualClientNameEntry" ref="clientPickerRootRef" class="relative" @keydown.escape="clientPickerOpen = false">
                                                    <input
                                                        :value="createLeadForm.clientName"
                                                        type="text"
                                                        class="form-input"
                                                        placeholder="Select client"
                                                        readonly
                                                        @click="openClientPicker"
                                                        @focus="openClientPicker"
                                                    />
                                                    <div
                                                        v-if="clientPickerOpen"
                                                        class="absolute z-50 mt-1 w-full rounded-xl border border-[#e0e6ed] dark:border-[#1b2e4b] bg-white dark:bg-[#0e1726] shadow-xl overflow-hidden"
                                                    >
                                                        <div class="p-2 border-b border-[#ebedf2] dark:border-[#1b2e4b]">
                                                            <input
                                                                v-model.trim="clientSearchTerm"
                                                                type="text"
                                                                class="form-input !mb-0"
                                                                placeholder="Search clients"
                                                                @click.stop
                                                            />
                                                        </div>
                                                        <div
                                                            ref="clientPickerScrollRef"
                                                            class="max-h-56 overflow-y-auto"
                                                            @scroll.passive="handleClientListScroll"
                                                        >
                                                            <button
                                                                v-for="client in clientOptions"
                                                                :key="client.id"
                                                                type="button"
                                                                class="w-full text-left px-3 py-2.5 border-b border-[#f1f3f6] dark:border-[#1b2e4b] hover:bg-primary/5 dark:hover:bg-primary/10 transition-colors"
                                                                @click="selectExistingClient(client)"
                                                            >
                                                                <div class="font-medium truncate">{{ client.clientName }}</div>
                                                                <div v-if="client.website || client.address" class="text-xs text-white-dark truncate">
                                                                    {{ client.website || client.address }}
                                                                </div>
                                                            </button>

                                                            <div v-if="clientListLoading" class="px-3 py-3 text-sm text-white-dark">Loading...</div>
                                                            <div v-else-if="!clientOptions.length" class="px-3 py-3 text-sm text-white-dark">No clients found.</div>

                                                            <div v-if="clientListLoadingMore" class="px-3 py-2 text-xs text-white-dark">Loading more...</div>
                                                        </div>
                                                        <div class="border-t border-[#ebedf2] dark:border-[#1b2e4b] bg-white dark:bg-[#0e1726]">
                                                            <button
                                                                type="button"
                                                                class="w-full text-left px-3 py-2.5 font-semibold text-primary hover:bg-primary/10 transition-colors"
                                                                @click="enableManualClientNameEntry"
                                                            >
                                                                + New client
                                                            </button>
                                                        </div>
                                                        <div class="px-3 py-2 text-[11px] text-white-dark border-t border-[#ebedf2] dark:border-[#1b2e4b]">
                                                            {{ clientOptions.length }} / {{ clientTotalItems }}
                                                        </div>
                                                    </div>
                                                </div>
                                                <div v-else class="space-y-1.5">
                                                    <input
                                                        v-model.trim="createLeadForm.clientName"
                                                        type="text"
                                                        class="form-input"
                                                        placeholder="New client name"
                                                    />
                                                    <button type="button" class="text-xs text-primary hover:underline" @click="switchToExistingClientMode">
                                                        Pick existing client
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </section>

                                    <section class="create-lead-section">
                                        <h4 class="create-lead-section-title">Project</h4>
                                        <div class="create-lead-grid">
                                            <div class="create-lead-field create-lead-field-full">
                                                <label class="create-lead-label" for="create-lead-location">Home location</label>
                                                <input
                                                    id="create-lead-location"
                                                    v-model.trim="createLeadForm.location"
                                                    type="text"
                                                    class="form-input"
                                                    placeholder="City or area"
                                                />
                                            </div>
                                            <div class="create-lead-field create-lead-field-full">
                                                <label class="create-lead-label" for="create-lead-note">About the project</label>
                                                <textarea
                                                    id="create-lead-note"
                                                    v-model.trim="createLeadForm.note"
                                                    rows="3"
                                                    class="form-textarea min-h-[5.5rem] resize-y"
                                                    placeholder="Scope and goals"
                                                ></textarea>
                                            </div>
                                            <div class="create-lead-field">
                                                <label class="create-lead-label" for="create-lead-budget">Budget</label>
                                                <input
                                                    id="create-lead-budget"
                                                    v-model.trim="createLeadForm.projectBudget"
                                                    type="text"
                                                    class="form-input"
                                                    placeholder="$40,000"
                                                />
                                            </div>
                                            <div class="create-lead-field">
                                                <label class="create-lead-label" for="create-lead-start">Preferred start</label>
                                                <input
                                                    id="create-lead-start"
                                                    v-model.trim="createLeadForm.projectStartDate"
                                                    type="text"
                                                    class="form-input"
                                                    placeholder="Spring 2026"
                                                />
                                            </div>
                                            <div class="create-lead-field">
                                                <label class="create-lead-label" for="create-lead-referral">Referral source</label>
                                                <select
                                                    id="create-lead-referral"
                                                    v-model="referralSourceChoice"
                                                    class="form-select w-full"
                                                >
                                                    <option value="" disabled hidden>Select source</option>
                                                    <option v-for="option in REFERRAL_SOURCE_OPTIONS" :key="option" :value="option">
                                                        {{ option }}
                                                    </option>
                                                    <option value="Other">Other</option>
                                                </select>
                                            </div>
                                            <div class="create-lead-field flex items-end">
                                                <label class="create-lead-check">
                                                    <input v-model="createLeadForm.hasContractor" type="checkbox" class="form-checkbox" />
                                                    <span>Contractor secured</span>
                                                </label>
                                            </div>
                                        </div>
                                    </section>

                                    <section class="create-lead-section create-lead-section-compact">
                                        <h4 class="create-lead-section-title">Email (optional)</h4>
                                        <div class="create-lead-field create-lead-field-full">
                                            <label class="create-lead-label" for="create-lead-subject">Subject</label>
                                            <input
                                                id="create-lead-subject"
                                                v-model.trim="createLeadForm.subject"
                                                type="text"
                                                class="form-input"
                                                placeholder="Inquiry subject"
                                            />
                                        </div>
                                    </section>
                                </div>

                                <div class="px-5 py-3 border-t border-[#e0e6ed] dark:border-[#1b2e4b] bg-[#fbfbfb] dark:bg-[#121c2c] flex justify-end gap-2 shrink-0">
                                    <button type="button" class="btn btn-outline-primary" :disabled="creatingLead" @click="resetCreateLeadForm">
                                        Clear
                                    </button>
                                    <button type="button" class="btn btn-outline-primary" :disabled="creatingLead" @click="closeCreateLeadModal">
                                        Cancel
                                    </button>
                                    <button type="button" class="btn btn-primary" :disabled="creatingLead" @click="submitCreateLead">
                                        {{ creatingLead ? 'Saving...' : 'Create Lead' }}
                                    </button>
                                </div>
                            </DialogPanel>
                        </TransitionChild>
                    </div>
                </div>
            </Dialog>
        </TransitionRoot>

        <TransitionRoot appear :show="!!createBidModalLead" as="template">
            <Dialog as="div" class="relative z-[52]" @close="closeCreateBidModal">
                <TransitionChild
                    as="template"
                    enter="duration-300 ease-out"
                    enter-from="opacity-0"
                    enter-to="opacity-100"
                    leave="duration-200 ease-in"
                    leave-from="opacity-100"
                    leave-to="opacity-0"
                >
                    <DialogOverlay class="fixed inset-0 bg-[black]/60" />
                </TransitionChild>

                <div class="fixed inset-0 overflow-y-auto">
                    <div class="flex min-h-full items-center justify-center px-4 py-8">
                        <TransitionChild
                            as="template"
                            enter="duration-300 ease-out"
                            enter-from="opacity-0 scale-95"
                            enter-to="opacity-100 scale-100"
                            leave="duration-200 ease-in"
                            leave-from="opacity-100 scale-100"
                            leave-to="opacity-0 scale-95"
                        >
                            <DialogPanel class="panel border border-[#e0e6ed] dark:border-[#1b2e4b] p-0 rounded-lg overflow-hidden w-full max-w-lg flex flex-col text-black dark:text-white-dark shadow-lg">
                                <div class="flex items-start justify-between gap-3 bg-[#fbfbfb] dark:bg-[#121c2c] px-5 py-3 border-b border-[#e0e6ed] dark:border-[#1b2e4b]">
                                    <div>
                                        <h3 class="text-lg font-semibold m-0">Create Bid</h3>
                                        <p class="text-sm text-white-dark m-0 mt-0.5">
                                            Convert lead
                                            <span class="font-semibold">{{ createBidModalLead?.name || createBidModalLead?.email || `#${createBidModalLead?.id}` }}</span>
                                            into a bid.
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        class="shrink-0 text-gray-400 hover:text-primary dark:hover:text-white-light outline-none p-1"
                                        aria-label="Close"
                                        :disabled="creatingBid"
                                        @click="closeCreateBidModal"
                                    >
                                        <icon-x class="w-5 h-5" />
                                    </button>
                                </div>

                                <div class="p-5 space-y-4">
                                    <label class="inline-flex items-center gap-2 cursor-pointer">
                                        <input v-model="createBidForm.receivedPinterestImages" type="checkbox" class="form-checkbox" />
                                        <span class="text-sm font-semibold">Received Pinterest images from client</span>
                                    </label>
                                </div>

                                <div class="flex items-center justify-end gap-3 px-5 py-4 border-t border-[#e0e6ed] dark:border-[#1b2e4b]">
                                    <button type="button" class="btn btn-outline-primary" :disabled="creatingBid" @click="closeCreateBidModal">
                                        Cancel
                                    </button>
                                    <button type="button" class="btn btn-primary" :disabled="creatingBid" @click="submitCreateBid">
                                        {{ creatingBid ? 'Creating...' : 'Create Bid' }}
                                    </button>
                                </div>
                            </DialogPanel>
                        </TransitionChild>
                    </div>
                </div>
            </Dialog>
        </TransitionRoot>

    </div>
</template>

<script lang="ts" setup>
import { ref, reactive, computed, onMounted, watch, onBeforeUnmount, nextTick } from 'vue';
import { useRoute, useRouter, type LocationQueryRaw } from 'vue-router';
import { TransitionRoot, TransitionChild, Dialog, DialogPanel, DialogOverlay } from '@headlessui/vue';
import Swal from 'sweetalert2';
import api from '@/services/request-interceptor';
import websocketService from '@/services/websocket.service';
import { useMeta } from '@/composables/use-meta';
import type { CreateBidRequest, PriorityLevel } from '@/types/bid';
import type { LeadResponse } from '@/types/lead';
import {
    booleanDisplay,
    displayLeadField,
    leadMatchesListFilters,
    mapApiLead,
    normalizeLeadPriority,
    parseLeadListing,
    type LeadListFilterContext,
} from '@/utils/lead-api';
import { isEmailSource, isWebsiteSource, parseEmailNote } from '@/utils/lead-note';
import { formatUtcIsoForLocalDisplay } from '@/utils/utc-datetime';
import IconX from '@/components/icon/icon-x.vue';

useMeta({ title: 'CRM · Leads' });

const router = useRouter();
const route = useRoute();
const leads = ref<LeadResponse[]>([]);
const totalItems = ref(0);
const totalUnopenedItems = ref(0);
const loading = ref(false);
const search = ref('');
const readFilter = ref('');
const priorityFilter = ref('');
const sourceFilter = ref('');
const filterReadPickerOpen = ref(false);
const filterPriorityPickerOpen = ref(false);
const filterSourcePickerOpen = ref(false);
const filterReadPickerRef = ref<HTMLElement | null>(null);
const filterReadPickerMenuRef = ref<HTMLElement | null>(null);
const filterPriorityPickerRef = ref<HTMLElement | null>(null);
const filterPriorityPickerMenuRef = ref<HTMLElement | null>(null);
const filterSourcePickerRef = ref<HTMLElement | null>(null);
const filterSourcePickerMenuRef = ref<HTMLElement | null>(null);
const clientNameFilter = ref('');
const toolbarClientFilterRootRef = ref<HTMLElement | null>(null);
const toolbarClientFilterScrollRef = ref<HTMLElement | null>(null);
const toolbarClientFilterOpen = ref(false);
const toolbarClientFilterOptions = ref<ClientPickerItem[]>([]);
const toolbarClientFilterTotalItems = ref(0);
const toolbarClientFilterPageNumber = ref(0);
const toolbarClientFilterLoading = ref(false);
const toolbarClientFilterLoadingMore = ref(false);
const selectedToolbarClient = ref<ClientPickerItem | null>(null);
const pageNumber = ref(0);
const pageSize = ref(10);
const convertingLeadIds = ref<number[]>([]);
const updatingLeadPriorityIds = ref<number[]>([]);
const currentOwnerId = ref<number | null>(null);
let leadsRealtimeSubscription: { unsubscribe: () => void } | null = null;

let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let toolbarClientFilterDebounceTimer: ReturnType<typeof setTimeout> | null = null;

const noteModalLead = ref<LeadResponse | null>(null);
const createLeadModalOpen = ref(false);
const creatingLead = ref(false);
const createBidModalLead = ref<LeadResponse | null>(null);
const creatingBid = ref(false);
const createBidForm = reactive({
    receivedPinterestImages: false,
});
const CLIENT_PAGE_SIZE = 10;
type ClientPickerItem = {
    id: number;
    clientName: string;
    website: string | null;
    address: string | null;
};
const clientPickerRootRef = ref<HTMLElement | null>(null);
const clientPickerScrollRef = ref<HTMLElement | null>(null);
const clientPickerOpen = ref(false);
const manualClientNameEntry = ref(false);
const clientSearchTerm = ref('');
const clientOptions = ref<ClientPickerItem[]>([]);
const clientTotalItems = ref(0);
const clientPageNumber = ref(0);
const clientListLoading = ref(false);
const clientListLoadingMore = ref(false);
let clientSearchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
const REFERRAL_SOURCE_OPTIONS = ['Instagram', 'Pinterest', 'Google', 'Referral', 'Redfin/Zillow'] as const;

const createLeadForm = reactive({
    name: '',
    email: '',
    phone: '',
    clientName: '',
    location: '',
    note: '',
    projectBudget: '',
    subject: '',
    projectStartDate: '',
    hasContractor: false,
});

const referralSourceChoice = ref('');

function resetReferralSourceFields() {
    referralSourceChoice.value = '';
}

const openNoteModal = async (lead: LeadResponse) => {
    if (!hasLeadPreviewContent(lead)) return;
    let selectedLead = lead;
    if (!lead.isOpened) {
        await markLeadOpened(lead);
        selectedLead = leads.value.find((item) => item.id === lead.id) || { ...lead, isOpened: true };
    }
    noteModalLead.value = selectedLead;
};

const closeNoteModal = () => {
    noteModalLead.value = null;
};

const resetCreateLeadForm = () => {
    createLeadForm.name = '';
    createLeadForm.email = '';
    createLeadForm.phone = '';
    createLeadForm.clientName = '';
    createLeadForm.location = '';
    createLeadForm.note = '';
    createLeadForm.projectBudget = '';
    createLeadForm.subject = '';
    createLeadForm.projectStartDate = '';
    createLeadForm.hasContractor = false;
    resetReferralSourceFields();
};

const openCreateLeadModal = () => {
    resetCreateLeadForm();
    resetClientPickerState();
    createLeadModalOpen.value = true;
    void loadClientOptions(true, true);
};

const closeCreateLeadModal = () => {
    if (creatingLead.value) return;
    createLeadModalOpen.value = false;
    clientPickerOpen.value = false;
};

const hasMoreClientOptions = computed(() => clientOptions.value.length < clientTotalItems.value);

function resetClientPickerState() {
    clientPickerOpen.value = false;
    manualClientNameEntry.value = false;
    clientSearchTerm.value = '';
    clientOptions.value = [];
    clientTotalItems.value = 0;
    clientPageNumber.value = 0;
    clientListLoading.value = false;
    clientListLoadingMore.value = false;
}

function mapClientPickerItem(raw: Record<string, unknown>): ClientPickerItem {
    const r = raw as Record<string, any>;
    return {
        id: Number(r.id),
        clientName: String(r.clientName ?? r.client_name ?? '').trim(),
        website: r.website ? String(r.website).trim() : null,
        address: r.address ? String(r.address).trim() : null,
    };
}

function parseClientsListing(data: unknown): { clients: ClientPickerItem[]; totalItems: number } {
    if (Array.isArray(data)) {
        const clients = data
            .map((item) => mapClientPickerItem(item as Record<string, unknown>))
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
        .map((item: unknown) => mapClientPickerItem(item as Record<string, unknown>))
        .filter((item: ClientPickerItem) => Number.isFinite(item.id) && item.id > 0 && item.clientName);
    const totalRaw = root.totalItems ?? root.total_elements ?? root.totalElements ?? root.total ?? clients.length;
    const totalItems = Number(totalRaw);
    return { clients, totalItems: Number.isFinite(totalItems) ? totalItems : clients.length };
}

async function loadClientOptions(reset = false, silent = false) {
    if (reset) {
        clientPageNumber.value = 0;
    } else if (!hasMoreClientOptions.value || clientListLoading.value || clientListLoadingMore.value) {
        return;
    }

    const nextPage = reset ? 0 : clientPageNumber.value + 1;
    if (reset) clientListLoading.value = true;
    else clientListLoadingMore.value = true;

    try {
        const params: Record<string, string | number> = {
            pageNumber: nextPage,
            pageSize: CLIENT_PAGE_SIZE,
        };
        const term = clientSearchTerm.value.trim();
        if (term) params.searchTerm = term;
        const { data } = await api.get<unknown>('/api/v1/clients', { params });
        const parsed = parseClientsListing(data);
        clientTotalItems.value = parsed.totalItems;
        if (reset) {
            clientOptions.value = parsed.clients;
        } else {
            const seen = new Set(clientOptions.value.map((item) => item.id));
            const appended = parsed.clients.filter((item) => !seen.has(item.id));
            clientOptions.value = [...clientOptions.value, ...appended];
        }
        clientPageNumber.value = nextPage;
    } catch (error) {
        console.error('Error loading clients list:', error);
        if (!silent) {
            toast.fire({ icon: 'error', title: 'Could not load clients list.' });
        }
    } finally {
        clientListLoading.value = false;
        clientListLoadingMore.value = false;
    }
}

const hasMoreToolbarClientOptions = computed(() => toolbarClientFilterOptions.value.length < toolbarClientFilterTotalItems.value);

async function loadToolbarClientFilterOptions(reset = false, silent = false) {
    if (reset) {
        toolbarClientFilterPageNumber.value = 0;
    } else if (
        !hasMoreToolbarClientOptions.value ||
        toolbarClientFilterLoading.value ||
        toolbarClientFilterLoadingMore.value
    ) {
        return;
    }

    const nextPage = reset ? 0 : toolbarClientFilterPageNumber.value + 1;
    if (reset) toolbarClientFilterLoading.value = true;
    else toolbarClientFilterLoadingMore.value = true;

    try {
        const params: Record<string, string | number> = {
            pageNumber: nextPage,
            pageSize: CLIENT_PAGE_SIZE,
        };
        const term = clientNameFilter.value.trim();
        if (term) params.searchTerm = term;
        const { data } = await api.get<unknown>('/api/v1/clients', { params });
        const parsed = parseClientsListing(data);
        toolbarClientFilterTotalItems.value = parsed.totalItems;
        if (reset) {
            toolbarClientFilterOptions.value = parsed.clients;
        } else {
            const seen = new Set(toolbarClientFilterOptions.value.map((item) => item.id));
            const appended = parsed.clients.filter((item) => !seen.has(item.id));
            toolbarClientFilterOptions.value = [...toolbarClientFilterOptions.value, ...appended];
        }
        toolbarClientFilterPageNumber.value = nextPage;
    } catch (error) {
        console.error('Error loading toolbar clients list:', error);
        if (!silent) {
            toast.fire({ icon: 'error', title: 'Could not load clients list.' });
        }
    } finally {
        toolbarClientFilterLoading.value = false;
        toolbarClientFilterLoadingMore.value = false;
    }
}

async function openToolbarClientFilterDropdown() {
    if (selectedToolbarClient.value) return;
    toolbarClientFilterOpen.value = true;
    if (!toolbarClientFilterOptions.value.length) {
        await loadToolbarClientFilterOptions(true, true);
    }
}

function selectToolbarClient(client: ClientPickerItem) {
    selectedToolbarClient.value = client;
    clientNameFilter.value = client.clientName;
    toolbarClientFilterOpen.value = false;
    syncToolbarClientIdInUrl(client.id);
    pageNumber.value = 0;
    void loadLeads();
    void refreshAllAggregates();
}

function clearToolbarClientSelection() {
    selectedToolbarClient.value = null;
    clientNameFilter.value = '';
    toolbarClientFilterOpen.value = false;
    syncToolbarClientIdInUrl(null);
    toolbarClientFilterOptions.value = [];
    toolbarClientFilterTotalItems.value = 0;
    toolbarClientFilterPageNumber.value = 0;
    pageNumber.value = 0;
    void loadLeads();
    void refreshAllAggregates();
}

function handleToolbarClientFilterScroll(event: Event) {
    if (
        toolbarClientFilterLoading.value ||
        toolbarClientFilterLoadingMore.value ||
        !hasMoreToolbarClientOptions.value
    ) {
        return;
    }
    const element = event.target as HTMLElement | null;
    if (!element) return;
    const threshold = 24;
    const distanceToBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
    if (distanceToBottom <= threshold) {
        void loadToolbarClientFilterOptions(false, true);
    }
}

async function openClientPicker() {
    if (manualClientNameEntry.value) return;
    clientPickerOpen.value = true;
    if (!clientOptions.value.length) {
        await loadClientOptions(true, true);
    }
}

function selectExistingClient(client: ClientPickerItem) {
    createLeadForm.clientName = client.clientName;
    manualClientNameEntry.value = false;
    clientPickerOpen.value = false;
}

function enableManualClientNameEntry() {
    createLeadForm.clientName = '';
    clientPickerOpen.value = false;
    manualClientNameEntry.value = true;
}

async function switchToExistingClientMode() {
    manualClientNameEntry.value = false;
    await openClientPicker();
}

function handleClientListScroll(event: Event) {
    if (clientListLoading.value || clientListLoadingMore.value || !hasMoreClientOptions.value) return;
    const element = event.target as HTMLElement | null;
    if (!element) return;
    const threshold = 24;
    const distanceToBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
    if (distanceToBottom <= threshold) {
        void loadClientOptions(false, true);
    }
}

function handleClientPickerOutsideClick(event: MouseEvent) {
    if (!clientPickerOpen.value) return;
    const target = event.target as Node | null;
    if (target && clientPickerRootRef.value?.contains(target)) return;
    clientPickerOpen.value = false;
}

function handleToolbarClientFilterOutsideClick(event: MouseEvent) {
    const target = event.target as Node | null;
    if (filterReadPickerOpen.value && !(target && filterReadPickerRef.value?.contains(target))) {
        filterReadPickerOpen.value = false;
    }
    if (filterPriorityPickerOpen.value && !(target && filterPriorityPickerRef.value?.contains(target))) {
        filterPriorityPickerOpen.value = false;
    }
    if (filterSourcePickerOpen.value && !(target && filterSourcePickerRef.value?.contains(target))) {
        filterSourcePickerOpen.value = false;
    }
    if (!toolbarClientFilterOpen.value) return;
    if (target && toolbarClientFilterRootRef.value?.contains(target)) return;
    toolbarClientFilterOpen.value = false;
}

function parseClientIdQuery(value: unknown): number | null {
    const raw = Array.isArray(value) ? value[0] : value;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parseUnreadQuery(value: unknown): boolean {
    const raw = Array.isArray(value) ? value[0] : value;
    const normalized = String(raw ?? '')
        .trim()
        .toLowerCase();
    return normalized === '1' || normalized === 'true' || normalized === 'unread' || normalized === 'yes';
}

function syncToolbarClientIdInUrl(clientId: number | null) {
    const nextQuery: LocationQueryRaw = { ...route.query };
    if (clientId && Number.isFinite(clientId) && clientId > 0) {
        nextQuery.clientId = String(clientId);
    } else {
        delete nextQuery.clientId;
    }
    void router.replace({ path: route.path, query: nextQuery });
}

function syncUnreadFilterInUrl(unreadOnly: boolean) {
    const nextQuery: LocationQueryRaw = { ...route.query };
    if (unreadOnly) {
        nextQuery.unread = '1';
    } else {
        delete nextQuery.unread;
    }
    void router.replace({ path: route.path, query: nextQuery });
}

const hasReadableNote = (lead: LeadResponse) => !!(lead.note && String(lead.note).trim());

const hasLeadPreviewContent = (lead: LeadResponse) => {
    if (hasReadableNote(lead)) return true;
    if (isWebsiteSource(lead.source)) {
        return !!(
            lead.name?.trim() ||
            lead.email?.trim() ||
            lead.phone?.trim() ||
            lead.location?.trim() ||
            lead.projectBudget?.trim() ||
            lead.projectStartDate?.trim() ||
            lead.referralSource?.trim() ||
            lead.subject?.trim() ||
            typeof lead.hasContractor === 'boolean'
        );
    }
    if (isEmailSource(lead.source) && lead.subject?.trim()) return true;
    return false;
};
const formatSource = (value: string | null | undefined) => {
    const raw = String(value || '').trim();
    if (!raw) return 'Unknown source';
    return raw
        .toLowerCase()
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
};
const sourceLabel = (value: string | null | undefined) => {
    if (isEmailSource(value)) return 'Email';
    if (isWebsiteSource(value)) return 'Website';
    return formatSource(value);
};
const canConvertLeadToBid = (lead: LeadResponse) => (lead.status || '').trim().toUpperCase() === 'CONVERTED';

const isConvertingLead = (leadId: number) => convertingLeadIds.value.includes(leadId);

const setLeadConverting = (leadId: number, value: boolean) => {
    if (value) {
        if (!convertingLeadIds.value.includes(leadId)) {
            convertingLeadIds.value = [...convertingLeadIds.value, leadId];
        }
        return;
    }
    convertingLeadIds.value = convertingLeadIds.value.filter((id) => id !== leadId);
};

const notePreviewHint = (lead: LeadResponse) => {
    if (isEmailSource(lead.source)) return 'View as email';
    if (isWebsiteSource(lead.source)) return 'Read message';
    return 'Open note';
};

const noteModalKind = computed<'email' | 'website' | 'generic'>(() => {
    const lead = noteModalLead.value;
    if (!lead) return 'generic';
    if (isEmailSource(lead.source)) return 'email';
    if (isWebsiteSource(lead.source)) return 'website';
    return 'generic';
});

const noteModalTitle = computed(() => {
    if (noteModalKind.value === 'email') return 'Inbound email';
    if (noteModalKind.value === 'website') return 'Website inquiry';
    return 'Lead note';
});

const noteModalSubtitle = computed(() => {
    const lead = noteModalLead.value;
    if (!lead) return '';
    const parts = [lead.name, lead.email].filter((p) => p && String(p).trim());
    return parts.length ? parts.join(' · ') : `Lead #${lead.id}`;
});

const emailFromLine = computed(() => {
    const lead = noteModalLead.value;
    if (!lead) return '—';
    const name = lead.name?.trim();
    const email = lead.email?.trim();
    if (name && email) return `${name} <${email}>`;
    return email || name || '—';
});

const emailMessageBody = computed(() => {
    const lead = noteModalLead.value;
    if (!lead?.note?.trim()) return '';
    const note = lead.note.trim();
    if (lead.subject?.trim()) return note;
    const firstLine = note.split(/\r?\n/)[0] ?? '';
    if (/^subject:\s*/i.test(firstLine)) return parseEmailNote(note).body;
    return note;
});

const emailSubjectLine = computed(() => {
    const lead = noteModalLead.value;
    const apiSubject = lead?.subject?.trim();
    if (apiSubject) return apiSubject;
    if (lead?.note?.trim()) {
        const parsed = parseEmailNote(lead.note);
        if (parsed.subject && parsed.subject !== '(No subject)') return parsed.subject;
    }
    return '(No subject)';
});

const websiteOrGenericBody = computed(() => {
    const lead = noteModalLead.value;
    if (!lead?.note) return '';
    if (noteModalKind.value === 'email') return '';
    return lead.note.trim();
});

const toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 4500,
    customClass: { container: 'toast' },
});

function getCurrentOwnerIdFromToken(): number | null {
    try {
        const token = localStorage.getItem('accessToken');
        if (!token) return null;
        const tokenParts = token.split('.');
        if (tokenParts.length !== 3) return null;

        const base64 = tokenParts[1].replace(/-/g, '+').replace(/_/g, '/');
        const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
        const payload = JSON.parse(atob(padded)) as Record<string, unknown>;
        const jti = payload.jti;
        const ownerId = typeof jti === 'number' ? jti : parseInt(String(jti), 10);

        return Number.isFinite(ownerId) ? ownerId : null;
    } catch {
        return null;
    }
}

const resetCreateBidForm = () => {
    createBidForm.receivedPinterestImages = false;
};

function toPositiveInt(value: unknown): number | null {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function extractBidIdFromCreateBidResponse(data: unknown): number | null {
    if (!data || typeof data !== 'object') return null;
    const root = data as Record<string, unknown>;

    const directBidId = toPositiveInt(root.bidId ?? root.bid_id ?? root.createdBidId ?? root.created_bid_id ?? root.createdId);
    if (directBidId) return directBidId;

    const directId = toPositiveInt(root.id);
    if (directId) return directId;

    const wrapped =
        (root.bid && typeof root.bid === 'object' ? (root.bid as Record<string, unknown>) : null) ||
        (root.data && typeof root.data === 'object' ? (root.data as Record<string, unknown>) : null) ||
        (root.payload && typeof root.payload === 'object' ? (root.payload as Record<string, unknown>) : null) ||
        (root.message && typeof root.message === 'object' ? (root.message as Record<string, unknown>) : null);

    if (!wrapped) return null;

    return toPositiveInt(wrapped.bidId ?? wrapped.bid_id ?? wrapped.createdBidId ?? wrapped.created_bid_id ?? wrapped.createdId ?? wrapped.id);
}

function extractLeadRecord(payload: unknown): Record<string, unknown> | null {
    if (!payload || typeof payload !== 'object') return null;
    const root = payload as Record<string, unknown>;
    if (typeof root.id === 'number' || typeof root.id === 'string') return root;
    const nested =
        (root.lead && typeof root.lead === 'object' ? (root.lead as Record<string, unknown>) : null) ||
        (root.data && typeof root.data === 'object' ? (root.data as Record<string, unknown>) : null) ||
        (root.payload && typeof root.payload === 'object' ? (root.payload as Record<string, unknown>) : null) ||
        (root.item && typeof root.item === 'object' ? (root.item as Record<string, unknown>) : null);
    return nested || null;
}

const openCreateBidModal = (lead: LeadResponse) => {
    if (!canConvertLeadToBid(lead)) return;
    resetCreateBidForm();
    createBidModalLead.value = lead;
};

const closeCreateBidModal = () => {
    if (creatingBid.value) return;
    createBidModalLead.value = null;
    resetCreateBidForm();
};

const submitCreateBid = async () => {
    const lead = createBidModalLead.value;
    if (!lead || !canConvertLeadToBid(lead)) return;

    const ownerId = currentOwnerId.value ?? getCurrentOwnerIdFromToken();
    if (!ownerId) {
        toast.fire({ icon: 'warning', title: 'Could not identify the current user. Please sign in again.' });
        return;
    }

    creatingBid.value = true;
    setLeadConverting(lead.id, true);
    try {
        const payload: CreateBidRequest = {
            leadId: lead.id,
            ownerId,
            receivedPinterestImages: createBidForm.receivedPinterestImages,
        };
        const { data } = await api.post<unknown>('/api/v1/bids', payload);
        let createdBidId = extractBidIdFromCreateBidResponse(data);

        if (!createdBidId) {
            try {
                const { data: refreshedLeadData } = await api.get<unknown>(`/api/v1/leads/${lead.id}`);
                const refreshedLeadRecord = extractLeadRecord(refreshedLeadData);
                if (refreshedLeadRecord) {
                    const refreshedLead = mapApiLead(refreshedLeadRecord);
                    createdBidId = refreshedLead.bidId ?? null;
                    leads.value = leads.value.map((item) => (item.id === refreshedLead.id ? { ...item, ...refreshedLead } : item));
                }
            } catch (refreshError) {
                console.warn('Lead refresh after bid conversion failed:', refreshError);
            }
        }

        toast.fire({ icon: 'success', title: 'Lead converted to bid.' });
        createBidModalLead.value = null;
        resetCreateBidForm();

        if (createdBidId) {
            await router.push({ path: `/apps/crm/bids/${createdBidId}`, query: { fromLeads: '1' } });
        } else {
            await router.push('/apps/crm/bids');
            toast.fire({
                icon: 'info',
                title: 'Bid created. Opened bids list because the new bid ID was not returned by the API.',
            });
        }
    } catch (error: unknown) {
        console.error('Error converting lead to bid:', error);
        const err = error as { response?: { status?: number; data?: { message?: string } } };
        const message = err.response?.data?.message || 'Could not convert lead to bid.';
        toast.fire({ icon: 'error', title: message });
    } finally {
        creatingBid.value = false;
        setLeadConverting(lead.id, false);
    }
};

const submitCreateLead = async () => {
    const clientName = createLeadForm.clientName.trim();
    if (!clientName) {
        toast.fire({ icon: 'warning', title: 'Client name is required.' });
        return;
    }

    const email = createLeadForm.email.trim();
    if (!email) {
        toast.fire({ icon: 'warning', title: 'Email is required.' });
        return;
    }

    if (!referralSourceChoice.value) {
        toast.fire({ icon: 'warning', title: 'Please select how you heard about us.' });
        return;
    }

    creatingLead.value = true;
    try {
        await api.post('/api/v1/leads', {
            name: createLeadForm.name.trim(),
            email,
            phone: createLeadForm.phone.trim(),
            clientName,
            location: createLeadForm.location.trim(),
            note: createLeadForm.note.trim(),
            projectBudget: createLeadForm.projectBudget.trim(),
            subject: createLeadForm.subject.trim(),
            projectStartDate: createLeadForm.projectStartDate.trim(),
            hasContractor: !!createLeadForm.hasContractor,
            referralSource: referralSourceChoice.value.trim(),
        });

        toast.fire({ icon: 'success', title: 'Lead created successfully.' });
        createLeadModalOpen.value = false;
        resetCreateLeadForm();
        pageNumber.value = 0;
        await loadLeads();
        await refreshAllAggregates();
    } catch (error: unknown) {
        console.error('Error creating lead:', error);
        const err = error as { response?: { data?: { message?: string } } };
        const message = err.response?.data?.message || 'Could not create lead.';
        toast.fire({ icon: 'error', title: message });
    } finally {
        creatingLead.value = false;
    }
};

const openLeadDetailsPage = async (lead: LeadResponse) => {
    if (!lead.isOpened) {
        await markLeadOpened(lead);
    }
    await router.push(`/apps/crm/leads/${lead.id}`);
};

const openBidDetailsPage = async (bidId: number) => {
    if (!Number.isFinite(bidId) || bidId <= 0) return;
    await router.push({ path: `/apps/crm/bids/${bidId}`, query: { fromLeads: '1' } });
};

const display = (v: string | null | undefined) => (v && String(v).trim() ? String(v) : '—');

function leadDateTimeLabel(lead: LeadResponse): string {
    const timestamp = lead.updatedAt || lead.createdAt;
    return timestamp ? formatUtcIsoForLocalDisplay(timestamp) : '—';
}

const normalizePriority = normalizeLeadPriority;

function priorityLabel(priority: PriorityLevel): string {
    const normalized = normalizePriority(priority);
    if (normalized === 'HIGH') return 'High';
    if (normalized === 'LOW') return 'Low';
    return 'Normal';
}

const filterReadLabel = computed(() => (readFilter.value === 'unread' ? 'Unread only' : 'All leads'));
const filterPriorityLabel = computed(() => (priorityFilter.value ? priorityLabel(priorityFilter.value as PriorityLevel) : 'All priorities'));
const filterSourceLabel = computed(() => {
    if (sourceFilter.value === 'WEBSITE') return 'Website';
    if (sourceFilter.value === 'EMAIL') return 'Email';
    return 'All sources';
});

const hasActiveReadFilter = computed(() => readFilter.value === 'unread');
const hasActivePriorityFilter = computed(() => !!priorityFilter.value);
const hasActiveSourceFilter = computed(() => !!sourceFilter.value.trim());
const hasActiveClientFilter = computed(() => !!selectedToolbarClient.value || !!clientNameFilter.value.trim());

function clearSearchFilter() {
    search.value = '';
    pageNumber.value = 0;
    void loadLeads();
    void refreshAllAggregates();
}

function clearReadFilter() {
    selectReadFilter('');
}

function clearPriorityFilter() {
    selectPriorityFilter('');
}

function clearSourceFilter() {
    selectSourceFilter('');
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

function toggleFilterReadPicker() {
    filterReadPickerOpen.value = !filterReadPickerOpen.value;
    if (filterReadPickerOpen.value) {
        filterPriorityPickerOpen.value = false;
        filterSourcePickerOpen.value = false;
        nextTick(() => scrollPickerToSelected(filterReadPickerMenuRef.value));
    }
}

function toggleFilterPriorityPicker() {
    filterPriorityPickerOpen.value = !filterPriorityPickerOpen.value;
    if (filterPriorityPickerOpen.value) {
        filterReadPickerOpen.value = false;
        filterSourcePickerOpen.value = false;
        nextTick(() => scrollPickerToSelected(filterPriorityPickerMenuRef.value));
    }
}

function toggleFilterSourcePicker() {
    filterSourcePickerOpen.value = !filterSourcePickerOpen.value;
    if (filterSourcePickerOpen.value) {
        filterReadPickerOpen.value = false;
        filterPriorityPickerOpen.value = false;
        nextTick(() => scrollPickerToSelected(filterSourcePickerMenuRef.value));
    }
}

function selectReadFilter(value: string) {
    readFilter.value = value;
    filterReadPickerOpen.value = false;
    syncUnreadFilterInUrl(value === 'unread');
}

function selectPriorityFilter(value: string) {
    priorityFilter.value = value;
    filterPriorityPickerOpen.value = false;
}

function selectSourceFilter(value: string) {
    sourceFilter.value = value;
    filterSourcePickerOpen.value = false;
}

function priorityBadgeClass(priority: PriorityLevel): string {
    const normalized = normalizePriority(priority);
    if (normalized === 'HIGH') return 'badge-outline-danger';
    if (normalized === 'LOW') return 'badge-outline-warning';
    return 'badge-outline-primary';
}

const isUpdatingLeadPriority = (leadId: number) => updatingLeadPriorityIds.value.includes(leadId);

function handleLeadPrioritySelect(lead: LeadResponse, event: Event) {
    const select = event.target as HTMLSelectElement;
    void requestLeadPriorityChange(lead, normalizePriority(select.value));
}

function patchLeadPriorityInState(leadId: number, priorityLevel: PriorityLevel) {
    leads.value = leads.value.map((item) => (item.id === leadId ? { ...item, priorityLevel } : item));
    if (noteModalLead.value?.id === leadId) {
        noteModalLead.value = { ...noteModalLead.value, priorityLevel };
    }
}

async function requestLeadPriorityChange(lead: LeadResponse, value: PriorityLevel) {
    const target = normalizePriority(value);
    const current = normalizePriority(lead.priorityLevel);
    if (target === current) return;

    const confirmation = await Swal.fire({
        title: 'Are you sure?',
        text: `Lead priority will be changed to ${priorityLabel(target)}.`,
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#3085d6',
        confirmButtonText: 'Yes, change it!',
    });
    if (!confirmation.isConfirmed) return;

    updatingLeadPriorityIds.value.push(lead.id);
    try {
        await api.put(`/api/v1/leads/${lead.id}/priority`, { priorityLevel: target });
        patchLeadPriorityInState(lead.id, target);
        toast.fire({ icon: 'success', title: 'Lead priority updated successfully.' });
    } catch (error: unknown) {
        console.error('Error updating lead priority:', error);
        const err = error as { response?: { data?: { description?: string; message?: string } } };
        const message = err.response?.data?.description || err.response?.data?.message || 'Could not update lead priority.';
        toast.fire({ icon: 'error', title: message });
    } finally {
        updatingLeadPriorityIds.value = updatingLeadPriorityIds.value.filter((id) => id !== lead.id);
    }
}

function buildLeadListParams(page: number, size: number): Record<string, string | number | boolean> {
    const params: Record<string, string | number | boolean> = { pageNumber: page, pageSize: size };
    const term = search.value.trim();
    if (term) params.searchTerm = term;
    if (sourceFilter.value.trim()) params.source = sourceFilter.value.trim();
    if (priorityFilter.value) params.priorityLevel = priorityFilter.value;
    if (readFilter.value === 'unread') params.isOpened = false;
    if (selectedToolbarClient.value?.id) {
        params.clientId = selectedToolbarClient.value.id;
    } else if (clientNameFilter.value.trim()) {
        params.clientName = clientNameFilter.value.trim();
    }
    return params;
}

const STATUS_LABELS: Record<string, string> = {
    NEW: 'New',
    PENDING_REVIEW: 'Pending Review',
    CONVERTED: 'Converted',
    BID_CREATED: 'Bid Created',
    QUALIFIED: 'Qualified',
    LOST: 'Lost',
    CLOSED: 'Closed',
    DISQUALIFIED: 'Disqualified',
};

const statusLabel = (lead: LeadResponse) => {
    const normalized = (lead.status || '').trim().toUpperCase();
    if (!normalized) return '—';
    if (normalized === 'MERGED') {
        return lead.mergedIntoLeadId ? `Merged into #${lead.mergedIntoLeadId}` : 'Merged';
    }
    return STATUS_LABELS[normalized] || normalized.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
};

const statusBadgeClass = (status: string) => {
    const s = (status || '').toUpperCase();
    if (s === 'NEW') return 'badge-outline-primary';
    if (s === 'PENDING_REVIEW') return 'badge-outline-warning';
    if (s === 'BID_CREATED') return 'badge-outline-success';
    if (s === 'CONVERTED') return 'badge-outline-secondary';
    if (s === 'MERGED') return 'badge-outline-info';
    if (s.includes('QUALIFIED') || s.includes('WON')) return 'badge-outline-success';
    if (s.includes('LOST') || s.includes('CLOSED') || s.includes('DISQUALIFIED')) return 'badge-outline-danger';
    return 'badge-outline-info';
};

const leadStatusRowClass = (lead: LeadResponse) => {
    const s = (lead.status || '').trim().toUpperCase();
    if (s === 'NEW') return 'lead-status-row-new';
    if (s === 'PENDING_REVIEW') return 'lead-status-row-pending';
    if (s === 'BID_CREATED') return 'lead-status-row-bid-created';
    if (s === 'CONVERTED') return 'lead-status-row-converted';
    if (s === 'MERGED') return 'lead-status-row-merged';
    if (s.includes('QUALIFIED') || s.includes('WON')) return 'lead-status-row-qualified';
    if (s.includes('LOST') || s.includes('CLOSED') || s.includes('DISQUALIFIED')) return 'lead-status-row-closed';
    return 'lead-status-row-default';
};

const BULK_AGGREGATE_MAX = 2000;

type CountScope = 'page' | 'all';
const websiteScope = ref<CountScope>('all');
const emailScope = ref<CountScope>('all');
const newScope = ref<CountScope>('all');

const websiteTotalAll = ref<number | null>(null);
const emailTotalAll = ref<number | null>(null);
const websiteAllLoading = ref(false);
const emailAllLoading = ref(false);

const aggregateBulkLeads = ref<LeadResponse[]>([]);
const bulkAggregatesLoading = ref(false);
const bulkAggregateTruncated = ref(false);

/** Summary tiles: per-page counts from current `leads` slice. */
const pageStats = computed(() => {
    const list = leads.value;
    const websiteCount = list.filter((l) => isWebsiteSource(l.source)).length;
    const emailCount = list.filter((l) => isEmailSource(l.source)).length;
    const newCount = list.filter((l) => !l.isOpened).length;
    return { websiteCount, emailCount, newCount };
});

const websiteCountDisplay = computed(() => {
    if (websiteScope.value === 'page') return pageStats.value.websiteCount;
    return websiteTotalAll.value ?? 0;
});

const emailCountDisplay = computed(() => {
    if (emailScope.value === 'page') return pageStats.value.emailCount;
    return emailTotalAll.value ?? 0;
});

const newCountDisplay = computed(() => {
    if (newScope.value === 'page') return pageStats.value.newCount;
    return totalUnopenedItems.value;
});

async function fetchTotalForSource(source: 'WEBSITE' | 'EMAIL'): Promise<number> {
    const params = buildLeadListParams(0, 1);
    params.source = source;
    const { data } = await api.get<unknown>('/api/v1/leads', { params });
    return parseLeadListing(data).totalItems;
}

/** Load up to BULK_AGGREGATE_MAX leads with current toolbar filters for status / NEW aggregates. */
async function fetchAggregateBulkLeads(): Promise<LeadResponse[]> {
    const out: LeadResponse[] = [];
    let page = 0;
    const batch = 500;
    let total = 0;
    bulkAggregateTruncated.value = false;

    while (out.length < BULK_AGGREGATE_MAX) {
        const params = buildLeadListParams(page, batch);
        const { data } = await api.get<unknown>('/api/v1/leads', { params });
        const parsed = parseLeadListing(data);
        if (page === 0) {
            total = parsed.totalItems;
            if (total <= 0) return [];
        }

        const room = BULK_AGGREGATE_MAX - out.length;
        const slice = room < parsed.leads.length ? parsed.leads.slice(0, room) : parsed.leads;
        out.push(...slice);

        if (parsed.leads.length === 0 || out.length >= total || slice.length < parsed.leads.length) break;
        page += 1;
        if (out.length >= BULK_AGGREGATE_MAX) break;
    }

    bulkAggregateTruncated.value = total > out.length;
    return out;
}

async function refreshAllAggregates() {
    const parallel: Promise<void>[] = [];

    if (websiteScope.value === 'all') {
        websiteAllLoading.value = true;
        parallel.push(
            fetchTotalForSource('WEBSITE')
                .then((n) => {
                    websiteTotalAll.value = n;
                })
                .catch(() => {
                    websiteTotalAll.value = null;
                })
                .finally(() => {
                    websiteAllLoading.value = false;
                }),
        );
    } else {
        websiteTotalAll.value = null;
        websiteAllLoading.value = false;
    }

    if (emailScope.value === 'all') {
        emailAllLoading.value = true;
        parallel.push(
            fetchTotalForSource('EMAIL')
                .then((n) => {
                    emailTotalAll.value = n;
                })
                .catch(() => {
                    emailTotalAll.value = null;
                })
                .finally(() => {
                    emailAllLoading.value = false;
                }),
        );
    } else {
        emailTotalAll.value = null;
        emailAllLoading.value = false;
    }

    await Promise.all(parallel);

    bulkAggregatesLoading.value = false;
    aggregateBulkLeads.value = [];
    bulkAggregateTruncated.value = false;
}

const rangeStart = computed(() => {
    if (totalItems.value === 0) return 0;
    return pageNumber.value * pageSize.value + 1;
});

const rangeEnd = computed(() => Math.min((pageNumber.value + 1) * pageSize.value, totalItems.value));

const canGoNext = computed(() => (pageNumber.value + 1) * pageSize.value < totalItems.value);

const listSummaryLabel = computed(() => {
    if (loading.value) return 'Loading…';
    return `${leads.value.length} on page · ${totalItems.value} total`;
});

function buildLeadListFilterContext(): LeadListFilterContext {
    return {
        pageNumber: pageNumber.value,
        searchTerm: search.value,
        sourceFilter: sourceFilter.value,
        priorityFilter: priorityFilter.value,
        readFilter: readFilter.value,
        clientId: selectedToolbarClient.value?.id ?? null,
        clientName: clientNameFilter.value,
    };
}

function upsertRealtimeLead(payload: unknown) {
    const normalized = normalizeRealtimeLeadPayload(payload);
    if (!normalized) return;
    if (Array.isArray(normalized)) {
        for (const item of normalized) {
            upsertRealtimeLead(item);
        }
        return;
    }

    const incoming = mapApiLead(normalized);
    if (!Number.isFinite(incoming.id) || incoming.id <= 0) return;

    // Update existing lead in-place (Vue's Proxy intercepts splice → triggers DOM update).
    const existingIndex = leads.value.findIndex((lead) => lead.id === incoming.id);
    if (existingIndex >= 0) {
        leads.value.splice(existingIndex, 1, { ...leads.value[existingIndex], ...incoming });
        return;
    }

    // New lead: bump counters, then prepend if visible on the current page.
    totalItems.value += 1;
    if (!incoming.isOpened) totalUnopenedItems.value += 1;

    if (!leadMatchesListFilters(incoming, buildLeadListFilterContext())) return;

    // unshift triggers Vue's reactive Proxy directly — no array reference swap needed.
    leads.value.unshift(incoming);
    if (leads.value.length > pageSize.value) {
        leads.value.splice(pageSize.value);
    }
}

function normalizeRealtimeLeadPayload(payload: unknown): Record<string, unknown> | Record<string, unknown>[] | null {
    let source = payload;
    if (typeof source === 'string') {
        const trimmed = source.trim();
        if (!trimmed) return null;
        try {
            source = JSON.parse(trimmed);
        } catch {
            return null;
        }
    }

    if (Array.isArray(source)) {
        return source.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object');
    }
    if (!source || typeof source !== 'object') return null;

    const root = source as Record<string, unknown>;
    if (typeof root.id === 'number' || typeof root.id === 'string') {
        return root;
    }

    const wrapped =
        (root.lead && typeof root.lead === 'object' ? (root.lead as Record<string, unknown>) : null) ||
        (root.data && typeof root.data === 'object' ? (root.data as Record<string, unknown>) : null) ||
        (root.payload && typeof root.payload === 'object' ? (root.payload as Record<string, unknown>) : null) ||
        (root.message && typeof root.message === 'object' ? (root.message as Record<string, unknown>) : null);

    if (wrapped && (typeof wrapped.id === 'number' || typeof wrapped.id === 'string')) {
        return wrapped;
    }

    const list =
        (Array.isArray(root.leads) ? root.leads : null) ||
        (Array.isArray(root.items) ? root.items : null) ||
        (Array.isArray(root.content) ? root.content : null);
    if (list) {
        return list.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object');
    }

    return null;
}

async function subscribeRealtimeLeads() {
    try {
        if (!websocketService.isConnected()) {
            await websocketService.connect();
        }
        leadsRealtimeSubscription?.unsubscribe();
        leadsRealtimeSubscription = websocketService.subscribe('/topic/leads', (message: unknown) => {
            // Backend sends a full LeadResponse after every committed transaction.
            // Handles all lead sources (MANUAL, WEBSITE, EMAIL_WEBHOOK, etc.).
            upsertRealtimeLead(message);
        });
    } catch (error) {
        console.error('Failed to subscribe realtime leads feed:', error);
    }
}

async function markLeadOpened(lead: LeadResponse) {
    try {
        await api.put(`/api/v1/leads/${lead.id}/open`);
        leads.value = leads.value.map((item) => (item.id === lead.id ? { ...item, isOpened: true } : item));
        if (noteModalLead.value?.id === lead.id) {
            noteModalLead.value = { ...noteModalLead.value, isOpened: true };
        }
        totalUnopenedItems.value = Math.max(0, totalUnopenedItems.value - 1);
    } catch (error) {
        console.error('Error marking lead as opened:', error);
    }
}

const handleAuthError = (status: number) => {
    if (status === 403) {
        toast.fire({
            icon: 'error',
            title: 'You do not have permission to view leads.',
        });
        return;
    }
    if (status === 401) {
        toast.fire({
            icon: 'warning',
            title: 'Unauthorized. Please sign in again.',
        });
        router.push('/auth/boxed-signin');
    }
};

const loadLeads = async () => {
    loading.value = true;
    try {
        const params = buildLeadListParams(pageNumber.value, pageSize.value);
        const { data } = await api.get<unknown>('/api/v1/leads', { params });

        const parsed = parseLeadListing(data);
        leads.value = parsed.leads;
        totalItems.value = parsed.totalItems;
        totalUnopenedItems.value = parsed.totalUnopenedItems;
        if (selectedToolbarClient.value) {
            const resolvedClientName = String(parsed.leads[0]?.clientName ?? '').trim();
            if (resolvedClientName) {
                selectedToolbarClient.value = {
                    ...selectedToolbarClient.value,
                    clientName: resolvedClientName,
                };
                clientNameFilter.value = resolvedClientName;
            }
        }
    } catch (error: unknown) {
        const err = error as { response?: { status?: number } };
        const status = err.response?.status;
        leads.value = [];
        totalItems.value = 0;
        totalUnopenedItems.value = 0;
        if (status === 401 || status === 403) {
            handleAuthError(status);
        } else {
            console.error('Error fetching leads:', error);
            toast.fire({ icon: 'error', title: 'Could not load leads. Please try again.' });
        }
    } finally {
        loading.value = false;
    }
};

const goToPage = (next: number) => {
    if (next < 0) return;
    if (totalItems.value > 0 && next * pageSize.value >= totalItems.value) return;
    pageNumber.value = next;
    loadLeads();
};

watch(
    () => search.value,
    () => {
        if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
        searchDebounceTimer = setTimeout(() => {
            searchDebounceTimer = null;
            pageNumber.value = 0;
            loadLeads();
        }, 400);
    },
);

watch(sourceFilter, () => {
    pageNumber.value = 0;
    loadLeads();
    void refreshAllAggregates();
});

watch([readFilter, priorityFilter], () => {
    pageNumber.value = 0;
    loadLeads();
    void refreshAllAggregates();
});

watch(
    () => route.query.unread,
    (unreadParam) => {
        const shouldUnread = parseUnreadQuery(unreadParam);
        const nextValue = shouldUnread ? 'unread' : '';
        if (readFilter.value === nextValue) return;
        readFilter.value = nextValue;
        pageNumber.value = 0;
        void loadLeads();
        void refreshAllAggregates();
    },
);

watch(clientNameFilter, () => {
    if (selectedToolbarClient.value) return;
    pageNumber.value = 0;
    loadLeads();
    void refreshAllAggregates();
    if (toolbarClientFilterDebounceTimer) clearTimeout(toolbarClientFilterDebounceTimer);
    toolbarClientFilterDebounceTimer = setTimeout(() => {
        toolbarClientFilterDebounceTimer = null;
        if (toolbarClientFilterOpen.value) {
            void loadToolbarClientFilterOptions(true, true);
        }
    }, 250);
});

watch(clientSearchTerm, () => {
    if (!clientPickerOpen.value || manualClientNameEntry.value) return;
    if (clientSearchDebounceTimer) clearTimeout(clientSearchDebounceTimer);
    clientSearchDebounceTimer = setTimeout(() => {
        clientSearchDebounceTimer = null;
        void loadClientOptions(true, true);
    }, 300);
});

watch([websiteScope, emailScope, newScope, totalItems], () => {
    void refreshAllAggregates();
});

onBeforeUnmount(() => {
    if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
    if (clientSearchDebounceTimer) clearTimeout(clientSearchDebounceTimer);
    if (toolbarClientFilterDebounceTimer) clearTimeout(toolbarClientFilterDebounceTimer);
    leadsRealtimeSubscription?.unsubscribe();
    leadsRealtimeSubscription = null;
    document.removeEventListener('mousedown', handleClientPickerOutsideClick);
    document.removeEventListener('mousedown', handleToolbarClientFilterOutsideClick);
});

onMounted(async () => {
    document.addEventListener('mousedown', handleClientPickerOutsideClick);
    document.addEventListener('mousedown', handleToolbarClientFilterOutsideClick);
    currentOwnerId.value = getCurrentOwnerIdFromToken();
    const initialClientId = parseClientIdQuery(route.query.clientId);
    if (initialClientId) {
        selectedToolbarClient.value = {
            id: initialClientId,
            clientName: `Client #${initialClientId}`,
            website: null,
            address: null,
        };
        clientNameFilter.value = selectedToolbarClient.value.clientName;
    }
    if (parseUnreadQuery(route.query.unread)) {
        readFilter.value = 'unread';
    }
    await loadLeads();
    await subscribeRealtimeLeads();
});
</script>

<style scoped>
.badge {
    @apply px-2 py-1 text-xs rounded-full;
}

.unread-lead-row {
    @apply ring-1 ring-inset ring-primary/25 dark:ring-primary/35;
}

.lead-status-row-new {
    background: linear-gradient(90deg, rgba(67, 97, 238, 0.04), rgba(67, 97, 238, 0));
    box-shadow: inset 3px 0 0 rgba(67, 97, 238, 0.4);
}

.lead-status-row-pending {
    background: linear-gradient(90deg, rgba(245, 158, 11, 0.045), rgba(245, 158, 11, 0));
    box-shadow: inset 3px 0 0 rgba(245, 158, 11, 0.42);
}

.lead-status-row-converted {
    background: linear-gradient(90deg, rgba(128, 93, 202, 0.04), rgba(128, 93, 202, 0));
    box-shadow: inset 3px 0 0 rgba(128, 93, 202, 0.38);
}

.lead-status-row-bid-created {
    background: linear-gradient(90deg, rgba(16, 185, 129, 0.04), rgba(16, 185, 129, 0));
    box-shadow: inset 3px 0 0 rgba(16, 185, 129, 0.4);
}

.lead-status-row-merged {
    background: linear-gradient(90deg, rgba(14, 165, 233, 0.04), rgba(14, 165, 233, 0));
    box-shadow: inset 3px 0 0 rgba(14, 165, 233, 0.38);
}

.lead-status-row-qualified {
    background: linear-gradient(90deg, rgba(16, 185, 129, 0.035), rgba(16, 185, 129, 0));
    box-shadow: inset 3px 0 0 rgba(34, 197, 94, 0.38);
}

.lead-status-row-closed {
    background: linear-gradient(90deg, rgba(239, 68, 68, 0.035), rgba(239, 68, 68, 0));
    box-shadow: inset 3px 0 0 rgba(239, 68, 68, 0.35);
}

.lead-status-row-default {
    background: linear-gradient(90deg, rgba(148, 163, 184, 0.03), rgba(148, 163, 184, 0));
    box-shadow: inset 3px 0 0 rgba(148, 163, 184, 0.28);
}

.dark .lead-status-row-new {
    background: linear-gradient(90deg, rgba(67, 97, 238, 0.09), rgba(67, 97, 238, 0));
    box-shadow: inset 3px 0 0 rgba(99, 120, 255, 0.5);
}

.dark .lead-status-row-pending {
    background: linear-gradient(90deg, rgba(245, 158, 11, 0.08), rgba(245, 158, 11, 0));
    box-shadow: inset 3px 0 0 rgba(251, 191, 36, 0.48);
}

.dark .lead-status-row-converted {
    background: linear-gradient(90deg, rgba(128, 93, 202, 0.08), rgba(128, 93, 202, 0));
    box-shadow: inset 3px 0 0 rgba(167, 139, 250, 0.45);
}

.dark .lead-status-row-bid-created {
    background: linear-gradient(90deg, rgba(16, 185, 129, 0.08), rgba(16, 185, 129, 0));
    box-shadow: inset 3px 0 0 rgba(52, 211, 153, 0.48);
}

.dark .lead-status-row-merged {
    background: linear-gradient(90deg, rgba(14, 165, 233, 0.08), rgba(14, 165, 233, 0));
    box-shadow: inset 3px 0 0 rgba(56, 189, 248, 0.45);
}

.dark .lead-status-row-qualified {
    background: linear-gradient(90deg, rgba(16, 185, 129, 0.07), rgba(16, 185, 129, 0));
    box-shadow: inset 3px 0 0 rgba(52, 211, 153, 0.42);
}

.dark .lead-status-row-closed {
    background: linear-gradient(90deg, rgba(239, 68, 68, 0.07), rgba(239, 68, 68, 0));
    box-shadow: inset 3px 0 0 rgba(248, 113, 113, 0.45);
}

.dark .lead-status-row-default {
    background: linear-gradient(90deg, rgba(148, 163, 184, 0.06), rgba(148, 163, 184, 0));
    box-shadow: inset 3px 0 0 rgba(148, 163, 184, 0.4);
}

.unread-dot {
    @apply inline-block w-2.5 h-2.5 rounded-full bg-primary shadow-[0_0_0_4px_rgba(67,97,238,0.18)] shrink-0;
}

.lead-number-link {
    @apply text-primary hover:underline font-semibold;
}

.lead-number-link-unread {
    @apply font-bold;
}

.crm-top-actions {
    @apply rounded-xl border border-[#e0e6ed] bg-white/70 p-1.5 shadow-sm dark:border-[#1b2e4b] dark:bg-[#0b1220]/55;
}

.crm-top-btn {
    @apply min-h-[2.5rem] rounded-xl px-4 text-sm font-semibold tracking-[0.01em] transition-all duration-200;
}

.crm-leads-page .crm-leads-filters .lead-filter-card {
    @apply flex flex-col p-3;
}

.crm-leads-page .crm-leads-filters .lead-filter-card::before {
    @apply rounded-2xl;
}

.lead-filter-card-body {
    @apply relative z-[1] grid min-w-0 w-full flex-1;
    grid-template-rows: auto auto;
    row-gap: 0.5rem;
    align-content: start;
}

.lead-filter-card-label {
    @apply text-white-dark text-xs font-semibold uppercase leading-4;
}

.lead-filter-control-wrap {
    @apply relative min-w-0 w-full;
}

.lead-filter-clear-btn {
    @apply absolute inset-y-0 right-1.5 z-[4] flex w-7 items-center justify-center text-white-dark hover:text-danger outline-none rounded;
}

.lead-filter-clear-icon {
    font-size: 1.35rem;
    line-height: 1;
    font-weight: 500;
}

.crm-leads-page .crm-leads-filters .compact-picker-button {
    background-image: none !important;
    appearance: none;
}

.crm-leads-page .crm-leads-filters .lead-filter-control-wrap:not(:has(.lead-filter-clear-btn)) .compact-picker-button {
    background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='%238898aa' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3e%3cpath d='m6 8 4 4 4-4'/%3e%3c/svg%3e") !important;
    background-position: right 0.55rem center;
    background-repeat: no-repeat;
    background-size: 1rem 1rem;
    padding-right: 2rem;
}

.crm-leads-page .crm-leads-filters .lead-filter-control-wrap > .form-input,
.crm-leads-page .crm-leads-filters .lead-filter-control-wrap > .compact-picker-button {
    @apply !m-0 box-border block min-h-[2.35rem] h-[2.35rem] w-full !px-3 !py-0 text-sm font-medium leading-[2.35rem];
}

.crm-leads-page .crm-leads-filters .lead-filter-control-wrap > .compact-picker-button {
    @apply flex items-center leading-normal;
}

.crm-leads-page .crm-leads-filters .lead-filter-control-wrap:has(.lead-filter-clear-btn) .compact-picker-button,
.crm-leads-page .crm-leads-filters .lead-filter-control-wrap:has(.lead-filter-clear-btn) .form-input {
    padding-right: 2.25rem;
}

.crm-top-btn-primary {
    @apply border-primary bg-primary text-white shadow-sm hover:bg-primary/90;
}

.crm-top-btn-outline {
    @apply border-primary/70 bg-white text-primary hover:bg-primary/10 dark:bg-transparent dark:text-primary-light dark:hover:bg-primary/15;
}

.stat-summary-card {
    @apply relative overflow-visible rounded-2xl bg-white dark:bg-[#0b1220];
}

.crm-leads-filters {
    position: relative;
    z-index: 1;
}

.crm-leads-page .crm-leads-filters .lead-filter-dropdown-menu {
    z-index: 200;
}

.crm-leads-page .lead-client-filter-menu {
    position: absolute;
    inset-inline: 0;
    top: calc(100% + 0.35rem);
}

.crm-leads-page .crm-leads-filters .compact-picker-menu.lead-filter-dropdown-menu {
    z-index: 200;
}

.crm-leads-pipeline {
    @apply relative z-0 flex flex-col min-h-0;
}

.crm-leads-pipeline-header {
    @apply shrink-0 bg-white/80 dark:bg-[#0b1220]/55;
}

.crm-leads-table-wrap {
    max-height: calc(100vh - 14rem);
    overflow: auto;
    isolation: isolate;
}

.crm-leads-table-wrap :deep(thead th) {
    position: sticky;
    top: 0;
    z-index: 2;
    @apply bg-white dark:bg-[#0e1726] shadow-sm;
}

.crm-leads-page .crm-leads-filters .compact-picker {
    position: relative;
}

.stat-summary-card::before {
    content: '';
    @apply absolute inset-0 pointer-events-none opacity-90 rounded-2xl;
}

.stat-summary-card-matching::before {
    background: linear-gradient(135deg, rgba(67, 97, 238, 0.12), rgba(67, 97, 238, 0.02));
}

.stat-summary-card-matching .stat-summary-value {
    @apply text-primary;
}

.stat-summary-card-website::before {
    background: linear-gradient(135deg, rgba(14, 165, 233, 0.13), rgba(14, 165, 233, 0.02));
}

.stat-summary-card-website .stat-summary-value {
    @apply text-info;
}

.stat-summary-card-email::before {
    background: linear-gradient(135deg, rgba(16, 185, 129, 0.14), rgba(16, 185, 129, 0.02));
}

.stat-summary-card-email .stat-summary-value {
    @apply text-success;
}

.stat-summary-card-unread::before {
    background: linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(245, 158, 11, 0.02));
}

.stat-summary-card-unread .stat-summary-value {
    @apply text-warning;
}

.dark .stat-summary-card-matching::before {
    background: linear-gradient(135deg, rgba(67, 97, 238, 0.24), rgba(67, 97, 238, 0.04));
}

.dark .stat-summary-card-website::before {
    background: linear-gradient(135deg, rgba(14, 165, 233, 0.26), rgba(14, 165, 233, 0.04));
}

.dark .stat-summary-card-email::before {
    background: linear-gradient(135deg, rgba(16, 185, 129, 0.28), rgba(16, 185, 129, 0.05));
}

.dark .stat-summary-card-unread::before {
    background: linear-gradient(135deg, rgba(245, 158, 11, 0.3), rgba(245, 158, 11, 0.05));
}

.crm-leads-page :deep(.form-input),
.crm-leads-page :deep(.form-select),
.crm-leads-page :deep(.compact-picker-button) {
    @apply rounded-xl border-[#d6dce8] bg-white/85 shadow-sm focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-[#243957] dark:bg-[#0b1220]/70;
}

.compact-picker {
    position: relative;
}

.compact-picker-button {
    display: flex;
    align-items: center;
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

.compact-picker-option {
    display: flex;
    width: 100%;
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

.lead-priority-pill {
    @apply font-semibold;
}

.lead-priority-select {
    @apply min-w-[6.5rem] py-1.5 text-sm;
}

.create-lead-body {
    @apply bg-white dark:bg-[#0b1220]/40;
}

.create-lead-section {
    @apply rounded-xl border border-[#e8ecf4] dark:border-[#1b2e4b] bg-[#f9fafc] dark:bg-[#0e1726]/50 px-4 py-3.5;
}

.create-lead-section-compact {
    @apply py-3;
}

.create-lead-section-title {
    @apply text-[11px] font-bold uppercase tracking-wider text-primary m-0 mb-3 pb-2 border-b border-[#e8ecf4] dark:border-[#1b2e4b];
}

.create-lead-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.875rem 1rem;
}

@media (min-width: 768px) {
    .create-lead-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

.create-lead-field-full {
    grid-column: 1 / -1;
}

.create-lead-label {
    @apply block text-xs font-semibold text-[#515a6e] dark:text-[#94a3b8] mb-1.5;
}

.create-lead-field :deep(.form-input),
.create-lead-field :deep(.form-textarea) {
    @apply text-sm;
}

.create-lead-check {
    @apply inline-flex items-center gap-2.5 text-sm font-medium text-dark dark:text-white-light cursor-pointer select-none min-h-[2.35rem] w-full;
}

</style>
