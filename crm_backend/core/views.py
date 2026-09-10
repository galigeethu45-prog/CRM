from rest_framework import viewsets, permissions, views, response, status
from rest_framework.decorators import action
from django.contrib.auth import get_user_model
from django.db.models import Sum, Count, Q, Avg
from django.db.models.functions import TruncMonth
from django.utils import timezone
from datetime import timedelta
from .tasks import sync_order_with_erp, process_incoming_website_lead
from .permissions import CanEditOnlyAssigned, CanDeleteOnlyAdminManager, IsAdminOrManager, IsAdminOnly, CanEditOnlyIfCreator
from .audit import AuditLogMixin, log_action
from .serializers import (
    UserSerializer, CompanySerializer, ContactSerializer, LeadSerializer,
    OpportunitySerializer, ProductSerializer, RFQSerializer, OrderSerializer, TaskSerializer,
    PaymentSerializer, WebhookLogSerializer, AutomationRuleSerializer, AutomationLogSerializer,
    DBRecordSerializer, OutreachPipelineSerializer, FollowUpSerializer, 
    FinalOutcomeSerializer, SolutionSerializer, AdminUserSerializer
)

from .models import (
    Company, Contact, Lead, Opportunity, Product, RFQ, Order, Task, Payment, WebhookLog, AutomationRule, AutomationLog,
    DBRecord, OutreachPipeline, FollowUp, FinalOutcome, Solution
)


User = get_user_model()

def decode_uploaded_file(file):
    """
    Helper function to decode uploaded files with multiple encoding fallbacks.
    Tries UTF-8 first, then Latin-1, then CP1252 (Windows encoding).
    Also normalizes line endings to handle CSV files from different systems.
    """
    try:
        content = file.read().decode('utf-8')
    except UnicodeDecodeError:
        file.seek(0)
        try:
            content = file.read().decode('latin-1')
        except UnicodeDecodeError:
            file.seek(0)
            content = file.read().decode('cp1252', errors='replace')
    
    # Normalize line endings (handle Windows \r\n, Unix \n, and Mac \r)
    content = content.replace('\r\n', '\n').replace('\r', '\n')
    return content

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by('-is_active', 'username')
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        # Admins manage users with the richer serializer (role, password, is_active)
        if self.action in ['create', 'update', 'partial_update']:
            return AdminUserSerializer
        return UserSerializer

    def get_permissions(self):
        # Only Admin can create, update, or delete users
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAdminOnly()]
        return [permissions.IsAuthenticated()]

    def perform_create(self, serializer):
        instance = serializer.save()
        log_action(
            user=self.request.user,
            action='CREATE',
            obj=instance,
            details=f"Created user '{instance.username}' with role {instance.role}",
            request=self.request,
        )

    def perform_update(self, serializer):
        old_role = serializer.instance.role
        old_active = serializer.instance.is_active
        instance = serializer.save()
        changes = {}
        if old_role != instance.role:
            changes['role'] = {'old': old_role, 'new': instance.role}
        if old_active != instance.is_active:
            changes['is_active'] = {'old': old_active, 'new': instance.is_active}
        log_action(
            user=self.request.user,
            action='UPDATE',
            obj=instance,
            changes=changes or None,
            details=f"Updated user '{instance.username}'",
            request=self.request,
        )

    def perform_destroy(self, instance):
        username = instance.username
        log_action(
            user=self.request.user,
            action='DELETE',
            obj=instance,
            details=f"Deleted user '{username}'",
            request=self.request,
        )
        instance.delete()

class CompanyViewSet(AuditLogMixin, viewsets.ModelViewSet):
    queryset = Company.objects.all()
    serializer_class = CompanySerializer
    permission_classes = [permissions.IsAuthenticated, CanDeleteOnlyAdminManager]

class ContactViewSet(AuditLogMixin, viewsets.ModelViewSet):
    queryset = Contact.objects.all()
    serializer_class = ContactSerializer
    permission_classes = [permissions.IsAuthenticated, CanDeleteOnlyAdminManager]

class LeadViewSet(AuditLogMixin, viewsets.ModelViewSet):
    queryset = Lead.objects.all()
    serializer_class = LeadSerializer
    permission_classes = [permissions.IsAuthenticated, CanEditOnlyIfCreator]

    def perform_create(self, serializer):
        serializer.save(
            created_by=self.request.user,
            assigned_to=self.request.user if not serializer.validated_data.get('assigned_to') else serializer.validated_data['assigned_to']
        )

    @action(detail=True, methods=['post'])
    def convert(self, request, pk=None):
        lead = self.get_object()
        if lead.status == 'CONVERTED':
            return response.Response({'detail': 'Lead already converted.'}, status=status.HTTP_400_BAD_REQUEST)

        # Create Company
        company = Company.objects.create(
            name=lead.company_name,
            industry='Unknown',
        )

        # Create Contact
        name_parts = lead.contact_name.split(' ', 1)
        first_name = name_parts[0]
        last_name = name_parts[1] if len(name_parts) > 1 else ''

        contact = Contact.objects.create(
            company=company,
            first_name=first_name,
            last_name=last_name,
            email=lead.email,
            is_primary=True
        )

        # Create Opportunity
        opportunity = Opportunity.objects.create(
            name=f"New Opp: {company.name}",
            company=company,
            lead=lead,
            assigned_to=lead.assigned_to,
            created_by=request.user
        )

        # Update Lead
        lead.status = 'CONVERTED'
        lead.contact = contact
        lead.save()

        log_action(
            user=request.user,
            action='CONVERT',
            obj=lead,
            details=f"Converted lead {lead.lead_id} to opportunity (company={company.name})",
            request=request,
        )

        return response.Response({
            'detail': 'Lead converted successfully',
            'company_id': company.id,
            'contact_id': contact.id,
            'opportunity_id': opportunity.id
        }, status=status.HTTP_201_CREATED)

class OpportunityViewSet(AuditLogMixin, viewsets.ModelViewSet):
    queryset = Opportunity.objects.all()
    serializer_class = OpportunitySerializer
    permission_classes = [permissions.IsAuthenticated, CanEditOnlyAssigned]

    def perform_create(self, serializer):
        """Auto-create task when opportunity is created"""
        instance = serializer.save()
        from datetime import datetime, timedelta
        due = datetime.now() + timedelta(days=3)
        Task.objects.create(
            title=f"Work on Opportunity: {instance.name}",
            task_type='OTHER',
            priority='HIGH',
            due_date=due,
            assigned_to=instance.assigned_to or self.request.user,
            company=instance.company,
            opportunity=instance,
            description=f"New opportunity created: {instance.name}. Stage: {instance.get_stage_display()}. Value: {instance.value}"
        )
        # Audit log
        log_action(
            user=self.request.user,
            action='CREATE',
            obj=instance,
            details=f"Created Opportunity: {instance.name}",
            request=self.request,
        )

    @action(detail=True, methods=['post'])
    def convert_to_rfq(self, request, pk=None):
        opportunity = self.get_object()
        
        # Create RFQ
        import uuid
        rfq_number = f"RFQ-{uuid.uuid4().hex[:8].upper()}"
        
        rfq = RFQ.objects.create(
            rfq_number=rfq_number,
            company=opportunity.company,
            opportunity=opportunity,
            status='DRAFT'
        )
        
        return response.Response({
            'detail': 'RFQ created successfully',
            'rfq_id': rfq.id,
            'rfq_number': rfq.rfq_number
        }, status=status.HTTP_201_CREATED)

class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAuthenticated]

class RFQViewSet(viewsets.ModelViewSet):
    queryset = RFQ.objects.all()
    serializer_class = RFQSerializer
    permission_classes = [permissions.IsAuthenticated]

    @action(detail=True, methods=['post'])
    def convert_to_order(self, request, pk=None):
        rfq = self.get_object()
        
        # Check if already ordered
        if hasattr(rfq, 'order'):
             return response.Response({'detail': 'Order already exists for this RFQ.'}, status=status.HTTP_400_BAD_REQUEST)

        # Create Order
        import uuid
        order_number = f"ORD-{uuid.uuid4().hex[:8].upper()}"
        
        # Calculate total from RFQ items if any, otherwise 0
        total = 0
        for item in rfq.items.all():
            total += (item.unit_price * item.quantity)
        
        order = Order.objects.create(
            order_number=order_number,
            company=rfq.company,
            rfq=rfq,
            status='CONFIRMED',
            total_amount=total
        )
        
        rfq.status = 'ORDERED'
        rfq.save()
        
        return response.Response({
            'detail': 'Order created successfully from RFQ',
            'order_id': order.id,
            'order_number': order.order_number,
            'total_amount': str(order.total_amount)
        }, status=status.HTTP_201_CREATED)

class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.all()
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def perform_update(self, serializer):
        instance = self.get_object()
        new_status = serializer.validated_data.get('status')
        
        # Stock decrease logic
        if instance.status == 'DRAFT' and new_status == 'PROCESSING':
            for item in instance.items.all():
                product = item.product
                product.stock -= item.quantity
                product.save()
        
        serializer.save()

    @action(detail=True, methods=['post'])
    def sync_erp(self, request, pk=None):
        order = self.get_object()
        sync_order_with_erp.delay(order.id)
        order.save()
        return response.Response({'detail': 'ERP Sync Initiated.'}, status=status.HTTP_202_ACCEPTED)

class TaskViewSet(AuditLogMixin, viewsets.ModelViewSet):
    queryset = Task.objects.all()
    serializer_class = TaskSerializer
    permission_classes = [permissions.IsAuthenticated, CanEditOnlyAssigned]
    
    def perform_create(self, serializer):
        """Auto-assign task to logged-in user"""
        instance = serializer.save(assigned_to=self.request.user)
        log_action(
            user=self.request.user,
            action='CREATE',
            obj=instance,
            details=f"Created Task: {instance.title}",
            request=self.request,
        )

class PaymentViewSet(viewsets.ModelViewSet):
    queryset = Payment.objects.all()
    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        instance = serializer.save()
        self._check_and_create_final_outcome(instance)

    def perform_update(self, serializer):
        instance = serializer.save()
        self._check_and_create_final_outcome(instance)

    def _check_and_create_final_outcome(self, payment):
        """Auto-create Final Outcome when payment is COMPLETED"""
        if payment.status == 'COMPLETED' and payment.company:
            # Check if a Final Outcome already exists for this company's DB record
            from django.utils import timezone
            db_record = DBRecord.objects.filter(
                company_name__iexact=payment.company.name
            ).first()
            
            if db_record and not hasattr(db_record, 'final_outcome'):
                # Find related opportunity and order
                opportunity = None
                order = payment.order
                if order and order.opportunity:
                    opportunity = order.opportunity

                FinalOutcome.objects.create(
                    db_record=db_record,
                    company=payment.company,
                    opportunity=opportunity,
                    order=order,
                    closing_date=timezone.now().date(),
                    final_status='CLOSED_WON',
                    closed_value=payment.amount,
                    closed_value_source='AUTO',
                    lead_assigned_bde=db_record.bde
                )

class AIParsingView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        email_text = request.data.get('text', '')
        
        # Simple simulation logic
        # In a real app, this would call OpenAI/Gemini
        import time
        time.sleep(1) # Simulate processing
        
        # Mock structured data based on Michael Scott example or generic
        data = {
            'intent': 'Request for Quotation (RFQ)',
            'sentiment': 'Positive / Professional',
            'organization': 'Dunder Mifflin' if 'Dunder' in email_text else 'Generic Corp',
            'contactName': 'Michael Scott' if 'Michael' in email_text else 'John Doe',
            'title': 'Regional Manager',
            'location': 'Scranton, PA',
            'productsDemanded': [
                {'name': 'Enterprise Server Rack', 'qty': 3},
                {'name': 'Load Balancer', 'qty': 2}
            ]
        }
        
        return response.Response(data)



class AutomationRuleViewSet(AuditLogMixin, viewsets.ModelViewSet):
    queryset = AutomationRule.objects.all()
    serializer_class = AutomationRuleSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminOrManager]

    @action(detail=False, methods=['post'])
    def simulate(self, request):
        """
        Manually trigger/simulate an automation rule.
        Creates a mock context object based on the trigger type,
        runs the rule, creates a log, and returns the result.
        """
        import random
        # Get active rules
        active_rules = self.get_queryset().filter(is_active=True)
        if not active_rules.exists():
            return response.Response(
                {"detail": "Please create and activate at least one automation rule before running simulation."},
                status=status.HTTP_400_BAD_REQUEST
            )
            
        rule = random.choice(active_rules)
        trigger = rule.trigger
        
        # Try to find a real record to simulate, or fall back to mock
        context_obj = None
        
        if trigger == 'NEW_LEAD':
            context_obj = Lead.objects.order_by('?').first()
            if not context_obj:
                # Create a temporary simulation lead
                context_obj = Lead.objects.create(
                    first_name="Simulated",
                    last_name="Lead",
                    email="simulated.lead@example.com",
                    source="WEBSITE",
                    status="NEW",
                    value=8500
                )
        elif trigger == 'ORDER_DELIVERED':
            context_obj = Order.objects.order_by('?').first()
            if not context_obj:
                # Find or create company
                company = Company.objects.first() or Company.objects.create(name="Simulated Corp")
                context_obj = Order.objects.create(
                    company=company,
                    order_number=f"ORD-SIM-{random.randint(1000, 9999)}",
                    status="DELIVERED",
                    total_amount=12000
                )
        elif trigger == 'PAYMENT_RECEIVED':
            context_obj = Payment.objects.order_by('?').first()
            if not context_obj:
                company = Company.objects.first() or Company.objects.create(name="Simulated Corp")
                order = Order.objects.first() or Order.objects.create(company=company, order_number="ORD-SIM", total_amount=12000)
                context_obj = Payment.objects.create(
                    company=company,
                    order=order,
                    amount=12000,
                    status="SUCCESS",
                    payment_method="BANK_TRANSFER"
                )
        else: # STALE_OPPORTUNITY
            context_obj = Opportunity.objects.order_by('?').first()
            if not context_obj:
                company = Company.objects.first() or Company.objects.create(name="Simulated Corp")
                context_obj = Opportunity.objects.create(
                    company=company,
                    name="Simulated Enterprise Deal",
                    stage="NEGOTIATION",
                    value=25000,
                    probability=60
                )
        
        # Run the rule on this context object
        from .automations import evaluate_condition
        if not evaluate_condition(rule.condition, context_obj):
            log = AutomationLog.objects.create(
                rule=rule,
                event=f"Simulation: Rule '{rule.name}' skipped",
                status='warning',
                details=f"Condition '{rule.condition}' not met for simulated {str(context_obj)}"
            )
        else:
            # Execute logic
            details = ""
            status_val = 'success'
            assigned_user = getattr(context_obj, 'assigned_to', None) or request.user
            
            if rule.action_type == 'SEND_EMAIL':
                email = getattr(context_obj, 'email', 'prospect@example.com')
                details = f"Simulation: Automated email sent successfully to customer ({email})"
            elif rule.action_type == 'CREATE_TASK':
                due_date = timezone.now() + timedelta(days=2)
                task_title = f"Follow-up: {rule.name}"
                Task.objects.create(
                    title=task_title,
                    description=f"Simulation trigger by rule {rule.name} for {str(context_obj)}.",
                    due_date=due_date,
                    assigned_to=assigned_user,
                    is_completed=False,
                    priority='HIGH'
                )
                details = f"Simulation: Task '{task_title}' created and assigned to {assigned_user.username}"
            elif rule.action_type == 'UPDATE_SCORE':
                details = f"Simulation: CRM lead score increased (Updated database records)"
            elif rule.action_type == 'NOTIFY_TEAM':
                details = f"Simulation: Broadcast notification sent to CRM Slack channel"
            else:
                details = f"Simulation: Executed generic action {rule.action_type}"
                
            log = AutomationLog.objects.create(
                rule=rule,
                event=f"Simulation: Rule '{rule.name}' executed",
                status=status_val,
                details=details
            )
            
        serializer = AutomationLogSerializer(log)
        return response.Response(serializer.data, status=status.HTTP_200_OK)

class AutomationLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AutomationLog.objects.all()
    serializer_class = AutomationLogSerializer
    permission_classes = [permissions.IsAuthenticated]


class UserProfileView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        serializer = UserSerializer(request.user)
        return response.Response(serializer.data)
    
    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return response.Response(serializer.data)
        return response.Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UploadAvatarView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        avatar_file = request.FILES.get('avatar')
        
        if not avatar_file:
            return response.Response(
                {'detail': 'No image file provided.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Validate file size (5MB max)
        if avatar_file.size > 5 * 1024 * 1024:
            return response.Response(
                {'detail': 'Image size must be less than 5MB.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Validate file type
        allowed_types = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
        if avatar_file.content_type not in allowed_types:
            return response.Response(
                {'detail': 'Invalid file type. Please upload JPG, PNG, GIF, or WebP.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # For now, we'll store the file in media folder
        # In production, you'd want to use cloud storage (S3, Cloudinary, etc.)
        from django.core.files.storage import default_storage
        from django.conf import settings
        import os
        
        # Create unique filename
        import uuid
        ext = avatar_file.name.split('.')[-1]
        filename = f"avatars/{request.user.id}_{uuid.uuid4().hex[:8]}.{ext}"
        
        # Delete old avatar if exists
        if request.user.avatar_url:
            # Extract just the path part if it's a full URL
            old_path = request.user.avatar_url
            if settings.MEDIA_URL in old_path:
                old_path = old_path.replace(settings.MEDIA_URL, '')
            elif 'http' in old_path:
                # Extract path after /media/
                old_path = old_path.split('/media/')[-1] if '/media/' in old_path else ''
            
            if old_path and default_storage.exists(old_path):
                default_storage.delete(old_path)
        
        # Save new avatar
        filepath = default_storage.save(filename, avatar_file)
        
        # Build full URL - get the request's host
        request_host = request.build_absolute_uri('/')[:-1]  # Remove trailing slash
        avatar_url = f"{request_host}{settings.MEDIA_URL}{filepath}"
        
        # Update user
        request.user.avatar_url = avatar_url
        request.user.save()
        
        return response.Response({'avatar_url': avatar_url})


class RemoveAvatarView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def delete(self, request):
        user = request.user
        
        if not user.avatar_url:
            return response.Response(
                {'detail': 'No avatar to remove.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Delete file from storage
        from django.core.files.storage import default_storage
        from django.conf import settings
        
        # Extract just the path part if it's a full URL
        old_path = user.avatar_url
        if settings.MEDIA_URL in old_path:
            old_path = old_path.replace(settings.MEDIA_URL, '')
        elif 'http' in old_path:
            # Extract path after /media/
            old_path = old_path.split('/media/')[-1] if '/media/' in old_path else ''
        
        if old_path and default_storage.exists(old_path):
            default_storage.delete(old_path)
        
        # Clear avatar URL
        user.avatar_url = None
        user.save()
        
        return response.Response({'detail': 'Avatar removed successfully.'})


class ChangePasswordView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        user = request.user
        current_password = request.data.get('current_password')
        new_password = request.data.get('new_password')
        
        if not current_password or not new_password:
            return response.Response(
                {'detail': 'Both current and new passwords are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Verify current password
        if not user.check_password(current_password):
            return response.Response(
                {'detail': 'Current password is incorrect.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Validate new password length
        if len(new_password) < 8:
            return response.Response(
                {'detail': 'New password must be at least 8 characters long.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Set new password
        user.set_password(new_password)
        user.save()
        
        return response.Response({'detail': 'Password changed successfully.'})


class DashboardAnalyticsView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        bde_id = request.query_params.get('bde_id')
        start_date_str = request.query_params.get('start_date')
        end_date_str = request.query_params.get('end_date')
        
        from datetime import datetime, date
        start_date = None
        end_date = None
        if start_date_str:
            try:
                start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
            except ValueError:
                pass
        if end_date_str:
            try:
                end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
            except ValueError:
                pass

        def filter_dbrecords(qs):
            if bde_id:
                # Include records assigned to BDE OR created by BDE
                qs = qs.filter(Q(bde_id=bde_id) | Q(created_by_id=bde_id)).distinct()
            if start_date and end_date:
                qs = qs.filter(db_date__range=(start_date, end_date))
            return qs

        def filter_outreach(qs):
            if bde_id:
                # Include outreach for records assigned to BDE OR created by BDE
                qs = qs.filter(Q(db_record__bde_id=bde_id) | Q(db_record__created_by_id=bde_id)).distinct()
            if start_date and end_date:
                qs = qs.filter(first_outreach_date__range=(start_date, end_date))
            return qs

        def filter_followups(qs):
            if bde_id:
                # Include followups for records assigned to BDE OR created by BDE
                qs = qs.filter(Q(db_record__bde_id=bde_id) | Q(db_record__created_by_id=bde_id)).distinct()
            if start_date and end_date:
                qs = qs.filter(followup_date__range=(start_date, end_date))
            return qs

        def filter_leads(qs):
            if bde_id:
                qs = qs.filter(assigned_to_id=bde_id)
            if start_date and end_date:
                qs = qs.filter(created_at__date__range=(start_date, end_date))
            return qs

        def filter_opportunities(qs):
            if bde_id:
                qs = qs.filter(assigned_to_id=bde_id)
            if start_date and end_date:
                qs = qs.filter(created_at__date__range=(start_date, end_date))
            return qs

        def filter_rfqs(qs):
            if bde_id:
                qs = qs.filter(opportunity__assigned_to_id=bde_id).distinct()
            if start_date and end_date:
                qs = qs.filter(created_at__date__range=(start_date, end_date))
            return qs

        def filter_orders(qs):
            if bde_id:
                qs = qs.filter(rfq__opportunity__assigned_to_id=bde_id).distinct()
            if start_date and end_date:
                qs = qs.filter(created_at__date__range=(start_date, end_date))
            return qs

        def filter_final_outcomes(qs):
            if bde_id:
                qs = qs.filter(Q(lead_assigned_bde_id=bde_id) | Q(db_record__bde_id=bde_id)).distinct()
            if start_date and end_date:
                qs = qs.filter(closing_date__range=(start_date, end_date))
            return qs

        def filter_tasks(qs):
            if bde_id:
                qs = qs.filter(assigned_to_id=bde_id)
            if start_date and end_date:
                qs = qs.filter(created_at__date__range=(start_date, end_date))
            return qs

        total_dbrecords = filter_dbrecords(DBRecord.objects.all()).count()
        total_outreach = filter_outreach(OutreachPipeline.objects.all()).count()
        total_followups = filter_followups(FollowUp.objects.all()).count()
        total_leads = filter_leads(Lead.objects.all()).count()
        total_contacts = Contact.objects.count()
        total_solutions = Solution.objects.count()
        
        active_deals = filter_opportunities(Opportunity.objects.exclude(stage__in=['CLOSED_WON', 'CLOSED_LOST'])).count()
        pending_tasks = filter_tasks(Task.objects.filter(is_completed=False)).count()
        active_orders = filter_orders(Order.objects.exclude(status__in=['DELIVERED', 'CANCELLED'])).count()
        total_rfqs = filter_rfqs(RFQ.objects.all()).count()

        closed_won = filter_final_outcomes(FinalOutcome.objects.filter(final_status='CLOSED_WON')).count()
        closed_lost = filter_final_outcomes(FinalOutcome.objects.filter(final_status='CLOSED_LOST')).count()
        
        total_revenue = filter_final_outcomes(FinalOutcome.objects.filter(final_status='CLOSED_WON')).aggregate(Sum('closed_value'))['closed_value__sum'] or 0
        if total_revenue == 0:
            total_revenue = filter_orders(Order.objects.filter(status='DELIVERED')).aggregate(Sum('total_amount'))['total_amount__sum'] or 0
        
        avg_close_days = filter_final_outcomes(FinalOutcome.objects.all()).aggregate(Avg('days_taken_to_close'))['days_taken_to_close__avg'] or 0

        total_outcomes = closed_won + closed_lost
        win_rate = (closed_won / total_outcomes * 100) if total_outcomes > 0 else 0.0

        six_months_ago = timezone.now() - timedelta(days=180)
        monthly_rev_qs = filter_final_outcomes(FinalOutcome.objects.filter(
            final_status='CLOSED_WON', 
            closing_date__gte=six_months_ago
        )).annotate(
            month=TruncMonth('closing_date')
        ).values('month').annotate(
            total=Sum('closed_value')
        ).order_by('month')

        if not monthly_rev_qs.exists():
            monthly_rev_qs = filter_orders(Order.objects.filter(
                status='DELIVERED', 
                created_at__gte=six_months_ago
            )).annotate(
                month=TruncMonth('created_at')
            ).values('month').annotate(
                total=Sum('total_amount')
            ).order_by('month')

        revenue_by_month = []
        for i in range(5, -1, -1):
            month_date = timezone.now() - timedelta(days=i*30)
            month_str = month_date.strftime('%b')
            match = next((m for m in monthly_rev_qs if m['month'] and m['month'].month == month_date.month), None)
            val = float(match['total']) if match and match['total'] else 0.0
            revenue_by_month.append({'month': month_str, 'revenue': val})

        bde_chart = []
        
        # If specific BDE is selected, only show their chart; otherwise show all BDEs
        if bde_id:
            # Single BDE selected - show detailed breakdown
            try:
                bde = User.objects.get(id=bde_id)
                # Include records assigned to BDE OR created by BDE
                bde_dbs = DBRecord.objects.filter(Q(bde=bde) | Q(created_by=bde)).distinct()
                if start_date and end_date:
                    bde_dbs = bde_dbs.filter(db_date__range=(start_date, end_date))
                
                bde_sales = FinalOutcome.objects.filter(Q(db_record__bde=bde) | Q(db_record__created_by=bde), final_status='CLOSED_WON').distinct()
                if start_date and end_date:
                    bde_sales = bde_sales.filter(closing_date__range=(start_date, end_date))
                sales_sum = bde_sales.aggregate(total=Sum('closed_value'))['total'] or 0
                
                if bde_dbs.count() > 0 or sales_sum > 0:
                    bde_chart.append({
                        'name': f"{bde.first_name} {bde.last_name}".strip() or bde.username,
                        'sales': float(sales_sum),
                        'dbs_created': bde_dbs.count()
                    })
            except User.DoesNotExist:
                pass
        else:
            # All BDEs - show top performers
            bdes = User.objects.all()
            for bde in bdes:
                # Include records assigned to BDE OR created by BDE
                bde_dbs = DBRecord.objects.filter(Q(bde=bde) | Q(created_by=bde)).distinct()
                if start_date and end_date:
                    bde_dbs = bde_dbs.filter(db_date__range=(start_date, end_date))
                
                bde_sales = FinalOutcome.objects.filter(Q(db_record__bde=bde) | Q(db_record__created_by=bde), final_status='CLOSED_WON').distinct()
                if start_date and end_date:
                    bde_sales = bde_sales.filter(closing_date__range=(start_date, end_date))
                sales_sum = bde_sales.aggregate(total=Sum('closed_value'))['total'] or 0
                
                if bde_dbs.count() > 0 or sales_sum > 0:
                    bde_chart.append({
                        'name': f"{bde.first_name} {bde.last_name}".strip() or bde.username,
                        'sales': float(sales_sum),
                        'dbs_created': bde_dbs.count()
                    })
        
        bde_chart = sorted(bde_chart, key=lambda x: x['sales'], reverse=True)[:5]

        funnel = {
            'dbrecords': total_dbrecords,
            'outreach': total_outreach,
            'followups': total_followups,
            'leads': total_leads,
            'opportunities': filter_opportunities(Opportunity.objects.all()).count(),
            'rfqs': total_rfqs,
            'orders': filter_orders(Order.objects.all()).count(),
            'won_deals': closed_won
        }

        dbrecords_status_mix = [
            {'name': 'Full Record', 'value': filter_dbrecords(DBRecord.objects.filter(data_status='FULL')).count()},
            {'name': 'Limited Record', 'value': filter_dbrecords(DBRecord.objects.filter(data_status='LIMITED')).count()},
            {'name': 'Incomplete Record', 'value': filter_dbrecords(DBRecord.objects.filter(data_status='INCOMPLETE')).count()},
            {'name': 'No Record', 'value': filter_dbrecords(DBRecord.objects.filter(data_status='NO_RECORD')).count()},
        ]

        dbrecords_email_validation = [
            {'name': 'Match', 'value': filter_dbrecords(DBRecord.objects.filter(email_validation='MATCH')).count()},
            {'name': 'Mismatch', 'value': filter_dbrecords(DBRecord.objects.filter(email_validation='MISMATCH')).count()},
            {'name': 'Personal Email', 'value': filter_dbrecords(DBRecord.objects.filter(email_validation='PERSONAL_EMAIL')).count()},
            {'name': 'Missing Info', 'value': filter_dbrecords(DBRecord.objects.filter(email_validation='MISSING_INFO')).count()},
        ]

        outreach_methods = [
            {'name': 'Calls', 'value': filter_outreach(OutreachPipeline.objects.filter(first_outreach_method='CALL')).count()},
            {'name': 'Emails', 'value': filter_outreach(OutreachPipeline.objects.filter(first_outreach_method='EMAIL')).count()},
            {'name': 'WhatsApp', 'value': filter_outreach(OutreachPipeline.objects.filter(first_outreach_method='WHATSAPP')).count()},
            {'name': 'LinkedIn', 'value': filter_outreach(OutreachPipeline.objects.filter(first_outreach_method='LINKEDIN')).count()},
            {'name': 'Meetings', 'value': filter_outreach(OutreachPipeline.objects.filter(first_outreach_method__in=['F2F_MEETING', 'VIRTUAL_MEETING'])).count()},
        ]

        outreach_status = [
            {'name': 'Fresh', 'value': filter_outreach(OutreachPipeline.objects.filter(status='FRESH')).count()},
            {'name': 'Connected', 'value': filter_outreach(OutreachPipeline.objects.filter(status='CONNECTED')).count()},
            {'name': 'Followed Up', 'value': filter_outreach(OutreachPipeline.objects.filter(status='FOLLOWED_UP')).count()},
            {'name': 'Qualified', 'value': filter_outreach(OutreachPipeline.objects.filter(status='QUALIFIED')).count()},
            {'name': 'Unqualified', 'value': filter_outreach(OutreachPipeline.objects.filter(status='UNQUALIFIED')).count()},
        ]

        followups_aging = [
            {'name': 'Fresh (0-7d)', 'value': filter_followups(FollowUp.objects.filter(aging_bucket='FRESH')).count()},
            {'name': 'Warm (8-14d)', 'value': filter_followups(FollowUp.objects.filter(aging_bucket='WARM')).count()},
            {'name': 'Cold (15-30d)', 'value': filter_followups(FollowUp.objects.filter(aging_bucket='COLD')).count()},
            {'name': 'Dead (30d+)', 'value': filter_followups(FollowUp.objects.filter(aging_bucket='DEAD')).count()},
        ]

        followups_priority = [
            {'name': 'High', 'value': filter_followups(FollowUp.objects.filter(followup_priority='HIGH')).count()},
            {'name': 'Medium', 'value': filter_followups(FollowUp.objects.filter(followup_priority='MEDIUM')).count()},
            {'name': 'Low', 'value': filter_followups(FollowUp.objects.filter(followup_priority='LOW')).count()},
        ]

        task_priority = [
            {'name': 'High', 'value': filter_tasks(Task.objects.filter(priority='HIGH')).count()},
            {'name': 'Medium', 'value': filter_tasks(Task.objects.filter(priority='MEDIUM')).count()},
            {'name': 'Low', 'value': filter_tasks(Task.objects.filter(priority='LOW')).count()},
        ]

        rfq_status_mix = [
            {'name': 'Draft', 'value': filter_rfqs(RFQ.objects.filter(status='DRAFT')).count()},
            {'name': 'Submitted', 'value': filter_rfqs(RFQ.objects.filter(status='SUBMITTED')).count()},
            {'name': 'Approved', 'value': filter_rfqs(RFQ.objects.filter(status='APPROVED')).count()},
            {'name': 'Ordered', 'value': filter_rfqs(RFQ.objects.filter(status='ORDERED')).count()},
        ]

        order_status_mix = [
            {'name': 'Draft', 'value': filter_orders(Order.objects.filter(status='DRAFT')).count()},
            {'name': 'Processing', 'value': filter_orders(Order.objects.filter(status='PROCESSING')).count()},
            {'name': 'Shipped', 'value': filter_orders(Order.objects.filter(status='SHIPPED')).count()},
            {'name': 'Delivered', 'value': filter_orders(Order.objects.filter(status='DELIVERED')).count()},
            {'name': 'Cancelled', 'value': filter_orders(Order.objects.filter(status='CANCELLED')).count()},
        ]

        stages_qs = filter_opportunities(Opportunity.objects.all()).values('stage').annotate(count=Count('id'))
        opportunity_stages = [{'name': s['stage'].replace('_', ' '), 'value': s['count']} for s in stages_qs]

        sources_qs = filter_leads(Lead.objects.all()).values('source').annotate(count=Count('id'))
        lead_sources = [{'name': s['source'] or 'General', 'value': s['count']} for s in sources_qs]

        solutions_status = [
            {'name': 'Active offering', 'value': Solution.objects.filter(is_active=True).count()},
            {'name': 'Archived/Inactive', 'value': Solution.objects.filter(is_active=False).count()}
        ]

        return response.Response({
            'total_dbrecords': total_dbrecords,
            'total_outreach': total_outreach,
            'total_followups': total_followups,
            'total_leads': total_leads,
            'active_deals': active_deals,
            'total_revenue': float(total_revenue),
            'pending_tasks': pending_tasks,
            'closed_won': closed_won,
            'closed_lost': closed_lost,
            'total_contacts': total_contacts,
            'active_orders': active_orders,
            'total_rfqs': total_rfqs,
            'total_solutions': total_solutions,
            'win_rate': round(win_rate, 1),
            'avg_close_days': round(avg_close_days, 1),
            'charts': {
                'revenue_by_month': revenue_by_month,
                'bde_performance': bde_chart,
                'funnel': funnel,
                'opportunity_stages': opportunity_stages,
                'lead_sources': lead_sources,
                'task_priority': task_priority,
                'dbrecords_status_mix': dbrecords_status_mix,
                'dbrecords_email_validation': dbrecords_email_validation,
                'outreach_methods': outreach_methods,
                'outreach_status': outreach_status,
                'followups_aging': followups_aging,
                'followups_priority': followups_priority,
                'rfq_status_mix': rfq_status_mix,
                'order_status_mix': order_status_mix,
                'solutions_status': solutions_status
            }
        })


class DashboardCustomReportView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        model_type = request.data.get('model_type', 'dbrecords')
        group_by = request.data.get('group_by', 'status')
        bde_id = request.data.get('bde_id')
        start_date_str = request.data.get('start_date')
        end_date_str = request.data.get('end_date')
        
        from datetime import datetime
        start_date = None
        end_date = None
        if start_date_str:
            try:
                start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
            except ValueError:
                pass
        if end_date_str:
            try:
                end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
            except ValueError:
                pass

        if model_type == 'dbrecords':
            qs = DBRecord.objects.all()
            if bde_id: qs = qs.filter(bde_id=bde_id)
            if start_date and end_date: qs = qs.filter(db_date__range=(start_date, end_date))
            
            rows = []
            if group_by == 'status':
                for code, label in DBRecord.DATA_STATUS_CHOICES:
                    count = qs.filter(data_status=code).count()
                    rows.append({'group': label, 'count': count, 'value': '-'})
            elif group_by == 'validation':
                for code, label in DBRecord.EMAIL_VALIDATION_CHOICES:
                    count = qs.filter(email_validation=code).count()
                    rows.append({'group': label, 'count': count, 'value': '-'})
            elif group_by == 'bde':
                bdes = User.objects.all()
                for bde in bdes:
                    count = qs.filter(bde=bde).count()
                    if count > 0:
                        rows.append({'group': f"{bde.first_name} {bde.last_name}".strip() or bde.username, 'count': count, 'value': '-'})
            else:
                rows.append({'group': 'Total DB Records', 'count': qs.count(), 'value': '-'})
                
        elif model_type == 'outreach':
            qs = OutreachPipeline.objects.all()
            if bde_id: qs = qs.filter(db_record__bde_id=bde_id)
            if start_date and end_date: qs = qs.filter(first_outreach_date__range=(start_date, end_date))
            
            rows = []
            if group_by == 'status':
                for code, label in OutreachPipeline.STATUS_CHOICES:
                    count = qs.filter(status=code).count()
                    rows.append({'group': label, 'count': count, 'value': '-'})
            elif group_by == 'method':
                for code, label in OutreachPipeline.METHOD_CHOICES:
                    count = qs.filter(first_outreach_method=code).count()
                    rows.append({'group': label, 'count': count, 'value': '-'})
            elif group_by == 'bde':
                bdes = User.objects.all()
                for bde in bdes:
                    count = qs.filter(db_record__bde=bde).count()
                    if count > 0:
                        rows.append({'group': f"{bde.first_name} {bde.last_name}".strip() or bde.username, 'count': count, 'value': '-'})
            else:
                rows.append({'group': 'Total Outreach attempts', 'count': qs.count(), 'value': '-'})
                
        elif model_type == 'followups':
            qs = FollowUp.objects.all()
            if bde_id: qs = qs.filter(db_record__bde_id=bde_id)
            if start_date and end_date: qs = qs.filter(followup_date__range=(start_date, end_date))
            
            rows = []
            if group_by == 'status':
                for code, label in FollowUp.STATUS_CHOICES:
                    count = qs.filter(followup_status=code).count()
                    rows.append({'group': label, 'count': count, 'value': '-'})
            elif group_by == 'priority':
                for code, label in FollowUp.PRIORITY_CHOICES:
                    count = qs.filter(followup_priority=code).count()
                    rows.append({'group': label, 'count': count, 'value': '-'})
            elif group_by == 'bde':
                bdes = User.objects.all()
                for bde in bdes:
                    count = qs.filter(db_record__bde=bde).count()
                    if count > 0:
                        rows.append({'group': f"{bde.first_name} {bde.last_name}".strip() or bde.username, 'count': count, 'value': '-'})
            else:
                rows.append({'group': 'Total Follow-ups', 'count': qs.count(), 'value': '-'})

        elif model_type == 'outcomes':
            qs = FinalOutcome.objects.all()
            if bde_id: qs = qs.filter(db_record__bde_id=bde_id)
            if start_date and end_date: qs = qs.filter(closing_date__range=(start_date, end_date))
            
            rows = []
            if group_by == 'status':
                for code, label in FinalOutcome.STATUS_CHOICES:
                    sub = qs.filter(final_status=code)
                    val = sub.aggregate(total=Sum('closed_value'))['total'] or 0
                    rows.append({'group': label, 'count': sub.count(), 'value': f"INR {float(val):,.2f}"})
            elif group_by == 'bde':
                bdes = User.objects.all()
                for bde in bdes:
                    sub = qs.filter(db_record__bde=bde)
                    val = sub.aggregate(total=Sum('closed_value'))['total'] or 0
                    if sub.count() > 0:
                        rows.append({'group': f"{bde.first_name} {bde.last_name}".strip() or bde.username, 'count': sub.count(), 'value': f"INR {float(val):,.2f}"})
            else:
                val = qs.aggregate(total=Sum('closed_value'))['total'] or 0
                rows.append({'group': 'Total Outcomes', 'count': qs.count(), 'value': f"INR {float(val):,.2f}"})
        
        else:
            rows = [{'group': 'Custom Selection', 'count': 0, 'value': 'INR 0.00'}]
            
        return response.Response({'columns': ['Grouping Criteria', 'Records Count', 'Closed Value'], 'rows': rows})

class WebhookReceiverView(views.APIView):
    # Public endpoint without authentication for external website
    permission_classes = []
    
    def post(self, request):
        """
        Endpoint for the public website to send new leads.
        """
        data = request.data
        if not data.get('email'):
            return response.Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)
            
        # Fire-and-forget Celery Task
        process_incoming_website_lead.delay(data)
        
        return response.Response({'status': 'Webhook received and processing'}, status=status.HTTP_202_ACCEPTED)

class LeadImportView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        file = request.FILES.get('file')
        if not file:
            return response.Response({'error': 'No file uploaded'}, status=status.HTTP_400_BAD_REQUEST)
        
        import csv
        import io
        
        decoded_file = file.read().decode('utf-8')
        io_string = io.StringIO(decoded_file)
        reader = csv.DictReader(io_string)
        
        leads_created = 0
        for row in reader:
            try:
                Lead.objects.create(
                    company_name=row.get('company_name', row.get('Company', 'Unknown')),
                    contact_name=row.get('contact_name', row.get('Contact', 'Unknown')),
                    email=row.get('email', row.get('Email', '')),
                    source='Imported',
                    status='NEW',
                    assigned_to=request.user
                )
                leads_created += 1
            except Exception as e:
                print(f"Error importing row: {e}")
                
        return response.Response({'detail': f'Successfully imported {leads_created} leads.'}, status=status.HTTP_201_CREATED)



class WebhookLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = WebhookLog.objects.all().order_by('-created_at')
    serializer_class = WebhookLogSerializer
    permission_classes = [permissions.IsAuthenticated]


# ============================================
# NEW VIEWSETS FOR ENHANCED CRM SYSTEM
# ============================================

class DBRecordViewSet(viewsets.ModelViewSet):
    """
    ViewSet for DB Records with RBAC permissions.
    - All users: Can view all records
    - Sales Rep: Can only edit/delete own records (created_by)
    - Manager/Admin: Can edit/delete all records
    """
    queryset = DBRecord.objects.all().order_by('-created_at')
    serializer_class = DBRecordSerializer
    permission_classes = [permissions.IsAuthenticated, CanEditOnlyIfCreator]
    
    def get_queryset(self):
        """
        All authenticated users can view all records, but can only edit/delete their own.
        Filter by bde parameter for dashboard queries.
        """
        queryset = DBRecord.objects.all().order_by('-created_at')
        
        # Filter by BDE if requested (for dashboard)
        bde_id = self.request.query_params.get('bde', None)
        if bde_id:
            queryset = queryset.filter(bde_id=bde_id)
        
        # Filter by data status
        data_status = self.request.query_params.get('data_status', None)
        if data_status:
            queryset = queryset.filter(data_status=data_status)
        
        # Filter by email validation
        email_validation = self.request.query_params.get('email_validation', None)
        if email_validation:
            queryset = queryset.filter(email_validation=email_validation)
        
        return queryset
    
    def perform_create(self, serializer):
        """Auto-assign created_by and bde to logged-in user"""
        if 'bde' not in serializer.validated_data or not serializer.validated_data.get('bde'):
            instance = serializer.save(bde=self.request.user, created_by=self.request.user)
        else:
            instance = serializer.save(created_by=self.request.user)
        
        # Force recalculation of data_status by calling save again
        # This ensures _calculate_data_status() is called with all validated data
        instance.save()
    
    def perform_update(self, serializer):
        """Update with RBAC check via permission class"""
        serializer.save()
    
    @action(detail=True, methods=['post'])
    def convert_to_lead(self, request, pk=None):
        """
        Convert DB Record to Lead.
        """
        db_record = self.get_object()
        
        if db_record.is_converted_to_lead:
            return response.Response({
                'detail': 'DB Record already converted to Lead.',
                'lead_id': db_record.converted_lead.id if db_record.converted_lead else None
            }, status=status.HTTP_400_BAD_REQUEST)
        
        # Create Lead from DB Record
        lead = Lead.objects.create(
            company_name=db_record.company_name,
            contact_name=db_record.contact_name,
            email=db_record.email or '',
            source=db_record.outreach.source if hasattr(db_record, 'outreach') else 'DB Record',
            status='NEW',
            assigned_to=db_record.bde,
            created_by=request.user,
            notes=f"Converted from DB Record: {db_record.lead_number}"
        )
        
        # Update DB Record
        db_record.is_converted_to_lead = True
        db_record.converted_lead = lead
        db_record.save()
        
        # Auto-create task for the new lead
        from datetime import datetime, timedelta
        Task.objects.create(
            title=f"New Lead: {db_record.company_name} - Initial Contact",
            task_type='CALL',
            priority='HIGH',
            due_date=datetime.now() + timedelta(days=1),
            assigned_to=db_record.bde or request.user,
            lead=lead,
            description=f"New lead converted from DB Record {db_record.lead_number}. Contact: {db_record.contact_name}. Follow up immediately."
        )
        
        return response.Response({
            'detail': 'DB Record converted to Lead successfully',
            'lead_id': lead.id,
            'lead_number': lead.lead_id
        }, status=status.HTTP_201_CREATED)
    
    @action(detail=False, methods=['post'])
    def bulk_upload(self, request):
        """
        Bulk upload DB Records from CSV/Excel file.
        Supports:
        - assign_to: 'SELF' or BDE username (assigns to that BDE)
        - use_today_date: 'true' (auto-set db_date to today)
        """
        file = request.FILES.get('file')
        if not file:
            return response.Response({'error': 'No file uploaded'}, status=status.HTTP_400_BAD_REQUEST)
        
        import csv
        import io
        from datetime import datetime
        
        # Get assignment preference
        assign_to = request.data.get('assign_to', 'SELF')
        use_today_date = request.data.get('use_today_date', 'true') == 'true'
        
        # Determine which user to assign to
        if assign_to == 'SELF':
            assigned_bde = request.user
        else:
            # Try to find the BDE by username, email, or full name
            try:
                assigned_bde = User.objects.get(
                    Q(username=assign_to) | 
                    Q(email=assign_to) | 
                    Q(first_name__iexact=assign_to) |
                    Q(last_name__iexact=assign_to)
                )
            except User.MultipleObjectsReturned:
                # If multiple matches, try exact match on email first
                try:
                    assigned_bde = User.objects.get(email=assign_to)
                except User.DoesNotExist:
                    return response.Response({
                        'error': f'Multiple users found for "{assign_to}". Please use email instead.'
                    }, status=status.HTTP_400_BAD_REQUEST)
            except User.DoesNotExist:
                # Try matching full name (first + last)
                name_parts = assign_to.split(' ', 1)
                if len(name_parts) == 2:
                    try:
                        assigned_bde = User.objects.get(
                            first_name__iexact=name_parts[0],
                            last_name__iexact=name_parts[1]
                        )
                    except User.DoesNotExist:
                        return response.Response({
                            'error': f'BDE user "{assign_to}" not found'
                        }, status=status.HTTP_400_BAD_REQUEST)
                else:
                    return response.Response({
                        'error': f'BDE user "{assign_to}" not found'
                    }, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            # Try UTF-8 first, then fall back to other encodings
            decoded_file = decode_uploaded_file(file)
            
            io_string = io.StringIO(decoded_file)
            # Use QUOTE_ALL to handle fields with newlines properly
            reader = csv.DictReader(io_string, skipinitialspace=True)
            
            records_created = 0
            errors = []
            
            # Debug: Check headers
            headers = reader.fieldnames
            print(f"CSV Headers: {headers}")
            
            for row_num, row in enumerate(reader, start=2):
                try:
                    # Debug: Print first row
                    if row_num == 2:
                        print(f"First row data: {row}")
                    
                    # Skip empty rows
                    if not row.get('company_name', '').strip():
                        continue
                    
                    # Prepare db_date
                    db_date = None
                    if use_today_date:
                        db_date = datetime.now().date()
                    elif row.get('db_date'):
                        try:
                            db_date = datetime.strptime(row.get('db_date'), '%Y-%m-%d').date()
                        except:
                            pass
                    
                    # Parse employee_count safely
                    employee_count = None
                    if row.get('employee_count', '').strip():
                        try:
                            employee_count = int(row.get('employee_count').strip())
                        except (ValueError, AttributeError):
                            pass
                    
                    DBRecord.objects.create(
                        company_name=row.get('company_name', '').strip(),
                        website=row.get('website', '').strip(),
                        industry=row.get('industry', '').strip(),
                        location=row.get('location', '').strip(),
                        country=row.get('country', '').strip(),
                        revenue=row.get('revenue', '').strip(),
                        employee_count=employee_count,
                        erp_system=row.get('erp_system', '').strip(),
                        contact_name=row.get('contact_name', '').strip(),
                        designation=row.get('designation', '').strip(),
                        email=row.get('email', '').strip(),
                        mobile_number=row.get('mobile_number', '').strip(),
                        direct_number=row.get('direct_number', '').strip(),
                        linkedin=row.get('linkedin', '').strip(),
                        db_date=db_date,
                        bde=assigned_bde,
                        created_by=request.user
                    )
                    records_created += 1
                except Exception as e:
                    error_msg = f"Row {row_num} ({row.get('company_name', 'Unknown')}): {str(e)}"
                    print(f"Error: {error_msg}")
                    errors.append(error_msg)
            
            print(f"Total records created: {records_created}")
            print(f"Total errors: {len(errors)}")
            
            if records_created == 0 and len(errors) == 0:
                return response.Response({
                    'error': 'No valid records found in the CSV file. Please check the file format and column headers.'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            return response.Response({
                'detail': f'Successfully imported {records_created} DB Records. Assigned to: {assigned_bde.get_full_name() or assigned_bde.username}.',
                'errors': errors if errors else None
            }, status=status.HTTP_201_CREATED)
            
        except UnicodeDecodeError as e:
            return response.Response({
                'error': f'File encoding error: Unable to read the file. Please save the CSV as UTF-8 encoding. Error: {str(e)}'
            }, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return response.Response({
                'error': f'File processing error: {str(e)}'
            }, status=status.HTTP_400_BAD_REQUEST)


class OutreachPipelineViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Outreach Pipeline records with RBAC.
    """
    queryset = OutreachPipeline.objects.all()
    serializer_class = OutreachPipelineSerializer
    permission_classes = [permissions.IsAuthenticated, CanEditOnlyIfCreator]
    
    def get_queryset(self):
        queryset = OutreachPipeline.objects.all()
        status_filter = self.request.query_params.get('status', None)
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        bde_id = self.request.query_params.get('bde', None)
        if bde_id:
            queryset = queryset.filter(db_record__bde_id=bde_id)
        return queryset
    
    def perform_create(self, serializer):
        instance = serializer.save(created_by=self.request.user)
        from datetime import datetime, timedelta
        due = datetime.now() + timedelta(days=1)
        Task.objects.create(
            title=f"First Outreach: {instance.db_record.company_name}",
            task_type='CALL' if instance.first_outreach_method == 'CALL' else 'EMAIL' if instance.first_outreach_method == 'EMAIL' else 'OTHER',
            priority='MEDIUM',
            due_date=due,
            assigned_to=instance.db_record.bde or self.request.user,
            description=f"First outreach for {instance.db_record.company_name}. Method: {instance.get_first_outreach_method_display() if instance.first_outreach_method else 'N/A'}. Subject: {instance.first_outreach_subject or 'N/A'}"
        )
    
    @action(detail=False, methods=['post'])
    def bulk_upload(self, request):
        """
        Bulk upload Outreach records from CSV file.
        CSV columns: db_record_lead_number, first_outreach_method, first_outreach_subject, first_outreach_date, first_outreach_notes, status
        """
        file = request.FILES.get('file')
        if not file:
            return response.Response({'error': 'No file uploaded'}, status=status.HTTP_400_BAD_REQUEST)
        
        import csv
        import io
        from datetime import datetime
        
        try:
            decoded_file = decode_uploaded_file(file)
            io_string = io.StringIO(decoded_file)
            reader = csv.DictReader(io_string, skipinitialspace=True)
            
            records_created = 0
            errors = []
            
            for row_num, row in enumerate(reader, start=2):
                try:
                    # Find the DB Record by lead number
                    lead_number = row.get('db_record_lead_number', '').strip()
                    if not lead_number:
                        errors.append(f"Row {row_num}: Missing db_record_lead_number")
                        continue
                    
                    try:
                        db_record = DBRecord.objects.get(lead_number=lead_number)
                    except DBRecord.DoesNotExist:
                        errors.append(f"Row {row_num}: DB Record '{lead_number}' not found")
                        continue
                    
                    # Parse date
                    outreach_date = None
                    if row.get('first_outreach_date'):
                        try:
                            outreach_date = datetime.strptime(row.get('first_outreach_date'), '%Y-%m-%d').date()
                        except:
                            outreach_date = datetime.now().date()
                    else:
                        outreach_date = datetime.now().date()
                    
                    OutreachPipeline.objects.create(
                        db_record=db_record,
                        first_outreach_method=row.get('first_outreach_method', 'CALL').upper(),
                        first_outreach_subject=row.get('first_outreach_subject', ''),
                        first_outreach_date=outreach_date,
                        first_outreach_notes=row.get('first_outreach_notes', ''),
                        status=row.get('status', 'FRESH').upper(),
                        created_by=request.user
                    )
                    records_created += 1
                except Exception as e:
                    errors.append(f"Row {row_num}: {str(e)}")
            
            return response.Response({
                'detail': f'Successfully imported {records_created} Outreach records.',
                'errors': errors if errors else None
            }, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            return response.Response({
                'error': f'File processing error: {str(e)}'
            }, status=status.HTTP_400_BAD_REQUEST)


class FollowUpViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Follow-up records with RBAC.
    """
    queryset = FollowUp.objects.all()
    serializer_class = FollowUpSerializer
    permission_classes = [permissions.IsAuthenticated, CanEditOnlyIfCreator]
    
    def get_queryset(self):
        queryset = FollowUp.objects.all()
        db_record_id = self.request.query_params.get('db_record', None)
        if db_record_id:
            queryset = queryset.filter(db_record_id=db_record_id)
        bde_id = self.request.query_params.get('bde', None)
        if bde_id:
            queryset = queryset.filter(bde_id=bde_id)
        status_filter = self.request.query_params.get('status', None)
        if status_filter:
            queryset = queryset.filter(followup_status=status_filter)
        priority = self.request.query_params.get('priority', None)
        if priority:
            queryset = queryset.filter(followup_priority=priority)
        overdue = self.request.query_params.get('overdue', None)
        if overdue == 'true':
            queryset = queryset.filter(followup_status='OVERDUE')
        due_today = self.request.query_params.get('due_today', None)
        if due_today == 'true':
            queryset = queryset.filter(followup_status='DUE_TODAY')
        return queryset
    
    def perform_create(self, serializer):
        instance = serializer.save(
            bde=self.request.user,
            created_by=self.request.user
        )
        if instance.next_due_date:
            from datetime import datetime
            Task.objects.create(
                title=f"Follow-up #{instance.followup_number}: {instance.company_name}",
                task_type='FOLLOW_UP',
                priority='HIGH' if instance.followup_priority == 'HIGH' else 'MEDIUM',
                due_date=datetime.combine(instance.next_due_date, datetime.min.time().replace(hour=10)),
                assigned_to=self.request.user,
                description=f"Follow up with {instance.company_name}. Last response: {instance.get_response_display()}. Next action: {instance.next_action or 'N/A'}"
            )
    
    @action(detail=False, methods=['post'])
    def bulk_upload(self, request):
        """
        Bulk upload Follow-up records from CSV file.
        CSV columns: db_record_lead_number, followup_date, followup_method, followup_priority, notes
        """
        file = request.FILES.get('file')
        if not file:
            return response.Response({'error': 'No file uploaded'}, status=status.HTTP_400_BAD_REQUEST)
        
        import csv
        import io
        from datetime import datetime
        
        try:
            decoded_file = decode_uploaded_file(file)
            io_string = io.StringIO(decoded_file)
            reader = csv.DictReader(io_string, skipinitialspace=True)
            
            records_created = 0
            errors = []
            
            for row_num, row in enumerate(reader, start=2):
                try:
                    # Find the DB Record by lead number
                    lead_number = row.get('db_record_lead_number', '').strip()
                    if not lead_number:
                        errors.append(f"Row {row_num}: Missing db_record_lead_number")
                        continue
                    
                    try:
                        db_record = DBRecord.objects.get(lead_number=lead_number)
                    except DBRecord.DoesNotExist:
                        errors.append(f"Row {row_num}: DB Record '{lead_number}' not found")
                        continue
                    
                    # Parse date
                    followup_date = None
                    if row.get('followup_date'):
                        try:
                            followup_date = datetime.strptime(row.get('followup_date'), '%Y-%m-%d').date()
                        except:
                            followup_date = datetime.now().date()
                    else:
                        followup_date = datetime.now().date()
                    
                    FollowUp.objects.create(
                        db_record=db_record,
                        followup_date=followup_date,
                        followup_method=row.get('followup_method', 'CALL').upper(),
                        followup_priority=row.get('followup_priority', 'MEDIUM').upper(),
                        notes=row.get('notes', ''),
                        bde=request.user,
                        created_by=request.user
                    )
                    records_created += 1
                except Exception as e:
                    errors.append(f"Row {row_num}: {str(e)}")
            
            return response.Response({
                'detail': f'Successfully imported {records_created} Follow-up records.',
                'errors': errors if errors else None
            }, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            return response.Response({
                'error': f'File processing error: {str(e)}'
            }, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['get'])
    def due_today(self, request):
        today_followups = FollowUp.objects.filter(bde=request.user, followup_status='DUE_TODAY')
        serializer = self.get_serializer(today_followups, many=True)
        return response.Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def overdue(self, request):
        overdue_followups = FollowUp.objects.filter(bde=request.user, followup_status='OVERDUE')
        serializer = self.get_serializer(overdue_followups, many=True)
        return response.Response(serializer.data)


class FinalOutcomeViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Final Outcome records.
    """
    queryset = FinalOutcome.objects.all()
    serializer_class = FinalOutcomeSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        queryset = FinalOutcome.objects.all()
        
        # Filter by status
        status_filter = self.request.query_params.get('status', None)
        if status_filter:
            queryset = queryset.filter(final_status=status_filter)
        
        # Filter by BDE
        bde_id = self.request.query_params.get('bde', None)
        if bde_id:
            queryset = queryset.filter(lead_assigned_bde_id=bde_id)
        
        return queryset


class SolutionViewSet(AuditLogMixin, viewsets.ModelViewSet):
    """
    ViewSet for Solutions (Company's service offerings).
    All users can view; Admin/Manager can create. 
    Users can edit/delete only their own solutions (via CanEditOnlyIfCreator).
    """
    queryset = Solution.objects.all()
    serializer_class = SolutionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_permissions(self):
        if self.action in ['update', 'partial_update', 'destroy']:
            return [permissions.IsAuthenticated(), CanEditOnlyIfCreator()]
        elif self.action == 'create':
            return [permissions.IsAuthenticated(), IsAdminOrManager()]
        return [permissions.IsAuthenticated()]
    
    def perform_create(self, serializer):
        """Set created_by to the current user"""
        serializer.save(created_by=self.request.user)
    
    def get_queryset(self):
        queryset = Solution.objects.all()
        
        # Filter active only
        active_only = self.request.query_params.get('active_only', None)
        if active_only == 'true':
            queryset = queryset.filter(is_active=True)
        
        return queryset

class CopilotChatView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        message = request.data.get('message', '').strip()
        history = request.data.get('history', [])  # Conversation history for multi-turn context

        if not message:
            return response.Response({"detail": "Message is required."}, status=status.HTTP_400_BAD_REQUEST)

        from .copilot import run_copilot
        result = run_copilot(message, request.user, history=history)
        return response.Response(result, status=status.HTTP_200_OK)

