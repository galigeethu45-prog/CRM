from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import (
    User, Company, Contact, Lead, Opportunity, Product, RFQ, Order, Task,
    DBRecord, OutreachPipeline, FollowUp, FinalOutcome, Solution, AuditLog
)

admin.site.register(User, UserAdmin)


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ('timestamp', 'user', 'action', 'model_name', 'object_repr', 'ip_address')
    list_filter = ('action', 'model_name', 'timestamp')
    search_fields = ('user__username', 'object_repr', 'details')
    readonly_fields = ('user', 'action', 'content_type', 'object_id', 'model_name',
                       'object_repr', 'changes', 'details', 'ip_address', 'user_agent', 'timestamp')
    date_hierarchy = 'timestamp'

    def has_add_permission(self, request):
        return False  # Audit logs should never be manually created

    def has_change_permission(self, request, obj=None):
        return False  # Audit logs are immutable

class ContactInline(admin.TabularInline):
    model = Contact
    extra = 1

@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ('name', 'industry', 'revenue', 'created_at')
    search_fields = ('name', 'industry')
    inlines = [ContactInline]

@admin.register(Contact)
class ContactAdmin(admin.ModelAdmin):
    list_display = ('first_name', 'last_name', 'company', 'email', 'is_decision_maker')
    list_filter = ('is_decision_maker', 'is_primary')
    search_fields = ('first_name', 'last_name', 'email')

@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = ('lead_id', 'company_name', 'contact_name', 'status', 'source')
    list_filter = ('status', 'source')
    search_fields = ('lead_id', 'company_name', 'contact_name', 'email')

@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):
    list_display = ('name', 'company', 'stage', 'value', 'probability')
    list_filter = ('stage',)
    search_fields = ('name', 'company__name')

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'sku', 'category', 'price', 'stock')
    list_filter = ('category', 'is_active')
    search_fields = ('name', 'sku')

@admin.register(RFQ)
class RFQAdmin(admin.ModelAdmin):
    list_display = ('rfq_number', 'company', 'status', 'valid_until')
    list_filter = ('status',)
    search_fields = ('rfq_number', 'company__name')

@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('order_number', 'company', 'status', 'erp_sync_status', 'total_amount')
    list_filter = ('status', 'erp_sync_status')
    search_fields = ('order_number', 'company__name', 'erp_sale_order_id')

@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ('title', 'task_type', 'priority', 'due_date', 'assigned_to', 'is_completed')
    list_filter = ('task_type', 'priority', 'is_completed')
    search_fields = ('title', 'assigned_to__username')


# ============================================
# NEW ADMIN REGISTRATIONS
# ============================================

@admin.register(DBRecord)
class DBRecordAdmin(admin.ModelAdmin):
    list_display = ('lead_number', 'company_name', 'contact_name', 'data_status', 'email_validation', 'bde', 'db_date')
    list_filter = ('data_status', 'email_validation', 'is_converted_to_lead', 'bde')
    search_fields = ('lead_number', 'company_name', 'contact_name', 'email')
    readonly_fields = ('serial_number', 'lead_number', 'email_validation', 'data_status', 'db_date')

@admin.register(OutreachPipeline)
class OutreachPipelineAdmin(admin.ModelAdmin):
    list_display = ('db_record', 'status', 'first_outreach_method', 'first_outreach_date', 'source')
    list_filter = ('status', 'first_outreach_method')
    search_fields = ('db_record__company_name', 'db_record__lead_number')

@admin.register(FollowUp)
class FollowUpAdmin(admin.ModelAdmin):
    list_display = ('company_name', 'followup_number', 'date', 'mode', 'response', 'followup_status', 'followup_priority', 'bde')
    list_filter = ('followup_status', 'followup_priority', 'aging_bucket', 'response', 'mode')
    search_fields = ('company_name', 'lead_id', 'subject')
    readonly_fields = ('lead_id', 'company_name', 'followup_number', 'last_action_date', 
                      'days_since_last_action', 'followup_status', 'overdue_days', 
                      'aging_bucket', 'followup_priority')

@admin.register(FinalOutcome)
class FinalOutcomeAdmin(admin.ModelAdmin):
    list_display = ('company_name', 'final_status', 'closed_value', 'closing_date', 'days_taken_to_close', 'lead_assigned_bde')
    list_filter = ('final_status', 'closed_value_source')
    search_fields = ('company_name', 'lead_id')
    readonly_fields = ('lead_id', 'company_name', 'days_taken_to_close')

@admin.register(Solution)
class SolutionAdmin(admin.ModelAdmin):
    list_display = ('name', 'is_active', 'created_at')
    list_filter = ('is_active',)
    search_fields = ('name', 'description')
