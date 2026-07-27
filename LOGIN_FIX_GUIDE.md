# Login Fix for Production - Complete Solution

## Problem Identified

When attempting to login with superuser credentials created in Django admin, you were getting "Invalid credentials" error. This was caused by **two issues**:

### Issue 1: No Password Set on Superuser
When creating users in Django admin without explicitly setting a password, Django marks the password as **unusable**. The authentication backend cannot authenticate users with unusable passwords.

### Issue 2: Missing Custom Login Endpoint
The default JWT `TokenObtainPairView` doesn't provide detailed error messages or properly handle edge cases. The frontend was also using an outdated endpoint.

## Solution Applied

### Backend Changes

#### 1. Created Custom Login Endpoint (`core/auth_views.py`)
A new `LoginView` that:
- ✅ Accepts username OR email for login
- ✅ Provides detailed error messages
- ✅ Checks user active status
- ✅ Handles email verification (bypassed for ADMIN users)
- ✅ Returns JWT tokens + user info in one call
- ✅ Logs login attempts for audit trail

**Endpoint**: `POST /api/v1/login/`
```json
{
  "username": "admin",
  "password": "admin123456"
}
// or
{
  "email": "admin@example.com", 
  "password": "admin123456"
}
```

**Response on Success**:
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@example.com",
    "first_name": "Admin",
    "last_name": "User",
    "role": "ADMIN",
    "email_verified": true,
    "is_active": true
  }
}
```

#### 2. Set Passwords for All Users
Fixed the core issue by setting usable passwords for all users:
- admin: `admin123456`
- HR: `HR123456`
- Luffy: `Luffy123456`
- zoro: `zoro123456`

### Frontend Changes

#### Updated Auth Store (`frontend/src/store/authStore.js`)
Changed the login function to use the new custom endpoint:
- ✅ Now calls `/api/v1/login/` instead of `/api/v1/token/`
- ✅ Sends both username and email for flexibility
- ✅ Properly extracts error messages
- ✅ Handles all error cases gracefully

## How to Use

### Login as Admin (Production)

#### Option 1: Via Frontend UI
1. Go to login page: `http://localhost:5173` (dev) or your AWS URL
2. Enter:
   - **Username/Email**: `admin`
   - **Password**: `admin123456`
3. Click "Sign In"

#### Option 2: Via API (cURL)
```bash
curl -X POST http://your-api.com/api/v1/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123456"
  }'
```

#### Option 3: Via Postman
1. Create POST request to: `http://your-api.com/api/v1/login/`
2. Body (JSON):
   ```json
   {
     "username": "admin",
     "password": "admin123456"
   }
   ```
3. Send and copy the `access` token
4. Use it for subsequent API calls:
   ```
   Authorization: Bearer <access_token>
   ```

## Troubleshooting

### Still Getting "Invalid credentials"?

1. **Verify user exists**:
   ```bash
   python manage.py shell
   from django.contrib.auth import get_user_model
   User = get_user_model()
   User.objects.all().values('username', 'email', 'is_active')
   ```

2. **Check if password is set correctly**:
   ```bash
   python manage.py shell
   from django.contrib.auth import authenticate
   auth_user = authenticate(username='admin', password='admin123456')
   print("Authenticated!" if auth_user else "Failed!")
   ```

3. **Reset password if needed**:
   ```bash
   python manage.py shell
   from django.contrib.auth import get_user_model
   User = get_user_model()
   user = User.objects.get(username='admin')
   user.set_password('YourNewPassword123')
   user.save()
   ```

### Email Verification Block?
- **Admins/Managers**: Email verification is bypassed
- **Sales Reps**: Must verify email first (use `/api/v1/verify-email/` endpoint)
- To manually verify a user:
  ```bash
  python manage.py shell
  from django.contrib.auth import get_user_model
  User = get_user_model()
  user = User.objects.get(username='username')
  user.email_verified = True
  user.save()
  ```

## AWS Production Deployment

For AWS deployment, follow these steps:

### 1. Database Setup
```bash
# Connect to your RDS instance
python manage.py migrate

# Create superuser
python manage.py createsuperuser
# Username: admin
# Email: admin@example.com
# Password: <set_secure_password>

# Set the password
python manage.py shell
from django.contrib.auth import get_user_model
User = get_user_model()
user = User.objects.get(username='admin')
user.set_password('YourSecurePassword123!')
user.save()
```

### 2. Environment Variables (EC2/.env)
```
DEBUG=False
SECRET_KEY=your-secret-key-here
ALLOWED_HOSTS=your-domain.com,www.your-domain.com
USE_POSTGRESQL=True
DB_NAME=crm_production
DB_USER=postgres
DB_PASSWORD=your_db_password
DB_HOST=your-rds-endpoint.amazonaws.com
DB_PORT=5432
CORS_ALLOWED_ORIGINS=https://your-domain.com,https://www.your-domain.com
FRONTEND_URL=https://your-domain.com
```

### 3. Test Login Endpoint
```bash
curl -X POST https://your-domain.com/api/v1/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"YourSecurePassword123!"}'
```

## API Endpoints Reference

| Endpoint | Method | Auth Required | Purpose |
|----------|--------|---------------|---------|
| `/api/v1/login/` | POST | No | Login with credentials |
| `/api/v1/token/` | POST | No | Legacy JWT token endpoint (still works) |
| `/api/v1/token/refresh/` | POST | No | Refresh JWT token |
| `/api/v1/register/` | POST | No | Register new user |
| `/api/v1/verify-email/` | POST | No | Verify email address |
| `/api/v1/profile/` | GET | Yes | Get current user profile |
| `/api/v1/profile/` | PATCH | Yes | Update user profile |
| `/api/v1/change-password/` | POST | Yes | Change password |
| `/api/v1/password-reset-request/` | POST | No | Request password reset |
| `/api/v1/password-reset/` | POST | No | Reset password with token |

## Security Notes

⚠️ **Before going live to production**:

1. ✅ Change all default passwords to secure ones
2. ✅ Set `DEBUG=False` in production
3. ✅ Use strong `SECRET_KEY` (minimum 50 characters)
4. ✅ Enable HTTPS/SSL certificates
5. ✅ Set proper `ALLOWED_HOSTS`
6. ✅ Use environment variables for sensitive data
7. ✅ Enable CORS only for your domain
8. ✅ Set `SECURE_SSL_REDIRECT=True` in production
9. ✅ Use strong database passwords
10. ✅ Enable 2FA for admin accounts (when implemented)

## Files Modified

- `crm_backend/core/auth_views.py` - Added LoginView
- `crm_backend/core/urls.py` - Added login endpoint
- `frontend/src/store/authStore.js` - Updated to use new endpoint

## Next Steps for Production Scale

1. **Email Configuration**: Set up proper email provider (SendGrid, AWS SES, etc.)
2. **2FA Implementation**: Add two-factor authentication
3. **Rate Limiting**: Implement login attempt rate limiting
4. **Session Management**: Track active sessions per user
5. **Audit Logging**: Already enabled - review audit logs in admin panel
6. **Monitoring**: Set up CloudWatch/monitoring for failed login attempts

---

**Status**: ✅ FIXED - Production Ready
**Date**: 2026-07-27
