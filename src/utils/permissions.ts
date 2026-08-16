export const hasPermission = (requiredPermission: string): boolean => {
    const token = localStorage.getItem('accessToken');
    if (!token) return false;
    
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const roles = payload.roles || [];
      return roles.includes(requiredPermission);
    } catch (e) {
      console.error('Error parsing token:', e);
      return false;
    }
  };
  
  export const canViewProjects = (): boolean => hasPermission('VIEW_PROJECT');
  export const canEditProjects = (): boolean => hasPermission('UPDATE_PROJECT');
  export const canCreateProjects = (): boolean => hasPermission('CREATE_PROJECT');
  export const canViewUsers = (): boolean => hasPermission('VIEW_USER');
  export const canViewRoles = (): boolean => hasPermission('VIEW_ROLE');
  export const canViewTasks = (): boolean => hasPermission('VIEW_TASK');
  export const canCreateTasks = (): boolean => hasPermission('CREATE_TASK');
  export const canViewEvents = (): boolean => hasPermission('VIEW_EVENT');
  export const canAddEventFeedback = (): boolean => hasPermission('ADD_EVENT_FEEDBACK');
  export const canViewDashboard = (): boolean => hasPermission('VIEW_DASHBOARD');
  export const canEditSummaryBoard = (): boolean => hasPermission('SUMMARY_BOARD_EDIT');
export const canViewSummaryBoard = (): boolean => hasPermission('SUMMARY_BOARD_VIEW');
/** CRM access requires explicit lead-view permission. */
export const canViewLeads = (): boolean => hasPermission('VIEW_LEAD');
export const canCreateBids = (): boolean => hasPermission('CREATE_BID');
export const canEditNotifications = (): boolean => hasPermission('EDIT_NOTIFICATION_AUTHORITY');
export const canEditSmtpSettings = (): boolean => hasPermission('EDIT_SMTP_SETTINGS');
export const canViewWarehousing = (): boolean => hasPermission('VIEW_WAREHOUSING');
export const canViewProcurement = (): boolean => hasPermission('VIEW_PROCUREMENT');
export const canManageProcurement = (): boolean => hasPermission('MANAGE_PROCUREMENT');
export const canViewCatalogue = (): boolean => hasPermission('VIEW_CATALOGUE');
export const canManageCatalogue = (): boolean => hasPermission('MANAGE_CATALOGUE');

/** True when the signed-in user has the CLIENT role (the read-only client portal). */
export const isClientRole = (): boolean => hasPermission('CLIENT');

/**
 * Clients may approve candidates and upload item attachments without MANAGE_PROCUREMENT.
 * Staff still need MANAGE_PROCUREMENT for those actions on the internal app.
 */
export const canApproveProcurementCandidate = (): boolean =>
  canManageProcurement() || isClientRole();
export const canUploadProcurementItemAttachment = (): boolean =>
  canManageProcurement() || isClientRole();

