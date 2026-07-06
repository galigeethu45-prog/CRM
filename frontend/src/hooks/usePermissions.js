import { useAuthStore } from '../store/authStore';

/**
 * Hook for role-based access control on the frontend.
 *
 * IMPORTANT: This is for UI convenience only (hiding buttons/menus).
 * The backend ALWAYS enforces the real permissions. Never rely on
 * frontend checks for security.
 *
 * Roles: 'ADMIN', 'MANAGER', 'SALES_REP'
 */
export function usePermissions() {
  const user = useAuthStore((state) => state.user);
  const role = user?.role || 'SALES_REP';

  const isAdmin = role === 'ADMIN';
  const isManager = role === 'MANAGER';
  const isSalesRep = role === 'SALES_REP';
  const isAdminOrManager = isAdmin || isManager;

  return {
    role,
    isAdmin,
    isManager,
    isSalesRep,
    isAdminOrManager,

    // Feature-level permissions.
    // NOTE: Per business requirement, MANAGER has the same access as ADMIN.
    canManageUsers: isAdminOrManager,
    canManageAutomations: isAdminOrManager,
    canManageSolutions: isAdminOrManager,
    canDeleteRecords: isAdminOrManager,
    canViewAuditLogs: isAdminOrManager,
    canViewAllReports: isAdminOrManager,
    canBulkOperations: isAdminOrManager,

    /**
     * Check if the current user can edit a record.
     * Sales Reps can edit only records assigned to them.
     */
    canEditRecord: (record) => {
      if (isAdminOrManager) return true;
      if (!record) return false;
      // Sales rep can edit only their assigned records
      return record.assigned_to === user?.id || record.assigned_to === null;
    },
  };
}
