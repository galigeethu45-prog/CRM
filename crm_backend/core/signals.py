from django.db.models.signals import post_save
from django.dispatch import receiver
from django.db.models import Count
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta
from .models import Lead, Order, Payment, Opportunity, DBRecord, Task, AutomationRule, AutomationLog, RFQ
from .automations import trigger_rules_for_event

User = get_user_model()

@receiver(post_save, sender=User)
def set_superuser_role(sender, instance, created, **kwargs):
    """Automatically set role=ADMIN for superusers"""
    if instance.is_superuser and instance.role != 'ADMIN':
        instance.role = 'ADMIN'
        User.objects.filter(pk=instance.pk).update(role='ADMIN')

@receiver(post_save, sender=Lead)
def lead_created_handler(sender, instance, created, **kwargs):
    if created:
        # Automation 1: Smart BDE Round-Robin Routing
        if not instance.assigned_to:
            try:
                # Find all sales reps
                sales_reps = User.objects.filter(role__in=['SALES_REP', 'MANAGER', 'ADMIN'], is_active=True)
                if sales_reps.exists():
                    # Annotate with the number of leads currently assigned
                    assigned_rep = sales_reps.annotate(lead_count=Count('assigned_leads')).order_by('lead_count').first()
                    if assigned_rep:
                        instance.assigned_to = assigned_rep
                        instance.save(update_fields=['assigned_to'])
                        
                        # Log the routing action
                        rule, _ = AutomationRule.objects.get_or_create(
                            name="Auto-Route New Leads",
                            defaults={"trigger": "NEW_LEAD", "action_type": "AUTO_ASSIGN_REPS"}
                        )
                        AutomationLog.objects.create(
                            rule=rule,
                            event="Lead Routing Triggered",
                            status="success",
                            details=f"Lead '{instance.first_name} {instance.last_name}' automatically routed to BDE '{assigned_rep.username}' via round-robin."
                        )
            except Exception as e:
                print(f"Error in lead auto-routing: {e}")
        
        # Trigger any general user-defined NEW_LEAD rules
        trigger_rules_for_event('NEW_LEAD', instance)


@receiver(post_save, sender=DBRecord)
def db_record_saved_handler(sender, instance, created, **kwargs):
    if created:
        # General trigger for new DB records
        trigger_rules_for_event('NEW_DB_RECORD', instance)
        
    # Automation 2: Auto-Nudge for Incomplete & Catch-All DB Records
    is_incomplete = instance.data_status in ['INCOMPLETE', 'NO_RECORD']
    is_invalid_email = instance.email_validation in ['MISMATCH', 'MISSING_INFO']
    
    if is_incomplete or is_invalid_email:
        try:
            # Auto-assign if not assigned
            if not instance.bde:
                sales_reps = User.objects.filter(role__in=['SALES_REP', 'MANAGER', 'ADMIN'], is_active=True)
                if sales_reps.exists():
                    assigned_rep = sales_reps.annotate(record_count=Count('dbrecords')).order_by('record_count').first()
                    if assigned_rep:
                        instance.bde = assigned_rep
                        instance.save(update_fields=['bde'])

            task_title = f"Clean DB Record: {instance.company_name}"
            # Only create task if one doesn't exist
            if not Task.objects.filter(title=task_title, is_completed=False).exists():
                due_date = timezone.now() + timedelta(days=2)
                reason = "incomplete details" if is_incomplete else "unverified/invalid email"
                Task.objects.create(
                    title=task_title,
                    description=f"Auto-generated nudge: Please research and update database details for '{instance.company_name}'. Flagged due to {reason}.",
                    due_date=due_date,
                    assigned_to=instance.bde,
                    priority='HIGH',
                    is_completed=False
                )
                
                # Log automation event
                rule, _ = AutomationRule.objects.get_or_create(
                    name="DB Record Quality Nudge",
                    defaults={"trigger": "NEW_DB_RECORD", "action_type": "CREATE_TASK"}
                )
                AutomationLog.objects.create(
                    rule=rule,
                    event="DB Record Quality Task Created",
                    status="success",
                    details=f"Created verification task for BDE '{instance.bde.username}' due to {reason}."
                )
        except Exception as e:
            print(f"Error in db record quality nudge: {e}")


@receiver(post_save, sender=Order)
def order_updated_handler(sender, instance, created, **kwargs):
    # Trigger ORDER_DELIVERED if status is DELIVERED
    if instance.status == 'DELIVERED':
        trigger_rules_for_event('ORDER_DELIVERED', instance)


@receiver(post_save, sender=Payment)
def payment_received_handler(sender, instance, created, **kwargs):
    if created or instance.status == 'SUCCESS':
        trigger_rules_for_event('PAYMENT_RECEIVED', instance)


@receiver(post_save, sender=Opportunity)
def opportunity_saved_handler(sender, instance, created, **kwargs):
    # Automation 3: Stale Opportunity Escalation
    # If the opportunity has been in PROPOSAL or NEGOTIATION stage and is older than 7 days
    if instance.stage in ['PROPOSAL', 'NEGOTIATION']:
        age = (timezone.now() - instance.created_at) if instance.created_at else timedelta(0)
        if age.days >= 7:
            try:
                # Elevate all unfinished tasks linked to this BDE or company to HIGH priority
                unfinished_tasks = Task.objects.filter(assigned_to=instance.assigned_to, is_completed=False)
                updated_count = unfinished_tasks.update(priority='HIGH')
                
                if updated_count > 0:
                    rule, _ = AutomationRule.objects.get_or_create(
                        name="Stale Opportunity Escalation",
                        defaults={"trigger": "STALE_OPPORTUNITY", "action_type": "UPDATE_SCORE"}
                    )
                    AutomationLog.objects.create(
                        rule=rule,
                        event="Stale Opportunity Escalated",
                        status="warning",
                        details=f"Deal '{instance.name}' has been in {instance.stage} for {age.days} days. Elevating {updated_count} tasks to HIGH priority."
                    )
            except Exception as e:
                print(f"Error in stale opportunity escalation: {e}")
                
    # Automation trigger for High Value Deals
    if instance.value and float(instance.value) >= 50000:
        trigger_rules_for_event('HIGH_VALUE_DEAL', instance)


@receiver(post_save, sender=RFQ)
def rfq_saved_handler(sender, instance, created, **kwargs):
    if created or instance.status == 'SUBMITTED':
        trigger_rules_for_event('RFQ_SUBMITTED', instance)

