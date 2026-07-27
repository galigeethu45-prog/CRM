"""
Authentication and User Management Views
Registration, Email Verification, and Audit Logs
(Profile and Password views live in views.py)
"""
from rest_framework import status, views, permissions
from rest_framework.response import Response
from rest_framework.decorators import api_view, permission_classes
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model, authenticate
from django.core.mail import send_mail
from django.conf import settings
from django.utils.crypto import get_random_string
from django.utils import timezone
from datetime import timedelta
from .serializers import UserRegistrationSerializer, AuditLogSerializer, UserSerializer
from .models import AuditLog
from .audit import log_action

User = get_user_model()


class RegisterView(views.APIView):
    """
    User self-registration endpoint
    POST /api/v1/register/
    Only allows @arraafiinfotech.com domain emails
    """
    permission_classes = [permissions.AllowAny]
    ALLOWED_DOMAIN = 'arraafiinfotech.com'

    def post(self, request):
        serializer = UserRegistrationSerializer(data=request.data)

        if serializer.is_valid():
            email = serializer.validated_data.get('email', '').lower()
            
            # Validate email domain
            if not email.endswith(f'@{self.ALLOWED_DOMAIN}'):
                return Response({
                    'error': f'Only {self.ALLOWED_DOMAIN} email addresses are allowed for registration.',
                    'detail': f'Please use your {self.ALLOWED_DOMAIN} email to register.'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Create user
            user = serializer.save()

            # Generate email verification token with 24-hour expiry
            verification_token = get_random_string(64)
            user.email_verification_token = verification_token
            user.email_verification_token_expires = timezone.now() + timedelta(hours=24)
            user.email_verified = False
            user.save()

            # Send verification email
            verification_link = f"{settings.FRONTEND_URL}/verify-email/{verification_token}"

            try:
                send_mail(
                    subject='Verify your email - SalesPulse',
                    message=(
                        "Welcome to SalesPulse!\n\n"
                        "Please verify your email by clicking the link below:\n"
                        f"{verification_link}\n\n"
                        "This link will expire in 24 hours.\n\n"
                        "If you didn't create this account, please ignore this email."
                    ),
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[user.email],
                    fail_silently=True,
                )
            except Exception as e:
                print(f"Failed to send verification email: {e}")

            # Log registration
            log_action(user, 'CREATE', user, details="User registered", request=request)

            return Response({
                'message': 'Registration successful. Please check your email to verify your account.',
                'user': {
                    'id': user.id,
                    'email': user.email,
                    'username': user.username,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                    'role': user.role,
                }
            }, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LoginView(views.APIView):
    """
    Custom login endpoint with detailed error messages
    POST /api/v1/login/
    Accepts: username or email + password
    Returns: access_token, refresh_token, user_info
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        username = request.data.get('username', '').strip()
        email = request.data.get('email', '').strip()
        password = request.data.get('password', '')

        # Log the attempt for debugging
        import logging
        logger = logging.getLogger(__name__)
        logger.info(f"Login attempt - username: {username}, email: {email}")

        if not password:
            return Response({
                'error': 'Password is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        if not username and not email:
            return Response({
                'error': 'Either username or email is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Try to find user by username or email
        user = None
        if username:
            user = User.objects.filter(username=username).first()
            if not user:
                # Also try email if username provided but not found
                user = User.objects.filter(email=username).first()
        elif email:
            user = User.objects.filter(email=email).first()

        # DEBUG: Print what we received and found
        print("="*60, flush=True)
        print("LOGIN DEBUG:", flush=True)
        print(f"  username from request: {username}", flush=True)
        print(f"  email from request: {email}", flush=True)
        print(f"  password length: {len(password) if password else 0}", flush=True)
        print(f"  matched user: {user.username if user else None}", flush=True)
        print(f"  user.is_active: {user.is_active if user else None}", flush=True)
        print(f"  user.is_superuser: {user.is_superuser if user else None}", flush=True)
        print(f"  user.is_staff: {user.is_staff if user else None}", flush=True)
        print(f"  user.email_verified: {user.email_verified if user else None}", flush=True)
        print(f"  check_password: {user.check_password(password) if user else None}", flush=True)
        print("="*60, flush=True)

        # If user not found, return generic error
        if not user:
            logger.warning(f"Login failed - user not found: {username or email}")
            return Response({
                'error': 'Invalid credentials. Username/email or password is incorrect.'
            }, status=status.HTTP_401_UNAUTHORIZED)

        logger.info(f"User found: {user.username}, is_active: {user.is_active}, is_superuser: {user.is_superuser}")

        # Check if user is active
        if not user.is_active:
            logger.warning(f"Login failed - user inactive: {user.username}")
            return Response({
                'error': 'This account has been deactivated. Please contact administration.'
            }, status=status.HTTP_401_UNAUTHORIZED)

        # Authenticate the user
        # NOTE: authenticate() needs the request parameter for some authentication backends
        auth_user = authenticate(request=request, username=user.username, password=password)
        
        # DEBUG: Print auth result
        print(f"authenticate() result: {auth_user}", flush=True)
        print(f"authenticate() returned None: {auth_user is None}", flush=True)
        print("="*60, flush=True)
        
        if auth_user is None:
            logger.warning(f"Login failed - authentication failed for user: {user.username}")
            logger.debug(f"Has usable password: {user.has_usable_password()}")
            return Response({
                'error': 'Invalid credentials. Username/email or password is incorrect.'
            }, status=status.HTTP_401_UNAUTHORIZED)

        logger.info(f"Authentication successful for: {user.username}")

        # Check email verification (bypass for superusers and staff)
        if not user.email_verified and not user.is_superuser and not user.is_staff:
            return Response({
                'error': 'Please verify your email before logging in.',
                'detail': 'Check your email for the verification link.',
                'unverified': True
            }, status=status.HTTP_403_FORBIDDEN)

        # Generate JWT tokens
        refresh = RefreshToken.for_user(auth_user)

        # Log the login action
        log_action(user, 'LOGIN', user, details="User logged in", request=request)

        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'role': user.role,
                'email_verified': user.email_verified,
                'is_active': user.is_active,
            }
        }, status=status.HTTP_200_OK)


class VerifyEmailView(views.APIView):
    """
    Email verification endpoint
    POST /api/v1/verify-email/
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        token = request.data.get('token')

        if not token:
            return Response({'error': 'Verification token is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(email_verification_token=token, email_verified=False)
            
            # Check if token is still valid
            if not user.is_verification_token_valid():
                return Response({
                    'error': 'Verification token has expired. Please request a new one.'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            user.email_verified = True
            user.email_verification_token = None
            user.email_verification_token_expires = None
            user.save()

            log_action(user, 'UPDATE', user, details="Email verified", request=request)

            return Response({
                'message': 'Email verified successfully. You can now log in.'
            }, status=status.HTTP_200_OK)

        except User.DoesNotExist:
            return Response({
                'error': 'Invalid or expired verification token'
            }, status=status.HTTP_400_BAD_REQUEST)


class ResendVerificationView(views.APIView):
    """
    Resend verification email
    POST /api/v1/resend-verification/
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email')

        if not email:
            return Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(email=email, email_verified=False)

            verification_token = get_random_string(64)
            user.email_verification_token = verification_token
            user.email_verification_token_expires = timezone.now() + timedelta(hours=24)
            user.save()

            verification_link = f"{settings.FRONTEND_URL}/verify-email/{verification_token}"

            send_mail(
                subject='Verify your email - SalesPulse',
                message=(
                    "Please verify your email by clicking the link below:\n"
                    f"{verification_link}\n\n"
                    "This link will expire in 24 hours."
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=True,
            )

            return Response({
                'message': 'Verification email sent successfully'
            }, status=status.HTTP_200_OK)

        except User.DoesNotExist:
            return Response({
                'error': 'User not found or email already verified'
            }, status=status.HTTP_404_NOT_FOUND)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def get_audit_logs(request):
    """
    Get audit logs - Admin/Manager see all, others see only their own
    GET /api/v1/audit-logs/
    """
    if request.user.role in ['ADMIN', 'MANAGER']:
        logs = AuditLog.objects.all()[:200]
    else:
        logs = AuditLog.objects.filter(user=request.user)[:100]

    serializer = AuditLogSerializer(logs, many=True)
    return Response(serializer.data)


class ProfileView(views.APIView):
    """
    Get and update the current user's profile (with audit logging)
    GET/PATCH /api/v1/profile/
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

    def patch(self, request):
        old_values = {
            'first_name': request.user.first_name,
            'last_name': request.user.last_name,
            'email': request.user.email,
            'phone_number': request.user.phone_number,
        }

        serializer = UserSerializer(request.user, data=request.data, partial=True)

        if serializer.is_valid():
            user = serializer.save()

            changes = {}
            for field, old_value in old_values.items():
                new_value = getattr(user, field, None)
                if old_value != new_value:
                    changes[field] = {'old': str(old_value), 'new': str(new_value)}

            if changes:
                log_action(user, 'UPDATE', user, changes=changes, details="Profile updated", request=request)

            return Response(serializer.data)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class ChangePasswordView(views.APIView):
    """
    Change the current user's password (with audit logging)
    POST /api/v1/change-password/
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        current_password = request.data.get('current_password')
        new_password = request.data.get('new_password')

        if not current_password or not new_password:
            return Response({
                'detail': 'Both current and new password are required'
            }, status=status.HTTP_400_BAD_REQUEST)

        user = request.user

        if not user.check_password(current_password):
            return Response({
                'detail': 'Current password is incorrect'
            }, status=status.HTTP_400_BAD_REQUEST)

        if len(new_password) < 8:
            return Response({
                'detail': 'New password must be at least 8 characters long'
            }, status=status.HTTP_400_BAD_REQUEST)

        user.set_password(new_password)
        user.save()

        log_action(user, 'UPDATE', user, details="Password changed", request=request)

        return Response({
            'message': 'Password changed successfully'
        }, status=status.HTTP_200_OK)



class PasswordResetRequestView(views.APIView):
    """
    Request password reset email
    POST /api/v1/password-reset-request/
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email')

        if not email:
            return Response({'error': 'Email is required'}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(email=email).first()

        if user:
            # Generate password reset token with 1-hour expiry
            reset_token = get_random_string(64)
            user.password_reset_token = reset_token
            user.password_reset_token_expires = timezone.now() + timedelta(hours=1)
            user.save()

            reset_link = f"{settings.FRONTEND_URL}/reset-password/{user.id}/{reset_token}"

            try:
                send_mail(
                    subject='Password Reset Request - SalesPulse',
                    message=(
                        "You requested a password reset.\n\n"
                        "Click the link below to reset your password:\n"
                        f"{reset_link}\n\n"
                        "This link will expire in 1 hour.\n\n"
                        "If you didn't request this, please ignore this email."
                    ),
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[user.email],
                    fail_silently=True,
                )
            except Exception as e:
                print(f"Failed to send password reset email: {e}")

        # Always return success (don't reveal if email exists - security best practice)
        return Response({
            'message': 'If an account exists with this email, a password reset link has been sent.'
        }, status=status.HTTP_200_OK)


class PasswordResetView(views.APIView):
    """
    Reset password using token
    POST /api/v1/password-reset/
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        user_id = request.data.get('user_id')
        token = request.data.get('token')
        new_password = request.data.get('new_password')

        if not all([user_id, token, new_password]):
            return Response({
                'error': 'user_id, token, and new_password are required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(id=user_id, password_reset_token=token)

            # Check if token is still valid
            if not user.is_password_reset_token_valid():
                return Response({
                    'error': 'Password reset token has expired. Please request a new one.'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Validate password strength
            if len(new_password) < 8:
                return Response({
                    'error': 'Password must be at least 8 characters long'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Set new password
            user.set_password(new_password)
            user.password_reset_token = None
            user.password_reset_token_expires = None
            user.save()

            log_action(user, 'UPDATE', user, details="Password reset via email link", request=request)

            return Response({
                'message': 'Password reset successfully. You can now log in with your new password.'
            }, status=status.HTTP_200_OK)

        except User.DoesNotExist:
            return Response({
                'error': 'Invalid password reset token'
            }, status=status.HTTP_400_BAD_REQUEST)
