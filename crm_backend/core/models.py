from django.db import models
from django.contrib.auth.models import AbstractUser
from django.utils import timezone
from django.contrib.contenttypes.models import ContentType
from django.contrib.contenttypes.fields import GenericForeignKey
from datetime import timedelta
import re

class User(AbstractUser):
    ROLE_CHOICES = (
        ('ADMIN', 'Admin'),
        ('MANAGER', 'Manager'),
        ('SALES_REP', 'Sales Representative'),
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='SALES_REP')
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    avatar_url = models.URLField(blank=True, null=True)
    
    # Company assignment (for multi-tenant in future)
    company_name = models.CharField(max_length=255, blank=True, null=True)
    
    # Email verification
    email_verified = models.BooleanField(default=False)
    email_verification_token = models.CharField(max_length=100, blank=True, null=True)
    email_verification_token_expires = models.DateTimeField(blank=True, null=True)
    
    # Password reset token
    password_reset_token = models.CharField(max_length=100, blank=True, null=True)
    password_reset_token_expires = models.DateTimeField(blank=True, null=True)
    
    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.role})"
    
    def get_display_name(self):
        if self.first_name or self.last_name:
            return f"{self.first_name} {self.last_name}".strip()
        return self.username
    
    def is_verification_token_valid(self):
        """Check if email verification token is still valid"""
        if not self.email_verification_token_expires:
            return False
        return timezone.now() < self.email_verification_token_expires
    
    def is_password_reset_token_valid(self):
        """Check if password reset token is still valid"""
        if not self.password_reset_token_expires:
            return False
        return timezone.now() < self.password_reset_token_expires


class AuditLog(models.Model):
    """
    Comprehensive audit logging for all CRM actions
    """
    ACTION_CHOICES = (
        ('CREATE', 'Created'),
        ('UPDATE', 'Updated'),
        ('DELETE', 'Deleted'),
        ('VIEW', 'Viewed'),
        ('EXPORT', 'Exported'),
        ('IMPORT', 'Imported'),
        ('LOGIN', 'Logged In'),
        ('LOGOUT', 'Logged Out'),
        ('ASSIGN', 'Assigned'),
        ('CONVERT', 'Converted'),
        ('EMAIL', 'Sent Email'),
        ('STATUS_CHANGE', 'Status Changed'),
        ('PERMISSION_DENIED', 'Permission Denied'),
    )
    
    # Who performed the action
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='audit_logs')
    
    # What action was performed
    action = models.CharField(max_length=20, choices=ACTION_CHOICES)
    
    # What entity was affected (generic relation)
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE, null=True, blank=True)
    object_id = models.PositiveIntegerField(null=True, blank=True)
    content_object = GenericForeignKey('content_type', 'object_id')
    
    # Additional details
    model_name = models.CharField(max_length=100, blank=True)
    object_repr = models.CharField(max_length=500, blank=True)
    
    # Change details
    changes = models.JSONField(blank=True, null=True)
    details = models.TextField(blank=True)
    
    # Context
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    
    # Timestamp
    timestamp = models.DateTimeField(auto_now_add=True, db_index=True)
    
    class Meta:
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['-timestamp', 'user']),
            models.Index(fields=['action', '-timestamp']),
            models.Index(fields=['model_name', '-timestamp']),
        ]
        verbose_name = 'Audit Log'
        verbose_name_plural = 'Audit Logs'
    
    def __str__(self):
        user_str = self.user.get_display_name() if self.user else "System"
        return f"{user_str} {self.get_action_display()} {self.model_name} at {self.timestamp}"


class Company(models.Model):
    name = models.CharField(max_length=255)
    industry = models.CharField(max_length=100, blank=True, null=True)
    size = models.CharField(max_length=50, blank=True, null=True)
    revenue = models.CharField(max_length=50, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    website = models.URLField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return self.name

class Contact(models.Model):
    company = models.ForeignKey(Company, related_name='contacts', on_delete=models.CASCADE)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20, blank=True, null=True)
    title = models.CharField(max_length=100, blank=True, null=True)
    is_decision_maker = models.BooleanField(default=False)
    is_primary = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.first_name} {self.last_name} - {self.company.name}"

class Lead(models.Model):
    STATUS_CHOICES = (
        ('NEW', 'New/Raw Record'),
        ('FIRST_OUTREACH', 'First Outreach'),
        ('FOLLOW_UP', 'Follow Up'),
        ('QUALIFIED', 'Qualified Lead'),
        ('CONVERTED', 'Converted'),
        ('LOST', 'Closed Lost'),
    )
    lead_id = models.CharField(max_length=50, unique=True, blank=True)
    contact = models.ForeignKey(Contact, related_name='leads', on_delete=models.CASCADE, null=True, blank=True)
    company_name = models.CharField(max_length=255, help_text="Used before conversion to a Company record")
    contact_name = models.CharField(max_length=255)
    email = models.EmailField()
    source = models.CharField(max_length=100, default='Manual')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='NEW')
    assigned_to = models.ForeignKey(User, related_name='leads', on_delete=models.SET_NULL, null=True, blank=True)
    created_by = models.ForeignKey(User, related_name='lead_created_by', on_delete=models.SET_NULL, null=True, blank=True, help_text="User who created this lead")
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def save(self, *args, **kwargs):
        if not self.lead_id:
            last_lead = Lead.objects.all().order_by('id').last()
            if not last_lead:
                self.lead_id = 'AI0001'
            else:
                try:
                    # Handle both old (LD-XXXX) and new (AIXXXX) formats
                    if '-' in last_lead.lead_id:
                        last_id_num = int(last_lead.lead_id.split('-')[1])
                    else:
                        last_id_num = int(last_lead.lead_id.replace('AI', ''))
                    self.lead_id = f'AI{last_id_num + 1:04d}'
                except (IndexError, ValueError, AttributeError):
                    self.lead_id = f'AI{last_lead.id + 1:04d}'
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Lead: {self.lead_id} - {self.company_name} ({self.get_status_display()})"

class Opportunity(models.Model):
    STAGE_CHOICES = (
        ('LEAD', 'Lead'),
        ('QUALIFIED', 'Qualified'),
        ('PROPOSAL', 'Proposal'),
        ('NEGOTIATION', 'Negotiation'),
        ('CLOSED_WON', 'Closed Won'),
        ('CLOSED_LOST', 'Closed Lost'),
    )
    STATUS_CHOICES = (
        ('OPEN', 'Open'),
        ('IN_PROGRESS', 'In Progress'),
        ('WON', 'Won'),
        ('LOST', 'Lost'),
    )
    PRIORITY_CHOICES = (
        ('LOW', 'Low'),
        ('MEDIUM', 'Medium'),
        ('HIGH', 'High'),
    )
    
    name = models.CharField(max_length=255, verbose_name="Opportunity Name")
    company = models.ForeignKey(Company, related_name='opportunities', on_delete=models.CASCADE)
    contact = models.ForeignKey(Contact, related_name='opportunities', on_delete=models.SET_NULL, null=True, blank=True)
    lead = models.OneToOneField(Lead, on_delete=models.SET_NULL, null=True, blank=True, help_text="The lead this opportunity was converted from")
    
    # Sales Info
    value = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    currency = models.CharField(max_length=10, default='INR')
    probability = models.IntegerField(default=10, help_text="Win probability percentage (0-100)")
    
    # Stage & Status
    stage = models.CharField(max_length=20, choices=STAGE_CHOICES, default='LEAD')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='OPEN')
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='MEDIUM')
    
    # Timeline
    expected_close_date = models.DateField(null=True, blank=True)
    last_activity_at = models.DateTimeField(null=True, blank=True)
    
    # Ownership
    assigned_to = models.ForeignKey(User, related_name='opportunities', on_delete=models.SET_NULL, null=True, blank=True)
    created_by = models.ForeignKey(User, related_name='opportunity_created_by', on_delete=models.SET_NULL, null=True, blank=True, help_text="User who created this opportunity")
    team = models.CharField(max_length=100, blank=True, null=True)
    
    # Additional
    source = models.CharField(max_length=100, blank=True, null=True) # Lead Source
    tags = models.CharField(max_length=255, blank=True, null=True, help_text="Comma separated tags")
    description = models.TextField(blank=True, null=True)
    internal_notes = models.TextField(blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Opp: {self.name} ({self.company.name})"

class Product(models.Model):
    name = models.CharField(max_length=255)
    sku = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True, null=True)
    category = models.CharField(max_length=100)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    stock = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"{self.sku} - {self.name}"

class RFQ(models.Model):
    STATUS_CHOICES = (
        ('DRAFT', 'Draft'),
        ('SUBMITTED', 'Submitted'),
        ('APPROVED', 'Approved'),
        ('ORDERED', 'Ordered'),
        ('REJECTED', 'Rejected'),
    )
    rfq_number = models.CharField(max_length=50, unique=True, blank=True)
    company = models.ForeignKey(Company, related_name='rfqs', on_delete=models.CASCADE)
    opportunity = models.ForeignKey(Opportunity, related_name='rfqs', on_delete=models.SET_NULL, null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='DRAFT')
    valid_until = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"RFQ: {self.rfq_number} ({self.status})"

class RFQItem(models.Model):
    rfq = models.ForeignKey(RFQ, related_name='items', on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.IntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    
    def __str__(self):
        return f"{self.quantity} x {self.product.name} in {self.rfq.rfq_number}"

class Order(models.Model):
    STATUS_CHOICES = (
        ('DRAFT', 'Draft'),
        ('PROCESSING', 'Processing'),
        ('SHIPPED', 'Shipped'),
        ('DELIVERED', 'Delivered'),
        ('CANCELLED', 'Cancelled'),
    )
    ERP_SYNC_CHOICES = (
        ('PENDING', 'Pending Sync'),
        ('SYNCED', 'Synced with ERP'),
        ('ERROR', 'Sync Error'),
    )
    order_number = models.CharField(max_length=50, unique=True, blank=True)
    company = models.ForeignKey(Company, related_name='orders', on_delete=models.CASCADE)
    rfq = models.OneToOneField(RFQ, related_name='order', on_delete=models.SET_NULL, null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='DRAFT')
    erp_sync_status = models.CharField(max_length=20, choices=ERP_SYNC_CHOICES, default='PENDING')
    erp_sale_order_id = models.CharField(max_length=100, blank=True, null=True)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Order: {self.order_number} ({self.status})"

class OrderItem(models.Model):
    order = models.ForeignKey(Order, related_name='items', on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.IntegerField(default=1)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    
    def __str__(self):
        return f"{self.quantity} x {self.product.name} in {self.order.order_number}"

class Task(models.Model):
    TYPE_CHOICES = (
        ('CALL', 'Call'),
        ('EMAIL', 'Email'),
        ('MEETING', 'Meeting'),
        ('FOLLOW_UP', 'Follow Up'),
        ('OTHER', 'Other'),
    )
    PRIORITY_CHOICES = (
        ('LOW', 'Low'),
        ('MEDIUM', 'Medium'),
        ('HIGH', 'High'),
    )
    title = models.CharField(max_length=255)
    task_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='OTHER')
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='MEDIUM')
    due_date = models.DateTimeField()
    is_completed = models.BooleanField(default=False)
    
    assigned_to = models.ForeignKey(User, related_name='tasks', on_delete=models.CASCADE)
    company = models.ForeignKey(Company, related_name='tasks', on_delete=models.SET_NULL, null=True, blank=True)
    contact = models.ForeignKey(Contact, related_name='tasks', on_delete=models.SET_NULL, null=True, blank=True)
    lead = models.ForeignKey(Lead, related_name='tasks', on_delete=models.SET_NULL, null=True, blank=True)
    opportunity = models.ForeignKey(Opportunity, related_name='tasks', on_delete=models.SET_NULL, null=True, blank=True)
    
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Task: {self.title} ({self.task_type})"

class Payment(models.Model):
    STATUS_CHOICES = (
        ('PENDING', 'Pending'),
        ('COMPLETED', 'Completed'),
        ('FAILED', 'Failed'),
        ('REFUNDED', 'Refunded'),
    )
    METHOD_CHOICES = (
        ('CREDIT_CARD', 'Credit Card'),
        ('BANK_TRANSFER', 'Bank Transfer'),
        ('CHECK', 'Check'),
        ('CASH', 'Cash'),
        ('OTHER', 'Other')
    )
    order = models.ForeignKey(Order, related_name='payments', on_delete=models.CASCADE)
    company = models.ForeignKey(Company, related_name='payments', on_delete=models.CASCADE)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    payment_date = models.DateField(auto_now_add=True)
    payment_method = models.CharField(max_length=50, choices=METHOD_CHOICES, default='BANK_TRANSFER')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    transaction_id = models.CharField(max_length=100, blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    def __str__(self):
        return f"Payment: {self.amount} for Order {self.order.order_number}"

class WebhookLog(models.Model):
    source = models.CharField(max_length=100)
    payload = models.JSONField()
    processed_status = models.CharField(max_length=50, default='PENDING')
    error_message = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Webhook from {self.source} ({self.processed_status})"

class AutomationRule(models.Model):
    name = models.CharField(max_length=200)
    trigger = models.CharField(max_length=100) # e.g. "NEW_LEAD", "ORDER_DELIVERED"
    condition = models.CharField(max_length=200, blank=True)
    action_type = models.CharField(max_length=100) # e.g. "SEND_EMAIL", "CREATE_TASK"
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return self.name

class AutomationLog(models.Model):
    rule = models.ForeignKey(AutomationRule, on_delete=models.CASCADE, related_name='logs')
    event = models.CharField(max_length=255)
    status = models.CharField(max_length=20, default='success') # success | warning | error
    time_executed = models.DateTimeField(auto_now_add=True)
    details = models.TextField(blank=True)

    class Meta:
        ordering = ['-time_executed']

    def __str__(self):
        return f"{self.rule.name} - {self.status} at {self.time_executed}"




# ============================================
# NEW MODELS FOR ENHANCED CRM SYSTEM
# ============================================

class DBRecord(models.Model):
    """
    Database Record - The foundation of the sales process.
    Contains detailed prospect/company information before becoming a Lead.
    """
    DATA_STATUS_CHOICES = (
        ('FULL', 'Full Record'),
        ('LIMITED', 'Limited Record'),
        ('INCOMPLETE', 'Incomplete Record'),
        ('NO_RECORD', 'No Record'),
    )
    
    EMAIL_VALIDATION_CHOICES = (
        ('MATCH', 'Match'),
        ('MISMATCH', 'Mismatch'),
        ('PERSONAL_EMAIL', 'Personal Email'),
        ('MISSING_INFO', 'Missing Info'),
    )
    
    # Auto-generated fields
    serial_number = models.AutoField(primary_key=True)
    lead_number = models.CharField(max_length=50, unique=True, blank=True)
    
    # Company Information
    company_name = models.CharField(max_length=255)
    website = models.URLField(blank=True, null=True)
    industry = models.CharField(max_length=100, blank=True, null=True)
    location = models.CharField(max_length=200, blank=True, null=True)
    country = models.CharField(max_length=100, blank=True, null=True)
    revenue = models.CharField(max_length=100, blank=True, null=True, help_text="Optional")
    employee_count = models.IntegerField(blank=True, null=True, help_text="Optional")
    erp_system = models.CharField(max_length=100, blank=True, null=True, help_text="Which ERP they use")
    
    # Contact Information
    contact_numbers_count = models.IntegerField(default=1, help_text="How many contacts for this company")
    contact_name = models.CharField(max_length=255)
    designation = models.CharField(max_length=100, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    mobile_number = models.CharField(max_length=20, blank=True, null=True)
    direct_number = models.CharField(max_length=20, blank=True, null=True)
    linkedin = models.URLField(blank=True, null=True)
    
    # Auto-calculated fields
    email_validation = models.CharField(max_length=20, choices=EMAIL_VALIDATION_CHOICES, blank=True, null=True)
    data_status = models.CharField(max_length=20, choices=DATA_STATUS_CHOICES, default='NO_RECORD')
    
    # Ownership & Tracking
    db_date = models.DateField(blank=True, null=True)
    bde = models.ForeignKey(User, related_name='db_records', on_delete=models.SET_NULL, null=True, blank=True)
    created_by = models.ForeignKey(User, related_name='dbrecord_created_by', on_delete=models.SET_NULL, null=True, blank=True, help_text="User who created this record")
    
    # Conversion tracking
    is_converted_to_lead = models.BooleanField(default=False)
    converted_lead = models.OneToOneField(Lead, related_name='source_db_record', on_delete=models.SET_NULL, null=True, blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
        verbose_name = 'DB Record'
        verbose_name_plural = 'DB Records'
    
    def save(self, *args, **kwargs):
        # Auto-generate lead number
        if not self.lead_number:
            last_record = DBRecord.objects.all().order_by('serial_number').last()
            if not last_record:
                self.lead_number = 'DBR-0001'
            else:
                try:
                    last_num = int(last_record.lead_number.split('-')[1])
                    self.lead_number = f'DBR-{last_num + 1:04d}'
                except (IndexError, ValueError, AttributeError):
                    self.lead_number = f'DBR-{last_record.serial_number + 1:04d}'
        
        # Calculate email validation
        self.email_validation = self._calculate_email_validation()
        
        # Calculate data status
        self.data_status = self._calculate_data_status()
        
        super().save(*args, **kwargs)
    
    def _calculate_email_validation(self):
        """Calculate email validation status"""
        if not self.website and not self.email:
            return 'MISSING_INFO'
        
        if not self.email:
            return 'MISSING_INFO'
        
        if not self.website:
            return 'MISSING_INFO'
        
        # Check for personal email domains
        personal_domains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 
                           'live.com', 'aol.com', 'icloud.com', 'mail.com']
        email_domain = self.email.split('@')[-1].lower() if '@' in self.email else ''
        
        if email_domain in personal_domains:
            return 'PERSONAL_EMAIL'
        
        # Extract domain from website
        website_domain = self.website.replace('http://', '').replace('https://', '').replace('www.', '').split('/')[0].lower()
        
        # Check if email domain matches website domain
        if email_domain in website_domain or website_domain in email_domain:
            return 'MATCH'
        else:
            return 'MISMATCH'
    
    def _calculate_data_status(self):
        """Calculate data status based on field completeness and email validation"""
        # Check for No Record
        if not self.company_name:
            return 'NO_RECORD'
        
        # Check for Incomplete Record conditions
        if not self.db_date or not self.bde or not self.contact_name:
            return 'INCOMPLETE'
        
        # Count missing critical fields
        critical_fields = [
            self.website,
            self.industry,
            self.designation,
            self.email,
            self.mobile_number,
            self.linkedin
        ]
        missing_count = sum(1 for field in critical_fields if not field)
        
        # If 2 or more critical fields missing
        if missing_count >= 2:
            return 'INCOMPLETE'
        
        # If 1 critical field missing
        if missing_count == 1:
            return 'LIMITED'
        
        # All fields filled - check email validation
        if self.email_validation in ['MISMATCH', 'PERSONAL_EMAIL']:
            return 'LIMITED'  # Downgrade from Full to Limited
        
        return 'FULL'
    
    def __str__(self):
        return f"{self.lead_number} - {self.company_name} ({self.get_data_status_display()})"


class OutreachPipeline(models.Model):
    """
    Outreach Pipeline - Tracks the first contact attempt with a prospect.
    One-to-one relationship with DBRecord.
    """
    STATUS_CHOICES = (
        ('FRESH', 'Fresh'),
        ('NEW', 'New'),
        ('CONNECTED', 'Connected'),
        ('FOLLOWED_UP', 'Followed Up'),
        ('QUALIFIED', 'Qualified'),
        ('MEETING_SCHEDULED', 'Meeting Scheduled'),
        ('UNQUALIFIED', 'Unqualified'),
        ('PROPOSAL', 'Proposal'),
        ('PRE_SALES', 'Pre-sales'),
        ('OPPORTUNITY', 'Opportunity'),
    )
    
    METHOD_CHOICES = (
        ('CALL', 'Call'),
        ('EMAIL', 'Email'),
        ('EVENT', 'Event'),
        ('LINKEDIN', 'LinkedIn'),
        ('WHATSAPP', 'WhatsApp'),
        ('OTHER', 'Other'),
        ('F2F_MEETING', 'F2F Meeting'),
        ('VIRTUAL_MEETING', 'Virtual Meeting'),
    )
    
    # Link to DB Record
    db_record = models.OneToOneField(DBRecord, related_name='outreach', on_delete=models.CASCADE)
    
    # Outreach Details
    source = models.CharField(max_length=100, blank=True, null=True, help_text="Where did you get this record from")
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='FRESH')
    first_outreach_method = models.CharField(max_length=20, choices=METHOD_CHOICES, blank=True, null=True)
    first_outreach_date = models.DateField(blank=True, null=True)
    first_outreach_subject = models.TextField(blank=True, null=True, help_text="What was discussed")
    prospect_comment = models.TextField(blank=True, null=True, help_text="What prospect said")
    bde_remarks = models.TextField(blank=True, null=True, help_text="Internal notes")
    created_by = models.ForeignKey(User, related_name='outreach_created_by', on_delete=models.SET_NULL, null=True, blank=True, help_text="User who created this outreach")
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Outreach Pipeline'
        verbose_name_plural = 'Outreach Pipelines'
    
    def __str__(self):
        return f"Outreach: {self.db_record.company_name} - {self.get_status_display()}"


class FollowUp(models.Model):
    """
    Follow-up Tracking - Tracks multiple follow-up attempts after first outreach.
    Many-to-one relationship with DBRecord.
    """
    MODE_CHOICES = (
        ('CALL', 'Call'),
        ('EMAIL', 'Email'),
        ('LINKEDIN', 'LinkedIn'),
        ('WHATSAPP', 'WhatsApp'),
        ('F2F_MEETING', 'F2F Meeting'),
        ('VIRTUAL_MEETING', 'Virtual Meeting'),
        ('OTHER', 'Other'),
    )
    
    RESPONSE_CHOICES = (
        ('INTERESTED', 'Interested'),
        ('POSITIVE', 'Positive'),
        ('NEUTRAL', 'Neutral'),
        ('NEGATIVE', 'Negative'),
        ('REQUESTED_DEMO', 'Requested Demo'),
        ('REQUESTED_QUOTATION', 'Requested Quotation'),
        ('NO_RESPONSE', 'No Response'),
        ('BUSY_CALL_LATER', 'Busy/Call Later'),
        ('NOT_INTERESTED', 'Not Interested'),
    )
    
    STATUS_CHOICES = (
        ('COMPLETED', 'Completed'),
        ('UPCOMING', 'Upcoming'),
        ('DUE_TODAY', 'Due Today'),
        ('OVERDUE', 'Overdue'),
    )
    
    AGING_BUCKET_CHOICES = (
        ('FRESH', 'Fresh (0-7 days)'),
        ('WARM', 'Warm (8-14 days)'),
        ('COLD', 'Cold (15-30 days)'),
        ('DEAD', 'Dead (30+ days)'),
    )
    
    PRIORITY_CHOICES = (
        ('HIGH', 'High'),
        ('MEDIUM', 'Medium'),
        ('LOW', 'Low'),
    )
    
    # Link to DB Record
    db_record = models.ForeignKey(DBRecord, related_name='followups', on_delete=models.CASCADE)
    
    # Auto-populated reference fields
    lead_id = models.CharField(max_length=50, editable=False)
    company_name = models.CharField(max_length=255, editable=False)
    
    # Follow-up Details
    followup_number = models.IntegerField(default=1)
    date = models.DateField(help_text="When the follow-up was done")
    mode = models.CharField(max_length=20, choices=MODE_CHOICES)
    subject = models.TextField(help_text="What was discussed")
    response = models.CharField(max_length=30, choices=RESPONSE_CHOICES)
    prospect_comments = models.TextField(blank=True, null=True)
    correspondence_summary = models.TextField(blank=True, null=True)
    
    # Ownership & Planning
    bde = models.ForeignKey(User, related_name='followups', on_delete=models.SET_NULL, null=True)
    created_by = models.ForeignKey(User, related_name='followup_created_by', on_delete=models.SET_NULL, null=True, blank=True, help_text="User who created this follow-up")
    bde_remarks = models.TextField(blank=True, null=True)
    next_action = models.TextField(blank=True, null=True)
    next_due_date = models.DateField(blank=True, null=True)
    
    # Auto-calculated fields
    last_action_date = models.DateField(auto_now_add=True)
    days_since_last_action = models.IntegerField(default=0, editable=False)
    followup_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='COMPLETED', editable=False)
    overdue_days = models.IntegerField(default=0, editable=False)
    aging_bucket = models.CharField(max_length=20, choices=AGING_BUCKET_CHOICES, default='FRESH', editable=False)
    followup_priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='LOW', editable=False)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-date', '-followup_number']
        verbose_name = 'Follow-up'
        verbose_name_plural = 'Follow-ups'
    
    def save(self, *args, **kwargs):
        # Auto-populate reference fields
        self.lead_id = self.db_record.lead_number
        self.company_name = self.db_record.company_name
        
        # Auto-increment follow-up number
        if not self.pk:  # New record
            last_followup = FollowUp.objects.filter(db_record=self.db_record).order_by('-followup_number').first()
            if last_followup:
                self.followup_number = last_followup.followup_number + 1
            else:
                self.followup_number = 1
        
        # Calculate auto fields
        self._calculate_auto_fields()
        
        super().save(*args, **kwargs)
    
    def _calculate_auto_fields(self):
        """Calculate all auto-generated fields"""
        today = timezone.now().date()
        
        # Days since last action - use today's date if not set yet (new record)
        if self.last_action_date:
            self.days_since_last_action = (today - self.last_action_date).days
        else:
            self.days_since_last_action = 0
        
        # Aging bucket
        if self.days_since_last_action <= 7:
            self.aging_bucket = 'FRESH'
        elif self.days_since_last_action <= 14:
            self.aging_bucket = 'WARM'
        elif self.days_since_last_action <= 30:
            self.aging_bucket = 'COLD'
        else:
            self.aging_bucket = 'DEAD'
        
        # Follow-up status and overdue days
        if self.next_due_date:
            if self.next_due_date > today:
                self.followup_status = 'UPCOMING'
                self.overdue_days = 0
            elif self.next_due_date == today:
                self.followup_status = 'DUE_TODAY'
                self.overdue_days = 0
            else:
                self.followup_status = 'OVERDUE'
                self.overdue_days = (today - self.next_due_date).days
        else:
            self.followup_status = 'COMPLETED'
            self.overdue_days = 0
        
        # Follow-up priority (auto-calculated based on overdue days, aging bucket, and response)
        if (self.overdue_days > 3 or 
            self.aging_bucket == 'DEAD' or 
            self.response in ['REQUESTED_DEMO', 'REQUESTED_QUOTATION']):
            self.followup_priority = 'HIGH'
        elif (1 <= self.overdue_days <= 3 or 
              self.aging_bucket == 'COLD' or 
              self.response in ['INTERESTED', 'POSITIVE']):
            self.followup_priority = 'MEDIUM'
        else:
            self.followup_priority = 'LOW'
    
    def __str__(self):
        return f"Follow-up #{self.followup_number}: {self.company_name} - {self.get_response_display()}"


class FinalOutcome(models.Model):
    """
    Final Outcome - Tracks the final result of a sales process.
    Created automatically when payment is received or manually by BDE.
    """
    STATUS_CHOICES = (
        ('CLOSED_WON', 'Closed-Won'),
        ('CLOSED_LOST', 'Closed-Lost'),
        ('OPEN', 'Open'),
        ('ON_HOLD', 'On Hold'),
    )
    
    VALUE_SOURCE_CHOICES = (
        ('AUTO', 'Auto (from Payments)'),
        ('MANUAL', 'Manual Entry'),
    )
    
    # Links
    db_record = models.OneToOneField(DBRecord, related_name='final_outcome', on_delete=models.CASCADE)
    company = models.ForeignKey(Company, related_name='final_outcomes', on_delete=models.CASCADE)
    opportunity = models.ForeignKey(Opportunity, related_name='final_outcomes', on_delete=models.SET_NULL, null=True, blank=True)
    order = models.ForeignKey(Order, related_name='final_outcomes', on_delete=models.SET_NULL, null=True, blank=True)
    
    # Auto-populated reference fields
    lead_id = models.CharField(max_length=50, editable=False)
    company_name = models.CharField(max_length=255, editable=False)
    lead_assigned_bde = models.ForeignKey(User, related_name='final_outcomes', on_delete=models.SET_NULL, null=True)
    
    # Outcome Details
    closing_date = models.DateField()
    final_status = models.CharField(max_length=20, choices=STATUS_CHOICES)
    closed_value = models.DecimalField(max_digits=12, decimal_places=2, default=0.00)
    closed_value_source = models.CharField(max_length=10, choices=VALUE_SOURCE_CHOICES, default='MANUAL')
    
    # Auto-calculated
    days_taken_to_close = models.IntegerField(default=0, editable=False, help_text="Days from DB Date to Closing Date")
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-closing_date']
        verbose_name = 'Final Outcome'
        verbose_name_plural = 'Final Outcomes'
    
    def save(self, *args, **kwargs):
        # Auto-populate reference fields
        self.lead_id = self.db_record.lead_number
        self.company_name = self.db_record.company_name
        
        # Calculate days taken to close
        if self.closing_date and self.db_record.db_date:
            self.days_taken_to_close = (self.closing_date - self.db_record.db_date).days
        
        # Auto-calculate closed value from payments if available
        if self.company and not self.closed_value:
            total_payments = Payment.objects.filter(
                company=self.company,
                status='COMPLETED'
            ).aggregate(total=models.Sum('amount'))['total']
            
            if total_payments:
                self.closed_value = total_payments
                self.closed_value_source = 'AUTO'
        
        super().save(*args, **kwargs)
    
    def __str__(self):
        return f"Outcome: {self.company_name} - {self.get_final_status_display()} (${self.closed_value})"


class Solution(models.Model):
    """
    Solutions - Company's service offerings.
    Simple catalog of services provided.
    """
    name = models.CharField(max_length=255, unique=True)
    description = models.TextField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(User, related_name='solutions', on_delete=models.SET_NULL, null=True, blank=True, help_text="User who created this solution")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['name']
        verbose_name = 'Solution'
        verbose_name_plural = 'Solutions'
    
    def __str__(self):
        return self.name
