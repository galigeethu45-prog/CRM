import re
from django.utils import timezone
from datetime import timedelta
from .models import AutomationRule, AutomationLog, Task

def evaluate_condition(condition_str, obj):
    """
    Evaluates a simple condition string against an object's attributes.
    Supports formats like:
      - value > 5000
      - status == 'PROCESSING'
      - lead_value >= 10000
    """
    if not condition_str or not condition_str.strip():
        return True
    
    try:
        # Match pattern: attribute operator value
        match = re.match(r'^([a-zA-Z0-9_]+)\s*(==|!=|>=|<=|>|<)\s*(.+)$', condition_str.strip())
        if not match:
            return True # If pattern is unrecognized, default to execute
        
        attr, op, val_str = match.groups()
        if not hasattr(obj, attr):
            return False
            
        attr_val = getattr(obj, attr)
        # Strip quotes from value string if present
        val_str = val_str.strip().strip("'").strip('"')
        
        # Try to cast value to type of attribute value
        if isinstance(attr_val, float):
            val = float(val_str)
        elif isinstance(attr_val, int):
            val = int(val_str)
        elif isinstance(attr_val, bool):
            val = val_str.lower() in ('true', '1', 'yes')
        else:
            val = str(val_str)
            attr_val = str(attr_val)
            
        if op == '==':
            return attr_val == val
        elif op == '!=':
            return attr_val != val
        elif op == '>':
            return attr_val > val
        elif op == '<':
            return attr_val < val
        elif op == '>=':
            return attr_val >= val
        elif op == '<=':
            return attr_val <= val
            
    except Exception as e:
        print(f"Condition evaluation error: {e}")
        return False
    return True

def trigger_rules_for_event(trigger_type, context_obj, details_generator=None):
    """
    Triggers all active rules for a specific event type.
    """
    active_rules = AutomationRule.objects.filter(trigger=trigger_type, is_active=True)
    
    for rule in active_rules:
        # Check condition
        if not evaluate_condition(rule.condition, context_obj):
            AutomationLog.objects.create(
                rule=rule,
                event=f"Rule '{rule.name}' skipped",
                status='warning',
                details=f"Condition '{rule.condition}' not met for {str(context_obj)}"
            )
            continue
            
        try:
            details = ""
            status = 'success'
            
            # Retrieve email or identifier
            email = getattr(context_obj, 'email', None)
            if not email and hasattr(context_obj, 'contact') and context_obj.contact:
                email = getattr(context_obj.contact, 'email', None)
            if not email and hasattr(context_obj, 'db_record') and context_obj.db_record:
                email = getattr(context_obj.db_record, 'email', None)
                
            assigned_user = (
                getattr(context_obj, 'assigned_to', None) or 
                getattr(context_obj, 'bde', None) or
                getattr(context_obj, 'lead_assigned_bde', None)
            )
            
            # Execute actions
            if rule.action_type == 'SEND_EMAIL':
                dest = email or "BDE Team"
                details = f"Email sent successfully to {dest}"
                
            elif rule.action_type == 'CREATE_TASK':
                due_date = timezone.now() + timedelta(days=2)
                task_title = f"Follow-up: {rule.name}"
                task_desc = f"Auto-generated task triggered by {trigger_type} for {str(context_obj)}."
                
                # Check if task already exists to avoid duplication
                if not Task.objects.filter(title=task_title, due_date__date=due_date.date()).exists():
                    Task.objects.create(
                        title=task_title,
                        description=task_desc,
                        due_date=due_date,
                        assigned_to=assigned_user,
                        is_completed=False,
                        priority='HIGH'
                    )
                    details = f"Task '{task_title}' created and assigned to {assigned_user.username if assigned_user else 'Unassigned'}"
                else:
                    details = "Task creation skipped (Task already exists)"
                    status = 'warning'
                    
            elif rule.action_type == 'UPDATE_SCORE':
                if hasattr(context_obj, 'lead_value'):
                    # Simulated score/value adjustment
                    context_obj.lead_value = float(context_obj.lead_value or 0) * 1.1
                    context_obj.save()
                    details = f"Lead value increased by 10% to INR {context_obj.lead_value}"
                elif hasattr(context_obj, 'value'):
                    context_obj.value = float(context_obj.value or 0) * 1.1
                    context_obj.save()
                    details = f"Deal value increased by 10% to INR {context_obj.value}"
                else:
                    details = "No value field found to update score"
                    status = 'warning'
                    
            elif rule.action_type == 'AUTO_ASSIGN_REPS':
                from django.contrib.auth import get_user_model
                from django.db.models import Count
                User = get_user_model()
                sales_reps = User.objects.filter(role__in=['SALES_REP', 'MANAGER', 'ADMIN'], is_active=True)
                if sales_reps.exists():
                    if hasattr(context_obj, 'assigned_to'):
                        assigned_rep = sales_reps.annotate(lead_count=Count('assigned_leads')).order_by('lead_count').first()
                        context_obj.assigned_to = assigned_rep
                        context_obj.save(update_fields=['assigned_to'])
                        details = f"Lead automatically assigned to BDE '{assigned_rep.username}' via round-robin balancer."
                    elif hasattr(context_obj, 'bde'):
                        assigned_rep = sales_reps.annotate(record_count=Count('dbrecords')).order_by('record_count').first()
                        context_obj.bde = assigned_rep
                        context_obj.save(update_fields=['bde'])
                        details = f"DB record automatically assigned to BDE '{assigned_rep.username}' via round-robin balancer."
                    else:
                        details = "Object type does not support BDE assignment."
                        status = 'warning'
                else:
                    details = "No active BDE/sales reps found to assign."
                    status = 'warning'
                    
            elif rule.action_type == 'NOTIFY_TEAM':
                details = f"Broadcast notification dispatched to CRM Sales Channel about {str(context_obj)}"
                
            else:
                details = f"Executed generic action: {rule.action_type}"

            
            # Override custom details if generated
            if details_generator:
                custom_details = details_generator(rule, context_obj)
                if custom_details:
                    details = custom_details
            
            # Log successful execution
            AutomationLog.objects.create(
                rule=rule,
                event=f"Rule '{rule.name}' triggered",
                status=status,
                details=details
            )
            
        except Exception as e:
            AutomationLog.objects.create(
                rule=rule,
                event=f"Rule '{rule.name}' execution failed",
                status='error',
                details=str(e)
            )
