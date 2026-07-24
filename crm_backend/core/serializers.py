from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from .models import (
    Company, Contact, Lead, Opportunity, Product, RFQ, RFQItem, Order, OrderItem, 
    Task, Payment, WebhookLog, AutomationRule, DBRecord, OutreachPipeline, FollowUp, 
    FinalOutcome, Solution, AutomationLog, AuditLog
)

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'role', 'phone_number', 'avatar_url', 'is_active', 'email_verified')
        read_only_fields = ('id', 'email_verified')


class UserRegistrationSerializer(serializers.ModelSerializer):
    """
    Serializer for user registration
    """
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True, required=True, label="Confirm Password")
    
    class Meta:
        model = User
        fields = ('username', 'email', 'password', 'password2', 'first_name', 'last_name', 'phone_number', 'company_name')
        extra_kwargs = {
            'first_name': {'required': True},
            'last_name': {'required': True},
            'email': {'required': True},
        }
    
    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({"password": "Password fields didn't match."})
        return attrs
    
    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value
    
    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return value

    def validate_password(self, value):
        """Enforce strong password rules: length, upper, lower, number, special char."""
        import re
        errors = []
        if len(value) < 8:
            errors.append("at least 8 characters")
        if not re.search(r'[A-Z]', value):
            errors.append("one uppercase letter")
        if not re.search(r'[a-z]', value):
            errors.append("one lowercase letter")
        if not re.search(r'[0-9]', value):
            errors.append("one number")
        if not re.search(r'[!@#$%^&*(),.?":{}|<>_\-\[\]\\/~`+=;\']', value):
            errors.append("one special character")
        if errors:
            raise serializers.ValidationError(
                "Password must contain " + ", ".join(errors) + "."
            )
        return value
    
    def create(self, validated_data):
        validated_data.pop('password2')
        password = validated_data.pop('password')
        
        # First user becomes ADMIN, rest become SALES_REP
        user_count = User.objects.count()
        if user_count == 0:
            validated_data['role'] = 'ADMIN'
        else:
            validated_data['role'] = 'SALES_REP'
        
        user = User.objects.create(**validated_data)
        user.set_password(password)
        user.save()
        
        return user


class AuditLogSerializer(serializers.ModelSerializer):
    """
    Serializer for audit logs
    """
    user_name = serializers.CharField(source='user.get_display_name', read_only=True)
    action_display = serializers.CharField(source='get_action_display', read_only=True)
    
    class Meta:
        model = AuditLog
        fields = ('id', 'user', 'user_name', 'action', 'action_display', 'model_name', 
                 'object_repr', 'changes', 'details', 'ip_address', 'timestamp')
        read_only_fields = fields


class AdminUserSerializer(serializers.ModelSerializer):
    """
    Serializer used by Admins to create/manage users from the app.
    Allows setting role and an optional initial password.
    """
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)
    full_name = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'full_name',
                  'role', 'phone_number', 'avatar_url', 'is_active', 'email_verified', 'password')
        read_only_fields = ('id', 'avatar_url', 'email_verified', 'full_name')

    def get_full_name(self, obj):
        name = f"{obj.first_name} {obj.last_name}".strip()
        return name if name else obj.username

    def validate_username(self, value):
        qs = User.objects.filter(username=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return value

    def validate_email(self, value):
        qs = User.objects.filter(email=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if value and qs.exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def create(self, validated_data):
        password = validated_data.pop('password', None)
        user = User(**validated_data)
        if password:
            user.set_password(password)
        else:
            # Admin-created users without a password get an unusable one until they reset
            user.set_unusable_password()
        # Admin-created accounts are considered verified
        user.email_verified = True
        user.save()
        return user

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance

class ContactSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    
    class Meta:
        model = Contact
        fields = '__all__';




class LeadSerializer(serializers.ModelSerializer):
    assigned_to_name = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()
    
    class Meta:
        model = Lead
        fields = '__all__'
    
    def get_assigned_to_name(self, obj):
        if obj.assigned_to:
            full_name = obj.assigned_to.get_full_name().strip()
            return full_name if full_name else obj.assigned_to.username
        return None
    
    def get_created_by_name(self, obj):
        if obj.created_by:
            full_name = obj.created_by.get_full_name().strip()
            return full_name if full_name else obj.created_by.username
        return None
    
    def get_can_edit(self, obj):
        request = self.context.get('request')
        if not request or not request.user:
            return False
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        # Sales Rep can edit if they created it OR if assigned to them
        return obj.created_by == request.user or obj.assigned_to == request.user
    
    def get_can_delete(self, obj):
        request = self.context.get('request')
        if not request or not request.user:
            return False
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        # Sales Rep can delete if they created it OR if assigned to them
        return obj.created_by == request.user or obj.assigned_to == request.user

class OpportunitySerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    contact_name = serializers.CharField(source='contact.get_full_name', read_only=True)
    assigned_to_name = serializers.CharField(source='assigned_to.get_full_name', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    lead_status = serializers.CharField(source='lead.status', read_only=True)
    lead_source_from_lead = serializers.CharField(source='lead.source', read_only=True)
    expected_revenue = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()
    
    class Meta:
        model = Opportunity
        fields = '__all__'

    def get_expected_revenue(self, obj):
        try:
            return float(obj.value) * (obj.probability / 100.0)
        except (TypeError, ValueError):
            return 0.0
    
    def get_created_by_name(self, obj):
        if obj.created_by:
            full_name = obj.created_by.get_full_name().strip()
            return full_name if full_name else obj.created_by.username
        return None
    
    def get_can_edit(self, obj):
        request = self.context.get('request')
        if not request or not request.user:
            return False
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        # Sales Rep can edit if they created it OR if assigned to them
        return obj.created_by == request.user or obj.assigned_to == request.user
    
    def get_can_delete(self, obj):
        request = self.context.get('request')
        if not request or not request.user:
            return False
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        # Sales Rep can delete if they created it OR if assigned to them
        return obj.created_by == request.user or obj.assigned_to == request.user

class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = '__all__'

class RFQItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    class Meta:
        model = RFQItem
        fields = '__all__'

class RFQSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    opportunity_name = serializers.CharField(source='opportunity.name', read_only=True)
    items = RFQItemSerializer(many=True, read_only=True)
    
    class Meta:
        model = RFQ
        fields = '__all__'

class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    class Meta:
        model = OrderItem
        fields = '__all__'

class OrderSerializer(serializers.ModelSerializer):
    company_name = serializers.CharField(source='company.name', read_only=True)
    rfq_number = serializers.CharField(source='rfq.rfq_number', read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)
    
    class Meta:
        model = Order
        fields = '__all__'

class TaskSerializer(serializers.ModelSerializer):
    assigned_to_name = serializers.SerializerMethodField()
    is_overdue = serializers.SerializerMethodField()
    is_due_today = serializers.SerializerMethodField()
    
    class Meta:
        model = Task
        fields = '__all__'
    
    def get_assigned_to_name(self, obj):
        if obj.assigned_to:
            full_name = obj.assigned_to.get_full_name().strip()
            return full_name if full_name else obj.assigned_to.username
        return None
    
    def get_is_overdue(self, obj):
        from django.utils import timezone
        return obj.due_date < timezone.now() and not obj.is_completed
    
    def get_is_due_today(self, obj):
        from django.utils import timezone
        return obj.due_date.date() == timezone.now().date() and not obj.is_completed

class PaymentSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    company_name = serializers.CharField(source='company.name', read_only=True)
    
    class Meta:
        model = Payment
        fields = '__all__'

class WebhookLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = WebhookLog
        fields = '__all__'

class AutomationRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = AutomationRule
        fields = '__all__'

class AutomationLogSerializer(serializers.ModelSerializer):
    rule_name = serializers.CharField(source='rule.name', read_only=True)
    time_executed_formatted = serializers.SerializerMethodField()

    class Meta:
        model = AutomationLog
        fields = '__all__'

    def get_time_executed_formatted(self, obj):
        from django.utils.timesince import timesince
        from django.utils import timezone
        diff = timezone.now() - obj.time_executed
        if diff.total_seconds() < 60:
            return "Just now"
        time_str = timesince(obj.time_executed, timezone.now()).split(',')[0]
        # unicode spaces cleanup
        time_str = time_str.replace('\xa0', ' ')
        return time_str + " ago"

class CompanySerializer(serializers.ModelSerializer):
    contacts = ContactSerializer(many=True, read_only=True)
    leads = serializers.PrimaryKeyRelatedField(many=True, read_only=True)
    opportunities = OpportunitySerializer(many=True, read_only=True)
    orders = OrderSerializer(many=True, read_only=True)
    
    class Meta:
        model = Company
        fields = '__all__'


# ============================================
# NEW SERIALIZERS FOR ENHANCED CRM SYSTEM
# ============================================

class DBRecordSerializer(serializers.ModelSerializer):
    bde_name = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    email_validation_display = serializers.CharField(source='get_email_validation_display', read_only=True)
    data_status_display = serializers.CharField(source='get_data_status_display', read_only=True)
    has_outreach = serializers.SerializerMethodField()
    followups_count = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()
    
    class Meta:
        model = DBRecord
        fields = '__all__'
        read_only_fields = ('serial_number', 'lead_number', 'email_validation', 'data_status', 
                           'db_date', 'is_converted_to_lead', 'converted_lead', 'created_at', 'updated_at')
    
    def get_bde_name(self, obj):
        if obj.bde:
            full_name = obj.bde.get_full_name().strip()
            return full_name if full_name else obj.bde.username
        return None
    
    def get_created_by_name(self, obj):
        if obj.created_by:
            full_name = obj.created_by.get_full_name().strip()
            return full_name if full_name else obj.created_by.username
        return None
    
    def get_has_outreach(self, obj):
        return hasattr(obj, 'outreach')
    
    def get_followups_count(self, obj):
        return obj.followups.count()
    
    def get_can_edit(self, obj):
        request = self.context.get('request')
        if not request or not request.user:
            return False
        # Admin and Manager can edit all
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        # Sales Rep can edit if created by them OR assigned to them
        return obj.created_by == request.user or obj.bde == request.user
    
    def get_can_delete(self, obj):
        request = self.context.get('request')
        if not request or not request.user:
            return False
        # Admin and Manager can delete all
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        # Sales Rep can delete if created by them OR assigned to them
        return obj.created_by == request.user or obj.bde == request.user


class OutreachPipelineSerializer(serializers.ModelSerializer):
    db_record_company = serializers.CharField(source='db_record.company_name', read_only=True)
    db_record_lead_number = serializers.CharField(source='db_record.lead_number', read_only=True)
    created_by_name = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    method_display = serializers.CharField(source='get_first_outreach_method_display', read_only=True)
    followups_count = serializers.SerializerMethodField()
    days_since_first_outreach = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()
    
    class Meta:
        model = OutreachPipeline
        fields = '__all__'
    
    def get_followups_count(self, obj):
        return obj.db_record.followups.count()
    
    def get_days_since_first_outreach(self, obj):
        if obj.first_outreach_date:
            from django.utils import timezone
            return (timezone.now().date() - obj.first_outreach_date).days
        return None
    
    def get_created_by_name(self, obj):
        if obj.created_by:
            full_name = obj.created_by.get_full_name().strip()
            return full_name if full_name else obj.created_by.username
        return None
    
    def get_can_edit(self, obj):
        request = self.context.get('request')
        if not request or not request.user:
            return False
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        # Sales Rep can edit if they created it OR if assigned to the related DB record
        return obj.created_by == request.user or obj.db_record.bde == request.user
    
    def get_can_delete(self, obj):
        request = self.context.get('request')
        if not request or not request.user:
            return False
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        # Sales Rep can delete if they created it OR if assigned to the related DB record
        return obj.created_by == request.user or obj.db_record.bde == request.user


class FollowUpSerializer(serializers.ModelSerializer):
    bde_name = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()
    mode_display = serializers.CharField(source='get_mode_display', read_only=True)
    response_display = serializers.CharField(source='get_response_display', read_only=True)
    status_display = serializers.SerializerMethodField()
    aging_display = serializers.SerializerMethodField()
    priority_display = serializers.SerializerMethodField()
    followup_status = serializers.SerializerMethodField()
    overdue_days = serializers.SerializerMethodField()
    aging_bucket = serializers.SerializerMethodField()
    followup_priority = serializers.SerializerMethodField()
    days_since_last_action = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()
    
    class Meta:
        model = FollowUp
        fields = '__all__'
        read_only_fields = ('lead_id', 'company_name', 'followup_number', 'last_action_date',
                           'created_at', 'updated_at')
    
    def get_bde_name(self, obj):
        if obj.bde:
            full_name = obj.bde.get_full_name().strip()
            return full_name if full_name else obj.bde.username
        return None
    
    def get_created_by_name(self, obj):
        if obj.created_by:
            full_name = obj.created_by.get_full_name().strip()
            return full_name if full_name else obj.created_by.username
        return None
    
    def _get_today(self):
        from django.utils import timezone
        return timezone.now().date()
    
    def get_days_since_last_action(self, obj):
        if obj.last_action_date:
            return (self._get_today() - obj.last_action_date).days
        return 0
    
    def get_aging_bucket(self, obj):
        days = self.get_days_since_last_action(obj)
        if days <= 7: return 'FRESH'
        elif days <= 14: return 'WARM'
        elif days <= 30: return 'COLD'
        else: return 'DEAD'
    
    def get_aging_display(self, obj):
        bucket = self.get_aging_bucket(obj)
        displays = {'FRESH': 'Fresh (0-7 days)', 'WARM': 'Warm (8-14 days)', 'COLD': 'Cold (15-30 days)', 'DEAD': 'Dead (30+ days)'}
        return displays.get(bucket, bucket)
    
    def get_followup_status(self, obj):
        today = self._get_today()
        if obj.next_due_date:
            if obj.next_due_date > today: return 'UPCOMING'
            elif obj.next_due_date == today: return 'DUE_TODAY'
            else: return 'OVERDUE'
        return 'COMPLETED'
    
    def get_status_display(self, obj):
        status = self.get_followup_status(obj)
        displays = {'COMPLETED': 'Completed', 'UPCOMING': 'Upcoming', 'DUE_TODAY': 'Due Today', 'OVERDUE': 'Overdue'}
        return displays.get(status, status)
    
    def get_overdue_days(self, obj):
        today = self._get_today()
        if obj.next_due_date and obj.next_due_date < today:
            return (today - obj.next_due_date).days
        return 0
    
    def get_followup_priority(self, obj):
        overdue = self.get_overdue_days(obj)
        aging = self.get_aging_bucket(obj)
        if (overdue > 3 or aging == 'DEAD' or obj.response in ['REQUESTED_DEMO', 'REQUESTED_QUOTATION']):
            return 'HIGH'
        elif (1 <= overdue <= 3 or aging == 'COLD' or obj.response in ['INTERESTED', 'POSITIVE']):
            return 'MEDIUM'
        return 'LOW'
    
    def get_priority_display(self, obj):
        priority = self.get_followup_priority(obj)
        displays = {'HIGH': 'High', 'MEDIUM': 'Medium', 'LOW': 'Low'}
        return displays.get(priority, priority)
    
    def get_can_edit(self, obj):
        request = self.context.get('request')
        if not request or not request.user:
            return False
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        # Sales Rep can edit if they created it OR if assigned to the related DB record
        return obj.created_by == request.user or obj.db_record.bde == request.user
    
    def get_can_delete(self, obj):
        request = self.context.get('request')
        if not request or not request.user:
            return False
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        # Sales Rep can delete if they created it OR if assigned to the related DB record
        return obj.created_by == request.user or obj.db_record.bde == request.user


class FinalOutcomeSerializer(serializers.ModelSerializer):
    bde_name = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_final_status_display', read_only=True)
    value_source_display = serializers.CharField(source='get_closed_value_source_display', read_only=True)
    opportunity_name = serializers.CharField(source='opportunity.name', read_only=True)
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    days_taken_to_close = serializers.SerializerMethodField()
    
    class Meta:
        model = FinalOutcome
        fields = '__all__'
        read_only_fields = ('lead_id', 'company_name', 'created_at', 'updated_at')
    
    def get_bde_name(self, obj):
        if obj.lead_assigned_bde:
            full_name = obj.lead_assigned_bde.get_full_name().strip()
            return full_name if full_name else obj.lead_assigned_bde.username
        return None
    
    def get_days_taken_to_close(self, obj):
        """Dynamically calculate days from DB date to closing date"""
        if obj.closing_date and obj.db_record and obj.db_record.db_date:
            return (obj.closing_date - obj.db_record.db_date).days
        return 0


class SolutionSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()
    
    class Meta:
        model = Solution
        fields = '__all__'
        read_only_fields = ('created_at', 'updated_at')
    
    def get_created_by_name(self, obj):
        if obj.created_by:
            full_name = obj.created_by.get_full_name().strip()
            return full_name if full_name else obj.created_by.username
        return None
    
    def get_can_edit(self, obj):
        request = self.context.get('request')
        if not request or not request.user:
            return False
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        return obj.created_by == request.user
    
    def get_can_delete(self, obj):
        request = self.context.get('request')
        if not request or not request.user:
            return False
        if request.user.role in ['ADMIN', 'MANAGER']:
            return True
        return obj.created_by == request.user
