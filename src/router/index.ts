import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router';
import { useAppStore } from '@/stores/index';
import appSetting from '@/app-setting';

import HomeView from '../views/index.vue';
import { canViewProjects, canViewUsers, canViewRoles, canViewLeads, canEditNotifications, canEditSmtpSettings, canViewWarehousing, canViewProcurement, canViewCatalogue, isClientRole } from '@/utils/permissions';

import { saveClientPortalRedirect, saveClientPortalHome, resolveClientPortalDestination } from '@/utils/client-portal-redirect';

const routes: RouteRecordRaw[] = [
    //dashboard
    { path: '/', name: 'home', component: HomeView },
    {
        path: '/settings/smtp',
        name: 'smtp-settings',
        component: () => import(/* webpackChunkName: "settings-smtp" */ '../views/settings/smtp-settings.vue'),
    },
    // {
    //     path: '/analytics',
    //     name: 'analytics',
    //     component: () => import(/* webpackChunkName: "analytics" */ '../views/analytics.vue'),
    // },
    // {
    //     path: '/finance',
    //     name: 'finance',
    //     component: () => import(/* webpackChunkName: "finance" */ '../views/finance.vue'),
    // },
    // {
    //     path: '/crypto',
    //     name: 'crypto',
    //     component: () => import(/* webpackChunkName: "crypto" */ '../views/crypto.vue'),
    // },

    // apps
    // {
    //     path: '/apps/chat',
    //     name: 'chat',
    //     component: () => import(/* webpackChunkName: "apps-chat" */ '../views/apps/chat.vue'),
    // },
    // {
    //     path: '/apps/mailbox',
    //     name: 'mailbox',
    //     component: () => import(/* webpackChunkName: "apps-mailbox" */ '../views/apps/mailbox.vue'),
    // },
    // {
    //     path: '/apps/todolist',
    //     name: 'todolist',
    //     component: () => import(/* webpackChunkName: "apps-todolist" */ '../views/apps/todolist.vue'),
    // },
    // {
    //     path: '/apps/notes',
    //     name: 'notes',
    //     component: () => import(/* webpackChunkName: "apps-notes" */ '../views/apps/notes.vue'),
    // },
    {
        path: '/apps/scrumboard',
        name: 'scrumboard',
        component: () => import(/* webpackChunkName: "apps-scrumboard" */ '../views/apps/scrumboard.vue'),
    },
    // {
    //     path: '/apps/contacts',
    //     name: 'contacts',
    //     component: () => import(/* webpackChunkName: "apps-contacts" */ '../views/apps/contacts.vue'),
    // },
    // invoice
    {
        path: '/apps/invoice/list',
        name: 'project-list',
        component: () => import(/* webpackChunkName: "apps-invoice-list" */ '../views/apps/invoice/list.vue'),
    },
    {
        path: '/apps/invoice/closed-projects',
        name: 'closed-projects-list',
        component: () => import(/* webpackChunkName: "apps-ended-projects-list" */ '../views/apps/invoice/closed-projects.vue'),
    },
    // {
    //     path: '/apps/invoice/preview',
    //     name: 'invoice-preview',
    //     component: () => import(/* webpackChunkName: "apps-invoice-preview" */ '../views/apps/invoice/preview.vue'),
    // },
    {
        path: '/apps/invoice/add/:projectId?',
        name: 'project-add',
        component: () => import(/* webpackChunkName: "apps-invoice-add" */ '../views/apps/invoice/add.vue'),
    },
    {
        path: '/apps/crm/leads',
        name: 'crm-leads',
        component: () => import(/* webpackChunkName: "apps-crm-leads" */ '../views/apps/crm/leads.vue'),
    },
    {
        path: '/apps/crm/leads/:id',
        name: 'crm-lead-details',
        component: () => import(/* webpackChunkName: "apps-crm-lead-details" */ '../views/apps/crm/lead-details.vue'),
    },
    {
        path: '/apps/crm/bids/:id?',
        name: 'crm-bids',
        component: () => import(/* webpackChunkName: "apps-crm-bids" */ '../views/apps/crm/bids.vue'),
    },
    {
        path: '/apps/crm/bids/:id/history',
        name: 'crm-bid-history',
        component: () => import(/* webpackChunkName: "apps-crm-bid-history" */ '../views/apps/crm/bid-history.vue'),
    },
    {
        path: '/apps/crm/duplicate-resolution',
        name: 'crm-duplicate-resolution',
        component: () => import(/* webpackChunkName: "apps-crm-duplicate-resolution" */ '../views/apps/crm/duplicate-resolution.vue'),
    },
    {
        path: '/apps/crm/merge-audit-history',
        name: 'crm-merge-audit-history',
        component: () => import(/* webpackChunkName: "apps-crm-merge-audit-history" */ '../views/apps/crm/merge-audit-history.vue'),
    },
    {
        path: '/apps/crm/merge-audit-history/:mergeGroupId',
        name: 'crm-merge-audit-history-detail',
        component: () => import(/* webpackChunkName: "apps-crm-merge-audit-history-detail" */ '../views/apps/crm/merge-audit-history-detail.vue'),
    },
    {
        path: '/apps/crm/notification-builder',
        name: 'crm-notification-builder',
        component: () => import(/* webpackChunkName: "apps-crm-notification-builder" */ '../views/apps/crm/notification-builder.vue'),
    },
    {
        path: '/apps/crm/email-templates',
        name: 'crm-email-templates',
        component: () => import(/* webpackChunkName: "apps-crm-email-templates" */ '../views/apps/crm/email-templates.vue'),
    },
    {
        path: '/apps/crm/reports',
        name: 'crm-reports',
        component: () => import(/* webpackChunkName: "apps-crm-reports" */ '../views/apps/crm/reports.vue'),
    },
    {
        path: '/apps/user-management/list',
        name: 'user-management-list',
        component: () => import(/* webpackChunkName: "apps-user-management-list" */ '../views/apps/user-management/list.vue'),
    },
    {
        path: '/apps/user-management/add/:userId?',
        name: 'user-management-add',
        component: () => import(/* webpackChunkName: "apps-user-management-add" */ '../views/apps/user-management/add.vue'),
    },
    {
        path: '/apps/permission/list',
        name: 'permission-list',
        component: () => import(/* webpackChunkName: "apps-user-management-list" */ '../views/apps/permission/list.vue'),
    },{
        path: '/apps/permission/add/:roleId?',
        name: 'permission-add',
        component: () => import(/* webpackChunkName: "apps-user-management-add" */ '../views/apps/permission/add.vue'),
    },{
        path: '/apps/task-management/add/:taskId?',
        name: 'task-management-add',
        component: () => import(/* webpackChunkName: "apps-task-management-add" */ '../views/apps/task-management/taskdetail.vue'),
    },{
        path: '/apps/task-management/summary',
        name: 'task-management-summary',
        component: () => import(/* webpackChunkName: "apps-task-management-summary" */ '../views/apps/task-management/summaryBoard.vue'),
    },{
        path: '/apps/task-management/board',
        name: 'task-management-board',
        component: () => import(/* webpackChunkName: "apps-task-management-board" */ '../views/apps/task-management/taskboard.vue'),
    },{
        path: '/apps/task-management/timesheet',
        name: 'task-management-timesheet',
        component: () => import(/* webpackChunkName: "apps-task-management-timesheet" */ '../views/apps/task-management/timesheet.vue'),
    },{
        path: '/apps/task-management/project-task',
        name: 'task-management-project-task',
        component: () => import(/* webpackChunkName: "apps-task-management-projecttask" */ '../views/apps/task-management/projecttask.vue'),
    },{
        path: '/apps/task-management/project-tasks-detail/:projectId?',
        name: 'task-management-project-tasks=detail',
        component: () => import(/* webpackChunkName: "apps-task-management-projecttasksdetail" */ '../views/apps/task-management/projecttasksdetail.vue'),
    },{
        path: '/apps/task-management/intelligent-assign/:projectId?',
        name: 'task-management-intelligent-assign',
        component: () => import(/* webpackChunkName: "apps-task-management-intelligent-assign" */ '../views/apps/task-management/intelligent-assign.vue'),
    },{
        path: '/apps/task-management/project-tasks-detail-migration/:projectId?',
        name: 'task-management-project-tasks-migration',
        component: () => import(/* webpackChunkName: "apps-task-management-projecttasksdetailmigration" */ '../views/apps/task-management/projectTaskMigration.vue'),
    },{
        path: '/apps/task-management/nonbillable-project-tasks-detail',
        name: 'nonbillable-task-management-project-tasks=detail',
        component: () => import(/* webpackChunkName: "nonbillable-apps-task-management-projecttasksdetail" */ '../views/apps/task-management/nonbillableprojecttasksdetail.vue'),
    },{
        path: '/apps/task-management/nonbillable-add/:taskId?',
        name: 'nonbillable-task-management-add',
        component: () => import(/* webpackChunkName: "nonbillable-apps-task-management-add" */ '../views/apps/task-management/nonbillabletaskdetail.vue'),
    },{
        path: '/apps/task-management/nonBillableReport',
        name: 'non-billable-report',
        component: () => import(/* webpackChunkName: "non-billable-report" */ '../views/apps/task-management/nonBillableReport.vue'),
    },{
        path: '/apps/task-management/uploadProjectSheet',
        name: 'task-management-upload-project-sheet',
        component: () => import(/* webpackChunkName: "apps-task-management-uploadProjectSheet" */ '../views/apps/task-management/uploadProjectSheet.vue'),
    },{
        path: '/apps/leave-management',
        name: 'leave-management',
        component: () => import(/* webpackChunkName: "apps-task-management-board" */ '../views/apps/leavemanagement.vue'),
    },{
        path: '/apps/project-invoice-management',
        name: 'project-invoice-list',
        component: () => import(/* webpackChunkName: "apps-project-invoice-list" */ '../views/apps/project-invoice-management/projectinvoicelist.vue'),
    },{
        path: '/apps/project-invoice-management/detail/:projectId?',
        name: 'project-invoice-detail',
        component: () => import(/* webpackChunkName: "apps-project-invoice-detail" */ '../views/apps/project-invoice-management/projectinvoicedetail.vue'),
    },{
        path: '/apps/user-time-log-history',
        name: 'user-time-log-history',
        component: () => import(/* webpackChunkName: "apps-user-time-log-history" */ '../views/apps/user-time-log-history.vue'),
    },{
        path: '/apps/admin-user-time-log-history',
        name: 'admin-user-time-log-history',
        component: () => import(/* webpackChunkName: "apps-admin-user-time-log-history" */ '../views/apps/admin-user-time-log-history.vue'),
    },{
        path: '/apps/monthly-time-spent-overview',
        name: 'monthly-time-spent-overview',
        component: () => import(/* webpackChunkName: "apps-monthly-time-spent-overview" */ '../views/apps/monthly-time-spent-overview.vue'),
    },
    // Warehousing
    {
        path: '/apps/warehousing/receiving-shipments',
        name: 'warehousing-receiving-shipments',
        component: () => import(/* webpackChunkName: "warehousing-receiving-shipments" */ '../views/apps/warehousing/receiving-shipments/index.vue'),
    },
    {
        path: '/apps/warehousing/receiving-shipments/:id',
        name: 'warehousing-receiving-shipments-details',
        component: () => import(/* webpackChunkName: "warehousing-receiving-shipments-details" */ '../views/apps/warehousing/receiving-shipments/details.vue'),
    },
    {
        path: '/apps/warehousing/receiving-shipments/:id/box',
        name: 'warehousing-receiving-shipments-box',
        component: () => import(/* webpackChunkName: "warehousing-receiving-shipments-box" */ '../views/apps/warehousing/receiving-shipments/box.vue'),
        meta: { layout: 'auth' },
    },
    {
        path: '/apps/warehousing/warehouse-storage',
        name: 'warehousing-warehouse-storage',
        component: () => import(/* webpackChunkName: "warehousing-warehouse-storage" */ '../views/apps/warehousing/warehouse-storage/index.vue'),
    },
    // procurement workspace (Module 2)
    {
        path: '/apps/procurement/workspaces',
        name: 'procurement-workspace-list',
        component: () => import(/* webpackChunkName: "apps-procurement-workspace-list" */ '../views/apps/procurement/workspace-list.vue'),
    },
    {
        path: '/apps/procurement/workspaces/new',
        name: 'procurement-workspace-create',
        component: () => import(/* webpackChunkName: "apps-procurement-workspace-create" */ '../views/apps/procurement/workspace-create.vue'),
    },
    {
        path: '/apps/procurement/workspaces/:workspaceId',
        name: 'procurement-workspace-detail',
        component: () => import(/* webpackChunkName: "apps-procurement-workspace-detail" */ '../views/apps/procurement/workspace-detail.vue'),
    },
    {
        path: '/apps/procurement/workspaces/:workspaceId/rooms/:roomId',
        name: 'procurement-room-detail',
        component: () => import(/* webpackChunkName: "apps-procurement-room-detail" */ '../views/apps/procurement/room-detail.vue'),
    },
    {
        path: '/apps/procurement/workspaces/:workspaceId/rooms/:roomId/lines/:lineId',
        name: 'procurement-line-detail',
        component: () => import(/* webpackChunkName: "apps-procurement-line-detail" */ '../views/apps/procurement/line-detail.vue'),
    },
    // Module 4: Item catalogue
    {
        path: '/apps/procurement/catalogue',
        name: 'procurement-catalogue-list',
        component: () => import(/* webpackChunkName: "apps-procurement-catalogue-list" */ '../views/apps/procurement/catalogue/catalogue-list.vue'),
    },
    {
        path: '/apps/procurement/catalogue/vendors',
        name: 'procurement-catalogue-vendors',
        component: () => import(/* webpackChunkName: "apps-procurement-catalogue-vendors" */ '../views/apps/procurement/catalogue/catalogue-vendors.vue'),
    },
    {
        path: '/apps/procurement/catalogue/categories',
        name: 'procurement-catalogue-categories',
        component: () => import(/* webpackChunkName: "apps-procurement-catalogue-categories" */ '../views/apps/procurement/catalogue/catalogue-categories.vue'),
    },
    {
        path: '/apps/procurement/catalogue/approvals',
        name: 'procurement-catalogue-approvals',
        component: () => import(/* webpackChunkName: "apps-procurement-catalogue-approvals" */ '../views/apps/procurement/catalogue/catalogue-approvals.vue'),
    },
    {
        path: '/apps/procurement/catalogue/items/new',
        name: 'procurement-catalogue-item-new',
        component: () => import(/* webpackChunkName: "apps-procurement-catalogue-item-new" */ '../views/apps/procurement/catalogue/catalogue-item-edit.vue'),
    },
    {
        path: '/apps/procurement/catalogue/items/:itemId/edit',
        name: 'procurement-catalogue-item-edit',
        component: () => import(/* webpackChunkName: "apps-procurement-catalogue-item-edit" */ '../views/apps/procurement/catalogue/catalogue-item-edit.vue'),
    },
    {
        path: '/apps/procurement/catalogue/items/:itemId',
        name: 'procurement-catalogue-item-detail',
        component: () => import(/* webpackChunkName: "apps-procurement-catalogue-item-detail" */ '../views/apps/procurement/catalogue/catalogue-item-detail.vue'),
    },
    // {
    //     path: '/apps/invoice/edit',
    //     name: 'invoice-edit',
    //     component: () => import(/* webpackChunkName: "apps-invoice-edit" */ '../views/apps/invoice/edit.vue'),
    // },
    {
        path: '/apps/calendar',
        name: 'calendar',
        component: () => import(/* webpackChunkName: "apps-calendar" */ '../views/apps/calendar.vue'),
    },

    // components
    // {
    //     path: '/components/tabs',
    //     name: 'tabs',
    //     component: () => import(/* webpackChunkName: "components-tabs" */ '../views/components/tabs.vue'),
    // },
    // {
    //     path: '/components/accordions',
    //     name: 'accordions',
    //     component: () => import(/* webpackChunkName: "components-accordions" */ '../views/components/accordions.vue'),
    // },
    // {
    //     path: '/components/modals',
    //     name: 'modals',
    //     component: () => import(/* webpackChunkName: "components-modals" */ '../views/components/modals.vue'),
    // },
    // {
    //     path: '/components/cards',
    //     name: 'cards',
    //     component: () => import(/* webpackChunkName: "components-cards" */ '../views/components/cards.vue'),
    // },
    // {
    //     path: '/components/carousel',
    //     name: 'carousel',
    //     component: () => import(/* webpackChunkName: "components-carousel" */ '../views/components/carousel.vue'),
    // },
    // {
    //     path: '/components/countdown',
    //     name: 'countdown',
    //     component: () => import(/* webpackChunkName: "components-countdown" */ '../views/components/countdown.vue'),
    // },
    // {
    //     path: '/components/counter',
    //     name: 'counter',
    //     component: () => import(/* webpackChunkName: "components-counter" */ '../views/components/counter.vue'),
    // },
    // {
    //     path: '/components/sweetalert',
    //     name: 'sweetalert',
    //     component: () => import(/* webpackChunkName: "components-sweetalert" */ '../views/components/sweetalert.vue'),
    // },
    // {
    //     path: '/components/timeline',
    //     name: 'timeline',
    //     component: () => import(/* webpackChunkName: "components-timeline" */ '../views/components/timeline.vue'),
    // },
    // {
    //     path: '/components/notifications',
    //     name: 'notifications',
    //     component: () => import(/* webpackChunkName: "components-notifications" */ '../views/components/notifications.vue'),
    // },
    // {
    //     path: '/components/media-object',
    //     name: 'media-object',
    //     component: () => import(/* webpackChunkName: "components-media-object" */ '../views/components/media-object.vue'),
    // },
    // {
    //     path: '/components/list-group',
    //     name: 'list-group',
    //     component: () => import(/* webpackChunkName: "components-list-group" */ '../views/components/list-group.vue'),
    // },
    // {
    //     path: '/components/pricing-table',
    //     name: 'pricing-table',
    //     component: () => import(/* webpackChunkName: "components-pricing-table" */ '../views/components/pricing-table.vue'),
    // },
    // {
    //     path: '/components/lightbox',
    //     name: 'lightbox',
    //     component: () => import(/* webpackChunkName: "components-lightbox" */ '../views/components/lightbox.vue'),
    // },

    //elements
    // {
    //     path: '/elements/alerts',
    //     name: 'alerts',
    //     component: () => import(/* webpackChunkName: "elements-alerts" */ '../views/elements/alerts.vue'),
    // },
    // {
    //     path: '/elements/avatar',
    //     name: 'avatar',
    //     component: () => import(/* webpackChunkName: "elements-avatar" */ '../views/elements/avatar.vue'),
    // },
    // {
    //     path: '/elements/badges',
    //     name: 'badges',
    //     component: () => import(/* webpackChunkName: "elements-badges" */ '../views/elements/badges.vue'),
    // },
    // {
    //     path: '/elements/breadcrumbs',
    //     name: 'breadcrumbs',
    //     component: () => import(/* webpackChunkName: "elements-breadcrumbs" */ '../views/elements/breadcrumbs.vue'),
    // },
    // {
    //     path: '/elements/buttons',
    //     name: 'buttons',
    //     component: () => import(/* webpackChunkName: "elements-buttons" */ '../views/elements/buttons.vue'),
    // },
    // {
    //     path: '/elements/buttons-group',
    //     name: 'buttons-group',
    //     component: () => import(/* webpackChunkName: "elements-buttons-group" */ '../views/elements/buttons-group.vue'),
    // },
    // {
    //     path: '/elements/color-library',
    //     name: 'color-library',
    //     component: () => import(/* webpackChunkName: "elements-color-library" */ '../views/elements/color-library.vue'),
    // },
    // {
    //     path: '/elements/dropdown',
    //     name: 'dropdown',
    //     component: () => import(/* webpackChunkName: "elements-dropdown" */ '../views/elements/dropdown.vue'),
    // },
    // {
    //     path: '/elements/infobox',
    //     name: 'infobox',
    //     component: () => import(/* webpackChunkName: "elements-infobox" */ '../views/elements/infobox.vue'),
    // },
    // {
    //     path: '/elements/jumbotron',
    //     name: 'jumbotron',
    //     component: () => import(/* webpackChunkName: "elements-jumbotron" */ '../views/elements/jumbotron.vue'),
    // },
    // {
    //     path: '/elements/loader',
    //     name: 'loader',
    //     component: () => import(/* webpackChunkName: "elements-loader" */ '../views/elements/loader.vue'),
    // },
    // {
    //     path: '/elements/pagination',
    //     name: 'pagination',
    //     component: () => import(/* webpackChunkName: "elements-pagination" */ '../views/elements/pagination.vue'),
    // },
    // {
    //     path: '/elements/popovers',
    //     name: 'popovers',
    //     component: () => import(/* webpackChunkName: "elements-popovers" */ '../views/elements/popovers.vue'),
    // },
    // {
    //     path: '/elements/progress-bar',
    //     name: 'progress-bar',
    //     component: () => import(/* webpackChunkName: "elements-progress-bar" */ '../views/elements/progress-bar.vue'),
    // },
    // {
    //     path: '/elements/search',
    //     name: 'search',
    //     component: () => import(/* webpackChunkName: "elements-search" */ '../views/elements/search.vue'),
    // },
    // {
    //     path: '/elements/tooltips',
    //     name: 'tooltips',
    //     component: () => import(/* webpackChunkName: "elements-tooltips" */ '../views/elements/tooltips.vue'),
    // },
    // {
    //     path: '/elements/treeview',
    //     name: 'treeview',
    //     component: () => import(/* webpackChunkName: "elements-treeview" */ '../views/elements/treeview.vue'),
    // },
    // {
    //     path: '/elements/typography',
    //     name: 'typography',
    //     component: () => import(/* webpackChunkName: "elements-typography" */ '../views/elements/typography.vue'),
    // },

    //charts
    // {
    //     path: '/charts',
    //     name: 'charts',
    //     component: () => import(/* webpackChunkName: "charts" */ '../views/charts.vue'),
    // },

    //widgets
    // {
    //     path: '/widgets',
    //     name: 'widgets',
    //     component: () => import(/* webpackChunkName: "widgets" */ '../views/widgets.vue'),
    // },

    //font-icons
    // {
    //     path: '/font-icons',
    //     name: 'font-icons',
    //     component: () => import(/* webpackChunkName: "font-icons" */ '../views/font-icons.vue'),
    // },

    //dragndrop
    // {
    //     path: '/dragndrop',
    //     name: 'dragndrop',
    //     component: () => import(/* webpackChunkName: "dragndrop" */ '../views/dragndrop.vue'),
    // },

    //tables
    // {
    //     path: '/tables',
    //     name: 'tables',
    //     component: () => import(/* webpackChunkName: "tables" */ '../views/tables.vue'),
    // },

    //datatables
    // {
    //     path: '/datatables/basic',
    //     name: 'datatables-basic',
    //     component: () => import(/* webpackChunkName: "datatables-basic" */ '../views/datatables/basic.vue'),
    // },
    // {
    //     path: '/datatables/advanced',
    //     name: 'datatables-advanced',
    //     component: () => import(/* webpackChunkName: "datatables-advanced" */ '../views/datatables/advanced.vue'),
    // },
    // {
    //     path: '/datatables/skin',
    //     name: 'skin',
    //     component: () => import(/* webpackChunkName: "datatables-skin" */ '../views/datatables/skin.vue'),
    // },
    // {
    //     path: '/datatables/order-sorting',
    //     name: 'order-sorting',
    //     component: () => import(/* webpackChunkName: "datatables-order-sorting" */ '../views/datatables/order-sorting.vue'),
    // },
    // {
    //     path: '/datatables/columns-filter',
    //     name: 'columns-filter',
    //     component: () => import(/* webpackChunkName: "datatables-columns-filter" */ '../views/datatables/columns-filter.vue'),
    // },
    // {
    //     path: '/datatables/multi-column',
    //     name: 'multi-column',
    //     component: () => import(/* webpackChunkName: "datatables-multi-column" */ '../views/datatables/multi-column.vue'),
    // },
    // {
    //     path: '/datatables/multiple-tables',
    //     name: 'multiple-tables',
    //     component: () => import(/* webpackChunkName: "datatables-multiple-tables" */ '../views/datatables/multiple-tables.vue'),
    // },
    // {
    //     path: '/datatables/alt-pagination',
    //     name: 'alt-pagination',
    //     component: () => import(/* webpackChunkName: "datatables-alt-pagination" */ '../views/datatables/alt-pagination.vue'),
    // },
    // {
    //     path: '/datatables/checkbox',
    //     name: 'checkbox',
    //     component: () => import(/* webpackChunkName: "datatables-checkbox" */ '../views/datatables/checkbox.vue'),
    // },
    // {
    //     path: '/datatables/range-search',
    //     name: 'range-search',
    //     component: () => import(/* webpackChunkName: "datatables-range-search" */ '../views/datatables/range-search.vue'),
    // },
    // {
    //     path: '/datatables/export',
    //     name: 'export',
    //     component: () => import(/* webpackChunkName: "datatables-export" */ '../views/datatables/export.vue'),
    // },
    // {
    //     path: '/datatables/sticky-header',
    //     name: 'sticky-header',
    //     component: () => import(/* webpackChunkName: "datatables-sticky-header" */ '../views/datatables/sticky-header.vue'),
    // },
    // {
    //     path: '/datatables/clone-header',
    //     name: 'clone-header',
    //     component: () => import(/* webpackChunkName: "datatables-clone-header" */ '../views/datatables/clone-header.vue'),
    // },
    // {
    //     path: '/datatables/column-chooser',
    //     name: 'column-chooser',
    //     component: () => import(/* webpackChunkName: "datatables-column-chooser" */ '../views/datatables/column-chooser.vue'),
    // },

    //forms
    // {
    //     path: '/forms/basic',
    //     name: 'basic',
    //     component: () => import(/* webpackChunkName: "forms-basic" */ '../views/forms/basic.vue'),
    // },
    // {
    //     path: '/forms/input-group',
    //     name: 'input-group',
    //     component: () => import(/* webpackChunkName: "forms-input-group" */ '../views/forms/input-group.vue'),
    // },
    // {
    //     path: '/forms/layouts',
    //     name: 'layouts',
    //     component: () => import(/* webpackChunkName: "forms-layouts" */ '../views/forms/layouts.vue'),
    // },
    // {
    //     path: '/forms/validation',
    //     name: 'validation',
    //     component: () => import(/* webpackChunkName: "forms-validation" */ '../views/forms/validation.vue'),
    // },
    // {
    //     path: '/forms/input-mask',
    //     name: 'input-mask',
    //     component: () => import(/* webpackChunkName: "forms-input-mask" */ '../views/forms/input-mask.vue'),
    // },
    // {
    //     path: '/forms/select2',
    //     name: 'select2',
    //     component: () => import(/* webpackChunkName: "forms-select2" */ '../views/forms/select2.vue'),
    // },
    // {
    //     path: '/forms/touchspin',
    //     name: 'touchspin',
    //     component: () => import(/* webpackChunkName: "forms-touchspin" */ '../views/forms/touchspin.vue'),
    // },
    // {
    //     path: '/forms/checkbox-radio',
    //     name: 'checkbox-radio',
    //     component: () => import(/* webpackChunkName: "forms-checkbox-radio" */ '../views/forms/checkbox-radio.vue'),
    // },
    // {
    //     path: '/forms/switches',
    //     name: 'switches',
    //     component: () => import(/* webpackChunkName: "forms-switches" */ '../views/forms/switches.vue'),
    // },
    // {
    //     path: '/forms/wizards',
    //     name: 'wizards',
    //     component: () => import(/* webpackChunkName: "forms-wizards" */ '../views/forms/wizards.vue'),
    // },
    // {
    //     path: '/forms/file-upload',
    //     name: 'file-upload',
    //     component: () => import(/* webpackChunkName: "forms-file-upload" */ '../views/forms/file-upload.vue'),
    // },
    // {
    //     path: '/forms/quill-editor',
    //     name: 'quill-editor',
    //     component: () => import(/* webpackChunkName: "forms-quill-editor" */ '../views/forms/quill-editor.vue'),
    // },
    // {
    //     path: '/forms/markdown-editor',
    //     name: 'markdown-editor',
    //     component: () => import(/* webpackChunkName: "forms-markdown-editor" */ '../views/forms/markdown-editor.vue'),
    // },
    // {
    //     path: '/forms/date-picker',
    //     name: 'date-picker',
    //     component: () => import(/* webpackChunkName: "forms-date-picker" */ '../views/forms/date-picker.vue'),
    // },
    // {
    //     path: '/forms/clipboard',
    //     name: 'clipboard',
    //     component: () => import(/* webpackChunkName: "forms-clipboard" */ '../views/forms/clipboard.vue'),
    // },

    // users
    // {
    //     path: '/users/profile',
    //     name: 'profile',
    //     component: () => import(/* webpackChunkName: "users-profile" */ '../views/users/profile.vue'),
    // },
    // {
    //     path: '/users/user-account-settings',
    //     name: 'user-account-settings',
    //     component: () => import(/* webpackChunkName: "users-user-account-settings" */ '../views/users/user-account-settings.vue'),
    // },

    // pages
    // {
    //     path: '/pages/knowledge-base',
    //     name: 'knowledge-base',
    //     component: () => import(/* webpackChunkName: "pages-knowledge-base" */ '../views/pages/knowledge-base.vue'),
    // },
    // {
    //     path: '/pages/contact-us-boxed',
    //     name: 'contact-us-boxed',
    //     component: () => import(/* webpackChunkName: "pages-contact-us-boxed" */ '../views/pages/contact-us-boxed.vue'),
    //     meta: { layout: 'auth' },
    // },
    // {
    //     path: '/pages/contact-us-cover',
    //     name: 'contact-us-cover',
    //     component: () => import(/* webpackChunkName: "pages-contact-us-cover" */ '../views/pages/contact-us-cover.vue'),
    //     meta: { layout: 'auth' },
    // },
    // {
    //     path: '/pages/faq',
    //     name: 'faq',
    //     component: () => import(/* webpackChunkName: "pages-faq" */ '../views/pages/faq.vue'),
    // },
    // {
    //     path: '/pages/coming-soon-boxed',
    //     name: 'coming-soon-boxed',
    //     component: () => import(/* webpackChunkName: "pages-coming-soon-boxed" */ '../views/pages/coming-soon-boxed.vue'),
    //     meta: { layout: 'auth' },
    // },
    // {
    //     path: '/pages/coming-soon-cover',
    //     name: 'coming-soon-cover',
    //     component: () => import(/* webpackChunkName: "pages-coming-soon-cover" */ '../views/pages/coming-soon-cover.vue'),
    //     meta: { layout: 'auth' },
    // },
    // {
    //     path: '/pages/error404',
    //     name: 'error404',
    //     component: () => import(/* webpackChunkName: "pages-error404" */ '../views/pages/error404.vue'),
    //     meta: { layout: 'auth' },
    // },
    // {
    //     path: '/pages/error500',
    //     name: 'error500',
    //     component: () => import(/* webpackChunkName: "pages-error500" */ '../views/pages/error500.vue'),
    //     meta: { layout: 'auth' },
    // },
    // {
    //     path: '/pages/error503',
    //     name: 'error503',
    //     component: () => import(/* webpackChunkName: "pages-error503" */ '../views/pages/error503.vue'),
    //     meta: { layout: 'auth' },
    // },
    // {
    //     path: '/pages/maintenence',
    //     name: 'maintenence',
    //     component: () => import(/* webpackChunkName: "pages-maintenence" */ '../views/pages/maintenence.vue'),
    //     meta: { layout: 'auth' },
    // },

    // authentication
    {
        path: '/auth/boxed-signin',
        name: 'boxed-signin',
        component: () => import(/* webpackChunkName: "auth-boxed-signin" */ '../views/auth/boxed-signin.vue'),
        meta: { layout: 'auth' },
    },
    {
        path: '/client-response/:projectId?',
        name: 'boxed-signup',
        component: () => import(/* webpackChunkName: "client-response" */ '../views/client-response/client-response.vue'),
        meta: { layout: 'auth' },
    },
    {
        path: '/client/procurement/:uuid',
        component: () => import(/* webpackChunkName: "client-procurement" */ '../views/client-procurement/client-procurement.vue'),
        meta: { layout: 'auth', clientPortal: true },
        beforeEnter: (_to, _from, next) => {
            // Isolated client portal guard — never redirect to the employee login page.
            // Token presence is handled in the view: with token → fetch sheet; without → client auth UI.
            return next();
        },
        // The client portal reuses the same internal procurement screens (read-only for the CLIENT role)
        // instead of a separate bespoke view, so the client sees the exact same workspace/room/line pages.
        children: [
            {
                path: '',
                name: 'client-procurement',
                component: () => import(/* webpackChunkName: "apps-procurement-workspace-detail" */ '../views/apps/procurement/workspace-detail.vue'),
            },
            {
                path: 'rooms/:roomUuid',
                name: 'client-procurement-room',
                component: () => import(/* webpackChunkName: "apps-procurement-room-detail" */ '../views/apps/procurement/room-detail.vue'),
            },
            {
                path: 'rooms/:roomUuid/lines/:lineUuid',
                name: 'client-procurement-line',
                component: () => import(/* webpackChunkName: "apps-procurement-line-detail" */ '../views/apps/procurement/line-detail.vue'),
            },
        ],
    },
    {
        path: '/contractor/procurement/:token',
        component: () => import(/* webpackChunkName: "contractor-procurement" */ '../views/contractor-procurement/contractor-procurement.vue'),
        meta: { layout: 'auth', contractorPortal: true },
        beforeEnter: (_to, _from, next) => {
            // Public contractor portal - no auth needed, handled in the component
            return next();
        },
        children: [
            {
                path: '',
                name: 'contractor-procurement',
                component: () => import(/* webpackChunkName: "apps-procurement-workspace-detail" */ '../views/apps/procurement/workspace-detail.vue'),
            },
            {
                path: 'rooms/:roomUuid',
                name: 'contractor-procurement-room',
                component: () => import(/* webpackChunkName: "apps-procurement-room-detail" */ '../views/apps/procurement/room-detail.vue'),
            },
            {
                path: 'rooms/:roomUuid/lines/:lineUuid',
                name: 'contractor-procurement-line',
                component: () => import(/* webpackChunkName: "apps-procurement-line-detail" */ '../views/apps/procurement/line-detail.vue'),
            },
        ],
    },
    // {
    //     path: '/auth/boxed-lockscreen',
    //     name: 'boxed-lockscreen',
    //     component: () => import(/* webpackChunkName: "auth-boxed-lockscreen" */ '../views/auth/boxed-lockscreen.vue'),
    //     meta: { layout: 'auth' },
    // },
    // {
    //     path: '/auth/boxed-password-reset',
    //     name: 'boxed-password-reset',
    //     component: () => import(/* webpackChunkName: "auth-boxed-password-reset" */ '../views/auth/boxed-password-reset.vue'),
    //     meta: { layout: 'auth' },
    // },
    // {
    //     path: '/auth/cover-login',
    //     name: 'cover-login',
    //     component: () => import(/* webpackChunkName: "auth-cover-login" */ '../views/auth/cover-login.vue'),
    //     meta: { layout: 'auth' },
    // },
    // {
    //     path: '/auth/cover-register',
    //     name: 'cover-register',
    //     component: () => import(/* webpackChunkName: "auth-cover-register" */ '../views/auth/cover-register.vue'),
    //     meta: { layout: 'auth' },
    // },
    // {
    //     path: '/auth/cover-lockscreen',
    //     name: 'cover-lockscreen',
    //     component: () => import(/* webpackChunkName: "auth-cover-lockscreen" */ '../views/auth/cover-lockscreen.vue'),
    //     meta: { layout: 'auth' },
    // },
    // {
    //     path: '/auth/cover-password-reset',
    //     name: 'cover-password-reset',
    //     component: () => import(/* webpackChunkName: "auth-cover-password-reset" */ '../views/auth/cover-password-reset.vue'),
    //     meta: { layout: 'auth' },
    // },
];

const router = createRouter({
    history: createWebHistory(),
    linkExactActiveClass: 'active',
    routes,
    scrollBehavior(to, from, savedPosition) {
        if (savedPosition) {
            return savedPosition;
        } else {
            return { left: 0, top: 0 };
        }
    },
});

router.beforeEach((to, from, next) => {
    const store = useAppStore();

    // Client portal deep links (e.g. ?roomId=&itemId=): remember fullPath while unauthenticated
    // so we can restore it after the portal auth wizard completes.
    if (to.meta?.clientPortal && !localStorage.getItem('accessToken')) {
        saveClientPortalRedirect(to.fullPath);
    }

    // Always remember the sheet home when visiting any client-portal URL (authenticated or not)
    if (to.path.startsWith('/client/procurement/')) {
        saveClientPortalHome(to.path);
    }

    // CLIENT role must never enter the employee app shell (sidebar / workspaces list).
    // VIEW_PROCUREMENT on the CLIENT role is for the portal APIs only — not /apps/*.
    // Contractor portal is public (no auth) — exempt it from this redirect.
    if (
        localStorage.getItem('accessToken') &&
        isClientRole() &&
        !to.path.startsWith('/client/procurement/') &&
        !to.path.startsWith('/contractor/procurement/')
    ) {
        const destination = resolveClientPortalDestination();
        if (destination) {
            store.setMainLayout('auth');
            return next(destination);
        }
        // No saved portal sheet — keep them out of the CRM; stay on auth layout
        if (to.meta?.layout !== 'auth') {
            store.setMainLayout('auth');
            return next('/auth/boxed-signin');
        }
    }

    if (to?.meta?.layout == 'auth') {
        store.setMainLayout('auth');
        return next();
    }

    store.setMainLayout('app');
    
    // Route permission checks
    if ((to.path.startsWith('/apps/invoice') && to.path !== '/apps/invoice/closed-projects') && !canViewProjects()) {
        return next('/');
    }
    if (to.path === '/apps/invoice/closed-projects' && !canViewProjects()) {
        return next('/');
    }
    
    if (to.path.startsWith('/apps/user-management') && !canViewUsers()) {
        return next('/');
    }
    
    if (to.path.startsWith('/apps/permission') && !canViewRoles()) {
        return next('/');
    }

    if (
        (to.path === '/apps/crm/notification-builder' || to.path === '/apps/crm/email-templates') &&
        !canEditNotifications()
    ) {
        return next('/');
    }

    if (to.path === '/settings/smtp' && !canEditSmtpSettings()) {
        return next('/');
    }

    if (to.path.startsWith('/apps/crm') && !canViewLeads()) {
        return next('/');
    }
    
    if (to.path.startsWith('/apps/warehousing') && !canViewWarehousing()) {
        return next('/');
    }

    // Catalogue / inventory uses its own whitelist key (separate from procurement sheets)
    if (to.path.startsWith('/apps/procurement/catalogue') && !canViewCatalogue()) {
        return next('/');
    }

    if (
        to.path.startsWith('/apps/procurement') &&
        !to.path.startsWith('/apps/procurement/catalogue') &&
        !canViewProcurement()
    ) {
        return next('/');
    }

    next();
});


router.afterEach((to, from, next) => {
    appSetting.changeAnimation();
});

export default router;
