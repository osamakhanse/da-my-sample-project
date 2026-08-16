<template>
    <div v-if="workspace" class="space-y-5">
        <!-- Breadcrumb -->
        <div v-if="!isClient" class="flex items-center gap-2 text-sm text-gray-500">
            <router-link to="/apps/procurement/workspaces" class="hover:text-primary">Procurement Workspaces</router-link>
            <span>/</span>
            <span class="text-gray-700 dark:text-white-light">{{ workspace.name }}</span>
        </div>

        <!-- Header -->
        <div class="panel p-4 sm:p-6">
            <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-4">
                <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2 sm:gap-3 flex-wrap">
                        <h1 class="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white-light break-words">{{ workspace.name }}</h1>
                        <span class="badge" :class="statusBadgeClass(workspace.status)">{{ workspace.status }}</span>
                    </div>
                    <div class="text-sm text-gray-500 mt-1 workspace-meta">
                        <span>{{ workspace.code }}</span>
                        <span class="meta-sep">•</span>
                        <span>Client: <b>{{ workspace.clientName }}</b></span>
                        <span class="meta-sep">•</span>
                        <span>Lead: <b>{{ workspace.leadDesigner }}</b></span>
                        <span class="meta-sep">•</span>
                        <span>Procurement: <b>{{ workspace.procurementAssistant }}</b></span>
                    </div>
                </div>
                <div class="flex items-center justify-end gap-1.5 sm:gap-2 workspace-header-actions">
                    <button class="btn btn-outline-primary btn-sm gap-1.5 sm:gap-2 whitespace-nowrap shrink-0" @click="showTreeView = true">
                        <icon-layout class="w-4 h-4" /> <span class="action-label-full">Tree View</span><span class="action-label-short">Tree</span>
                    </button>
                    <button
                        v-if="isStaffManager"
                        type="button"
                        class="btn btn-sm gap-1.5 sm:gap-2 whitespace-nowrap shrink-0"
                        :class="safeMode ? 'btn-primary' : 'btn-outline-warning'"
                        :title="safeMode ? 'Safe Mode is on — view-only; click to exit' : 'Preview client field visibility (read-only)'"
                        @click="toggleSafeMode"
                    >
                        <icon-eye class="w-4 h-4" />
                        <span class="action-label-full">{{ safeMode ? 'Safe Mode On' : 'Safe Mode' }}</span>
                        <span class="action-label-short">{{ safeMode ? 'Safe On' : 'Safe' }}</span>
                    </button>
                    <template v-if="canManage">
                        <button class="btn btn-outline-primary btn-sm gap-1.5 sm:gap-2 whitespace-nowrap shrink-0" @click="openAddProject">
                            <icon-plus class="w-4 h-4" /> <span class="action-label-full">Link Project</span><span class="action-label-short">Project</span>
                        </button>
                        <button class="btn btn-outline-primary btn-sm gap-1.5 sm:gap-2 whitespace-nowrap shrink-0" @click="openAddRoom">
                            <icon-folder-plus class="w-4 h-4" /> <span class="action-label-full">Add Room</span><span class="action-label-short">Room</span>
                        </button>
                        <button class="btn btn-outline-primary btn-sm gap-1.5 sm:gap-2 whitespace-nowrap shrink-0" @click="openShareWithClient" :disabled="!workspace.uuid">
                            <icon-share class="w-4 h-4" /> <span class="action-label-full">Share with Client</span><span class="action-label-short">Client</span>
                        </button>
                        <button class="btn btn-outline-primary btn-sm gap-1.5 sm:gap-2 whitespace-nowrap shrink-0" @click="openShareWithContractor" :disabled="!workspace.uuid">
                            <icon-share class="w-4 h-4" /> <span class="action-label-full">Share with Contractor</span><span class="action-label-short">Contractor</span>
                        </button>
                        <button v-if="!isContractorPortal" class="btn btn-outline-info btn-sm gap-1.5 sm:gap-2 whitespace-nowrap shrink-0">
                            <icon-bell class="w-4 h-4" /> <span class="action-label-full">Approvals ({{ workspace.pendingApprovals }})</span><span class="action-label-short">Approvals</span>
                        </button>
                    </template>
                    <div v-if="!isContractorPortal" class="dropdown shrink-0">
                        <Popper placement="bottom-end" :offsetDistance="8">
                            <button type="button" class="btn btn-outline-secondary btn-sm" :disabled="exportingCsv">
                                <icon-horizontal-dots class="w-4 h-4" />
                            </button>
                            <template #content="{ close }">
                                <ul class="min-w-[180px]" @click="close()">
                                    <li v-if="canManage"><a href="javascript:;" @click="openEditWorkspace">Edit Workspace</a></li>
                                    <li>
                                        <a
                                            href="javascript:;"
                                            :class="{ 'pointer-events-none opacity-60': exportingCsv || !workspace.id }"
                                            @click="exportWorkspaceCsv"
                                        >
                                            {{ exportingCsv ? 'Exporting…' : 'Export to CSV' }}
                                        </a>
                                    </li>
                                    <li v-if="isStaffManager"><a href="javascript:;" @click="goToFieldVisibilitySettings">Visibility & Permissions</a></li>
                                    <li v-if="canManage">
                                        <a href="javascript:;" class="text-danger" @click="archiveWorkspace">Archive Workspace</a>
                                    </li>
                                </ul>
                            </template>
                        </Popper>
                    </div>
                </div>
            </div>

            <!-- KPIs (from GET /procurements/{id} calculated metrics) -->
            <div class="grid grid-cols-2 md:grid-cols-3 gap-2 sm:gap-4 mt-4 sm:mt-6">
                <div class="rounded-lg p-3 sm:p-4 bg-gradient-to-br from-blue-50 to-blue-100 ring-1 ring-blue-200">
                    <div class="text-[10px] sm:text-xs uppercase tracking-wider text-blue-700 font-semibold">Total Budget</div>
                    <div class="text-xl sm:text-2xl font-bold text-blue-900 truncate">{{ formatMoney(workspace.totalBudget) }}</div>
                </div>
                <div class="rounded-lg p-3 sm:p-4 bg-gradient-to-br from-violet-50 to-violet-100 ring-1 ring-violet-200">
                    <div class="text-[10px] sm:text-xs uppercase tracking-wider text-violet-700 font-semibold">Completion</div>
                    <div class="text-xl sm:text-2xl font-bold text-violet-900">{{ workspace.completion }}%</div>
                    <div class="text-xs text-violet-700">{{ workspace.rooms.length }} rooms</div>
                </div>
                <div class="rounded-lg p-3 sm:p-4 bg-gradient-to-br from-amber-50 to-amber-100 ring-1 ring-amber-200">
                    <div class="text-[10px] sm:text-xs uppercase tracking-wider text-amber-700 font-semibold">Total Rooms</div>
                    <div class="text-xl sm:text-2xl font-bold text-amber-900">{{ workspace.rooms.length }}</div>
                    <div class="text-xs text-amber-700">Across all projects</div>
                </div>
            </div>
        </div>

        <!-- Tabs -->
        <div class="panel p-0">
            <div class="border-b border-gray-200 px-4">
                <nav class="-mb-px flex space-x-4 sm:space-x-6 overflow-x-auto">
                    <button
                        v-for="t in tabs"
                        :key="t.key"
                        class="py-3 px-1 border-b-2 font-medium text-sm whitespace-nowrap"
                        :class="activeTab === t.key ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'"
                        @click="setActiveTab(t.key as any)"
                    >
                        {{ t.label }}
                        <span v-if="t.badge" class="ml-1 badge bg-gray-100 text-gray-600">{{ t.badge }}</span>
                    </button>
                </nav>
            </div>

            <!-- Rooms tab -->
            <div v-if="activeTab === 'rooms'" class="p-3 sm:p-5 space-y-4">
                <div class="rooms-toolbar">
                    <input v-model="roomSearch" type="text" class="form-input rooms-toolbar-search" placeholder="Search rooms..." />

                    <!-- Source project filter (same picker design as create procurement / user-picker) -->
                    <div ref="roomProjectFilterRef" class="user-picker rooms-toolbar-picker rooms-toolbar-picker-project" @keydown.escape="roomProjectMenuOpen = false">
                        <button type="button" class="user-picker-button" @click="toggleRoomProjectMenu">
                            <span class="truncate" :class="{ 'text-white-dark': !roomProjectFilter }">
                                {{ roomProjectFilterLabel }}
                            </span>
                            <icon-caret-down class="w-4 h-4 text-white-dark shrink-0 ml-auto" />
                        </button>
                        <div v-if="roomProjectMenuOpen" class="user-picker-menu">
                            <input
                                v-model="roomProjectSearch"
                                type="text"
                                class="form-input user-picker-search"
                                placeholder="Search projects..."
                                @click.stop
                            />
                            <button
                                type="button"
                                class="user-picker-option"
                                :class="{ 'is-selected': !roomProjectFilter }"
                                @mousedown.prevent="selectRoomProjectFilter('')"
                            >
                                All Source Projects
                            </button>
                            <button
                                v-for="p in filteredRoomProjectOptions"
                                :key="p.id"
                                type="button"
                                class="user-picker-option"
                                :class="{ 'is-selected': roomProjectFilter === p.id }"
                                @mousedown.prevent="selectRoomProjectFilter(p.id)"
                            >
                                {{ p.name }}
                            </button>
                            <div v-if="!filteredRoomProjectOptions.length" class="px-3 py-2 text-sm text-white-dark">
                                No projects found.
                            </div>
                        </div>
                    </div>

                    <!-- Status filter -->
                    <div ref="roomStatusFilterRef" class="user-picker rooms-toolbar-picker rooms-toolbar-picker-status" @keydown.escape="roomStatusMenuOpen = false">
                        <button type="button" class="user-picker-button" @click="toggleRoomStatusMenu">
                            <span class="truncate" :class="{ 'text-white-dark': !roomStatusFilter }">
                                {{ roomStatusFilterLabel }}
                            </span>
                            <icon-caret-down class="w-4 h-4 text-white-dark shrink-0 ml-auto" />
                        </button>
                        <div v-if="roomStatusMenuOpen" class="user-picker-menu">
                            <button
                                v-for="opt in roomStatusOptions"
                                :key="opt.value || 'all'"
                                type="button"
                                class="user-picker-option"
                                :class="{ 'is-selected': roomStatusFilter === opt.value }"
                                @mousedown.prevent="selectRoomStatusFilter(opt.value)"
                            >
                                {{ opt.label }}
                            </button>
                        </div>
                    </div>

                    <div class="rooms-toolbar-actions">
                        <div class="rooms-view-switch flex bg-gray-100 rounded-md p-1 text-xs">
                            <button class="px-3 py-1 rounded-md" :class="roomView === 'grid' ? 'bg-white shadow-sm font-semibold' : ''" @click="roomView = 'grid'">Grid</button>
                            <button class="px-3 py-1 rounded-md" :class="roomView === 'list' ? 'bg-white shadow-sm font-semibold' : ''" @click="roomView = 'list'">List</button>
                        </div>
                        <button v-if="canManage" class="btn btn-primary btn-sm gap-2" @click="openAddRoom">
                            <icon-plus class="w-4 h-4" /> Add Room
                        </button>
                    </div>
                </div>

                <!-- Grid (also forced on mobile for readability) -->
                <div v-if="showRoomsAsGrid" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    <div
                        v-for="room in filteredRooms"
                        :key="room.id"
                        class="rounded-xl border border-gray-200 hover:border-primary/50 hover:shadow-md transition-all bg-white"
                    >
                        <div class="h-2" :class="completionBarColor(room.completion)"></div>
                        <div class="p-4">
                            <div class="flex items-start justify-between gap-2">
                                <div>
                                    <router-link :to="`${basePath}/rooms/${isClient ? room.uuid : room.id}`" class="font-bold text-gray-800 hover:text-primary">
                                        {{ room.name }}
                                    </router-link>
                                    <div class="text-xs text-gray-500 mt-0.5">
                                        {{ room.type }} • {{ room.serviceType }}
                                    </div>
                                </div>
                                <span class="badge" :class="statusBadgeClass(room.status)">{{ room.status }}</span>
                            </div>

                            <div class="mt-3 text-xs text-gray-500">
                                Source project: <span class="font-medium text-gray-700">{{ room.sourceProjectName }}</span>
                            </div>

                            <div class="mt-3 grid grid-cols-3 gap-2 text-center">
                                <div class="rounded-md bg-gray-50 p-2">
                                    <div class="text-xs text-gray-500">Items</div>
                                    <div class="font-bold">{{ room.linesCount }}</div>
                                </div>
                                <div class="rounded-md bg-gray-50 p-2">
                                    <div class="text-xs text-gray-500">Budget</div>
                                    <div class="font-bold text-sm">{{ formatMoney(room.budget) }}</div>
                                </div>
                                <div class="rounded-md bg-gray-50 p-2">
                                    <div class="text-xs text-gray-500">Spent</div>
                                    <div class="font-bold text-sm">{{ formatMoney(room.spent) }}</div>
                                </div>
                            </div>

                            <div class="mt-3">
                                <div class="flex items-center justify-between text-xs mb-1">
                                    <span class="text-gray-500">Completion</span>
                                    <span class="font-semibold">{{ room.completion }}%</span>
                                </div>
                                <div class="h-2 rounded-full bg-gray-200 overflow-hidden">
                                    <div class="h-full" :class="completionBarColor(room.completion)" :style="{ width: Math.min(100, room.completion) + '%' }"></div>
                                </div>
                            </div>

                            <div v-if="room.exceptions > 0" class="mt-3 flex items-center gap-1.5 text-xs">
                                <icon-info-triangle class="w-4 h-4 text-rose-600" />
                                <span class="text-rose-700 font-medium">{{ room.exceptions }} exception{{ room.exceptions > 1 ? 's' : '' }}</span>
                            </div>

                            <div class="mt-4 flex items-center justify-between border-t pt-3">
                                <router-link :to="`${basePath}/rooms/${isClient ? room.uuid : room.id}`" class="text-primary text-sm font-semibold hover:underline">
                                    Open Room →
                                </router-link>
                                <div class="flex items-center gap-3">
                                    <label v-if="hasDuplicateRoom(room)" class="flex items-center mb-0 mr-1" :class="canManage ? 'cursor-pointer' : 'cursor-default'" title="Budget inclusion status">
                                        <input type="checkbox" class="form-checkbox text-primary mt-0" :checked="room.includeInBudget !== false" @change="canManage ? toggleRoomBudget(room) : null" :disabled="!canManage || togglingBudget === room.id" />
                                        <span class="text-xs text-gray-600 font-medium ml-1.5 whitespace-nowrap">{{ room.includeInBudget !== false ? 'Budget included' : 'Not in budget' }}</span>
                                    </label>
                                    <div v-if="canManage" class="dropdown relative z-20">
                                        <Popper placement="top-end" offsetDistance="8">
                                            <button class="hover:text-danger">
                                                <icon-horizontal-dots class="w-4 h-4" />
                                            </button>
                                            <template #content="{ close }">
                                                <ul class="min-w-[180px]" @click="close()">
                                                    <li><a href="javascript:;" @click="openEditRoom(room)">Edit Room</a></li>
                                                    <li><a href="javascript:;" @click="openRoomDestination(room, 'move')">Move to Another Workspace</a></li>
                                                    <li><a href="javascript:;" @click="openRoomDestination(room, 'copy')">Copy to Another Workspace</a></li>
                                                    <li><a href="javascript:;" class="text-danger" @click="confirmDeleteRoom(room.id)">Delete Room</a></li>
                                                </ul>
                                            </template>
                                        </Popper>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Add room placeholder -->
                    <button
                        v-if="canManage"
                        class="rounded-xl border-2 border-dashed border-gray-300 hover:border-primary hover:bg-primary/5 flex items-center justify-center min-h-[260px] text-gray-500 hover:text-primary transition-all"
                        @click="openAddRoom"
                    >
                        <div class="text-center">
                            <icon-plus class="w-8 h-8 mx-auto mb-2" />
                            <div class="font-semibold">Add Room</div>
                            <div class="text-xs mt-1">Create blank or import from a linked project</div>
                        </div>
                    </button>
                </div>

                <!-- List (desktop only; mobile uses grid via showRoomsAsGrid) -->
                <div v-else class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>Room</th>
                                <th>Source Project</th>
                                <th>Items</th>
                                <th>Budget</th>
                                <th>Spent</th>
                                <th>Variance</th>
                                <th>Completion</th>
                                <th>Exceptions</th>
                                <th>Status</th>
                                <th class="text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="room in filteredRooms" :key="room.id">
                                <td>
                                    <router-link :to="`${basePath}/rooms/${isClient ? room.uuid : room.id}`" class="font-semibold text-primary hover:underline">
                                        {{ room.name }}
                                    </router-link>
                                    <div class="text-xs text-gray-500">{{ room.type }} • {{ room.serviceType }}</div>
                                </td>
                                <td>{{ room.sourceProjectName }}</td>
                                <td>{{ room.linesCount }}</td>
                                <td>{{ formatMoney(room.budget) }}</td>
                                <td>{{ formatMoney(room.spent) }}</td>
                                <td :class="varianceClass(room.spent - room.budget)">
                                    {{ formatMoney(room.spent - room.budget) }}
                                </td>
                                <td class="min-w-[140px]">
                                    <div class="flex items-center gap-2">
                                        <div class="flex-1 h-1.5 rounded-full bg-gray-200 overflow-hidden">
                                            <div class="h-full" :class="completionBarColor(room.completion)" :style="{ width: Math.min(100, room.completion) + '%' }"></div>
                                        </div>
                                        <span class="text-xs font-semibold">{{ room.completion }}%</span>
                                    </div>
                                </td>
                                <td>
                                    <span v-if="room.exceptions > 0" class="badge bg-rose-50 text-rose-700">{{ room.exceptions }}</span>
                                    <span v-else class="text-gray-400 text-xs">—</span>
                                </td>
                                <td><span class="badge" :class="statusBadgeClass(room.status)">{{ room.status }}</span></td>
                                <td class="text-center">
                                    <div class="flex items-center justify-center gap-3">
                                        <label v-if="hasDuplicateRoom(room)" class="flex items-center mb-0 mr-2" :class="canManage ? 'cursor-pointer' : 'cursor-default'" title="Budget inclusion status">
                                            <input type="checkbox" class="form-checkbox text-primary mt-0" :checked="room.includeInBudget !== false" @change="canManage ? toggleRoomBudget(room) : null" :disabled="!canManage || togglingBudget === room.id" />
                                        </label>
                                        <router-link :to="`${basePath}/rooms/${isClient ? room.uuid : room.id}`" class="hover:text-info">
                                            <icon-eye class="w-4.5 h-4.5" />
                                        </router-link>
                                        <template v-if="canManage">
                                            <button class="hover:text-primary"><icon-copy class="w-4.5 h-4.5" /></button>
                                            <button class="hover:text-danger" @click="confirmDeleteRoom(room.id)">
                                                <icon-trash-lines class="w-4.5 h-4.5" />
                                            </button>
                                        </template>
                                    </div>
                                </td>
                            </tr>
                            <tr v-if="filteredRooms.length === 0">
                                <td colspan="10" class="text-center py-8 text-gray-500">No rooms match.</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Source Projects tab -->
            <div v-if="activeTab === 'projects'" class="p-3 sm:p-5">
                <div class="flex items-center justify-between mb-4 gap-2 flex-wrap">
                    <h3 class="font-semibold text-lg">Linked Source Projects</h3>
                    <button v-if="canManage" class="btn btn-primary btn-sm gap-2" @click="openAddProject">
                        <icon-plus class="w-4 h-4" /> Link Project
                    </button>
                </div>
                <div class="space-y-2">
                    <div v-for="p in workspace.sourceProjects" :key="p.id" class="border rounded-lg p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-gray-50">
                        <div class="min-w-0">
                            <div class="font-semibold break-words">{{ p.name }}</div>
                            <div class="text-sm text-gray-500">Client: {{ p.clientName }} • Linked on {{ p.addedAt }}</div>
                        </div>
                        <div v-if="canManage" class="flex items-center gap-2 flex-wrap shrink-0">
                            <router-link :to="`/apps/invoice/add/${p.id}`" class="btn btn-sm btn-outline-primary">View Project</router-link>
                            <button class="btn btn-sm btn-outline-danger" @click="detachProject(p.id)">Detach</button>
                        </div>
                    </div>
                    <div v-if="workspace.sourceProjects.length === 0" class="text-center py-8 text-gray-500">
                        No projects linked yet.
                    </div>
                </div>
            </div>

            <!-- Clients tab -->
            <div v-if="activeTab === 'clients'" class="p-3 sm:p-5">
                <div class="flex items-center justify-between mb-4 gap-2 flex-wrap">
                    <div>
                        <h3 class="font-semibold text-lg">Clients</h3>
                        <p class="text-sm text-gray-500 mt-0.5">Clients linked via source projects. Update phone or address as needed.</p>
                    </div>
                </div>

                <div v-if="loadingProcurementClients" class="text-sm text-gray-500 text-center py-10">
                    <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
                    <div class="mt-3">Loading clients...</div>
                </div>
                <div
                    v-else-if="!procurementClients.length"
                    class="text-sm text-gray-500 text-center py-10 border border-dashed rounded-xl"
                >
                    No clients found for this workspace yet.
                </div>
                <div v-else class="border rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-[minmax(0,15rem)_1fr] lg:grid-cols-[minmax(0,17rem)_1fr] min-h-[360px]">
                    <div class="border-b md:border-b-0 md:border-r border-gray-200 overflow-y-auto max-h-[40vh] md:max-h-[520px] bg-slate-50/80">
                        <button
                            v-for="c in procurementClients"
                            :key="String(c.projectId)"
                            type="button"
                            class="w-full text-left px-3 py-3 flex items-start gap-2.5 border-b border-gray-100 last:border-b-0 transition-colors"
                            :class="selectedManageClientId === String(c.projectId)
                                ? 'bg-white border-l-2 border-l-primary shadow-sm'
                                : 'hover:bg-white/80 border-l-2 border-l-transparent'"
                            @click="selectedManageClientId = String(c.projectId)"
                        >
                            <div
                                class="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                                :class="selectedManageClientId === String(c.projectId)
                                    ? 'bg-primary text-white'
                                    : 'bg-slate-200 text-slate-700'"
                            >
                                {{ clientInitials(c.clientName || c.clientEmail) }}
                            </div>
                            <div class="min-w-0 flex-1">
                                <div class="font-semibold text-sm text-gray-800 truncate">{{ c.clientName || 'Client' }}</div>
                                <div class="text-xs text-gray-500 truncate">{{ c.clientEmail || 'No email' }}</div>
                                <div class="text-[11px] text-gray-400 truncate mt-0.5">{{ c.projectName || 'Project' }}</div>
                            </div>
                        </button>
                    </div>

                    <div class="p-4 sm:p-5 bg-white">
                        <template v-if="selectedManageClient && selectedManageClientForm">
                            <div class="flex items-start gap-3 mb-5 pb-4 border-b border-gray-100">
                                <div class="w-11 h-11 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold shrink-0">
                                    {{ clientInitials(selectedManageClient.clientName || selectedManageClient.clientEmail) }}
                                </div>
                                <div class="min-w-0">
                                    <div class="font-semibold text-base text-gray-800">{{ selectedManageClient.clientName || 'Client' }}</div>
                                    <div class="text-sm text-gray-500 break-all">{{ selectedManageClient.clientEmail || '—' }}</div>
                                    <div class="mt-1.5 inline-flex items-center text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 max-w-full truncate">
                                        {{ selectedManageClient.projectName || 'Linked project' }}
                                    </div>
                                </div>
                            </div>

                            <div class="space-y-4 max-w-lg">
                                <div>
                                    <label class="block text-sm font-semibold mb-1.5">Phone number</label>
                                    <input
                                        v-model="selectedManageClientForm.clientPhone"
                                        type="text"
                                        class="form-input w-full"
                                        placeholder="e.g. +1 555 0100"
                                        :disabled="!!savingClientProjectId"
                                    />
                                </div>
                                <div>
                                    <label class="block text-sm font-semibold mb-1.5">Address</label>
                                    <textarea
                                        v-model="selectedManageClientForm.clientAddress"
                                        rows="3"
                                        class="form-textarea w-full"
                                        placeholder="Street, city, state, zip"
                                        :disabled="!!savingClientProjectId"
                                    />
                                </div>
                                <div class="flex items-center justify-end gap-2 pt-1">
                                    <button
                                        type="button"
                                        class="btn btn-outline-secondary"
                                        :disabled="!!savingClientProjectId"
                                        @click="resetSelectedManageClientForm"
                                    >
                                        Reset
                                    </button>
                                    <button
                                        type="button"
                                        class="btn btn-primary min-w-[7rem]"
                                        :disabled="!!savingClientProjectId"
                                        @click="saveProcurementClient(selectedManageClient.projectId)"
                                    >
                                        {{ savingClientProjectId === selectedManageClientId ? 'Saving...' : 'Save changes' }}
                                    </button>
                                </div>
                            </div>
                        </template>
                        <div v-else class="py-16 text-center text-sm text-gray-500">
                            Select a client from the list.
                        </div>
                    </div>
                </div>
            </div>

            <!-- Notes tab -->
            <div v-if="activeTab === 'notes'" class="p-3 sm:p-5">
                <div class="flex items-center justify-between mb-4">
                    <h3 class="font-semibold text-lg">Workspace Notes</h3>
                    <button v-if="!isClient && !safeMode" class="btn btn-primary btn-sm gap-2" @click="openAddNote">
                        <icon-plus class="w-4 h-4" /> Add Note
                    </button>
                </div>
                
                <div v-if="!workspace.workspaceNotes?.length" class="text-center py-10 border border-dashed rounded-xl text-gray-500">
                    No notes added to this workspace yet.
                </div>
                
                <div v-else class="space-y-4">
                    <div v-for="note in workspace.workspaceNotes" :key="note.id" class="border rounded-lg p-4 bg-white shadow-sm hover:shadow-md transition-shadow relative group">
                        <div class="flex justify-between items-start mb-2">
                            <div class="flex items-center gap-2">
                                <div class="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                                    {{ activityInitials(note.authorName) }}
                                </div>
                                <div>
                                    <div class="font-semibold text-sm">{{ note.authorName || 'Unknown User' }}</div>
                                    <div class="text-xs text-gray-400" :title="note.createdAt">{{ formatActivityTime(note.createdAt) }}</div>
                                </div>
                            </div>
                            
                            <div v-if="!isClient && !safeMode" class="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                                <button class="text-gray-400 hover:text-primary transition-colors" @click="openEditNote(note)">
                                    <icon-horizontal-dots class="w-4 h-4" />
                                </button>
                                <button class="text-gray-400 hover:text-danger transition-colors" @click="confirmDeleteNote(note.id)">
                                    <icon-trash-lines class="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                        <div class="text-gray-700 text-sm whitespace-pre-wrap ml-10">{{ note.content }}</div>
                    </div>
                </div>
            </div>

            <!-- Activity tab -->
            <div v-if="activeTab === 'activity'" class="p-3 sm:p-5">
                <div v-if="loadingActivities" class="text-sm text-gray-500 text-center py-10">
                    <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
                    <div class="mt-3">Loading activity...</div>
                </div>
                <div
                    v-else-if="!activities.length"
                    class="text-sm text-gray-500 text-center py-10 border border-dashed rounded-xl"
                >
                    No activity recorded for this workspace yet.
                </div>
                <template v-else>
                    <ol class="relative space-y-0 pl-2">
                        <li
                            v-for="(entry, idx) in activities"
                            :key="`${entry.activitySource || 'SHEET'}-${entry.id ?? idx}`"
                            class="relative flex gap-4 pb-6 last:pb-0"
                        >
                            <div class="flex flex-col items-center shrink-0">
                                <div class="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold ring-4 ring-white z-10">
                                    {{ activityInitials(entry.userName) }}
                                </div>
                                <div
                                    v-if="idx < activities.length - 1"
                                    class="w-px flex-1 bg-gray-200 mt-1 min-h-[1.5rem]"
                                ></div>
                            </div>
                            <div class="flex-1 min-w-0 pt-0.5">
                                <div class="flex items-start justify-between gap-3 flex-wrap">
                                    <div class="min-w-0">
                                        <div class="text-sm font-semibold text-gray-800" :title="entry.actionType">
                                            {{ formatActivityAction(entry.actionType) }}
                                        </div>
                                        <div class="text-xs text-gray-500 mt-0.5">
                                            by
                                            <span class="font-medium text-gray-700">{{ entry.userName || 'System' }}</span>
                                            <span v-if="entry.roomName" class="text-gray-400"> · {{ entry.roomName }}</span>
                                            <span v-if="entry.itemName" class="text-gray-400"> · Line: {{ entry.itemName }}</span>
                                            <span v-else-if="entry.entityType && !entry.itemName" class="text-gray-400">
                                                · {{ entry.entityType }}
                                            </span>
                                        </div>
                                    </div>
                                    <time class="text-xs text-gray-500 shrink-0" :title="entry.createdAt || ''">
                                        {{ formatActivityTime(entry.createdAt) }}
                                    </time>
                                </div>
                                <p class="text-sm text-gray-600 mt-1.5 leading-relaxed">
                                    {{ entry.description || '—' }}
                                </p>
                            </div>
                        </li>
                    </ol>

                    <div
                        v-if="activityTotalItems > 0"
                        class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-5 pt-4 border-t border-gray-100"
                    >
                        <div class="text-sm text-gray-500">
                            Showing
                            <span class="font-semibold text-gray-700">
                                {{ activityPageNumber * activityPageSize + 1 }}–{{
                                    Math.min((activityPageNumber + 1) * activityPageSize, activityTotalItems)
                                }}
                            </span>
                            of
                            <span class="font-semibold text-gray-700">{{ activityTotalItems }}</span>
                        </div>
                        <div class="flex items-center gap-3">
                            <span class="text-sm text-gray-500 whitespace-nowrap">
                                Page
                                <span class="font-semibold text-gray-700">{{ activityCurrentPage }}</span>
                                of
                                <span class="font-semibold text-gray-700">{{ activityTotalPages }}</span>
                            </span>
                            <div class="flex gap-2">
                                <button
                                    type="button"
                                    class="btn btn-outline-primary btn-sm"
                                    :disabled="activityPageNumber === 0 || loadingActivities"
                                    @click="changeActivityPage(activityPageNumber - 1)"
                                >
                                    Previous
                                </button>
                                <button
                                    type="button"
                                    class="btn btn-outline-primary btn-sm"
                                    :disabled="activityPageNumber + 1 >= activityTotalPages || loadingActivities"
                                    @click="changeActivityPage(activityPageNumber + 1)"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </div>
                </template>
            </div>

            <!-- Settings tab -->
            <div v-if="activeTab === 'settings'" class="p-3 sm:p-5 space-y-4">
                <div ref="fieldVisibilitySection" class="rounded-lg border p-4">
                    <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-3">
                        <div>
                            <div class="font-semibold">Client / Safe Mode Field Visibility</div>
                            <p class="text-xs text-gray-500 mt-1">
                                Choose which item and candidate fields are hidden from the client portal and when Safe Mode is on.
                                Item name and candidate name are always shown.
                            </p>
                        </div>
                        <button
                            type="button"
                            class="btn btn-primary btn-sm shrink-0"
                            :disabled="savingFieldVisibility"
                            @click="saveFieldVisibility"
                        >
                            {{ savingFieldVisibility ? 'Saving…' : 'Save Visibility' }}
                        </button>
                    </div>
                    <label class="flex items-center gap-2 text-sm font-medium mb-4">
                        <input
                            v-model="fieldVisibilityForm.showAllFields"
                            type="checkbox"
                            class="form-checkbox"
                            @change="onShowAllFieldsChange"
                        />
                        Show all fields to client
                    </label>
                    <div v-if="!fieldVisibilityForm.showAllFields" class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div class="rounded-md border p-3">
                            <div class="text-sm font-semibold mb-2">Hide item fields</div>
                            <div class="space-y-2 text-sm max-h-72 overflow-y-auto">
                                <label
                                    v-for="opt in itemFieldOptions"
                                    :key="'item-' + opt.key"
                                    class="flex items-center gap-2"
                                >
                                    <input
                                        type="checkbox"
                                        class="form-checkbox"
                                        :checked="fieldVisibilityForm.hiddenItemFields.includes(opt.key)"
                                        @change="toggleHiddenField('item', opt.key, ($event.target as HTMLInputElement).checked)"
                                    />
                                    Hide {{ opt.label }}
                                </label>
                            </div>
                        </div>
                        <div class="rounded-md border p-3">
                            <div class="text-sm font-semibold mb-2">Hide candidate fields</div>
                            <div class="space-y-2 text-sm max-h-72 overflow-y-auto">
                                <label
                                    v-for="opt in candidateFieldOptions"
                                    :key="'cand-' + opt.key"
                                    class="flex items-center gap-2"
                                >
                                    <input
                                        type="checkbox"
                                        class="form-checkbox"
                                        :checked="fieldVisibilityForm.hiddenCandidateFields.includes(opt.key)"
                                        @change="toggleHiddenField('candidate', opt.key, ($event.target as HTMLInputElement).checked)"
                                    />
                                    Hide {{ opt.label }}
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="rounded-lg border p-4">
                    <div class="font-semibold mb-2">Approval Thresholds</div>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                        <div>
                            <label class="block text-xs text-gray-500 mb-1">Variance approval (over allowance)</label>
                            <div class="flex items-center"><input type="number" class="form-input w-20" value="100" /> <span class="ml-2">%</span></div>
                        </div>
                        <div>
                            <label class="block text-xs text-gray-500 mb-1">Auto-flag long lead time</label>
                            <div class="flex items-center"><input type="number" class="form-input w-20" value="45" /> <span class="ml-2">days</span></div>
                        </div>
                        <div>
                            <label class="block text-xs text-gray-500 mb-1">Required approver</label>
                            <select class="form-select"><option>Lead Designer</option><option>Admin</option></select>
                        </div>
                    </div>
                </div>
                <div class="rounded-lg border p-4 bg-rose-50">
                    <div class="font-semibold mb-2 text-rose-800">Danger Zone</div>
                    <button class="btn btn-outline-danger btn-sm" :disabled="archivingWorkspace" @click="archiveWorkspace">
                        {{ archivingWorkspace ? 'Archiving…' : 'Archive Workspace' }}
                    </button>
                </div>
            </div>
        </div>

        <ProcurementTreeView
            v-if="showTreeView && workspace"
            :workspace="workspace"
            :base-path="basePath"
            :is-client="isClient"
            :field-visibility="fieldVisibilitySettings"
            :restrict-fields="restrictFields"
            :safe-mode="safeMode"
            @close="showTreeView = false"
            @changed="fetchWorkspace"
        />

        <!-- Share with Client Modal -->
        <div v-if="showShareWithClient" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div class="bg-white rounded-xl shadow-xl w-full max-w-lg">
                <div class="px-5 py-4 border-b flex items-center justify-between">
                    <h3 class="font-bold text-lg">Share with Client</h3>
                    <button @click="showShareWithClient = false" class="text-gray-400 hover:text-danger">
                        <icon-x class="w-5 h-5" />
                    </button>
                </div>
                <div class="p-5 space-y-3">
                    <p class="text-sm text-gray-500">
                        Select a client, then send this link so they can access their procurement sheet.
                    </p>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Client link</label>
                        <div class="flex items-center gap-2">
                            <input
                                type="text"
                                class="form-input flex-1"
                                :value="clientShareLink"
                                readonly
                            />
                            <button type="button" class="btn btn-outline-primary btn-sm whitespace-nowrap" @click="copyClientShareLink">
                                Copy to Clipboard
                            </button>
                        </div>
                        <p v-if="shareCopyFeedback" class="text-xs text-success mt-2">{{ shareCopyFeedback }}</p>
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1" for="shareClientSelect">Client</label>
                        <div v-if="loadingProcurementClients" class="text-sm text-gray-500 py-2">Loading clients...</div>
                        <select
                            v-else
                            id="shareClientSelect"
                            v-model="shareSelectedClientEmail"
                            class="form-select w-full"
                            :disabled="sendingShareLink || !shareClientOptions.length"
                            @change="onShareClientSelected"
                        >
                            <option value="" disabled>
                                {{ shareClientOptions.length ? 'Select a client...' : 'No clients found' }}
                            </option>
                            <option
                                v-for="c in shareClientOptions"
                                :key="c.clientEmail"
                                :value="c.clientEmail"
                            >
                                {{ c.clientName || 'Client' }} — {{ c.clientEmail }}
                            </option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1" for="shareClientEmail">Client email</label>
                        <input
                            id="shareClientEmail"
                            v-model="shareClientEmail"
                            type="email"
                            class="form-input w-full"
                            placeholder="Select a client to fill email"
                            readonly
                            :disabled="sendingShareLink"
                        />
                    </div>
                </div>
                <div class="px-5 py-3 border-t flex justify-end gap-2">
                    <button class="btn btn-outline-secondary" :disabled="sendingShareLink" @click="showShareWithClient = false">Close</button>
                    <button
                        type="button"
                        class="btn btn-primary"
                        :disabled="sendingShareLink || !shareClientEmail.trim()"
                        @click="sendShareLinkViaEmail"
                    >
                        {{ sendingShareLink ? 'Sending...' : 'Send via Email' }}
                    </button>
                </div>
            </div>
        </div>

        <!-- Share with Contractor Modal -->
        <div v-if="showShareWithContractor" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div class="bg-white rounded-xl shadow-xl w-full max-w-lg">
                <div class="px-5 py-4 border-b flex items-center justify-between">
                    <h3 class="font-bold text-lg">Share with Contractor</h3>
                    <button @click="showShareWithContractor = false" class="text-gray-400 hover:text-danger">
                        <icon-x class="w-5 h-5" />
                    </button>
                </div>
                <div class="p-5 space-y-3">
                    <p class="text-sm text-gray-500">
                        Generate a secure, view-only link for a contractor. They can view the sheet without logging in.
                        <br/>
                        <span class="text-rose-500 font-semibold mt-1 inline-block">The link will expire in 30 days.</span>
                    </p>
                    <div v-if="!contractorShareLink" class="text-center py-6">
                        <div class="animate-spin border-4 border-primary border-r-transparent rounded-full w-8 h-8 mx-auto mb-3"></div>
                        <p class="text-sm text-gray-500">Generating secure link...</p>
                    </div>
                    <template v-else>
                        <div>
                            <label class="block text-sm font-semibold mb-1">Contractor link</label>
                            <div class="flex items-center gap-2">
                                <input
                                    type="text"
                                    class="form-input flex-1"
                                    :value="contractorShareLink"
                                    readonly
                                />
                                <button type="button" class="btn btn-outline-primary btn-sm whitespace-nowrap" @click="copyContractorShareLink">
                                    Copy to Clipboard
                                </button>
                            </div>
                            <p v-if="contractorShareCopyFeedback" class="text-xs text-success mt-2">{{ contractorShareCopyFeedback }}</p>
                        </div>
                        <div>
                            <label class="block text-sm font-semibold mb-1" for="shareContractorEmail">Contractor email (optional)</label>
                            <input
                                id="shareContractorEmail"
                                v-model="shareContractorEmail"
                                type="email"
                                class="form-input w-full"
                                placeholder="Enter email to send link"
                                :disabled="sendingContractorLink"
                            />
                        </div>
                    </template>
                </div>
                <div class="px-5 py-3 border-t flex justify-end gap-2">
                    <button class="btn btn-outline-secondary" :disabled="sendingContractorLink" @click="showShareWithContractor = false">Close</button>
                    <button
                        v-if="contractorShareLink"
                        type="button"
                        class="btn btn-primary"
                        :disabled="sendingContractorLink || !shareContractorEmail.trim()"
                        @click="sendContractorShareLinkEmail"
                    >
                        {{ sendingContractorLink ? 'Sending...' : 'Send via Email' }}
                    </button>
                </div>
            </div>
        </div>

        <!-- Link Project Modal (real /api/v1/projects) -->
        <div v-if="showAddProject" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div class="bg-white rounded-xl shadow-xl w-full max-w-2xl">
                <div class="px-5 py-4 border-b flex items-center justify-between">
                    <h3 class="font-bold text-lg">Link Project to Workspace</h3>
                    <button @click="showAddProject = false" class="text-gray-400 hover:text-danger">
                        <icon-x class="w-5 h-5" />
                    </button>
                </div>
                <div class="p-5 space-y-3">
                    <div class="text-xs text-gray-500">
                        Pick existing projects (the same ones from <b>Project Management → Projects</b>). Their rooms and allowance items will become available
                        in this workspace.
                    </div>
                    <div class="flex items-center gap-2">
                        <input v-model="projectSearch" type="text" class="form-input flex-1" placeholder="Search by project name, client, email..." />
                        <button class="btn btn-outline-primary btn-sm" @click="fetchAvailableProjects()">Refresh</button>
                    </div>
                    <div v-if="loadingProjects" class="border rounded-lg p-6 flex items-center justify-center">
                        <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-6 h-6 inline-block"></span>
                        <span class="ml-3 text-sm text-gray-500">Loading projects...</span>
                    </div>
                    <div v-else-if="projectsError" class="border rounded-lg p-6 text-center text-sm text-rose-600">{{ projectsError }}</div>
                    <div v-else class="border rounded-lg divide-y max-h-72 overflow-y-auto">
                        <label
                            v-for="p in unlinkedAvailableProjects"
                            :key="p.id"
                            class="flex items-start gap-3 p-3 hover:bg-gray-50 cursor-pointer"
                        >
                            <input type="checkbox" class="form-checkbox mt-1" :value="p.id" v-model="newlySelectedProjectIds" />
                            <div class="flex-1">
                                <div class="font-semibold text-sm">{{ p.projectName || 'Untitled Project' }}</div>
                                <div class="text-xs text-gray-500">Client: {{ p.clientName || '—' }} <span v-if="p.clientEmail">• {{ p.clientEmail }}</span></div>
                            </div>
                            <span v-if="p.status" class="badge text-[10px] bg-gray-100 text-gray-700">{{ p.status }}</span>
                        </label>
                        <div v-if="unlinkedAvailableProjects.length === 0" class="p-6 text-center text-sm text-gray-500">
                            No more projects available to link.
                        </div>
                    </div>
                </div>
                <div class="px-5 py-3 border-t flex justify-end gap-2">
                    <button class="btn btn-outline-secondary" @click="showAddProject = false">Cancel</button>
                    <button class="btn btn-primary" :disabled="newlySelectedProjectIds.length === 0 || linkingProjects" @click="confirmLinkProjects">
                        <span v-if="linkingProjects" class="animate-[spin_1.5s_linear_infinite] border-2 border-white border-r-transparent rounded-full w-4 h-4 inline-block mr-2"></span>
                        {{ linkingProjects ? 'Linking...' : `Link ${newlySelectedProjectIds.length || ''} Project${newlySelectedProjectIds.length === 1 ? '' : 's'}` }}
                    </button>
                </div>
            </div>
        </div>

        <!-- Add Room Modal -->
        <div v-if="showAddRoom" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
            <div class="bg-white rounded-xl shadow-xl w-full max-w-lg">
                <div class="px-5 py-4 border-b flex items-center justify-between">
                    <h3 class="font-bold text-lg">Add Room</h3>
                    <button @click="showAddRoom = false" class="text-gray-400 hover:text-danger">
                        <icon-x class="w-5 h-5" />
                    </button>
                </div>
                <div class="p-5 space-y-3">
                    <div>
                        <label class="block text-sm font-semibold mb-1">Source Project</label>
                        <select v-model="addRoomForm.source" class="form-select" :disabled="!workspace.sourceProjects.length">
                            <option value="blank" disabled>Select a linked project…</option>
                            <option v-for="p in workspace.sourceProjects" :key="p.id" :value="p.id">From project: {{ p.name }}</option>
                        </select>
                    </div>

                    <div v-if="addRoomForm.source !== 'blank'">
                        <div class="flex bg-gray-100 rounded-md p-1 text-sm">
                            <button
                                type="button"
                                class="flex-1 px-3 py-1.5 rounded-md"
                                :class="roomCreationMode === 'import' ? 'bg-white shadow-sm font-semibold' : 'text-gray-600'"
                                @click="roomCreationMode = 'import'"
                            >
                                Import Existing
                            </button>
                            <button
                                type="button"
                                class="flex-1 px-3 py-1.5 rounded-md"
                                :class="roomCreationMode === 'custom' ? 'bg-white shadow-sm font-semibold' : 'text-gray-600'"
                                @click="roomCreationMode = 'custom'"
                            >
                                Create Custom
                            </button>
                        </div>

                        <!-- Import existing rooms from the linked project -->
                        <div v-if="roomCreationMode === 'import'" class="space-y-2">
                            <label class="block text-sm font-semibold mb-1">Pick rooms from this project</label>
                            <div v-if="loadingProjectRooms" class="border rounded-lg p-4 flex items-center justify-center text-xs text-gray-500">
                                <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-5 h-5 inline-block"></span>
                                <span class="ml-2">Loading rooms...</span>
                            </div>
                            <div v-else-if="projectRoomsError" class="border rounded-lg p-3 text-xs text-rose-600">{{ projectRoomsError }}</div>
                            <div v-else class="border rounded-lg divide-y max-h-56 overflow-y-auto">
                                <label
                                    v-for="r in projectRooms"
                                    :key="r.id"
                                    class="flex items-start gap-3 p-2.5 hover:bg-gray-50 cursor-pointer"
                                >
                                    <input type="checkbox" class="form-checkbox mt-1" :value="r.id" v-model="addRoomForm.selectedRoomIds" />
                                    <div class="flex-1">
                                        <div class="font-semibold text-sm">{{ r.roomName || 'Unnamed room' }}</div>
                                        <div class="text-xs text-gray-500">{{ r.roomType || '—' }} • {{ r.serviceType || '—' }}</div>
                                    </div>
                                    <span class="badge text-[10px] bg-gray-100 text-gray-700">{{ (r.roomItems || r.items || []).length }} items</span>
                                </label>
                                <div v-if="projectRooms.length === 0" class="p-4 text-center text-xs text-gray-500">
                                    This project has no rooms yet.
                                </div>
                            </div>
                        </div>

                        <!-- Create a custom room that lives only on this procurement sheet -->
                        <div v-else class="space-y-3">
                            <div>
                                <label class="block text-sm font-semibold mb-1">Room Type</label>
                                <div
                                    v-if="roomTypeOptions.length"
                                    data-room-type-picker
                                    class="relative"
                                    @keydown.esc="closeRoomTypeMenu"
                                >
                                    <button
                                        type="button"
                                        class="form-input w-full flex items-center justify-between gap-2 text-left"
                                        :class="roomTypeMenuOpen ? 'ring-1 ring-primary border-primary' : ''"
                                        @click="toggleRoomTypeMenu"
                                    >
                                        <span :class="customRoomType ? 'text-gray-800' : 'text-gray-400'">
                                            {{ customRoomType || 'Select a room type…' }}
                                        </span>
                                        <icon-caret-down
                                            class="w-4 h-4 text-gray-400 shrink-0 transition-transform"
                                            :class="roomTypeMenuOpen ? 'rotate-180' : ''"
                                        />
                                    </button>
                                    <div
                                        v-if="roomTypeMenuOpen"
                                        class="absolute z-20 mt-1.5 w-full rounded-lg border border-gray-200 bg-white shadow-lg overflow-hidden"
                                    >
                                        <div class="p-2 border-b border-gray-100">
                                            <div class="relative">
                                                <icon-search class="w-4 h-4 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                <input
                                                    ref="roomTypeSearchInput"
                                                    v-model="roomTypeSearch"
                                                    type="text"
                                                    class="form-input pl-8 py-2 text-sm"
                                                    placeholder="Search room types…"
                                                    @click.stop
                                                />
                                            </div>
                                        </div>
                                        <ul class="max-h-48 overflow-y-auto py-1 custom-scrollbar">
                                            <li v-if="filteredRoomTypeOptions.length === 0" class="px-3 py-3 text-sm text-gray-400 text-center">
                                                No matching room types
                                            </li>
                                            <li v-for="rt in filteredRoomTypeOptions" :key="rt.key">
                                                <button
                                                    type="button"
                                                    class="w-full text-left px-3 py-2.5 text-sm transition-colors"
                                                    :class="customRoomType === rt.roomType
                                                        ? 'bg-primary/10 text-primary font-semibold'
                                                        : 'text-gray-700 hover:bg-gray-50'"
                                                    @click="selectCustomRoomType(rt)"
                                                >
                                                    {{ rt.roomType }}
                                                </button>
                                            </li>
                                        </ul>
                                    </div>
                                </div>
                                <input
                                    v-else
                                    v-model="customRoomType"
                                    type="text"
                                    class="form-input"
                                    placeholder="e.g. Bedroom"
                                />
                            </div>
                            <div>
                                <label class="block text-sm font-semibold mb-1">Room Name</label>
                                <input
                                    v-model="customRoomName"
                                    type="text"
                                    class="form-input"
                                    placeholder="e.g. Primary Suite Sitting Area"
                                />
                            </div>
                        </div>
                    </div>

                </div>
                <div class="px-5 py-3 border-t flex justify-end gap-2">
                    <button class="btn btn-outline-secondary" @click="showAddRoom = false">Cancel</button>
                    <button class="btn btn-primary" :disabled="!canSubmitAddRoom || savingRoom" @click="confirmAddRoom">
                        <span v-if="savingRoom" class="animate-[spin_1.5s_linear_infinite] border-2 border-white border-r-transparent rounded-full w-4 h-4 inline-block mr-2"></span>
                        {{ savingRoom ? 'Adding...' : roomCreationMode === 'import' ? `Add ${addRoomForm.selectedRoomIds.length || ''} Room(s)` : 'Create Custom Room' }}
                    </button>
                </div>
            </div>
        </div>
    </div>
    <div v-else-if="!loadingWorkspace" class="p-10 text-center text-gray-500">Workspace not found.</div>
    <div v-else class="p-10 text-center text-gray-500">
        <span class="animate-[spin_1.5s_linear_infinite] border-4 border-primary border-r-transparent rounded-full w-8 h-8 inline-block"></span>
        <div class="mt-4">Loading workspace...</div>
    </div>

    <!-- Edit Workspace Modal -->
    <div v-if="showEditWorkspace" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
        <div class="bg-white rounded-xl shadow-xl w-full max-w-lg">
            <div class="px-5 py-4 border-b flex items-center justify-between">
                <h3 class="font-bold text-lg">Edit Workspace</h3>
                <button @click="showEditWorkspace = false" class="text-gray-400 hover:text-danger">
                    <icon-x class="w-5 h-5" />
                </button>
            </div>
            <div class="p-5 space-y-3">
                <div>
                    <label class="block text-sm font-semibold mb-1">Workspace Name <span class="text-rose-500">*</span></label>
                    <input v-model="editForm.sheetName" type="text" class="form-input" />
                </div>
                <div>
                    <label class="block text-sm font-semibold mb-1">Client Name</label>
                    <input v-model="editForm.clientName" type="text" class="form-input" />
                </div>
                <div>
                    <label class="block text-sm font-semibold mb-1">Starting Date</label>
                    <input v-model="editForm.targetDate" type="date" class="form-input" />
                </div>
                <div>
                    <label class="block text-sm font-semibold mb-1">Lead Designer</label>
                    <UserPickerDropdown v-model="editForm.leadDesigner" placeholder="None" />
                </div>
                <div>
                    <label class="block text-sm font-semibold mb-1">Procurement Assistant</label>
                    <UserPickerDropdown v-model="editForm.procurementAssistant" placeholder="None" />
                </div>
                <div>
                    <div class="flex justify-between items-center mb-2">
                        <label class="block text-sm font-semibold">Notes</label>
                        <button v-if="!safeMode" type="button" class="btn btn-sm btn-outline-primary" @click="openAddNote">Add Note</button>
                    </div>
                    <div v-if="!workspace.workspaceNotes?.length" class="text-center py-4 border border-dashed rounded-xl text-gray-500 text-sm">
                        No notes added yet.
                    </div>
                    <div v-else class="space-y-3 max-h-60 overflow-y-auto pr-2">
                        <div v-for="note in workspace.workspaceNotes" :key="note.id" class="border rounded-md p-3 bg-gray-50 relative group">
                            <div class="flex justify-between items-start mb-1">
                                <div class="font-semibold text-xs">{{ note.authorName || 'Unknown User' }} <span class="text-gray-400 font-normal ml-1">{{ formatActivityTime(note.createdAt) }}</span></div>
                                <div v-if="!isClient && !safeMode" class="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button type="button" class="text-gray-400 hover:text-primary transition-colors" @click.prevent="openEditNote(note)"><icon-horizontal-dots class="w-3 h-3" /></button>
                                    <button type="button" class="text-gray-400 hover:text-danger transition-colors" @click.prevent="confirmDeleteNote(note.id)"><icon-trash-lines class="w-3 h-3" /></button>
                                </div>
                            </div>
                            <div class="text-gray-700 text-xs whitespace-pre-wrap">{{ note.content }}</div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="px-5 py-3 border-t flex justify-end gap-2">
                <button class="btn btn-outline-secondary" @click="showEditWorkspace = false">Cancel</button>
                <button class="btn btn-primary" @click="confirmEditWorkspace" :disabled="savingWorkspace">
                    <span v-if="savingWorkspace" class="animate-[spin_1.5s_linear_infinite] border-2 border-white border-r-transparent rounded-full w-4 h-4 inline-block mr-2"></span>
                    {{ savingWorkspace ? 'Saving...' : 'Save Changes' }}
                </button>
            </div>
        </div>
    </div>

    <!-- Edit Room Modal (same fields/API as room detail) -->
    <div v-if="showEditRoom" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
        <div class="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div class="px-6 py-4 border-b flex items-center justify-between">
                <h2 class="font-bold text-lg">Edit Room</h2>
                <button type="button" class="text-gray-400 hover:text-gray-600" :disabled="loadingEditRoom || savingEditRoom" @click="closeEditRoom">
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
                            :disabled="savingEditRoom"
                        />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Room Type</label>
                        <input
                            v-model="editRoomForm.roomType"
                            type="text"
                            class="form-input"
                            placeholder="e.g. Bedroom"
                            :disabled="savingEditRoom"
                        />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold mb-1">Notes</label>
                        <textarea
                            v-model="editRoomForm.notes"
                            class="form-textarea"
                            rows="3"
                            placeholder="Optional notes..."
                            :disabled="savingEditRoom"
                        ></textarea>
                    </div>
                </div>
            </div>
            <div class="px-6 py-4 border-t flex justify-end gap-2">
                <button type="button" class="btn btn-outline-secondary" :disabled="loadingEditRoom || savingEditRoom" @click="closeEditRoom">
                    Cancel
                </button>
                <button type="button" class="btn btn-primary" :disabled="loadingEditRoom || savingEditRoom" @click="saveEditRoom">
                    {{ savingEditRoom ? 'Saving…' : 'Save Changes' }}
                </button>
            </div>
        </div>
    </div>

    <!-- Select Destination (Move / Copy Room) -->
    <div v-if="showRoomDestination" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
        <div class="bg-white rounded-xl shadow-xl w-full max-w-lg">
            <div class="px-5 py-4 border-b flex items-center justify-between">
                <h3 class="font-bold text-lg">Select Destination</h3>
                <button type="button" class="text-gray-400 hover:text-danger" @click="closeRoomDestination">
                    <icon-x class="w-5 h-5" />
                </button>
            </div>
            <div class="p-5 space-y-4">
                <p class="text-sm text-gray-600">
                    {{ roomDestinationMode === 'copy' ? 'Copy' : 'Move' }}
                    <b>{{ roomDestinationName }}</b>
                    to a workspace and project.
                </p>

                <div>
                    <label class="block text-sm font-semibold mb-1">Workspace <span class="text-rose-500">*</span></label>
                    <div ref="destWorkspacePickerRef" class="user-picker" @keydown.escape="destWorkspaceMenuOpen = false">
                        <button type="button" class="user-picker-button" @click="toggleDestWorkspaceMenu">
                            <span class="truncate" :class="{ 'text-white-dark': !selectedDestWorkspace }">
                                {{ selectedDestWorkspace ? selectedDestWorkspace.sheetName : 'Select workspace...' }}
                            </span>
                            <icon-caret-down class="w-4 h-4 text-white-dark shrink-0 ml-auto" />
                        </button>
                        <div v-if="destWorkspaceMenuOpen" class="user-picker-menu" @scroll="handleDestWorkspaceScroll">
                            <input
                                v-model="destWorkspaceSearch"
                                type="text"
                                class="form-input user-picker-search"
                                placeholder="Search workspaces..."
                                @click.stop
                            />
                            <button
                                v-for="sheet in destWorkspaceOptions"
                                :key="sheet.id"
                                type="button"
                                class="user-picker-option"
                                :class="{ 'is-selected': selectedDestWorkspace?.id === sheet.id }"
                                @mousedown.prevent="selectDestWorkspace(sheet)"
                            >
                                <div class="font-medium">{{ sheet.sheetName }}</div>
                                <div class="text-xs text-white-dark">
                                    {{ sheet.code || '—' }}{{ sheet.clientName ? ` • ${sheet.clientName}` : '' }}
                                </div>
                            </button>
                            <div v-if="loadingDestWorkspaces" class="px-3 py-2 text-sm text-white-dark">Loading...</div>
                            <div v-else-if="!destWorkspaceOptions.length" class="px-3 py-2 text-sm text-white-dark">No workspaces found.</div>
                            <div v-if="loadingMoreDestWorkspaces" class="px-3 py-2 text-sm text-center text-white-dark">Loading more...</div>
                        </div>
                    </div>
                </div>

                <div>
                    <label class="block text-sm font-semibold mb-1">Project <span class="text-rose-500">*</span></label>
                    <div ref="destProjectPickerRef" class="user-picker" @keydown.escape="destProjectMenuOpen = false">
                        <button
                            type="button"
                            class="user-picker-button"
                            :disabled="!selectedDestWorkspace || loadingDestProjects"
                            :class="{ 'opacity-60 cursor-not-allowed': !selectedDestWorkspace || loadingDestProjects }"
                            @click="toggleDestProjectMenu"
                        >
                            <span class="truncate" :class="{ 'text-white-dark': !selectedDestProject }">
                                {{
                                    !selectedDestWorkspace
                                        ? 'Select a workspace first...'
                                        : loadingDestProjects
                                          ? 'Loading projects...'
                                          : selectedDestProject
                                            ? selectedDestProject.projectName
                                            : 'Select project...'
                                }}
                            </span>
                            <icon-caret-down class="w-4 h-4 text-white-dark shrink-0 ml-auto" />
                        </button>
                        <div v-if="destProjectMenuOpen && selectedDestWorkspace && !loadingDestProjects" class="user-picker-menu">
                            <button
                                v-for="project in destProjectOptions"
                                :key="project.id"
                                type="button"
                                class="user-picker-option"
                                :class="{ 'is-selected': selectedDestProject?.id === project.id }"
                                @mousedown.prevent="selectDestProject(project)"
                            >
                                <div class="font-medium">{{ project.projectName }}</div>
                                <div v-if="project.clientName" class="text-xs text-white-dark">{{ project.clientName }}</div>
                            </button>
                            <div v-if="!destProjectOptions.length" class="px-3 py-2 text-sm text-white-dark">
                                No projects in this workspace.
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="px-5 py-3 border-t flex justify-end gap-2">
                <button type="button" class="btn btn-outline-secondary" :disabled="submittingRoomDestination" @click="closeRoomDestination">
                    Cancel
                </button>
                <button
                    type="button"
                    class="btn btn-primary"
                    :disabled="submittingRoomDestination || !selectedDestWorkspace || !selectedDestProject"
                    @click="confirmRoomDestination"
                >
                    <span
                        v-if="submittingRoomDestination"
                        class="animate-[spin_1.5s_linear_infinite] border-2 border-white border-r-transparent rounded-full w-4 h-4 inline-block mr-2"
                    ></span>
                    {{
                        submittingRoomDestination
                            ? roomDestinationMode === 'copy'
                                ? 'Copying...'
                                : 'Moving...'
                            : roomDestinationMode === 'copy'
                              ? 'Copy Room'
                              : 'Move Room'
                    }}
                </button>
            </div>
        </div>
    </div>

    <!-- Add/Edit Note Modal -->
    <div v-if="showNoteModal" class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
        <div class="bg-white rounded-xl shadow-xl w-full max-w-lg">
            <div class="px-5 py-4 border-b flex items-center justify-between">
                <h3 class="font-bold text-lg">{{ editingNoteId ? 'Edit Note' : 'Add Note' }}</h3>
                <button type="button" class="text-gray-400 hover:text-danger" @click="showNoteModal = false">
                    <icon-x class="w-5 h-5" />
                </button>
            </div>
            <div class="p-5">
                <label class="block text-sm font-semibold mb-2">Note Content <span class="text-rose-500">*</span></label>
                <textarea
                    v-model="noteForm.content"
                    class="form-textarea w-full"
                    rows="5"
                    placeholder="Type your note here..."
                    :disabled="savingNote"
                ></textarea>
            </div>
            <div class="px-5 py-3 border-t flex justify-end gap-2">
                <button type="button" class="btn btn-outline-secondary" :disabled="savingNote" @click="showNoteModal = false">Cancel</button>
                <button type="button" class="btn btn-primary" :disabled="savingNote || !noteForm.content.trim()" @click="saveNote">
                    <span v-if="savingNote" class="animate-[spin_1.5s_linear_infinite] border-2 border-white border-r-transparent rounded-full w-4 h-4 inline-block mr-2"></span>
                    {{ savingNote ? 'Saving...' : 'Save Note' }}
                </button>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup>
import { computed, ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import { useMeta } from '@/composables/use-meta';
import { statusBadgeClass, formatMoney, calcRoomCompletionFromItems, calcRoomCompletionFromLines } from './mock-data';
import api from '@/services/request-interceptor';
import { formatUtcIsoForLocalDisplay } from '@/utils/utc-datetime';
import { canManageProcurement } from '@/utils/permissions';
import {
    CANDIDATE_FIELD_OPTIONS,
    DEFAULT_FIELD_VISIBILITY,
    ITEM_FIELD_OPTIONS,
    normalizeFieldVisibility,
    readSafeMode,
    shouldRestrictFields,
    writeSafeMode,
    type FieldVisibilitySettings,
} from './field-visibility';

import IconPlus from '@/components/icon/icon-plus.vue';
import IconFolderPlus from '@/components/icon/icon-folder-plus.vue';
import IconShare from '@/components/icon/icon-share.vue';
import IconBell from '@/components/icon/icon-bell.vue';
import IconEye from '@/components/icon/icon-eye.vue';
import IconCopy from '@/components/icon/icon-copy.vue';
import IconTrashLines from '@/components/icon/icon-trash-lines.vue';
import IconInfoTriangle from '@/components/icon/icon-info-triangle.vue';
import IconX from '@/components/icon/icon-x.vue';
import IconHorizontalDots from '@/components/icon/icon-horizontal-dots.vue';
import IconCaretDown from '@/components/icon/icon-caret-down.vue';
import IconSearch from '@/components/icon/icon-search.vue';
import IconLayout from '@/components/icon/icon-layout.vue';
import UserPickerDropdown from '@/components/UserPickerDropdown.vue';
import ProcurementTreeView from './ProcurementTreeView.vue';

useMeta({ title: 'Procurement Workspace' });

const route = useRoute();
const router = useRouter();
// Client-portal mode is determined by which route we're mounted under (the /client/procurement/:uuid
// tree only ever supplies a uuid param, never workspaceId) — not by the logged-in user's role, since an
// internal user previewing/opening a share link while still signed into their own session must still see
// the read-only client view instead of hitting a broken internal-id fetch.
// Contractor portal mode is detected from the route path (most reliable — no inject needed).
// Each component fetches its own data directly from the public API.
const isContractorPortal = route.path.startsWith('/contractor/procurement/');
const contractorToken = isContractorPortal ? String(route.params.token || '') : '';

const isClient = !!route.params.uuid || isContractorPortal;
const isClientPortal = !!route.params.uuid && !isContractorPortal;
const safeMode = ref(false);
/** Staff with manage rights (ignores Safe Mode — used for Safe Mode toggle / settings). */
const isStaffManager = computed(() => canManageProcurement() && !isContractorPortal && !isClient);
/** Write operations — disabled in Safe Mode. */
const canManage = computed(() => isStaffManager.value && !safeMode.value);
const workspaceId = String(route.params.workspaceId);
const sheetParam = isContractorPortal ? contractorToken : (isClient ? String(route.params.uuid) : workspaceId);
const workspace = ref<any>(null);
const loadingWorkspace = ref(true);
let deepLinkHandled = false;

const itemFieldOptions = ITEM_FIELD_OPTIONS;
const candidateFieldOptions = CANDIDATE_FIELD_OPTIONS;
const fieldVisibilitySettings = ref<FieldVisibilitySettings>({ ...DEFAULT_FIELD_VISIBILITY, hiddenItemFields: [], hiddenCandidateFields: [] });
const fieldVisibilityForm = ref<FieldVisibilitySettings>({ ...DEFAULT_FIELD_VISIBILITY, hiddenItemFields: [], hiddenCandidateFields: [] });
const savingFieldVisibility = ref(false);
const fieldVisibilitySection = ref<HTMLElement | null>(null);
const restrictFields = computed(() =>
    shouldRestrictFields({ isClient: isClientPortal, safeMode: safeMode.value && !isClientPortal && !isContractorPortal })
);

const syncFieldVisibilityFromWorkspace = (raw: any) => {
    const normalized = normalizeFieldVisibility(raw);
    fieldVisibilitySettings.value = normalized;
    fieldVisibilityForm.value = {
        showAllFields: normalized.showAllFields,
        hiddenItemFields: [...normalized.hiddenItemFields],
        hiddenCandidateFields: [...normalized.hiddenCandidateFields],
    };
};

const onShowAllFieldsChange = () => {
    if (fieldVisibilityForm.value.showAllFields) {
        fieldVisibilityForm.value.hiddenItemFields = [];
        fieldVisibilityForm.value.hiddenCandidateFields = [];
    }
};

const toggleHiddenField = (kind: 'item' | 'candidate', key: string, checked: boolean) => {
    const list =
        kind === 'item' ? fieldVisibilityForm.value.hiddenItemFields : fieldVisibilityForm.value.hiddenCandidateFields;
    const idx = list.indexOf(key);
    if (checked && idx === -1) list.push(key);
    if (!checked && idx !== -1) list.splice(idx, 1);
};

const saveFieldVisibility = async () => {
    if (!workspace.value?.id || !isStaffManager.value) return;
    savingFieldVisibility.value = true;
    try {
        const payload = {
            showAllFields: !!fieldVisibilityForm.value.showAllFields,
            hiddenItemFields: fieldVisibilityForm.value.showAllFields ? [] : [...fieldVisibilityForm.value.hiddenItemFields],
            hiddenCandidateFields: fieldVisibilityForm.value.showAllFields
                ? []
                : [...fieldVisibilityForm.value.hiddenCandidateFields],
        };
        await api.put(`/api/v1/procurements/${workspace.value.id}/field-visibility`, payload);
        fieldVisibilitySettings.value = normalizeFieldVisibility(payload);
        fieldVisibilityForm.value = {
            showAllFields: payload.showAllFields,
            hiddenItemFields: [...payload.hiddenItemFields],
            hiddenCandidateFields: [...payload.hiddenCandidateFields],
        };
        if (workspace.value) workspace.value.clientFieldVisibility = { ...fieldVisibilitySettings.value };
        await Swal.fire({ icon: 'success', title: 'Saved', text: 'Field visibility settings updated.', timer: 1600, showConfirmButton: false });
    } catch (e) {
        console.error(e);
        await Swal.fire({ icon: 'error', title: 'Error', text: 'Failed to save field visibility settings.' });
    } finally {
        savingFieldVisibility.value = false;
    }
};

const toggleSafeMode = () => {
    safeMode.value = !safeMode.value;
    writeSafeMode(workspace.value?.id || workspaceId, safeMode.value);
};

const goToFieldVisibilitySettings = async () => {
    activeTab.value = 'settings';
    await nextTick();
    fieldVisibilitySection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

// Clients only ever reach their sheet via the uuid-scoped, ownership-checked endpoint;
// internal users fetch by numeric id.
const basePath = computed(() => {
    if (!workspace.value) return '';
    if (isContractorPortal) {
        return `/contractor/procurement/${contractorToken}`;
    }
    return isClient ? `/client/procurement/${workspace.value.uuid}` : `/apps/procurement/workspaces/${workspace.value.id}`;
});

const fetchWorkspace = async () => {
    loadingWorkspace.value = true;
    try {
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
        
        const rooms: any[] = [];
        const sourceProjects: any[] = [];

        if (data.procurementProjects) {
            for (const p of data.procurementProjects) {
                sourceProjects.push({
                    id: String(p.projectId),
                    name: p.projectName,
                    clientName: p.clientName,
                    clientEmail: p.clientEmail || '',
                    addedAt: data.createdAt ? data.createdAt.split('T')[0] : '',
                });

                if (p.procurementRooms) {
                    for (const r of p.procurementRooms) {
                        const items = r.procurementItems?.[0]?.procurementItems || [];
                        let roomBudget = 0;
                        let roomSpent = 0;
                        
                        items.forEach((item: any) => {
                            const price = item.price || 0;
                            const qty = item.quantity || 1;
                            roomBudget += price * qty;

                            const cands = item.candidates ?? item.procurementCandidates ?? [];
                            const approved = cands.find((c: any) => c.isApproved || c.id === item.approvedCandidateId);
                            const approvedQty = approved?.quantity ?? item.approvedCandidateQuantity ?? item.approvedQuantity;

                            if (approved) {
                                const cost = approved.totalCost != null
                                    ? Number(approved.totalCost)
                                    : (approved.price || 0) * (approvedQty != null ? Number(approvedQty) : qty);
                                roomSpent += cost;
                            }
                        });

                        const roomCompletion = isContractorPortal
                            ? calcRoomCompletionFromItems(items)
                            : (r.completion != null && r.completion !== ''
                                ? Number(r.completion)
                                : calcRoomCompletionFromItems(items));

                        rooms.push({
                            id: String(r.id),
                            uuid: r.uuid ? String(r.uuid) : '',
                            name: r.roomName,
                            type: r.roomType,
                            notes: r.notes || '',
                            serviceType: 'Full Service',
                            sourceProjectId: String(p.projectId),
                            sourceProjectName: p.projectName,
                            linesCount: items.length,
                            completion: roomCompletion,
                            budget: roomBudget,
                            includeInBudget: r.includeInBudget !== false,
                            spent: roomSpent,
                            exceptions: Number(r.openExceptions ?? r.exceptions ?? 0),
                            status: 'Active',
                            lines: items,
                        });
                    }
                }
            }
        }

        workspace.value = {
            id: String(data.id),
            uuid: data.uuid ? String(data.uuid) : '',
            name: data.sheetName,
            code: data.code,
            clientName: data.clientName,
            clientEmail: data.clientEmail || '',
            leadDesigner: data.leadDesigner?.name || '',
            procurementAssistant: data.procurementAssistant?.name || '',
            sourceProjects,
            rooms,
            status: 'Active',
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
            totalBudget: rooms
                .filter((r: any) => r.includeInBudget !== false)
                .reduce((sum: number, r: any) => sum + (r.budget || 0), 0),
            spentSelected: rooms
                .filter((r: any) => r.includeInBudget !== false)
                .reduce((sum: number, r: any) => sum + (r.spent || 0), 0),
            completion: rooms.length
                ? Math.round(rooms.reduce((sum, r) => sum + (r.completion || 0), 0) / rooms.length)
                : Number(data.completion ?? 0),
            openExceptions: Number(data.openExceptions ?? 0),
            pendingApprovals: Number(data.pendingApprovals ?? 0),
            workspaceNotes: data.workspaceNotes || [],
            clientFieldVisibility: normalizeFieldVisibility(data.clientFieldVisibility),

            // store raw data for edit form
            _leadDesignerObj: data.leadDesigner,
            _procurementAssistantObj: data.procurementAssistant,
            _targetDate: data.targetDate,
            _notes: data.notes
        };
        syncFieldVisibilityFromWorkspace(data.clientFieldVisibility);
        safeMode.value = readSafeMode(workspace.value.id);
        loadingWorkspace.value = false;
    } catch (e: any) {
        if (e.message?.includes('Client portal session expired') || e.message?.includes('redirecting to login')) {
            return;
        }
        console.error(e);
        workspace.value = null;
        loadingWorkspace.value = false;
    }
};

onMounted(async () => {
    await fetchWorkspace();
    await applyDeepLinkNavigation();
});

const showTreeView = ref(false);

interface ProcurementClient {
    projectId: number | string;
    projectName?: string;
    clientName?: string;
    clientEmail?: string;
    clientPhone?: string;
    clientAddress?: string;
    clientDetails?: string;
}

interface ClientEditForm {
    clientName: string;
    clientPhone: string;
    clientAddress: string;
    clientDetails: string;
}

// Procurement clients (GET /api/v1/procurements/{id}/clients)
const procurementClients = ref<ProcurementClient[]>([]);
const loadingProcurementClients = ref(false);

const fetchProcurementClients = async (): Promise<ProcurementClient[]> => {
    if (!workspace.value?.id) return [];
    const response = await api.get(`/api/v1/procurements/${workspace.value.id}/clients`);
    const data = response.data;
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.clients)) return data.clients;
    if (Array.isArray(data?.content)) return data.content;
    return [];
};

// Share with Client
const showShareWithClient = ref(false);
const shareCopyFeedback = ref('');
const shareClientEmail = ref('');
const shareSelectedClientEmail = ref('');
const sendingShareLink = ref(false);

/** Unique clients by email for the share dropdown. */
const shareClientOptions = computed(() => {
    const seen = new Set<string>();
    const opts: ProcurementClient[] = [];
    for (const c of procurementClients.value) {
        const email = String(c.clientEmail || '').trim();
        if (!email) continue;
        const key = email.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        opts.push({ ...c, clientEmail: email });
    }
    return opts;
});

const onShareClientSelected = () => {
    shareClientEmail.value = String(shareSelectedClientEmail.value || '').trim();
};

// Manage Clients (Clients tab)
const savingClientProjectId = ref<string | null>(null);
const selectedManageClientId = ref('');
const clientEditForms = ref<Record<string, ClientEditForm>>({});
const clientEditSnapshots = ref<Record<string, ClientEditForm>>({});

const selectedManageClient = computed(() =>
    procurementClients.value.find((c) => String(c.projectId) === selectedManageClientId.value) || null,
);

const selectedManageClientForm = computed(() => {
    if (!selectedManageClientId.value) return null;
    return clientEditForms.value[selectedManageClientId.value] || null;
});

const clientInitials = (label?: string | null) => {
    const text = String(label || '').trim();
    if (!text) return '?';
    if (text.includes('@')) return text.slice(0, 2).toUpperCase();
    return text
        .split(/\s+/)
        .filter(Boolean)
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || '?';
};

const resetSelectedManageClientForm = () => {
    const key = selectedManageClientId.value;
    const snap = clientEditSnapshots.value[key];
    if (!key || !snap || !clientEditForms.value[key]) return;
    clientEditForms.value[key] = { ...snap };
};

// Share with Contractor
const showShareWithContractor = ref(false);
const generatingContractorLink = ref(false);
const contractorShareLink = ref('');
const shareContractorEmail = ref('');
const contractorShareCopyFeedback = ref('');
const sendingContractorLink = ref(false);

const shareToast = Swal.mixin({
    toast: true,
    position: 'top',
    showConfirmButton: false,
    timer: 3000,
    customClass: { container: 'toast' },
});

const clientShareLink = computed(() => {
    const uuid = workspace.value?.uuid;
    if (!uuid) return '';
    return `${window.location.origin}/client/procurement/${uuid}`;
});

const openShareWithClient = async () => {
    shareCopyFeedback.value = '';
    sendingShareLink.value = false;
    shareClientEmail.value = '';
    shareSelectedClientEmail.value = '';
    if (!workspace.value?.uuid) {
        Swal.fire('Unavailable', 'This workspace does not have a client UUID yet.', 'warning');
        return;
    }
    showShareWithClient.value = true;
    loadingProcurementClients.value = true;
    try {
        procurementClients.value = await fetchProcurementClients();
        const options = shareClientOptions.value;
        const preferred = String(workspace.value.clientEmail || '').trim().toLowerCase();
        const match =
            options.find((c) => String(c.clientEmail || '').toLowerCase() === preferred) || options[0];
        if (match?.clientEmail) {
            shareSelectedClientEmail.value = match.clientEmail;
            shareClientEmail.value = match.clientEmail;
        }
    } catch (e: any) {
        console.error(e);
        shareToast.fire({ icon: 'error', title: 'Failed to load clients.', padding: '10px 20px' });
    } finally {
        loadingProcurementClients.value = false;
    }
};

const loadClientsTab = async () => {
    if (!workspace.value?.id) return;
    loadingProcurementClients.value = true;
    clientEditForms.value = {};
    clientEditSnapshots.value = {};
    selectedManageClientId.value = '';
    try {
        const list = await fetchProcurementClients();
        procurementClients.value = list;
        const forms: Record<string, ClientEditForm> = {};
        const snaps: Record<string, ClientEditForm> = {};
        for (const c of list) {
            const key = String(c.projectId);
            const form: ClientEditForm = {
                clientName: c.clientName || '',
                clientPhone: c.clientPhone || '',
                clientAddress: c.clientAddress || '',
                clientDetails: c.clientDetails || '',
            };
            forms[key] = form;
            snaps[key] = { ...form };
        }
        clientEditForms.value = forms;
        clientEditSnapshots.value = snaps;
        selectedManageClientId.value = list.length ? String(list[0].projectId) : '';
    } catch (e: any) {
        console.error(e);
        procurementClients.value = [];
        shareToast.fire({ icon: 'error', title: 'Failed to load clients.', padding: '10px 20px' });
    } finally {
        loadingProcurementClients.value = false;
    }
};

const saveProcurementClient = async (projectId: number | string) => {
    if (!workspace.value?.id || savingClientProjectId.value) return;
    const key = String(projectId);
    const form = clientEditForms.value[key];
    if (!form) return;

    savingClientProjectId.value = key;
    try {
        await api.put(`/api/v1/procurements/${workspace.value.id}/projects/${projectId}/client`, {
            clientName: form.clientName || undefined,
            clientPhone: form.clientPhone || undefined,
            clientAddress: form.clientAddress || undefined,
            clientDetails: form.clientDetails || undefined,
        });
        // Keep local list + reset snapshot in sync for this project
        const idx = procurementClients.value.findIndex((c) => String(c.projectId) === key);
        if (idx !== -1) {
            procurementClients.value[idx] = {
                ...procurementClients.value[idx],
                clientName: form.clientName,
                clientPhone: form.clientPhone,
                clientAddress: form.clientAddress,
                clientDetails: form.clientDetails,
            };
        }
        clientEditSnapshots.value[key] = { ...form };
        shareToast.fire({ icon: 'success', title: 'Client updated.', padding: '10px 20px' });
    } catch (e: any) {
        const msg =
            e?.response?.data?.message ||
            e?.response?.data?.description ||
            e?.message ||
            'Failed to update client.';
        shareToast.fire({ icon: 'error', title: msg, padding: '10px 20px' });
    } finally {
        savingClientProjectId.value = null;
    }
};

const copyClientShareLink = async () => {
    const link = clientShareLink.value;
    if (!link) return;
    try {
        await navigator.clipboard.writeText(link);
        shareCopyFeedback.value = 'Link copied to clipboard.';
    } catch {
        shareCopyFeedback.value = 'Unable to copy. Please copy the link manually.';
    }
};

const sendShareLinkViaEmail = async () => {
    const uuid = workspace.value?.uuid;
    const email = shareClientEmail.value.trim();
    const link = clientShareLink.value;

    if (!uuid || !email || !link || sendingShareLink.value) return;

    sendingShareLink.value = true;
    try {
        await api.post(`/api/v1/clients/procurements/${uuid}/send-share-link`, {
            email,
            link,
        });
        shareToast.fire({ icon: 'success', title: 'Share link sent successfully.', padding: '10px 20px' });
        showShareWithClient.value = false;
    } catch (err: any) {
        const data = err?.response?.data || {};
        const messageCode = String(data.messageCode ?? data.code ?? '');
        const description = String(data.message ?? data.description ?? data.error ?? '');

        let message = description || 'Failed to send share link.';
        if (
            messageCode === 'JN-074' ||
            description.includes('Issue while sending the email.')
        ) {
            message = 'We encountered an issue sending the email. Please try again later.';
        }

        shareToast.fire({ icon: 'error', title: message, padding: '10px 20px' });
    } finally {
        sendingShareLink.value = false;
    }
};

const openShareWithContractor = () => {
    if (!workspace.value?.uuid) {
        Swal.fire('Unavailable', 'This workspace does not have a UUID yet.', 'warning');
        return;
    }
    showShareWithContractor.value = true;
    shareContractorEmail.value = '';
    contractorShareCopyFeedback.value = '';
    
    // Auto-generate if not already generated
    if (!contractorShareLink.value) {
        generateContractorLink();
    }
};

const generateContractorLink = async () => {
    if (!workspace.value?.uuid) return;
    generatingContractorLink.value = true;
    try {
        const payload = {
            email: shareContractorEmail.value || null,
            sendEmail: false
        };
        const res = await api.post(`/api/v1/contractor/procurements/${workspace.value.uuid}/tokens`, payload);
        const token = res.data.token;
        contractorShareLink.value = `${window.location.origin}/contractor/procurement/${token}`;
    } catch (e: any) {
        Swal.fire('Error', e.response?.data?.message || 'Failed to generate contractor link', 'error');
    } finally {
        generatingContractorLink.value = false;
    }
};

const copyContractorShareLink = async () => {
    try {
        await navigator.clipboard.writeText(contractorShareLink.value);
        contractorShareCopyFeedback.value = 'Copied to clipboard!';
        setTimeout(() => (contractorShareCopyFeedback.value = ''), 3000);
    } catch (err) {
        contractorShareCopyFeedback.value = 'Failed to copy text.';
    }
};

const sendContractorShareLinkEmail = async () => {
    if (!shareContractorEmail.value || !workspace.value?.uuid || !contractorShareLink.value) return;
    sendingContractorLink.value = true;
    try {
        const payload = {
            email: shareContractorEmail.value,
            link: contractorShareLink.value,
            sendEmail: true
        };
        await api.post(`/api/v1/contractor/procurements/${workspace.value.uuid}/tokens`, payload);
        shareToast.fire({ icon: 'success', title: 'Email sent to contractor successfully.', padding: '10px 20px' });
        showShareWithContractor.value = false;
    } catch (e: any) {
        Swal.fire('Error', e.response?.data?.message || 'Failed to send email', 'error');
    } finally {
        sendingContractorLink.value = false;
    }
};

// Edit workspace logic
const showEditWorkspace = ref(false);
const savingWorkspace = ref(false);
const archivingWorkspace = ref(false);
const editForm = ref({
    sheetName: '',
    clientName: '',
    targetDate: '',
    leadDesigner: null as any,
    procurementAssistant: null as any,
});

const exportingCsv = ref(false);

const parseCsvFilename = (contentDisposition?: string, fallback = 'procurement-export.csv') => {
    if (!contentDisposition) return fallback;
    const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8Match?.[1]) {
        try {
            return decodeURIComponent(utf8Match[1].trim());
        } catch {
            // fall through
        }
    }
    const plainMatch = contentDisposition.match(/filename="?([^";]+)"?/i);
    return plainMatch?.[1]?.trim() || fallback;
};

const exportWorkspaceCsv = async () => {
    if (!workspace.value?.id || exportingCsv.value) return;

    exportingCsv.value = true;
    try {
        const response = await api.get(`/api/v1/procurements/${workspace.value.id}/export/csv`, {
            responseType: 'blob',
        });
        const blob = new Blob([response.data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        const fallbackName = `${workspace.value.code || workspace.value.name || 'procurement'}-export.csv`
            .replace(/[^\w.\-]+/g, '_');
        link.href = url;
        link.download = parseCsvFilename(response.headers?.['content-disposition'], fallbackName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to export CSV.';
        // Blob error bodies may not be JSON — show a generic message if needed
        if (e?.response?.data instanceof Blob) {
            try {
                const text = await e.response.data.text();
                const parsed = JSON.parse(text);
                Swal.fire({
                    title: 'Error',
                    text: parsed?.description || parsed?.message || 'Failed to export CSV.',
                    icon: 'error',
                    width: 400,
                });
                return;
            } catch {
                // ignore parse failure
            }
        }
        Swal.fire({ title: 'Error', text: typeof msg === 'string' ? msg : 'Failed to export CSV.', icon: 'error', width: 400 });
    } finally {
        exportingCsv.value = false;
    }
};

const archiveWorkspace = async () => {
    if (!canManage.value || archivingWorkspace.value || !workspace.value?.id) return;

    const name = workspace.value.name || 'this workspace';
    const confirm = await Swal.fire({
        title: 'Archive workspace?',
        text: `Are you sure you want to archive "${name}"? It will move to the Archived list.`,
        showCancelButton: true,
        confirmButtonText: 'Archive',
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#e11d48',
        width: 420,
    });
    if (!confirm.isConfirmed) return;

    archivingWorkspace.value = true;
    try {
        const { data } = await api.put(`/api/v1/procurements/${workspace.value.id}/archive`);
        Swal.fire({
            title: 'Archived',
            text: data?.description || 'Workspace archived successfully.',
            icon: 'success',
            timer: 1400,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 380,
        });
        router.push('/apps/procurement/workspaces');
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to archive workspace.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        archivingWorkspace.value = false;
    }
};

const openEditWorkspace = () => {
    if (!workspace.value) return;
    editForm.value = {
        sheetName: workspace.value.name || '',
        clientName: workspace.value.clientName || '',
        targetDate: workspace.value._targetDate || '',
        leadDesigner: workspace.value._leadDesignerObj || null,
        procurementAssistant: workspace.value._procurementAssistantObj || null,
    };
    showEditWorkspace.value = true;
};

const confirmEditWorkspace = async () => {
    if (!editForm.value.sheetName) {
        Swal.fire({ title: 'Missing name', text: 'Workspace Name is required.', icon: 'warning', width: 380 });
        return;
    }
    
    savingWorkspace.value = true;
    try {
        const payload = {
            sheetName: editForm.value.sheetName,
            clientName: editForm.value.clientName || undefined,
            targetDate: editForm.value.targetDate || undefined,
            leadDesigner: editForm.value.leadDesigner || undefined,
            procurementAssistant: editForm.value.procurementAssistant || undefined,
        };
        await api.put(`/api/v1/procurements/${workspaceId}`, payload);
        
        Swal.fire({
            title: 'Updated successfully',
            icon: 'success',
            timer: 1300,
            showConfirmButton: false
        });
        showEditWorkspace.value = false;
        fetchWorkspace();
    } catch (e: any) {
        const msg = e?.response?.data?.message || 'Failed to update workspace.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        savingWorkspace.value = false;
    }
};

const tabs = computed(() => {
    const all = [
        { key: 'rooms', label: 'Rooms', badge: workspace.value?.rooms.length || 0 },
        { key: 'projects', label: 'Source Projects', badge: workspace.value?.sourceProjects.length || 0 },
        ...(isStaffManager.value
            ? [{ key: 'clients', label: 'Clients', badge: procurementClients.value.length || undefined }]
            : []),
        { key: 'notes', label: 'Notes', badge: workspace.value?.workspaceNotes?.length || 0 },
        { key: 'activity', label: 'Activity', badge: activityTotalItems.value || undefined },
        ...(isStaffManager.value ? [{ key: 'settings', label: 'Settings', badge: 0 }] : []),
    ];
    // Contractor portal: read-only — hide internal notes and activity tabs.
    if (isContractorPortal) {
        return all.filter((t) => !['clients', 'notes', 'activity', 'settings'].includes(t.key));
    }
    return all;
});
const activeTab = ref<'rooms' | 'projects' | 'clients' | 'notes' | 'activity' | 'settings'>('rooms');

// Workspace Notes
const showNoteModal = ref(false);
const savingNote = ref(false);
const editingNoteId = ref<string | null>(null);
const noteForm = ref({ content: '' });

const openAddNote = () => {
    editingNoteId.value = null;
    noteForm.value.content = '';
    showNoteModal.value = true;
};

const openEditNote = (note: any) => {
    editingNoteId.value = String(note.id);
    noteForm.value.content = note.content;
    showNoteModal.value = true;
};

const saveNote = async () => {
    if (!noteForm.value.content.trim()) return;
    
    savingNote.value = true;
    try {
        if (editingNoteId.value) {
            await api.put(`/api/v1/procurements/${workspaceId}/notes/${editingNoteId.value}`, {
                content: noteForm.value.content.trim()
            });
            shareToast.fire({ icon: 'success', title: 'Note updated.', padding: '10px 20px' });
        } else {
            await api.post(`/api/v1/procurements/${workspaceId}/notes`, {
                content: noteForm.value.content.trim()
            });
            shareToast.fire({ icon: 'success', title: 'Note added.', padding: '10px 20px' });
        }
        showNoteModal.value = false;
        fetchWorkspace();
    } catch (e: any) {
        Swal.fire('Error', e.response?.data?.message || 'Failed to save note.', 'error');
    } finally {
        savingNote.value = false;
    }
};

const confirmDeleteNote = async (id: number) => {
    const confirm = await Swal.fire({
        title: 'Delete note?',
        text: 'Are you sure you want to delete this note? This action cannot be undone.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Delete',
        confirmButtonColor: '#e11d48'
    });
    
    if (confirm.isConfirmed) {
        try {
            await api.delete(`/api/v1/procurements/${workspaceId}/notes/${id}`);
            shareToast.fire({ icon: 'success', title: 'Note deleted.', padding: '10px 20px' });
            fetchWorkspace();
        } catch (e: any) {
            Swal.fire('Error', e.response?.data?.message || 'Failed to delete note.', 'error');
        }
    }
};

type ProcurementActivity = {
    id: number;
    actionType: string;
    description: string;
    entityId?: number;
    entityType?: string;
    activitySource?: string;
    roomId?: number;
    roomName?: string;
    itemId?: number;
    itemName?: string;
    userId?: number;
    userName: string;
    createdAt: string;
};

const activities = ref<ProcurementActivity[]>([]);
const activityTotalItems = ref(0);
const activityPageNumber = ref(0);
const activityPageSize = ref(20);
const loadingActivities = ref(false);
const activitiesLoaded = ref(false);

const activityTotalPages = computed(() =>
    Math.max(1, Math.ceil(activityTotalItems.value / activityPageSize.value) || 1)
);
const activityCurrentPage = computed(() =>
    activityTotalItems.value === 0 ? 0 : activityPageNumber.value + 1
);

const fetchActivities = async () => {
    const id = workspace.value?.id;
    if (!id) return;

    loadingActivities.value = true;
    try {
        const { data } = await api.get(`/api/v1/procurements/${id}/activities`, {
            params: {
                pageNumber: activityPageNumber.value,
                pageSize: activityPageSize.value,
            },
        });
        activities.value = Array.isArray(data?.activities) ? data.activities : [];
        activityTotalItems.value = Number(data?.totalItems ?? 0);
        activitiesLoaded.value = true;
    } catch (e) {
        console.error(e);
        activities.value = [];
        activityTotalItems.value = 0;
    } finally {
        loadingActivities.value = false;
    }
};

const setActiveTab = (key: 'rooms' | 'projects' | 'clients' | 'notes' | 'activity' | 'settings') => {
    activeTab.value = key;
    if (key === 'activity') {
        if (!activitiesLoaded.value) {
            activityPageNumber.value = 0;
        }
        fetchActivities();
    }
    if (key === 'clients') {
        loadClientsTab();
    }
};

const changeActivityPage = (next: number) => {
    if (next < 0 || next >= activityTotalPages.value) return;
    activityPageNumber.value = next;
    fetchActivities();
};

const formatActivityTime = (iso: string | undefined | null) =>
    formatUtcIsoForLocalDisplay(iso, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });

const formatActivityAction = (action?: string | null) => {
    if (!action) return 'Activity';
    return action.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (l) => l.toUpperCase());
};

const activityInitials = (name?: string | null) => {
    const label = (name || 'System').trim();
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

/** Email deep links: /client/procurement/:uuid?roomId=&itemId= → room or line (comments). */
const applyDeepLinkNavigation = async () => {
    if (!isClient || deepLinkHandled || !workspace.value) return;

    const deepRoomId = String(route.query.roomId ?? '').trim();
    const deepItemId = String(route.query.itemId ?? '').trim();
    const deepRoomUuid = String(route.query.roomUuid ?? '').trim();
    const deepItemUuid = String(route.query.itemUuid ?? '').trim();

    if (!deepRoomId && !deepItemId && !deepRoomUuid && !deepItemUuid) return;

    deepLinkHandled = true;

    let targetRoomUuid = deepRoomUuid;
    
    // Fallback for legacy emails containing only internal numeric ID
    if (!targetRoomUuid && deepRoomId) {
        const room = (workspace.value.rooms || []).find((r: any) => String(r.id) === deepRoomId);
        if (room?.uuid) {
            targetRoomUuid = room.uuid;
        } else {
            console.warn('[Procurement] Deep link roomId not found on sheet:', deepRoomId);
            return;
        }
    }

    if (!targetRoomUuid) return;

    // Rooms are navigated as pages; land on Rooms tab first
    activeTab.value = 'rooms';

    if (deepItemUuid) {
        await router.replace({
            path: `${basePath.value}/rooms/${targetRoomUuid}/lines/${deepItemUuid}`,
            query: { tab: 'comments' },
        });
        return;
    }
    
    // Fallback for legacy itemId, we pass the id into the URL and the line-detail page might have to handle it or it'll fail.
    // However, line-detail relies on the route param. We'll pass the deepItemId if there's no itemUuid.
    if (deepItemId) {
        await router.replace({
            path: `${basePath.value}/rooms/${targetRoomUuid}/lines/${deepItemId}`,
            query: { tab: 'comments' },
        });
        return;
    }

    await router.replace({ path: `${basePath.value}/rooms/${targetRoomUuid}` });
};

const roomSearch = ref('');
const roomProjectFilter = ref('');
const roomStatusFilter = ref('');
const roomView = ref<'grid' | 'list'>('grid');
const isMobileViewport = ref(false);
let roomsViewportMq: MediaQueryList | null = null;
const onRoomsViewportChange = () => {
    isMobileViewport.value = !!roomsViewportMq?.matches;
};
const showRoomsAsGrid = computed(() => roomView.value === 'grid' || isMobileViewport.value);

const roomProjectMenuOpen = ref(false);
const roomStatusMenuOpen = ref(false);
const roomProjectSearch = ref('');
const roomProjectFilterRef = ref<HTMLElement | null>(null);
const roomStatusFilterRef = ref<HTMLElement | null>(null);

const roomStatusOptions = [
    { value: '', label: 'All Statuses' },
    { value: 'Active', label: 'Active' },
    { value: 'On Hold', label: 'On Hold' },
    { value: 'Completed', label: 'Completed' },
];

const roomProjectFilterLabel = computed(() => {
    if (!roomProjectFilter.value) return 'All Source Projects';
    const match = (workspace.value?.sourceProjects || []).find((p: any) => p.id === roomProjectFilter.value);
    return match?.name || 'All Source Projects';
});

const roomStatusFilterLabel = computed(() => {
    return roomStatusOptions.find((o) => o.value === roomStatusFilter.value)?.label || 'All Statuses';
});

const filteredRoomProjectOptions = computed(() => {
    const list = workspace.value?.sourceProjects || [];
    const term = roomProjectSearch.value.trim().toLowerCase();
    if (!term) return list;
    return list.filter((p: any) => (p.name || '').toLowerCase().includes(term));
});

const toggleRoomProjectMenu = () => {
    roomProjectMenuOpen.value = !roomProjectMenuOpen.value;
    if (roomProjectMenuOpen.value) {
        roomStatusMenuOpen.value = false;
        roomProjectSearch.value = '';
    }
};

const toggleRoomStatusMenu = () => {
    roomStatusMenuOpen.value = !roomStatusMenuOpen.value;
    if (roomStatusMenuOpen.value) roomProjectMenuOpen.value = false;
};

const selectRoomProjectFilter = (id: string) => {
    roomProjectFilter.value = id;
    roomProjectMenuOpen.value = false;
};

const selectRoomStatusFilter = (value: string) => {
    roomStatusFilter.value = value;
    roomStatusMenuOpen.value = false;
};

const handleRoomFilterClickOutside = (event: MouseEvent) => {
    const target = event.target as Node;
    if (roomProjectFilterRef.value && !roomProjectFilterRef.value.contains(target)) {
        roomProjectMenuOpen.value = false;
    }
    if (roomStatusFilterRef.value && !roomStatusFilterRef.value.contains(target)) {
        roomStatusMenuOpen.value = false;
    }
};

onMounted(() => {
    document.addEventListener('mousedown', handleRoomFilterClickOutside);
    roomsViewportMq = window.matchMedia('(max-width: 767px)');
    onRoomsViewportChange();
    roomsViewportMq.addEventListener('change', onRoomsViewportChange);
});

const showAddProject = ref(false);
const showAddRoom = ref(false);

// API: link project picker
interface ApiProject {
    id: string;
    projectName?: string;
    clientName?: string;
    clientEmail?: string;
    status?: string;
}
const availableProjectsList = ref<ApiProject[]>([]);
const loadingProjects = ref(false);
const projectsError = ref('');
const projectSearch = ref('');
const newlySelectedProjectIds = ref<string[]>([]);
let projectSearchDebounce: ReturnType<typeof setTimeout> | null = null;

const fetchAvailableProjects = async () => {
    loadingProjects.value = true;
    projectsError.value = '';
    try {
        const params: Record<string, any> = { pageNumber: 0, pageSize: 50 };
        if (projectSearch.value.trim()) params.searchTerm = projectSearch.value.trim();
        const res = await api.get('/api/v1/projects', { params });
        availableProjectsList.value = (res.data?.projects || []).map((p: any) => ({
            id: String(p.id),
            projectName: p.projectName,
            clientName: p.clientName,
            clientEmail: p.clientEmail,
            status: p.status,
        }));
    } catch (e) {
        console.error(e);
        projectsError.value = 'Could not load projects.';
        availableProjectsList.value = [];
    } finally {
        loadingProjects.value = false;
    }
};

const unlinkedAvailableProjects = computed(() => {
    const linkedIds = new Set((workspace.value?.sourceProjects || []).map((p) => p.id));
    return availableProjectsList.value.filter((p) => !linkedIds.has(p.id));
});

const openAddProject = () => {
    newlySelectedProjectIds.value = [];
    projectSearch.value = '';
    showAddProject.value = true;
    fetchAvailableProjects();
};

watch(projectSearch, () => {
    if (!showAddProject.value) return;
    if (projectSearchDebounce) clearTimeout(projectSearchDebounce);
    projectSearchDebounce = setTimeout(() => fetchAvailableProjects(), 350);
});

const linkingProjects = ref(false);
const confirmLinkProjects = async () => {
    if (!workspace.value || newlySelectedProjectIds.value.length === 0 || linkingProjects.value) return;

    linkingProjects.value = true;
    const targetIds = [...newlySelectedProjectIds.value];
    const failedNames: string[] = [];

    for (const projectId of targetIds) {
        try {
            await api.post(`/api/v1/procurements/${workspaceId}/projects`, { projectId: Number(projectId) });
        } catch (e) {
            console.error(e);
            const project = availableProjectsList.value.find((p) => p.id === projectId);
            failedNames.push(project?.projectName || `Project ${projectId}`);
        }
    }

    linkingProjects.value = false;
    showAddProject.value = false;
    await fetchWorkspace();

    if (failedNames.length === 0) {
        Swal.fire({
            title: 'Project linked',
            text: `${targetIds.length} project${targetIds.length > 1 ? 's' : ''} linked. Rooms and allowance items can now be imported.`,
            icon: 'success',
            timer: 1500,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 380,
        });
    } else {
        Swal.fire({ title: 'Some projects failed to link', text: failedNames.join(', '), icon: 'warning', width: 420 });
    }
};

const detachProject = async (projectId: string) => {
    if (!workspace.value) return;
    const r = await Swal.fire({
        title: 'Detach this project?',
        text: 'Rooms already imported into the workspace will remain. New imports from this project will no longer be possible.',
        showCancelButton: true,
        confirmButtonText: 'Detach',
        confirmButtonColor: '#e11d48',
        width: 420,
    });
    if (!r.isConfirmed) return;
    workspace.value.sourceProjects = workspace.value.sourceProjects.filter((p) => p.id !== projectId);
};

// Add Room Modal — import existing project rooms or create a custom sheet-only room
interface ApiProjectRoom {
    id: string;
    roomName?: string;
    roomType?: string;
    serviceType?: string;
    roomItems?: any[];
    items?: any[];
}
interface RoomTypeOption {
    key: string;
    roomType: string;
    roomTypeId?: number;
}
const addRoomForm = ref<{ source: string; selectedRoomIds: string[]; name: string; type: string; serviceType: string }>({
    source: 'blank',
    selectedRoomIds: [],
    name: '',
    type: 'Bedroom',
    serviceType: 'Full Service',
});
const roomCreationMode = ref<'import' | 'custom'>('import');
const customRoomName = ref('');
const customRoomType = ref('');
const customRoomTypeId = ref<number | null>(null);
const roomTypeOptions = ref<RoomTypeOption[]>([]);
const roomTypeMenuOpen = ref(false);
const roomTypeSearch = ref('');
const roomTypeSearchInput = ref<HTMLInputElement | null>(null);
const projectRooms = ref<ApiProjectRoom[]>([]);
const loadingProjectRooms = ref(false);
const projectRoomsError = ref('');

const filteredRoomTypeOptions = computed(() => {
    const q = roomTypeSearch.value.trim().toLowerCase();
    if (!q) return roomTypeOptions.value;
    return roomTypeOptions.value.filter((rt) => rt.roomType.toLowerCase().includes(q));
});

const closeRoomTypeMenu = () => {
    roomTypeMenuOpen.value = false;
    roomTypeSearch.value = '';
};

const onWindowPointerDown = (e: MouseEvent) => {
    if (!roomTypeMenuOpen.value) return;
    const el = e.target as HTMLElement | null;
    if (el?.closest?.('[data-room-type-picker]')) return;
    closeRoomTypeMenu();
};

const toggleRoomTypeMenu = async () => {
    roomTypeMenuOpen.value = !roomTypeMenuOpen.value;
    if (roomTypeMenuOpen.value) {
        roomTypeSearch.value = '';
        await nextTick();
        roomTypeSearchInput.value?.focus();
    }
};

const selectCustomRoomType = (rt: RoomTypeOption) => {
    customRoomType.value = rt.roomType;
    customRoomTypeId.value = rt.roomTypeId ?? null;
    closeRoomTypeMenu();
};

const resetAddRoomForm = () => {
    roomCreationMode.value = 'import';
    customRoomName.value = '';
    customRoomType.value = '';
    customRoomTypeId.value = null;
    closeRoomTypeMenu();
    addRoomForm.value.selectedRoomIds = [];
};

const openAddRoom = () => {
    const defaultSource = workspace.value?.sourceProjects?.[0]?.id || 'blank';
    addRoomForm.value = { source: defaultSource, selectedRoomIds: [], name: '', type: 'Bedroom', serviceType: 'Full Service' };
    resetAddRoomForm();
    projectRooms.value = [];
    projectRoomsError.value = '';
    showAddRoom.value = true;
    fetchRoomTypeOptions();
    if (defaultSource !== 'blank') {
        fetchProjectRooms(defaultSource);
    }
};

const fetchRoomTypeOptions = async () => {
    try {
        const response = await api.get('/api/v1/room-data');
        roomTypeOptions.value = (response.data || [])
            .map((room: any, index: number) => {
                const roomType = String(room.roomType || '').trim();
                const rawId = room.id ?? room.roomTypeId;
                const roomTypeId = rawId == null || rawId === '' ? undefined : Number(rawId);
                return {
                    key: roomTypeId != null && !Number.isNaN(roomTypeId) ? String(roomTypeId) : `${roomType}-${index}`,
                    roomType,
                    roomTypeId: roomTypeId != null && !Number.isNaN(roomTypeId) ? roomTypeId : undefined,
                };
            })
            .filter((room: RoomTypeOption) => !!room.roomType);
    } catch (e) {
        console.error(e);
        roomTypeOptions.value = [];
    }
};

const onCustomRoomTypeChange = () => {
    const selected = roomTypeOptions.value.find((rt) => rt.roomType === customRoomType.value);
    customRoomTypeId.value = selected?.roomTypeId ?? null;
};

watch(roomTypeMenuOpen, (open) => {
    if (open) {
        window.addEventListener('pointerdown', onWindowPointerDown);
    } else {
        window.removeEventListener('pointerdown', onWindowPointerDown);
    }
});

onBeforeUnmount(() => {
    window.removeEventListener('pointerdown', onWindowPointerDown);
});

const fetchProjectRooms = async (projectId: string) => {
    loadingProjectRooms.value = true;
    projectRoomsError.value = '';
    projectRooms.value = [];
    try {
        const res = await api.get(`/api/v1/projects/${projectId}`);
        projectRooms.value = (res.data?.rooms || []).map((r: any) => ({
            id: String(r.id),
            roomName: r.roomName,
            roomType: r.roomType,
            serviceType: r.serviceType,
            roomItems: r.roomItems,
            items: r.items,
        }));
    } catch (e) {
        console.error(e);
        projectRoomsError.value = 'Could not load rooms for this project.';
    } finally {
        loadingProjectRooms.value = false;
    }
};

watch(
    () => addRoomForm.value.source,
    (val) => {
        addRoomForm.value.selectedRoomIds = [];
        if (val === 'blank') {
            projectRooms.value = [];
            return;
        }
        fetchProjectRooms(val);
    },
);

const savingRoom = ref(false);

const canSubmitAddRoom = computed(() => {
    if (addRoomForm.value.source === 'blank' || savingRoom.value) return false;
    if (roomCreationMode.value === 'import') {
        return addRoomForm.value.selectedRoomIds.length > 0;
    }
    return !!customRoomName.value.trim() && !!customRoomType.value.trim();
});

const confirmAddRoom = async () => {
    if (!workspace.value || savingRoom.value) return;
    if (addRoomForm.value.source === 'blank') {
        Swal.fire({ title: 'Link a project first', text: 'Select a linked source project before adding a room.', icon: 'warning', width: 400 });
        return;
    }

    const projectId = addRoomForm.value.source;

    if (roomCreationMode.value === 'custom') {
        if (!customRoomName.value.trim() || !customRoomType.value.trim()) {
            Swal.fire({ title: 'Missing details', text: 'Enter a room name and room type.', icon: 'warning', width: 360 });
            return;
        }

        // Keep roomTypeId in sync when the user typed a known type name
        if (customRoomTypeId.value == null) {
            onCustomRoomTypeChange();
        }

        savingRoom.value = true;
        try {
            const payload: { roomName: string; roomType: string; roomTypeId?: number } = {
                roomName: customRoomName.value.trim(),
                roomType: customRoomType.value.trim(),
            };
            if (customRoomTypeId.value != null) {
                payload.roomTypeId = customRoomTypeId.value;
            }
            await api.post(`/api/v1/procurements/${workspaceId}/projects/${projectId}/custom-rooms`, payload);
            showAddRoom.value = false;
            resetAddRoomForm();
            await fetchWorkspace();
            Swal.fire({
                title: 'Custom room created',
                icon: 'success',
                timer: 1100,
                timerProgressBar: true,
                showConfirmButton: false,
                width: 360,
            });
        } catch (e: any) {
            const msg = e?.response?.data?.message || e?.response?.data?.description || 'Failed to create custom room.';
            Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
        } finally {
            savingRoom.value = false;
        }
        return;
    }

    if (addRoomForm.value.selectedRoomIds.length === 0) {
        Swal.fire({ title: 'No rooms picked', text: 'Pick at least one room from this project.', icon: 'warning', width: 360 });
        return;
    }

    savingRoom.value = true;
    try {
        await api.post(`/api/v1/procurements/${workspaceId}/projects/${projectId}/rooms`, {
            roomIds: addRoomForm.value.selectedRoomIds.map(Number),
        });
        const count = addRoomForm.value.selectedRoomIds.length;
        showAddRoom.value = false;
        resetAddRoomForm();
        await fetchWorkspace();
        Swal.fire({
            title: `${count} room(s) imported`,
            icon: 'success',
            timer: 1100,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 360,
        });
    } catch (e: any) {
        const msg = e?.response?.data?.message || e?.response?.data?.description || 'Failed to add rooms.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        savingRoom.value = false;
    }
};

const togglingBudget = ref<number | null>(null);

const hasDuplicateRoom = (room: any) => {
    if (!workspace.value?.rooms) return false;
    const roomName = (room.name || '').toLowerCase().trim();
    const roomType = (room.type || '').toLowerCase().trim();

    let count = 0;
    for (const r of workspace.value.rooms) {
        if ((r.name || '').toLowerCase().trim() === roomName && (r.type || '').toLowerCase().trim() === roomType) {
            count++;
            if (count > 1) return true;
        }
    }
    return false;
};

const toggleRoomBudget = async (room: any) => {
    if (togglingBudget.value) return;

    const isCurrentlyExcluded = room.includeInBudget === false;
    const actionText = isCurrentlyExcluded ? 'include this room in' : 'exclude this room from';

    const result = await Swal.fire({
        title: 'Confirm',
        text: `Do you want to ${actionText} the total budget?`,
        showCancelButton: true,
        confirmButtonText: 'Yes',
        cancelButtonText: 'No',
        customClass: {
            confirmButton: 'btn btn-primary',
            cancelButton: 'btn btn-outline-danger ml-2'
        },
        buttonsStyling: false
    });

    if (!result.isConfirmed) {
        // Force the checkbox UI to revert since we aren't changing the state
        room.includeInBudget = !isCurrentlyExcluded ? true : false;
        return;
    }

    // If turning a room ON, block if another room in the same group is already selected
    if (isCurrentlyExcluded) {
        const roomName = (room.name || '').toLowerCase().trim();
        const roomType = (room.type || '').toLowerCase().trim();
        const groupRooms = (workspace.value?.rooms || []).filter(
            (r: any) =>
                (r.name || '').toLowerCase().trim() === roomName &&
                (r.type || '').toLowerCase().trim() === roomType &&
                r.id !== room.id
        );
        const alreadySelected = groupRooms.find((r: any) => r.includeInBudget !== false);
        if (alreadySelected) {
            // Optimistically deselect the currently-selected sibling before toggling on the new one
            alreadySelected.includeInBudget = false;
            await api.put(`/api/v1/procurements/rooms/${alreadySelected.id}/toggle-budget`);
        }
    }

    togglingBudget.value = room.id;
    try {
        await api.put(`/api/v1/procurements/rooms/${room.id}/toggle-budget`);
        await fetchWorkspace();
    } catch (e: any) {
        console.error('Failed to toggle room budget', e);
        const msg = e?.response?.data?.message || e?.response?.data?.description || 'Failed to toggle room budget.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', toast: true, position: 'top-end', showConfirmButton: false, timer: 3000 });
    } finally {
        togglingBudget.value = null;
    }
};

const filteredRooms = computed(() => {
    if (!workspace.value) return [];
    const q = roomSearch.value.trim().toLowerCase();
    const filtered = workspace.value.rooms.filter((r) => {
        if (q && !`${r.name} ${r.type}`.toLowerCase().includes(q)) return false;
        if (roomProjectFilter.value && r.sourceProjectId !== roomProjectFilter.value) return false;
        if (roomStatusFilter.value && r.status !== roomStatusFilter.value) return false;
        return true;
    });

    return filtered.sort((a, b) => {
        const nameA = (a.name || '').toLowerCase().trim();
        const nameB = (b.name || '').toLowerCase().trim();
        if (nameA < nameB) return -1;
        if (nameA > nameB) return 1;
        
        const typeA = (a.type || '').toLowerCase().trim();
        const typeB = (b.type || '').toLowerCase().trim();
        if (typeA < typeB) return -1;
        if (typeA > typeB) return 1;

        return 0;
    });
});

const completionBarColor = (pct: number) => {
    if (pct >= 80) return 'bg-emerald-500';
    if (pct >= 50) return 'bg-blue-500';
    if (pct >= 25) return 'bg-amber-500';
    return 'bg-gray-400';
};

const varianceClass = (variance: number) => (variance > 0 ? 'text-rose-600 font-semibold' : 'text-emerald-600 font-semibold');

// ── Edit Room (same as room-detail) ────────────────────────────────────────
const showEditRoom = ref(false);
const savingEditRoom = ref(false);
const loadingEditRoom = ref(false);
const editingRoomId = ref<string | number | null>(null);
const editRoomForm = ref({ roomName: '', roomType: '', notes: '' });

const closeEditRoom = () => {
    if (loadingEditRoom.value || savingEditRoom.value) return;
    showEditRoom.value = false;
    editingRoomId.value = null;
};

const openEditRoom = async (room: any) => {
    if (!canManage.value || !room?.id) return;
    editingRoomId.value = room.id;
    editRoomForm.value = { roomName: '', roomType: '', notes: '' };
    showEditRoom.value = true;
    loadingEditRoom.value = true;
    try {
        const { data } = await api.get(`/api/v1/procurements/rooms/${room.id}`);
        editRoomForm.value = {
            roomName: data?.roomName || '',
            roomType: data?.roomType || '',
            notes: data?.notes || '',
        };
    } catch (e: any) {
        showEditRoom.value = false;
        editingRoomId.value = null;
        const msg = e?.response?.data?.message || e?.response?.data?.description || 'Failed to load room details.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        loadingEditRoom.value = false;
    }
};

const saveEditRoom = async () => {
    if (!editingRoomId.value || savingEditRoom.value || loadingEditRoom.value) return;
    savingEditRoom.value = true;
    try {
        await api.put(`/api/v1/procurements/rooms/${editingRoomId.value}`, {
            roomName: editRoomForm.value.roomName,
            procurementRoomName: editRoomForm.value.roomName,
            roomType: editRoomForm.value.roomType,
            notes: editRoomForm.value.notes,
        });
        showEditRoom.value = false;
        editingRoomId.value = null;
        await fetchWorkspace();
        Swal.fire({
            title: 'Room updated',
            icon: 'success',
            timer: 1100,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 360,
        });
    } catch (e: any) {
        const msg = e?.response?.data?.message || e?.response?.data?.description || 'Failed to update room.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        savingEditRoom.value = false;
    }
};

const confirmDeleteRoom = async (roomId: string) => {
    const result = await Swal.fire({
        title: 'Delete this room?',
        text: 'All procurement items and candidates inside this room will be removed. This cannot be undone.',
        showCancelButton: true,
        confirmButtonText: 'Delete Room',
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#e11d48',
        width: 420,
    });
    if (!result.isConfirmed) return;

    try {
        const { data } = await api.delete(`/api/v1/procurements/rooms/${roomId}`);
        await fetchWorkspace();
        Swal.fire({
            title: 'Room deleted',
            text: data?.description || 'Room deleted successfully.',
            icon: 'success',
            timer: 1400,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 380,
        });
    } catch (e: any) {
        const msg = e?.response?.data?.description || e?.response?.data?.message || 'Failed to delete room.';
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    }
};

// ── Move / Copy Room (Select Destination) ──────────────────────────────────
type RoomDestinationMode = 'move' | 'copy';

interface DestWorkspace {
    id: number;
    sheetName: string;
    code?: string;
    clientName?: string;
}

interface DestProject {
    id: number;
    projectName: string;
    clientName?: string;
}

const showRoomDestination = ref(false);
const roomDestinationMode = ref<RoomDestinationMode>('move');
const submittingRoomDestination = ref(false);
const roomDestinationId = ref<string | number | null>(null);
const roomDestinationName = ref('');

const selectedDestWorkspace = ref<DestWorkspace | null>(null);
const selectedDestProject = ref<DestProject | null>(null);

const destWorkspacePickerRef = ref<HTMLElement | null>(null);
const destWorkspaceMenuOpen = ref(false);
const destWorkspaceSearch = ref('');
const destWorkspaceOptions = ref<DestWorkspace[]>([]);
const destWorkspacePage = ref(0);
const loadingDestWorkspaces = ref(false);
const loadingMoreDestWorkspaces = ref(false);
const destWorkspaceHasMore = ref(false);
const DEST_WORKSPACE_PAGE_SIZE = 10;

const destProjectPickerRef = ref<HTMLElement | null>(null);
const destProjectMenuOpen = ref(false);
const destProjectOptions = ref<DestProject[]>([]);
const loadingDestProjects = ref(false);
/** Cache of sheetId -> projects from GET /api/v1/procurements/{id} */
const destProjectCache = ref<Record<number, DestProject[]>>({});

let destWorkspaceSearchDebounce: ReturnType<typeof setTimeout> | null = null;

const fetchDestWorkspaces = async (reset: boolean) => {
    if (reset) {
        destWorkspacePage.value = 0;
        loadingDestWorkspaces.value = true;
    } else {
        loadingMoreDestWorkspaces.value = true;
    }
    try {
        const params: Record<string, any> = {
            pageNumber: destWorkspacePage.value,
            pageSize: DEST_WORKSPACE_PAGE_SIZE,
        };
        if (destWorkspaceSearch.value.trim()) {
            params.searchTerm = destWorkspaceSearch.value.trim();
        }
        const response = await api.get('/api/v1/procurements', { params });
        const data = response.data || {};
        const raw = data.procurementRooms || [];
        const mapped: DestWorkspace[] = raw.map((s: any) => ({
            id: Number(s.id),
            sheetName: s.sheetName || 'Untitled',
            code: s.code,
            clientName: s.clientName,
        }));
        destWorkspaceHasMore.value = raw.length >= DEST_WORKSPACE_PAGE_SIZE;
        destWorkspaceOptions.value = reset ? mapped : [...destWorkspaceOptions.value, ...mapped];
    } catch {
        if (reset) destWorkspaceOptions.value = [];
        destWorkspaceHasMore.value = false;
    } finally {
        loadingDestWorkspaces.value = false;
        loadingMoreDestWorkspaces.value = false;
    }
};

const loadMoreDestWorkspaces = () => {
    if (loadingMoreDestWorkspaces.value || !destWorkspaceHasMore.value) return;
    destWorkspacePage.value += 1;
    fetchDestWorkspaces(false);
};

const handleDestWorkspaceScroll = (e: Event) => {
    const target = e.target as HTMLElement;
    if (target.scrollTop + target.clientHeight >= target.scrollHeight - 10) {
        loadMoreDestWorkspaces();
    }
};

const toggleDestWorkspaceMenu = () => {
    destWorkspaceMenuOpen.value = !destWorkspaceMenuOpen.value;
    destProjectMenuOpen.value = false;
    if (destWorkspaceMenuOpen.value) {
        destWorkspaceSearch.value = '';
        destWorkspaceOptions.value = [];
        fetchDestWorkspaces(true);
    }
};

const fetchDestProjectsForSheet = async (sheetId: number) => {
    if (destProjectCache.value[sheetId]) {
        destProjectOptions.value = destProjectCache.value[sheetId];
        return;
    }
    loadingDestProjects.value = true;
    destProjectOptions.value = [];
    try {
        const { data } = await api.get(`/api/v1/procurements/${sheetId}`);
        const projects: DestProject[] = (data?.procurementProjects || [])
            .filter((p: any) => p?.id != null)
            .map((p: any) => ({
                id: Number(p.id),
                projectName: p.projectName || `Project ${p.id}`,
                clientName: p.clientName,
            }));
        destProjectCache.value = { ...destProjectCache.value, [sheetId]: projects };
        destProjectOptions.value = projects;
    } catch {
        destProjectOptions.value = [];
    } finally {
        loadingDestProjects.value = false;
    }
};

const selectDestWorkspace = async (sheet: DestWorkspace) => {
    selectedDestWorkspace.value = sheet;
    selectedDestProject.value = null;
    destWorkspaceMenuOpen.value = false;
    destProjectMenuOpen.value = false;
    await fetchDestProjectsForSheet(sheet.id);
};

const toggleDestProjectMenu = () => {
    if (!selectedDestWorkspace.value || loadingDestProjects.value) return;
    destProjectMenuOpen.value = !destProjectMenuOpen.value;
    destWorkspaceMenuOpen.value = false;
};

const selectDestProject = (project: DestProject) => {
    selectedDestProject.value = project;
    destProjectMenuOpen.value = false;
};

const handleDestPickerClickOutside = (event: MouseEvent) => {
    const target = event.target as Node;
    if (destWorkspacePickerRef.value && !destWorkspacePickerRef.value.contains(target)) {
        destWorkspaceMenuOpen.value = false;
    }
    if (destProjectPickerRef.value && !destProjectPickerRef.value.contains(target)) {
        destProjectMenuOpen.value = false;
    }
};

watch(destWorkspaceSearch, () => {
    if (!destWorkspaceMenuOpen.value) return;
    if (destWorkspaceSearchDebounce) clearTimeout(destWorkspaceSearchDebounce);
    destWorkspaceSearchDebounce = setTimeout(() => fetchDestWorkspaces(true), 300);
});

const openRoomDestination = (room: any, mode: RoomDestinationMode) => {
    if (!canManage.value || !room?.id) return;
    roomDestinationMode.value = mode;
    roomDestinationId.value = room.id;
    roomDestinationName.value = room.name || 'this room';
    selectedDestWorkspace.value = null;
    selectedDestProject.value = null;
    destWorkspaceMenuOpen.value = false;
    destProjectMenuOpen.value = false;
    destWorkspaceSearch.value = '';
    destWorkspaceOptions.value = [];
    destProjectOptions.value = [];
    showRoomDestination.value = true;
    document.addEventListener('mousedown', handleDestPickerClickOutside);
};

const closeRoomDestination = () => {
    showRoomDestination.value = false;
    roomDestinationId.value = null;
    selectedDestWorkspace.value = null;
    selectedDestProject.value = null;
    destWorkspaceMenuOpen.value = false;
    destProjectMenuOpen.value = false;
    document.removeEventListener('mousedown', handleDestPickerClickOutside);
};

const confirmRoomDestination = async () => {
    if (
        !roomDestinationId.value ||
        !selectedDestWorkspace.value ||
        !selectedDestProject.value ||
        submittingRoomDestination.value
    ) {
        return;
    }

    const mode = roomDestinationMode.value;
    const payload = {
        targetSheetId: selectedDestWorkspace.value.id,
        targetProcurementProjectId: selectedDestProject.value.id,
    };

    submittingRoomDestination.value = true;
    try {
        const { data } =
            mode === 'copy'
                ? await api.post(`/api/v1/procurements/rooms/${roomDestinationId.value}/copy`, payload)
                : await api.put(`/api/v1/procurements/rooms/${roomDestinationId.value}/move`, payload);

        closeRoomDestination();
        // Refresh so a copy into this workspace (or a move off it) shows immediately
        await fetchWorkspace();
        Swal.fire({
            title: mode === 'copy' ? 'Room copied' : 'Room moved',
            text:
                data?.description ||
                (mode === 'copy' ? 'Room copied successfully.' : 'Room moved successfully.'),
            icon: 'success',
            timer: 1400,
            timerProgressBar: true,
            showConfirmButton: false,
            width: 380,
        });
    } catch (e: any) {
        const msg =
            e?.response?.data?.description ||
            e?.response?.data?.message ||
            (mode === 'copy' ? 'Failed to copy room.' : 'Failed to move room.');
        Swal.fire({ title: 'Error', text: msg, icon: 'error', width: 400 });
    } finally {
        submittingRoomDestination.value = false;
    }
};

onBeforeUnmount(() => {
    document.removeEventListener('mousedown', handleDestPickerClickOutside);
    document.removeEventListener('mousedown', handleRoomFilterClickOutside);
    roomsViewportMq?.removeEventListener('change', onRoomsViewportChange);
    if (destWorkspaceSearchDebounce) clearTimeout(destWorkspaceSearchDebounce);
});
</script>

<style scoped>
.badge {
    @apply inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full;
}

.workspace-header-actions {
    width: 100%;
    flex-wrap: wrap;
    justify-content: flex-end;
}

@media (min-width: 1024px) {
    .workspace-header-actions {
        width: auto;
        flex-wrap: nowrap;
        flex-shrink: 0;
    }
}

/* Very small phones: icon-only primary actions to avoid overflow */
@media (max-width: 429px) {
    .workspace-header-actions .action-label-full,
    .workspace-header-actions .action-label-short {
        display: none;
    }

    .workspace-header-actions .btn {
        padding-left: 0.55rem;
        padding-right: 0.55rem;
    }
}

.rooms-toolbar {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
}

.rooms-toolbar-search {
    width: 14rem !important;
    min-width: 10rem;
    max-width: 16rem;
    flex: 0 1 14rem;
    height: 38px;
}

.rooms-toolbar-picker {
    flex: 0 0 auto;
}

.rooms-toolbar-picker-project {
    width: 13.5rem;
}

.rooms-toolbar-picker-status {
    width: 10.5rem;
}

.rooms-toolbar-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-left: auto;
    flex-shrink: 0;
}

@media (max-width: 900px) {
    .rooms-toolbar {
        flex-wrap: wrap;
    }

    .rooms-toolbar-actions {
        margin-left: 0;
        width: 100%;
        justify-content: flex-end;
    }
}

/* Compact button labels until there is enough room for full text */
@media (max-width: 1535px) {
    .action-label-full {
        display: none;
    }

    .action-label-short {
        display: inline;
    }
}

@media (min-width: 1536px) {
    .action-label-short {
        display: none;
    }

    .action-label-full {
        display: inline;
    }
}

@media (max-width: 767px) {
    .action-label-full {
        display: none;
    }

    .action-label-short {
        display: inline;
    }

    .workspace-meta {
        display: flex;
        flex-direction: column;
        gap: 0.15rem;
    }

    .workspace-meta .meta-sep {
        display: none;
    }

    .rooms-view-switch {
        display: none;
    }

    .rooms-toolbar {
        flex-wrap: wrap;
        gap: 0.5rem;
    }

    .rooms-toolbar-search {
        width: 100% !important;
        max-width: none;
        min-width: 0;
        flex: 1 1 100%;
    }

    .rooms-toolbar-picker-project,
    .rooms-toolbar-picker-status {
        width: calc(50% - 0.25rem);
        flex: 1 1 calc(50% - 0.25rem);
        min-width: 0;
    }

    .rooms-toolbar-actions {
        margin-left: 0;
        width: 100%;
        justify-content: flex-end;
    }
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

.custom-scrollbar {
    scrollbar-width: thin;
    scrollbar-color: #d1d5db transparent;
}

.custom-scrollbar::-webkit-scrollbar {
    width: 6px;
}

.custom-scrollbar::-webkit-scrollbar-track {
    background: transparent;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
    background-color: #d1d5db;
    border-radius: 9999px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background-color: #9ca3af;
}
</style>
