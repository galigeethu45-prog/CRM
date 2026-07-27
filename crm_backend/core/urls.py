from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    UserViewSet, CompanyViewSet, ContactViewSet, LeadViewSet,
    OpportunityViewSet, ProductViewSet, RFQViewSet, OrderViewSet, TaskViewSet, 
    DashboardAnalyticsView, DashboardCustomReportView, WebhookReceiverView, PaymentViewSet, WebhookLogViewSet, 
    LeadImportView, AutomationRuleViewSet, AutomationLogViewSet, AIParsingView, UserProfileView,
    UploadAvatarView, RemoveAvatarView,
    DBRecordViewSet, OutreachPipelineViewSet, FollowUpViewSet, FinalOutcomeViewSet, SolutionViewSet,
    CopilotChatView
)
from .auth_views import (
    RegisterView, LoginView, VerifyEmailView, ResendVerificationView, 
    ChangePasswordView, ProfileView, get_audit_logs
)

router = DefaultRouter()
router.register(r'users', UserViewSet)
router.register(r'companies', CompanyViewSet)
router.register(r'contacts', ContactViewSet)
router.register(r'leads', LeadViewSet)
router.register(r'opportunities', OpportunityViewSet)
router.register(r'products', ProductViewSet)
router.register(r'rfqs', RFQViewSet)
router.register(r'orders', OrderViewSet)
router.register(r'tasks', TaskViewSet)
router.register(r'payments', PaymentViewSet)
router.register(r'webhook-logs', WebhookLogViewSet)
router.register(r'automation-rules', AutomationRuleViewSet)
router.register(r'automation-logs', AutomationLogViewSet)


# New enhanced CRM routes
router.register(r'db-records', DBRecordViewSet)
router.register(r'outreach-pipeline', OutreachPipelineViewSet)
router.register(r'followups', FollowUpViewSet)
router.register(r'final-outcomes', FinalOutcomeViewSet)
router.register(r'solutions', SolutionViewSet)

urlpatterns = [
    # Dashboard & Analytics
    path('dashboard/', DashboardAnalyticsView.as_view(), name='dashboard_analytics'),
    path('dashboard/custom-report/', DashboardCustomReportView.as_view(), name='dashboard_custom_report'),
    
    # Authentication & User Management
    path('login/', LoginView.as_view(), name='login'),
    path('register/', RegisterView.as_view(), name='register'),
    path('verify-email/', VerifyEmailView.as_view(), name='verify_email'),
    path('resend-verification/', ResendVerificationView.as_view(), name='resend_verification'),
    path('profile/', ProfileView.as_view(), name='user_profile'),
    path('profile/upload-avatar/', UploadAvatarView.as_view(), name='upload_avatar'),
    path('profile/remove-avatar/', RemoveAvatarView.as_view(), name='remove_avatar'),
    path('change-password/', ChangePasswordView.as_view(), name='change_password'),
    
    # Audit Logs
    path('audit-logs/', get_audit_logs, name='audit_logs'),
    
    # Other endpoints
    path('webhook/', WebhookReceiverView.as_view(), name='webhook_receiver'),
    path('ai/extract-email/', AIParsingView.as_view(), name='ai_extract_email'),
    path('leads/import/', LeadImportView.as_view(), name='lead_import'),
    path('copilot/chat/', CopilotChatView.as_view(), name='copilot_chat'),
    
    # Router URLs
    path('', include(router.urls)),
]

