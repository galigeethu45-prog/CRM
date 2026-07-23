"""
Custom Permission Classes for Role-Based Access Control (RBAC)
"""
from rest_framework import permissions


class IsAdminOrManager(permissions.BasePermission):
    """
    Permission: Only Admin or Manager can access
    """
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['ADMIN', 'MANAGER']


class IsAdminOnly(permissions.BasePermission):
    """
    Permission: Admin-level access.
    NOTE: Per business requirement, MANAGER shares the same access as ADMIN,
    so both roles are allowed here.
    """
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['ADMIN', 'MANAGER']


class CanEditOnlyAssigned(permissions.BasePermission):
    """
    Permission: Sales Reps can only edit their assigned records
    Admin and Manager can edit any record
    """
    def has_object_permission(self, request, view, obj):
        # Read permissions for all authenticated users
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # Admin and Manager can edit anything
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        
        # Sales Rep can only edit if assigned to them
        if request.user.role == 'SALES_REP':
            # Check if object has 'assigned_to' field
            if hasattr(obj, 'assigned_to'):
                return obj.assigned_to == request.user
            # Check if object has 'created_by' field
            elif hasattr(obj, 'created_by'):
                return obj.created_by == request.user
            # Check if it's their own profile
            elif hasattr(obj, 'id') and hasattr(request.user, 'id'):
                return obj.id == request.user.id
            return False
        
        return False


class CanDeleteOnlyAdminManager(permissions.BasePermission):
    """
    Permission: Only Admin and Manager can delete records
    """
    def has_permission(self, request, view):
        if request.method == 'DELETE':
            return request.user.is_authenticated and request.user.role in ['ADMIN', 'MANAGER']
        return True


class CanViewOnlyOwnOrAll(permissions.BasePermission):
    """
    Permission: Sales Reps see only assigned records, Admin/Manager see all
    Note: This is applied at queryset level in views
    """
    def has_permission(self, request, view):
        return request.user.is_authenticated


class IsOwnerOrAdminManager(permissions.BasePermission):
    """
    Permission: User can access their own data, or Admin/Manager can access anyone's data
    """
    def has_object_permission(self, request, view, obj):
        # Admin and Manager can access any object
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        
        # Users can access their own data
        if hasattr(obj, 'user'):
            return obj.user == request.user
        
        # If the object itself is a user, check if it's the same user
        return obj == request.user


class CanEditOnlyIfCreator(permissions.BasePermission):
    """
    New RBAC Permission for created_by field:
    - Admin/Manager: Can edit/delete any record
    - Sales Rep: Can only edit/delete records they created (created_by)
    - All: Can view all records
    """
    def has_permission(self, request, view):
        # All authenticated users can list/view
        return request.user.is_authenticated

    def has_object_permission(self, request, view, obj):
        # All authenticated users can view
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # Admin and Manager can edit/delete anything
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        
        # Sales Rep can only edit/delete if they created it
        if request.user.role == 'SALES_REP':
            if hasattr(obj, 'created_by'):
                return obj.created_by == request.user
            return False
        
        return False
