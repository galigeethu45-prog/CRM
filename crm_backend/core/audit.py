"""
Audit Logging System - Helpers and Mixin
The AuditLog model itself is defined in models.py
"""
from .models import AuditLog


def log_action(user, action, obj=None, changes=None, details='', request=None):
    """
    Helper function to create audit log entries

    Usage:
        log_action(request.user, 'CREATE', lead, details="Created new lead")
        log_action(request.user, 'UPDATE', opportunity, changes={'stage': 'PROPOSAL'})
        log_action(request.user, 'DELETE', contact)
    """
    log_entry = AuditLog(
        user=user if (user and getattr(user, 'is_authenticated', False)) else None,
        action=action,
        changes=changes,
        details=details,
    )

    if obj is not None:
        log_entry.content_object = obj
        log_entry.model_name = obj.__class__.__name__
        log_entry.object_repr = str(obj)[:500]

    if request is not None:
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            log_entry.ip_address = x_forwarded_for.split(',')[0]
        else:
            log_entry.ip_address = request.META.get('REMOTE_ADDR')

        log_entry.user_agent = request.META.get('HTTP_USER_AGENT', '')[:500]

    log_entry.save()
    return log_entry


class AuditLogMixin:
    """
    Mixin for DRF ViewSets to automatically log create/update/delete actions.

    Usage:
        class LeadViewSet(AuditLogMixin, viewsets.ModelViewSet):
            ...
    """

    def perform_create(self, serializer):
        instance = serializer.save()
        log_action(
            user=self.request.user,
            action='CREATE',
            obj=instance,
            details=f"Created {instance.__class__.__name__}",
            request=self.request,
        )
        return instance

    def perform_update(self, serializer):
        # Capture old values before saving
        old_instance = self.get_object()
        old_values = {
            field.name: getattr(old_instance, field.name, None)
            for field in old_instance._meta.fields
        }

        instance = serializer.save()

        changes = {}
        for field_name, old_value in old_values.items():
            new_value = getattr(instance, field_name, None)
            if old_value != new_value:
                changes[field_name] = {'old': str(old_value), 'new': str(new_value)}

        log_action(
            user=self.request.user,
            action='UPDATE',
            obj=instance,
            changes=changes or None,
            details=f"Updated {instance.__class__.__name__}",
            request=self.request,
        )
        return instance

    def perform_destroy(self, instance):
        model_name = instance.__class__.__name__
        obj_repr = str(instance)
        log_action(
            user=self.request.user,
            action='DELETE',
            obj=instance,
            details=f"Deleted {model_name}: {obj_repr}",
            request=self.request,
        )
        instance.delete()
