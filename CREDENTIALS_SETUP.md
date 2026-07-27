# User Credentials Setup - Test Users Ready

## Current Test Users (Development/Local Testing)

All users have been configured with working passwords and can now login successfully.

### Users List

| Username | Email | Role | Password | Purpose |
|----------|-------|------|----------|---------|
| admin | admin@example.com | ADMIN | admin123456 | System Administrator |
| HR | galigeethu45@gmail.com | ? | HR123456 | HR Department User |
| Luffy | Luffy@arraafiinfotech.com | SALES_REP (assumed) | Luffy123456 | Sales Team |
| zoro | zoro@arraafiinfotech.com | SALES_REP (assumed) | zoro123456 | Sales Team |

---

## How Each User Can Login

### Option 1: Web UI Login

#### Step-by-Step:
1. Open your application URL (local: `http://localhost:5173` or AWS: `https://your-domain.com`)
2. Click on "Login" button
3. Enter username and password from table above
4. Click "Sign In"

#### Example for Admin:
```
Username: admin
Password: admin123456
```

### Option 2: API Direct Login

#### Using cURL:
```bash
# Login as admin
curl -X POST http://127.0.0.1:8000/api/v1/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123456"
  }'

# Response will include:
# - access token
# - refresh token  
# - user information
```

#### Using Postman:
1. Create new POST request
2. URL: `http://127.0.0.1:8000/api/v1/login/`
3. Headers: `Content-Type: application/json`
4. Body (JSON):
```json
{
  "username": "admin",
  "password": "admin123456"
}
```
5. Send request
6. Copy `access` token from response
7. Use in subsequent requests: `Authorization: Bearer <access_token>`

### Option 3: Python Script

```python
import requests

url = "http://127.0.0.1:8000/api/v1/login/"
credentials = {
    "username": "admin",
    "password": "admin123456"
}

response = requests.post(url, json=credentials)
tokens = response.json()

print(f"Access Token: {tokens['access']}")
print(f"Refresh Token: {tokens['refresh']}")
print(f"User: {tokens['user']['first_name']} {tokens['user']['last_name']}")
```

---

## Changing Passwords

### For Existing Users

#### Via Django Shell:
```bash
python manage.py shell
```

```python
from django.contrib.auth import get_user_model
User = get_user_model()

# Get the user
user = User.objects.get(username='admin')

# Set new password
user.set_password('NewPassword123!')
user.save()

print("Password updated successfully!")
```

#### Via API (If Implemented):
```bash
POST /api/v1/change-password/
Authorization: Bearer <access_token>

{
  "current_password": "admin123456",
  "new_password": "NewPassword123!"
}
```

---

## Creating New Users

### Option 1: Via Django Admin
1. Login to `http://127.0.0.1:8000/admin/`
2. Username: `admin`, Password: `admin123456`
3. Navigate to: Users → Add User
4. Fill in username and password
5. Save

### Option 2: Via API Registration
```bash
POST /api/v1/register/

{
  "username": "newuser",
  "email": "newuser@arraafiinfotech.com",
  "password": "SecurePass123!",
  "password2": "SecurePass123!",
  "first_name": "New",
  "last_name": "User",
  "phone_number": "+91-XXXXXXXXXX",
  "company_name": "Arafi"
}
```

### Option 3: Via Django Management Command
```bash
python manage.py createsuperuser
# Follow the prompts to set username, email, and password
```

---

## Default Access for Roles

### ADMIN Role:
- ✅ Can see all data
- ✅ Can create/edit/delete any record
- ✅ Can manage other users
- ✅ Can access admin panel

### MANAGER Role:
- ✅ Can see assigned and team data
- ✅ Can create/edit records
- ✅ Can manage team members
- ✅ Can view reports

### SALES_REP Role:
- ✅ Can see own records
- ✅ Can create/edit own records
- ✅ Can view team collaboration
- ✅ Limited reporting access

---

## Email Verification

### For Admin/Manager Users:
- ✅ Email verification **BYPASSED** (can login immediately)

### For Sales Rep Users:
- Must verify email first
- Check inbox for verification email link
- Click link or use: `/api/v1/verify-email/`

### Manually Verify User:
```bash
python manage.py shell
```

```python
from django.contrib.auth import get_user_model
User = get_user_model()

user = User.objects.get(username='username')
user.email_verified = True
user.save()

print("User email verified!")
```

---

## Password Reset Flow

### User Forgets Password:

1. **Request Reset**:
   ```bash
   POST /api/v1/password-reset-request/
   
   {"email": "admin@example.com"}
   ```

2. **Check Email**: User receives reset link (if email configured)

3. **Reset Password**:
   ```bash
   POST /api/v1/password-reset/
   
   {
     "user_id": 1,
     "token": "reset_token_from_email",
     "new_password": "NewPassword123!"
   }
   ```

---

## Testing Checklist

Before going to production, test:

- [ ] Can login as admin with admin123456
- [ ] Can login as other users with their passwords
- [ ] Can see user role and permissions
- [ ] Can access dashboard after login
- [ ] Can logout successfully
- [ ] Token refresh works
- [ ] Email verification works (for non-admin)
- [ ] Password change works
- [ ] Password reset flow works
- [ ] Audit logs record all login attempts

---

## AWS Production Setup

### Create Production Superuser

When deploying to AWS:

```bash
# SSH into EC2 instance
ssh -i your-key.pem ec2-user@your-instance-ip

# Navigate to project
cd /path/to/crm_backend

# Run Django
python manage.py createsuperuser
# Username: admin
# Email: admin@your-domain.com
# Password: Create a STRONG password (25+ chars recommended)
```

### Set Environment Variable
```bash
# In /etc/environment or .env file on EC2

ADMIN_PASSWORD="YourVerySecurePassword123!@#$%"
```

### Secure Password Generation (Recommended)
```bash
# Generate secure password
openssl rand -base64 32

# Example output: K3J8xL2mP9qR5wT6yU7zA8bC4dE1fG2h+I3j=
```

---

## Troubleshooting Login Issues

### Issue: "Invalid credentials"

**Check 1: User Exists**
```bash
python manage.py shell
from django.contrib.auth import get_user_model
User = get_user_model()
print(User.objects.filter(username='admin').exists())
# Should print: True
```

**Check 2: Password is Correct**
```bash
python manage.py shell
from django.contrib.auth import authenticate
auth = authenticate(username='admin', password='admin123456')
print("Valid!" if auth else "Invalid!")
```

**Check 3: User is Active**
```bash
python manage.py shell
from django.contrib.auth import get_user_model
User = get_user_model()
user = User.objects.get(username='admin')
print(f"Is active: {user.is_active}")
```

**Fix: Reset Password**
```bash
python manage.py shell
from django.contrib.auth import get_user_model
User = get_user_model()
user = User.objects.get(username='admin')
user.set_password('NewPassword123!')
user.save()
print("Password reset successfully")
```

---

## Security Notes

⚠️ **BEFORE PRODUCTION**:

1. Change all passwords from defaults
2. Use passwords with 25+ characters for production
3. Enable 2FA for admin accounts (when implemented)
4. Regularly rotate passwords
5. Monitor failed login attempts
6. Keep audit logs
7. Never commit credentials to Git
8. Use AWS Secrets Manager for sensitive data

---

**Last Updated**: 2026-07-27
**Status**: ✅ All Users Ready for Login
