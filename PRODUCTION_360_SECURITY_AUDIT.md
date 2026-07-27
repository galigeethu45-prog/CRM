# Production 360° Security & Issues Audit

## Complete Analysis: Why Login Works in Admin but Not in React

---

## Issue #1: Code Deployment Gap ⚠️ (PRIMARY ISSUE)

### Problem
The new `LoginView` code exists only on your local machine, NOT on AWS production.

### Impact
- Django admin works (uses old built-in session auth)
- React login fails (needs new JWT endpoint)

### Solution
Deploy the new files to EC2:
- `crm_backend/core/auth_views.py`
- `crm_backend/core/urls.py`
- `frontend/src/store/authStore.js`

### How to Fix
```bash
# SSH to EC2
ssh -i your-key.pem ubuntu@your-ec2-ip

# Pull or copy files
cd /home/ubuntu/CRM1
git pull origin main  # Or use SCP

# Restart services
sudo systemctl restart gunicorn
sudo systemctl restart nginx
```

---

## Issue #2: Authentication System Mismatch 🔐

### Problem
Django has **TWO separate authentication systems** running:

| System | Used By | Type | Works? |
|--------|---------|------|--------|
| Session Auth | Django Admin | Cookie-based | ✅ Yes |
| JWT Token Auth | React Frontend | Token-based | ❌ No (not deployed) |

### Why Admin Works But React Doesn't
```
Django Admin Login Flow:
Browser → POST /admin/login/
└─> Django.contrib.auth (built-in)
    └─> Session cookie created
        └─> Works with any User.objects.create_superuser()

React Frontend Login Flow:  
Browser → POST /api/v1/login/
└─> Custom LoginView (YOUR CODE)
    └─> JWT tokens generated
        └─> ONLY works if deployed!
```

### Solution
Both auth systems can coexist. Deploy the JWT endpoint code.

---

## Issue #3: CORS Configuration 🌐

### Problem
Browser blocks React → Django API calls if CORS not configured.

### Symptoms
- Browser console: `CORS policy: No 'Access-Control-Allow-Origin' header`
- Admin works (same-origin, no CORS needed)
- API calls fail

### Check Production CORS
```bash
# On EC2
cd /home/ubuntu/CRM1/crm_backend
cat .env | grep CORS
```

### Required Settings
```bash
# In .env or settings.py
CORS_ALLOWED_ORIGINS=https://salespulse.arraafiinfotech.com
ALLOWED_HOSTS=salespulse.arraafiinfotech.com,www.salespulse.arraafiinfotech.com
```

### If Using Environment Variable in settings.py
```python
# settings.py should have:
CORS_ALLOWED_ORIGINS = os.environ.get(
    'CORS_ALLOWED_ORIGINS',
    'http://localhost:5173'
).split(',')
```

### Test CORS
```bash
# From your local machine
curl -I https://salespulse.arraafiinfotech.com/api/v1/login/ \
  -H "Origin: https://salespulse.arraafiinfotech.com"

# Should see header:
# Access-Control-Allow-Origin: https://salespulse.arraafiinfotech.com
```

---

## Issue #4: Nginx Proxy Configuration 🔄

### Problem
Nginx might not be proxying `/api/v1/login/` to Django backend.

### Check Nginx Config
```bash
sudo cat /etc/nginx/sites-available/default
# or
sudo cat /etc/nginx/sites-available/salespulse
```

### Required Configuration
```nginx
server {
    listen 80;
    listen 443 ssl;
    server_name salespulse.arraafiinfotech.com;
    
    # Frontend (React build)
    location / {
        root /var/www/html;
        try_files $uri $uri/ /index.html;
    }
    
    # Backend API (Django)
    location /api/ {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Django Admin
    location /admin/ {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    # Django Static Files
    location /static/ {
        alias /home/ubuntu/CRM1/crm_backend/staticfiles/;
    }
}
```

### Test Nginx Config
```bash
sudo nginx -t
# Should say: "syntax is ok"

# If ok, restart
sudo systemctl restart nginx
```

---

## Issue #5: Environment Variables Mismatch 🔧

### Problem
React frontend might be calling wrong API URL.

### Check Frontend .env
On EC2, check if frontend has correct env:
```bash
# Check what was built into the React app
cd /var/www/html  # Or wherever frontend is deployed
grep -r "VITE_API_BASE_URL" . 2>/dev/null
```

### Required Frontend .env
```bash
# frontend/.env (before building)
VITE_API_BASE_URL=https://salespulse.arraafiinfotech.com/api/v1/
```

### Check in Browser
Open browser console on your production site:
```javascript
// Should be production URL, not localhost
console.log(import.meta.env.VITE_API_BASE_URL)
```

---

## Issue #6: SSL/HTTPS Certificate 🔒

### Problem
Mixed content errors if API uses HTTP but frontend uses HTTPS.

### Check SSL Certificate
```bash
curl -I https://salespulse.arraafiinfotech.com
# Should show: HTTP/2 200 OK (not error)

# Check certificate
echo | openssl s_client -connect salespulse.arraafiinfotech.com:443 2>/dev/null | openssl x509 -noout -dates
```

### Required Settings for HTTPS
```python
# settings.py (when DEBUG=False)
SECURE_SSL_REDIRECT = True
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
```

---

## Issue #7: Password Hashing Mismatch 🔑

### Problem
If production uses different password hasher than local.

### Check Password Hashers
```bash
cd /home/ubuntu/CRM1/crm_backend
python3 manage.py shell
```

```python
from django.contrib.auth import get_user_model
User = get_user_model()

user = User.objects.get(username='your_username')
print(f"Password hash: {user.password[:50]}...")
print(f"Has usable password: {user.has_usable_password()}")

# Should start with: argon2$, pbkdf2_, bcrypt$, or similar
# Should NOT be: !unusable or empty
```

### Fix Unusable Password
```python
user.set_password('YourPassword123!')
user.save()
print("Password reset!")
```

---

## Issue #8: Database Connection 🗄️

### Problem
Production might be using different database than expected.

### Check Database Connection
```bash
cd /home/ubuntu/CRM1/crm_backend
python3 manage.py dbshell
# Should connect to database

# List tables
.tables  # SQLite
\dt      # PostgreSQL

# Check users
SELECT username, email, is_active FROM core_user;

.exit or \q
```

### Verify Database in Use
```bash
python3 manage.py shell
```

```python
from django.conf import settings
print(f"Database: {settings.DATABASES['default']['ENGINE']}")
print(f"Name: {settings.DATABASES['default']['NAME']}")
```

---

## Issue #9: Python/Django Version Mismatch 🐍

### Problem
Production might have different Python/Django versions.

### Check Versions
```bash
# On EC2
python3 --version
pip3 list | grep -i django
pip3 list | grep -i djangorestframework
pip3 list | grep -i simplejwt
```

### Required Versions (from requirements.txt)
```
Django>=4.2.0
djangorestframework>=3.14.0
djangorestframework-simplejwt>=5.2.0
```

### Update if Needed
```bash
cd /home/ubuntu/CRM1/crm_backend
pip3 install -r requirements.txt --upgrade
sudo systemctl restart gunicorn
```

---

## Issue #10: Firewall/Security Groups 🛡️

### Problem
AWS Security Groups might block API requests.

### Check AWS Security Group
Go to AWS Console → EC2 → Security Groups

**Required Inbound Rules**:
| Type | Port | Source |
|------|------|--------|
| HTTP | 80 | 0.0.0.0/0 |
| HTTPS | 443 | 0.0.0.0/0 |
| SSH | 22 | Your IP |

### Check EC2 Firewall
```bash
sudo ufw status
# If active, should allow 80, 443, 8000
```

---

## Security Vulnerabilities to Fix 🚨

### 1. Debug Mode in Production
```bash
# .env MUST have:
DEBUG=False
```

### 2. Exposed Secret Key
```bash
# .env MUST have strong random key:
SECRET_KEY=<50+ random characters>

# Generate new one:
python3 -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

### 3. Weak Passwords
```python
# Set strong passwords for all users
python3 manage.py shell
from django.contrib.auth import get_user_model
User = get_user_model()

for user in User.objects.all():
    if not user.has_usable_password():
        user.set_password('TempPass123!')  # Force reset
        user.save()
```

### 4. No Rate Limiting
Install and configure:
```bash
pip3 install django-ratelimit
```

### 5. CORS Too Permissive
```python
# settings.py - DO NOT USE:
CORS_ALLOW_ALL_ORIGINS = True  # ❌ DANGEROUS

# USE THIS:
CORS_ALLOWED_ORIGINS = [
    'https://salespulse.arraafiinfotech.com',
]  # ✅ SAFE
```

### 6. Missing Security Headers
```python
# settings.py for production:
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = 'DENY'
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True
```

### 7. Exposed Admin Panel
```nginx
# Nginx - Restrict admin access
location /admin/ {
    allow YOUR_OFFICE_IP;
    deny all;
    proxy_pass http://localhost:8000;
}
```

### 8. No Request Size Limit
```nginx
# Nginx - Limit request size
client_max_body_size 10M;
```

### 9. SQL Injection Prevention
✅ Django ORM prevents this by default
❌ Don't use raw SQL queries without parameterization

### 10. XSS Prevention  
✅ Django templates auto-escape by default
✅ React auto-escapes JSX

---

## Complete Production Checklist ✅

Before considering production secure and working:

### Deployment
- [ ] New code deployed to EC2
- [ ] Gunicorn/uWSGI restarted
- [ ] Nginx restarted
- [ ] Frontend rebuilt and deployed
- [ ] Static files collected: `python3 manage.py collectstatic`
- [ ] Migrations applied: `python3 manage.py migrate`

### Configuration
- [ ] DEBUG=False in .env
- [ ] Strong SECRET_KEY set
- [ ] ALLOWED_HOSTS configured
- [ ] CORS_ALLOWED_ORIGINS configured
- [ ] Database connection working
- [ ] SSL certificate valid

### Authentication
- [ ] All users have usable passwords
- [ ] Email verification configured (or bypassed for admins)
- [ ] JWT tokens working
- [ ] Session authentication working (admin)
- [ ] Login endpoint returning tokens

### Security
- [ ] Firewall configured (ufw or AWS Security Groups)
- [ ] Rate limiting enabled
- [ ] Security headers configured
- [ ] Admin panel access restricted
- [ ] Strong passwords enforced
- [ ] HTTPS redirect enabled
- [ ] HSTS enabled

### Testing
- [ ] Can login via Django admin
- [ ] Can login via React frontend
- [ ] API returns proper CORS headers
- [ ] JWT tokens refresh correctly
- [ ] Logout works
- [ ] Password reset works (if configured)

### Monitoring
- [ ] Django logs configured
- [ ] Nginx logs being written
- [ ] Error monitoring set up
- [ ] Uptime monitoring configured
- [ ] Database backups scheduled

---

## Emergency Rollback Plan 🚨

If production breaks after deployment:

### 1. Restore Code
```bash
cd /home/ubuntu/CRM1
git reset --hard HEAD~1  # Go back one commit
sudo systemctl restart gunicorn
```

### 2. Restore Database
```bash
# If you backed up:
cp backup_database.db /home/ubuntu/CRM1/crm_backend/db.sqlite3
# or restore PostgreSQL dump
```

### 3. Use Legacy Token Endpoint Temporarily
```bash
# On EC2, edit frontend code:
cd /var/www/html
# Change login/ back to token/ in JavaScript files
# Or rebuild from backup
```

---

## Final Diagnosis Commands

Run these on production to diagnose current state:

```bash
echo "=== CODE CHECK ==="
grep -c "class LoginView" /home/ubuntu/CRM1/crm_backend/core/auth_views.py

echo "=== SERVICE CHECK ==="
sudo systemctl status gunicorn | grep Active
sudo systemctl status nginx | grep Active

echo "=== ENDPOINT CHECK ==="
curl -s -o /dev/null -w "%{http_code}" http://localhost:8000/api/v1/login/

echo "=== CORS CHECK ==="
grep CORS /home/ubuntu/CRM1/crm_backend/.env

echo "=== DATABASE CHECK ==="
cd /home/ubuntu/CRM1/crm_backend && python3 manage.py shell -c "from django.contrib.auth import get_user_model; User=get_user_model(); print(f'Users: {User.objects.count()}')"

echo "=== SSL CHECK ==="
echo | openssl s_client -connect salespulse.arraafiinfotech.com:443 2>/dev/null | grep "Verify return code"
```

---

## Next Steps

1. **Deploy the code** using `AWS_SIMPLE_FIX_STEPS.md`
2. **Run diagnostic** using `PRODUCTION_DEBUG_COMMANDS.sh`
3. **Secure the system** using this audit checklist
4. **Test thoroughly** before announcing production is ready
5. **Set up monitoring** to catch future issues early

---

**Bottom Line**: Your credentials are fine. Django admin works. The issue is that the JWT login endpoint code isn't deployed to AWS yet!
