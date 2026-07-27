# Simple AWS Production Login Fix - Step by Step

## Your Situation
- ✅ Django Admin works: `https://salespulse.arraafiinfotech.com/admin/` 
- ❌ React Login fails: `https://salespulse.arraafiinfotech.com/`

## Why This Happens
Django admin and React frontend use **different authentication methods**:
- Django admin = Session cookies (built-in)
- React frontend = JWT tokens (needs our custom endpoint)

The **new code with LoginView is only on your local machine**, not on AWS!

---

## Quick Fix (5 Minutes)

### Step 1: Connect to Your AWS Server
```bash
ssh -i /path/to/your-key.pem ubuntu@your-ec2-ip
# Or use AWS Systems Manager Session Manager
```

### Step 2: Go to Your Project Folder
```bash
cd /home/ubuntu/CRM1
# Or wherever you have the project
# Use: ls to verify you see crm_backend and frontend folders
```

### Step 3: Check if New Code is There
```bash
grep "class LoginView" crm_backend/core/auth_views.py
```

**If you see the LoginView class**: Code is there, skip to Step 5  
**If you see "No such file or directory"**: Continue to Step 4

### Step 4: Deploy the New Code

**Option A - Using Git (If you committed)**:
```bash
git status
git pull origin main
```

**Option B - Copy Files from Local Machine**:
On your LOCAL Windows machine, open PowerShell:
```powershell
# Copy auth_views.py
scp -i C:\path\to\your-key.pem C:\Users\HP\OneDrive\Desktop\CRM1\crm_backend\core\auth_views.py ubuntu@your-ec2-ip:/home/ubuntu/CRM1/crm_backend/core/

# Copy urls.py  
scp -i C:\path\to\your-key.pem C:\Users\HP\OneDrive\Desktop\CRM1\crm_backend\core\urls.py ubuntu@your-ec2-ip:/home/ubuntu/CRM1/crm_backend/core/

# Copy authStore.js
scp -i C:\path\to\your-key.pem C:\Users\HP\OneDrive\Desktop\CRM1\frontend\src\store\authStore.js ubuntu@your-ec2-ip:/home/ubuntu/CRM1/frontend/src/store/
```

### Step 5: Restart Django
Back on EC2:
```bash
sudo systemctl restart gunicorn
# Wait 5 seconds
sudo systemctl status gunicorn
# Should say "active (running)"
```

If gunicorn command not found, try:
```bash
sudo systemctl list-units | grep crm
# This shows you the actual service name
# Then restart that service
```

### Step 6: Rebuild Frontend (if you copied authStore.js)
```bash
cd /home/ubuntu/CRM1/frontend
npm run build

# Copy built files to where Nginx serves them
sudo cp -r dist/* /var/www/html/
# Or wherever your Nginx root is
```

### Step 7: Restart Nginx
```bash
sudo systemctl restart nginx
```

### Step 8: Test!
Go to: `https://salespulse.arraafiinfotech.com`

Try to login with your superuser credentials.

---

## If It Still Doesn't Work

### Test 1: Is the endpoint there?
```bash
# On EC2, run:
curl -X POST http://localhost:8000/api/v1/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"wrongpass"}'
```

**Good response** (means endpoint exists):
```json
{"error":"Invalid credentials..."}
```

**Bad response** (means endpoint missing):
```html
404 Not Found
```

If 404, the code isn't deployed properly.

### Test 2: Can the superuser authenticate?
```bash
cd /home/ubuntu/CRM1/crm_backend
python3 manage.py shell
```

Then in Python shell:
```python
from django.contrib.auth import authenticate, get_user_model
User = get_user_model()

# List all users
for u in User.objects.all():
    print(f"{u.username}: active={u.is_active}, has_password={u.has_usable_password()}")

# Test authentication (use YOUR actual password)
auth = authenticate(username='your_username', password='your_actual_password')
if auth:
    print("✓ Authentication works!")
else:
    print("✗ Authentication failed - password might be wrong")
    
exit()
```

### Test 3: Reset Password if Needed
If authentication failed above:
```python
python3 manage.py shell
```

```python
from django.contrib.auth import get_user_model
User = get_user_model()

user = User.objects.get(username='your_username')
user.set_password('YourNewPassword123!')
user.email_verified = True
user.save()
print("Password reset!")
exit()
```

---

## Common Issues & Fixes

### Issue 1: "Connection refused" or "502 Bad Gateway"
**Fix**: Django isn't running
```bash
sudo systemctl start gunicorn
sudo systemctl enable gunicorn  # Start on boot
```

### Issue 2: CORS errors in browser console
**Fix**: Update `.env` file
```bash
cd /home/ubuntu/CRM1/crm_backend
nano .env
```

Add/update:
```
CORS_ALLOWED_ORIGINS=https://salespulse.arraafiinfotech.com
ALLOWED_HOSTS=salespulse.arraafiinfotech.com,www.salespulse.arraafiinfotech.com
```

Save (Ctrl+O, Enter, Ctrl+X) and restart:
```bash
sudo systemctl restart gunicorn
```

### Issue 3: Frontend shows "Invalid credentials" but password is correct
**Cause**: Frontend might be hitting wrong URL or old code

**Fix**: Check browser console (F12) for actual error
Look for:
- CORS errors
- 404 errors  
- 500 errors

### Issue 4: Nginx 404 for /api/v1/login/
**Fix**: Check Nginx proxy configuration
```bash
sudo nano /etc/nginx/sites-available/default
```

Should have something like:
```nginx
location /api/ {
    proxy_pass http://localhost:8000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
}
```

Save and restart:
```bash
sudo nginx -t  # Test config
sudo systemctl restart nginx
```

---

## Nuclear Option: Full Redeployment

If nothing works, do a complete redeployment:

```bash
# SSH to EC2
cd /home/ubuntu/CRM1

# Backup
sudo tar -czf backup_$(date +%Y%m%d_%H%M%S).tar.gz crm_backend frontend

# Pull latest code (if using Git)
git fetch --all
git reset --hard origin/main

# Or manually copy all files from local to EC2

# Restart everything
sudo systemctl restart gunicorn
sudo systemctl restart nginx

# Check status
sudo systemctl status gunicorn
sudo systemctl status nginx
```

---

## Verify Deployment Checklist

Run these commands to verify everything:

```bash
# 1. Code is there
grep "class LoginView" crm_backend/core/auth_views.py
# Should show the LoginView class

# 2. Django is running
sudo systemctl status gunicorn
# Should say "active (running)"

# 3. Endpoint responds
curl -s http://localhost:8000/api/v1/login/ | head -5
# Should NOT be 404

# 4. Public URL works  
curl -s https://salespulse.arraafiinfotech.com/api/v1/login/ | head -5
# Should NOT be 404

# 5. Nginx is proxying correctly
sudo nginx -t
# Should say "syntax is ok"
```

All checks pass? Try logging in again!

---

## Still Need Help?

If it's still not working, gather this info:

```bash
# Check Django logs
sudo journalctl -u gunicorn -n 50 --no-pager > /tmp/django_logs.txt

# Check Nginx logs  
sudo tail -100 /var/log/nginx/error.log > /tmp/nginx_errors.txt

# Check if endpoint exists
curl -v http://localhost:8000/api/v1/login/ 2>&1 | head -20 > /tmp/endpoint_test.txt

# Send me these 3 files
cat /tmp/django_logs.txt
cat /tmp/nginx_errors.txt  
cat /tmp/endpoint_test.txt
```

---

## What to Expect When Working

1. Go to `https://salespulse.arraafiinfotech.com`
2. Enter your superuser username
3. Enter your superuser password
4. Click "Sign In"
5. → You should see the dashboard!

The login uses JWT tokens, completely separate from Django admin session cookies.

---

## Prevention: Deploy Script

Create this file on EC2 to make future deployments easier:

```bash
nano /home/ubuntu/deploy.sh
```

```bash
#!/bin/bash
cd /home/ubuntu/CRM1
git pull origin main
cd crm_backend
python3 manage.py migrate
sudo systemctl restart gunicorn
cd ../frontend
npm run build
sudo cp -r dist/* /var/www/html/
sudo systemctl restart nginx
echo "Deployment complete!"
```

Make it executable:
```bash
chmod +x /home/ubuntu/deploy.sh
```

Future deployments:
```bash
./deploy.sh
```

---

## Summary

The issue is NOT with authentication or your credentials. The issue is that **the new code we created is not on your AWS server yet**. Once you deploy it using the steps above, login will work!

Your Django admin works because it uses a different authentication system that was already there.
