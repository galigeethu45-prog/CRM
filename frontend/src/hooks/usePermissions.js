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

  /**
   * Core RBAC check: can the current user edit/delete a given record?
   * Uses the backend-provided can_edit / can_delete flags when present.
   * Falls back to created_by comparison.
   */
  const canEditRecord = (record) => {
    if (!record) return false;
    if (isAdminOrManager) return true;
    // Backend provides this flag directly
    if (typeof record.can_edit === 'boolean') return record.can_edit;
    // Fallback: check created_by id
    if (record.created_by !== undefined) return record.created_by === user?.id;
    // Legacy: assigned_to fallback
    if (record.assigned_to !== undefined) return record.assigned_to === user?.id;
    return false;
  };

  const canDeleteRecord = (record) => {
    if (!record) return false;
    if (isAdminOrManager) return true;
    if (typeof record.can_delete === 'boolean') return record.can_delete;
    if (record.created_by !== undefined) return record.created_by === user?.id;
    return false;
  };

  return {
    role,
    isAdmin,
    isManager,
    isSalesRep,
    isAdminOrManager,
    currentUserId: user?.id,

    // Feature-level permissions (same for Admin & Manager)
    canManageUsers: isAdminOrManager,
    canManageAutomations: isAdminOrManager,
    canManageSolutions: isAdminOrManager,
    canDeleteRecords: isAdminOrManager,
    canViewAuditLogs: isAdminOrManager,
    canViewAllReports: isAdminOrManager,
    canBulkOperations: isAdminOrManager,

    // Record-level RBAC
    canEditRecord,
    canDeleteRecord,
  };
}
