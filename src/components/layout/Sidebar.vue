<template>
    <div :class="{ 'dark text-white-dark': store.semidark }">
        <nav class="sidebar fixed min-h-screen h-full top-0 bottom-0 w-[260px] shadow-[5px_0_25px_0_rgba(94,92,154,0.1)] z-50 transition-all duration-300">
            <div class="bg-white dark:bg-[#0e1726] h-full">
                <div class="flex justify-between items-center px-4 py-3">
                    <router-link to="/" class="main-logo flex items-center shrink-0">
                        <img class="w-24 md:w-32 lg:w-40 xl:w-48 ml-[5px] flex-none" src="/assets/images/logo.png" alt="Logo" />
                        <!-- <span class="text-2xl ltr:ml-1.5 rtl:mr-1.5 font-semibold align-middle lg:inline dark:text-white-light">VRISTO</span> -->
                    </router-link>
                    <a
                        href="javascript:;"
                        class="collapse-icon w-8 h-8 rounded-full flex items-center hover:bg-gray-500/10 dark:hover:bg-dark-light/10 dark:text-white-light transition duration-300 rtl:rotate-180 hover:text-primary"
                        @click="store.toggleSidebar()"
                    >
                        <icon-carets-down class="m-auto rotate-90" />
                    </a>
                </div>
                <perfect-scrollbar
                    :options="{
                        swipeEasing: true,
                        wheelPropagation: false,
                    }"
                    class="h-[calc(100vh-80px)] relative"
                >
                    <ul class="relative font-semibold space-y-0.5 p-4 py-0">
                        <button type="button" class="w-full py-3 px-7 flex items-center justify-between uppercase font-extrabold bg-white-light/30 dark:bg-dark dark:bg-opacity-[0.08] mb-1 cursor-pointer hover:bg-white-light/50 dark:hover:bg-dark/20 transition-colors text-left"
                            :class="activeHeadingClass('analysis')"
                            @click="toggleSection('analysis')">
                            <span>Analysis</span>
                            <IconCaretDown class="w-4 h-4 flex-none transition-transform duration-200" :class="{ 'ltr:-rotate-90 rtl:rotate-90': !sectionOpen.analysis }" />
                        </button>
                        <div v-show="sectionOpen.analysis">
                        <li class="nav-item">
                            <ul>
                                <li class="nav-item">
                                    <router-link to="/" class="group" :class="activeLinkClass('/')" @click="toggleMobileMenu">
                                        <div class="flex items-center">
                                            <icon-menu-chat class="group-hover:!text-primary shrink-0" />

                                            <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                                                Dashboard
                                            </span>
                                        </div>
                                    </router-link>
                                </li>
                            </ul>
                        </li>
                        </div>

                        <button v-if="canViewProjects()" type="button" class="w-full py-3 px-7 flex items-center justify-between uppercase font-extrabold bg-white-light/30 dark:bg-dark dark:bg-opacity-[0.08] mb-1 cursor-pointer hover:bg-white-light/50 dark:hover:bg-dark/20 transition-colors text-left"
                            :class="activeHeadingClass('project')"
                            @click="toggleSection('project')">
                            <span>Project Management</span>
                            <IconCaretDown class="w-4 h-4 flex-none transition-transform duration-200" :class="{ 'ltr:-rotate-90 rtl:rotate-90': !sectionOpen.project }" />
                        </button>
                        <div v-show="sectionOpen.project">
                        <li class="nav-item">
                            <ul>
                                <li v-if="canViewProjects()" class="nav-item">
                                    <router-link to="/apps/invoice/list" class="group" :class="activeLinkClass('/apps/invoice/list')" @click="toggleMobileMenu">
                                        <div class="flex items-center">
                                            <icon-menu-chat class="group-hover:!text-primary shrink-0" />

                                            <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                                                Projects
                                            </span>
                                        </div>
                                    </router-link>
                                </li>
                                <li v-if="canViewProjects()" class="nav-item">
                                    <router-link to="/apps/invoice/closed-projects" class="group" :class="activeLinkClass('/apps/invoice/closed-projects')" @click="toggleMobileMenu">
                                        <div class="flex items-center">
                                            <icon-menu-chat class="group-hover:!text-primary shrink-0" />

                                            <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                                                Closed Projects
                                            </span>
                                        </div>
                                    </router-link>
                                </li>
                                                               
                                <li class="nav-item">
                                    <router-link to="/apps/mailbox" class="group pointer-events-none opacity-50" :class="activeLinkClass('/apps/mailbox')" @click="toggleMobileMenu">
                                        <div class="flex items-center">
                                            <icon-menu-mailbox class="group-hover:!text-primary shrink-0" />

                                            <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                                                Rules
                                            </span>
                                        </div>
                                    </router-link>
                                </li>
                                <li class="nav-item">
                                    <router-link to="/apps/todolist" class="group pointer-events-none opacity-50" :class="activeLinkClass('/apps/todolist')" @click="toggleMobileMenu">
                                        <div class="flex items-center">
                                            <icon-menu-todo class="group-hover:!text-primary shrink-0" />

                                            <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                                                Invoices
                                            </span>
                                        </div>
                                    </router-link>
                                </li>
                                <li class="nav-item">
                                    <router-link to="/apps/mailbox" class="group pointer-events-none opacity-50" :class="activeLinkClass('/apps/mailbox')" @click="toggleMobileMenu">
                                        <div class="flex items-center">
                                            <icon-menu-mailbox class="group-hover:!text-primary shrink-0" />

                                            <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                                                Emails
                                            </span>
                                        </div>
                                    </router-link>
                                </li>
                                <li v-if="canAddEventFeedback()" class="nav-item">
                                    <router-link to="/apps/project-invoice-management" class="group" :class="activeLinkClass('/apps/project-invoice-management')" @click="toggleMobileMenu">
                                        <div class="flex items-center">
                                            <icon-menu-invoice class="group-hover:!text-primary shrink-0" />

                                            <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                                                Project Invoice
                                            </span>
                                        </div>
                                    </router-link>
                                </li>
                                
                            </ul>
                        </li>
                        </div>

                        <template v-if="!isClientRole() && (canViewProcurement() || canViewCatalogue())">
                        <button type="button" class="w-full py-3 px-7 flex items-center justify-between uppercase font-extrabold bg-white-light/30 dark:bg-dark dark:bg-opacity-[0.08] mb-1 cursor-pointer hover:bg-white-light/50 dark:hover:bg-dark/20 transition-colors text-left"
                            :class="activeHeadingClass('procurement')"
                            @click="toggleSection('procurement')">
                            <span>Procurement</span>
                            <IconCaretDown class="w-4 h-4 flex-none transition-transform duration-200" :class="{ 'ltr:-rotate-90 rtl:rotate-90': !sectionOpen.procurement }" />
                        </button>
                        <div v-show="sectionOpen.procurement">
                        <li class="nav-item">
                            <ul>
                                <li v-if="canViewProcurement()" class="nav-item">
                                    <router-link
                                        to="/apps/procurement/workspaces"
                                        class="group"
                                        :class="activeLinkClass('/apps/procurement/workspaces', { exclude: ['/apps/procurement/workspaces/new'] })"
                                        @click="toggleMobileMenu"
                                    >
                                        <div class="flex items-center">
                                            <icon-menu-procurement class="group-hover:!text-primary shrink-0" />

                                            <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                                                Procurement Workspaces
                                            </span>
                                        </div>
                                    </router-link>
                                </li>
                                <li v-if="canManageProcurement()" class="nav-item">
                                    <router-link to="/apps/procurement/workspaces/new" class="group" :class="activeLinkClass('/apps/procurement/workspaces/new')" @click="toggleMobileMenu">
                                        <div class="flex items-center">
                                            <icon-menu-procurement class="group-hover:!text-primary shrink-0" />

                                            <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                                                Create Workspace
                                            </span>
                                        </div>
                                    </router-link>
                                </li>
                                <li v-if="canViewProcurement()" class="nav-item">
                                    <router-link to="/apps/procurement/approvals" class="group pointer-events-none opacity-50" :class="activeLinkClass('/apps/procurement/approvals')" @click="toggleMobileMenu">
                                        <div class="flex items-center">
                                            <icon-menu-procurement class="group-hover:!text-primary shrink-0" />

                                            <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                                                Approvals Queue
                                            </span>
                                        </div>
                                    </router-link>
                                </li>
                                <li v-if="canViewCatalogue()" class="nav-item">
                                    <router-link to="/apps/procurement/catalogue" class="group" :class="activeLinkClass('/apps/procurement/catalogue')" @click="toggleMobileMenu">
                                        <div class="flex items-center">
                                            <icon-menu-procurement class="group-hover:!text-primary shrink-0" />

                                            <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">
                                                Item Catalogue
                                            </span>
                                        </div>
                                    </router-link>
                                </li>
                            </ul>
                        </li>
                        </div>
                        </template>

                        <button v-if="canViewUsers() || canViewRoles()" type="button" class="w-full py-3 px-7 flex items-center justify-between uppercase font-extrabold bg-white-light/30 dark:bg-dark dark:bg-opacity-[0.08] mb-1 cursor-pointer hover:bg-white-light/50 dark:hover:bg-dark/20 transition-colors text-left"
                            :class="activeHeadingClass('user')"
                            @click="toggleSection('user')">
                            <span>User Management</span>
                            <IconCaretDown class="w-4 h-4 flex-none transition-transform duration-200" :class="{ 'ltr:-rotate-90 rtl:rotate-90': !sectionOpen.user }" />
                        </button>
                        <div v-show="sectionOpen.user">
                        <li v-if="canViewUsers()" class="menu nav-item">
                            <router-link to="/apps/user-management/list" class="nav-link group" :class="activeLinkClass('/apps/user-management')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-charts class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Users Accounts</span>
                                </div>
                            </router-link>
                        </li>

                        <li v-if="canViewRoles()" class="menu nav-item">
                            <router-link to="/apps/permission/list" class="nav-link group" :class="activeLinkClass('/apps/permission')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Roles</span>
                                </div>
                            </router-link>
                        </li>
                        </div>

                        <button v-if="canViewLeads()" type="button" class="w-full py-3 px-7 flex items-center justify-between uppercase font-extrabold bg-white-light/30 dark:bg-dark dark:bg-opacity-[0.08] mb-1 cursor-pointer hover:bg-white-light/50 dark:hover:bg-dark/20 transition-colors text-left"
                            :class="activeHeadingClass('crm')"
                            @click="toggleSection('crm')">
                            <span>CRM</span>
                            <IconCaretDown class="w-4 h-4 flex-none transition-transform duration-200" :class="{ 'ltr:-rotate-90 rtl:rotate-90': !sectionOpen.crm }" />
                        </button>
                        <div v-show="sectionOpen.crm">
                        <li v-if="canViewLeads()" class="menu nav-item">
                            <router-link to="/apps/crm/leads" class="nav-link group" :class="activeLinkClass('/apps/crm/leads')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-contacts class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Leads</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canViewLeads() && canCreateBids()" class="menu nav-item">
                            <router-link to="/apps/crm/bids" class="nav-link group" :class="activeLinkClass('/apps/crm/bids')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-contacts class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Bids</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canEditNotifications()" class="menu nav-item">
                            <router-link to="/apps/crm/notification-builder" class="nav-link group" :class="activeLinkClass('/apps/crm/notification-builder')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-contacts class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Notification Builder</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canEditNotifications()" class="menu nav-item">
                            <router-link to="/apps/crm/email-templates" class="nav-link group" :class="activeLinkClass('/apps/crm/email-templates')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-contacts class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Email Templates</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canViewLeads()" class="menu nav-item">
                            <router-link to="/apps/crm/reports" class="nav-link group" :class="activeLinkClass('/apps/crm/reports')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-contacts class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Reports</span>
                                </div>
                            </router-link>
                        </li>
                        </div>

                        <button v-if="canViewTasks()" type="button" class="w-full py-3 px-7 flex items-center justify-between uppercase font-extrabold bg-white-light/30 dark:bg-dark dark:bg-opacity-[0.08] mb-1 cursor-pointer hover:bg-white-light/50 dark:hover:bg-dark/20 transition-colors text-left"
                            :class="activeHeadingClass('task')"
                            @click="toggleSection('task')">
                            <span>Task Management</span>
                            <IconCaretDown class="w-4 h-4 flex-none transition-transform duration-200" :class="{ 'ltr:-rotate-90 rtl:rotate-90': !sectionOpen.task }" />
                        </button>
                        <div v-show="sectionOpen.task">
                        <li v-if="canViewTasks() && canCreateTasks()" class="menu nav-item">
                            <router-link to="/apps/task-management/uploadProjectSheet" class="nav-link group" :class="activeLinkClass('/apps/task-management/uploadProjectSheet')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Upload Project Task</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canViewTasks()" class="menu nav-item">
                            <router-link to="/apps/task-management/add/" class="nav-link group" :class="activeLinkClass('/apps/task-management/add')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Create Task</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canViewTasks()" class="menu nav-item">
                            <router-link to="/apps/task-management/project-task" class="nav-link group" :class="activeLinkClass('/apps/task-management/project-task')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Project Task</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canViewTasks()" class="menu nav-item">
                            <router-link to="/apps/task-management/nonbillable-project-tasks-detail" class="nav-link group" :class="activeLinkClass('/apps/task-management/nonbillable-project-tasks-detail')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />
                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Non-Billable Time Log</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canViewTasks() && canViewDashboard()" class="menu nav-item">
                            <router-link to="/apps/task-management/nonBillableReport" class="nav-link group" :class="activeLinkClass('/apps/task-management/nonBillableReport')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />
                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Non Billable Report</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canViewTasks()" class="menu nav-item">
                            <router-link to="/apps/task-management/board" class="nav-link group" :class="activeLinkClass('/apps/task-management/board')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Task Board</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canViewTasks()" class="menu nav-item">
                            <router-link to="/apps/task-management/timesheet" class="nav-link group" :class="activeLinkClass('/apps/task-management/timesheet')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Timesheet</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canViewSummaryBoard()" class="menu nav-item">
                            <router-link to="/apps/task-management/summary" class="nav-link group" :class="activeLinkClass('/apps/task-management/summary')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Summary Board</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canViewTasks()" class="menu nav-item">
                            <router-link to="/apps/user-time-log-history" class="nav-link group" :class="activeLinkClass('/apps/user-time-log-history')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">My Time Log History</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canViewTasks() && canViewDashboard() && canAddEventFeedback()" class="menu nav-item">
                            <router-link to="/apps/admin-user-time-log-history" class="nav-link group" :class="activeLinkClass('/apps/admin-user-time-log-history')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">User Time Log (Admin)</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canViewTasks() && canViewDashboard() && canAddEventFeedback()" class="menu nav-item">
                            <router-link to="/apps/monthly-time-spent-overview" class="nav-link group" :class="activeLinkClass('/apps/monthly-time-spent-overview')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Monthly Overview Admin</span>
                                </div>
                            </router-link>
                        </li>
                        
                        
                        <li class="menu nav-item">
                            <router-link to="/widgets" class="nav-link group pointer-events-none opacity-50" :class="activeLinkClass('/widgets')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Time Tracking</span>
                                </div>
                            </router-link>
                        </li>
                        </div>

                        <button v-if="canViewEvents()" type="button" class="w-full py-3 px-7 flex items-center justify-between uppercase font-extrabold bg-white-light/30 dark:bg-dark dark:bg-opacity-[0.08] mb-1 cursor-pointer hover:bg-white-light/50 dark:hover:bg-dark/20 transition-colors text-left"
                            :class="activeHeadingClass('hr')"
                            @click="toggleSection('hr')">
                            <span>HR Management</span>
                            <IconCaretDown class="w-4 h-4 flex-none transition-transform duration-200" :class="{ 'ltr:-rotate-90 rtl:rotate-90': !sectionOpen.hr }" />
                        </button>
                        <div v-show="sectionOpen.hr">
                        <li v-if="canViewEvents()" class="menu nav-item">
                            <router-link to="/apps/calendar" class="nav-link group" :class="activeLinkClass('/apps/calendar')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Calendar</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canAddEventFeedback()" class="menu nav-item">
                            <router-link to="/apps/leave-management" class="nav-link group" :class="activeLinkClass('/apps/leave-management')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Leave Management</span>
                                </div>
                            </router-link>
                        </li>
                        <li v-if="canAddEventFeedback()" class="menu nav-item">
                            <router-link to="/widgets" class="nav-link group pointer-events-none opacity-50" :class="activeLinkClass('/widgets')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />

                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Pay Management</span>
                                </div>
                            </router-link>
                        </li>
                        </div>

                        <template v-if="canViewWarehousing()">
                        <button type="button" class="w-full py-3 px-7 flex items-center justify-between uppercase font-extrabold bg-white-light/30 dark:bg-dark dark:bg-opacity-[0.08] mb-1 cursor-pointer hover:bg-white-light/50 dark:hover:bg-dark/20 transition-colors text-left"
                            :class="activeHeadingClass('warehousing')"
                            @click="toggleSection('warehousing')">
                            <span>Warehousing</span>
                            <IconCaretDown class="w-4 h-4 flex-none transition-transform duration-200" :class="{ 'ltr:-rotate-90 rtl:rotate-90': !sectionOpen.warehousing }" />
                        </button>
                        <div v-show="sectionOpen.warehousing">
                        <li class="menu nav-item">
                            <router-link to="/apps/warehousing/receiving-shipments" class="nav-link group" :class="activeLinkClass('/apps/warehousing/receiving-shipments')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />
                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Receiving Shipments</span>
                                </div>
                            </router-link>
                        </li>
                        <li class="menu nav-item">
                            <router-link to="/apps/warehousing/warehouse-storage" class="nav-link group" :class="activeLinkClass('/apps/warehousing/warehouse-storage')" @click="toggleMobileMenu">
                                <div class="flex items-center">
                                    <icon-menu-widgets class="group-hover:!text-primary shrink-0" />
                                    <span class="ltr:pl-3 rtl:pr-3 text-black dark:text-[#506690] dark:group-hover:text-white-dark">Warehouse Storage</span>
                                </div>
                            </router-link>
                        </li>
                        </div>
                        </template>

                    </ul> 
                </perfect-scrollbar>
            </div>
        </nav>
    </div>
</template>

<script lang="ts" setup>
    import { ref, onMounted } from 'vue';
    import { useRoute } from 'vue-router';

    import { useAppStore } from '@/stores/index';
    import VueCollapsible from 'vue-height-collapsible/vue3';

    import IconCaretsDown from '@/components/icon/icon-carets-down.vue';
    import IconCaretDown from '@/components/icon/icon-caret-down.vue';
    import IconMenuDashboard from '@/components/icon/menu/icon-menu-dashboard.vue';
    import IconMinus from '@/components/icon/icon-minus.vue';
    import IconMenuChat from '@/components/icon/menu/icon-menu-chat.vue';
    import IconMenuMailbox from '@/components/icon/menu/icon-menu-mailbox.vue';
    import IconMenuTodo from '@/components/icon/menu/icon-menu-todo.vue';
    import IconMenuNotes from '@/components/icon/menu/icon-menu-notes.vue';
    import IconMenuScrumboard from '@/components/icon/menu/icon-menu-scrumboard.vue';
    import IconMenuContacts from '@/components/icon/menu/icon-menu-contacts.vue';
    import IconMenuInvoice from '@/components/icon/menu/icon-menu-invoice.vue';
    import IconMenuCalendar from '@/components/icon/menu/icon-menu-calendar.vue';
    import IconMenuComponents from '@/components/icon/menu/icon-menu-components.vue';
    import IconMenuElements from '@/components/icon/menu/icon-menu-elements.vue';
    import IconMenuCharts from '@/components/icon/menu/icon-menu-charts.vue';
    import IconMenuWidgets from '@/components/icon/menu/icon-menu-widgets.vue';
    import IconMenuFontIcons from '@/components/icon/menu/icon-menu-font-icons.vue';
    import IconMenuDragAndDrop from '@/components/icon/menu/icon-menu-drag-and-drop.vue';
    import IconMenuTables from '@/components/icon/menu/icon-menu-tables.vue';
    import IconMenuDatatables from '@/components/icon/menu/icon-menu-datatables.vue';
    import IconMenuForms from '@/components/icon/menu/icon-menu-forms.vue';
    import IconMenuUsers from '@/components/icon/menu/icon-menu-users.vue';
    import IconMenuPages from '@/components/icon/menu/icon-menu-pages.vue';
    import IconMenuAuthentication from '@/components/icon/menu/icon-menu-authentication.vue';
    import IconMenuDocumentation from '@/components/icon/menu/icon-menu-documentation.vue';
    import { canViewProjects, canViewUsers, canViewRoles, canViewLeads, canCreateBids, canEditNotifications, canViewTasks, canCreateTasks, canViewEvents, canAddEventFeedback, canViewDashboard, canViewSummaryBoard, canViewWarehousing, canViewProcurement, canManageProcurement, canViewCatalogue, isClientRole } from '@/utils/permissions';
    import IconMenuProcurement from '@/components/icon/menu/icon-menu-procurement.vue';
    
    const store = useAppStore();
    const route = useRoute();
    const activeDropdown: any = ref('');
    const subActive: any = ref('');

    // Section expand/collapse state (UI only)
    const sectionOpen = ref({
        analysis: true,
        project: true,
        procurement: true,
        user: true,
        crm: true,
        task: true,
        hr: true,
        warehousing: true,
    });
    const toggleSection = (key: keyof typeof sectionOpen.value) => {
        sectionOpen.value[key] = !sectionOpen.value[key];
    };

    // Active link: theme-colored when current route matches.
    // `exclude` prevents parent links (e.g. /workspaces) from staying active on sibling routes (/workspaces/new).
    const isLinkActive = (pathOrPaths: string | string[], options?: { exclude?: string[] }) => {
        const p = route.path;
        const paths = Array.isArray(pathOrPaths) ? pathOrPaths : [pathOrPaths];
        const excluded = options?.exclude || [];
        if (excluded.some((ex) => p === ex || p.startsWith(ex + '/'))) return false;
        return paths.some((path) => (path === '/' ? p === '/' : p === path || p.startsWith(path + '/')));
    };
    // Section heading: theme-colored when any child link is active
    const sectionPaths: Record<string, string[]> = {
        analysis: ['/'],
        project: ['/apps/invoice', '/apps/mailbox', '/apps/todolist', '/apps/project-invoice-management'],
        procurement: ['/apps/procurement'],
        user: ['/apps/user-management', '/apps/permission'],
        crm: ['/apps/crm'],
        task: ['/apps/task-management', '/apps/user-time-log-history', '/apps/admin-user-time-log-history', '/apps/monthly-time-spent-overview'],
        hr: ['/apps/calendar', '/apps/leave-management'],
        warehousing: ['/apps/warehousing'],
    };
    const isSectionActive = (key: string) => {
        const paths = sectionPaths[key] || [];
        const p = route.path;
        return paths.some((path) => (path === '/' ? p === '/' : p === path || p.startsWith(path + '/')));
    };
    const activeLinkClass = (pathOrPaths: string | string[], options?: { exclude?: string[] }) =>
        isLinkActive(pathOrPaths, options)
            ? '!bg-primary/10 !text-primary dark:!bg-primary/20 dark:!text-primary'
            : '';
    const activeHeadingClass = (key: string) =>
        isSectionActive(key)
            ? '!text-primary dark:!text-primary'
            : '';

    onMounted(() => {
    const selector = document.querySelector('.sidebar ul a[href="' + window.location.pathname + '"]');
    if (selector) {
        selector.classList.add('active');
        const ul: any = selector.closest('ul.sub-menu');
        if (ul) {
            let ele: any = ul.closest('li.menu').querySelectorAll('.nav-link') || [];
            if (ele.length) {
                ele = ele[0];
                setTimeout(() => {
                    ele.click();
                });
            }
        }
    }
    
    // Force perfect-scrollbar to update after content is rendered
    setTimeout(() => {
        const scrollbarElement = document.querySelector('.sidebar perfect-scrollbar');
        if (scrollbarElement) {
            // Trigger a resize event to force scrollbar recalculation
            window.dispatchEvent(new Event('resize'));
        }
    }, 100);
});

    const toggleMobileMenu = () => {
        if (window.innerWidth < 1024) {
            store.toggleSidebar();
        }
    };
</script>
