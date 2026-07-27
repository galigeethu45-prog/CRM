# AWS Production Login Issue - Diagnosis & Fix

## Problem Statement

✅ **Django Admin Login**: WORKS (`https://salespulse.arraafiinfotech.com/admin/`)
❌ **React Frontend Login**: FAILS (`https://salespulse.arraafiinfotech.com/`)

**Root Cause**: The new `LoginView` code changes are NOT deployed to production AWS server.

---

## Issue Analysis

### What's Happening

1. **Django Admin** uses Django's built-in session authentication → Works ✓
2. **React Frontend** tries to call `/api/v1/login/` endpoint → Fails ✗

### Likely Causes (in order of probability)

#### 1. **New Code Not Deployed** (MOST LIKELY)
The `LoginView` we just created exists only on your local machine. Your AWS EC2 instance still has the old code without this endpoint.

**Test This**:
```bash
# SSH into your EC2 instance
ssh -i your-key.pem ubuntu@your-ec2-ip

# Check if LoginView exists in production
cd /path/to/your/crm_backend
grep -r "class LoginView" core/auth_views.py

# If you get "No such file" or nothing found → CODE NOT DEPLOYED
```

#### 2. **Endpoint Not Accessible**
The `/api/v1/login/` endpoint might not be registered in production.

**Test This**:
```bash
# From your local machine, test if endpoint exists
curl -X POST https://salespulse.arraafiinfotech.com/api/v1/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test"}'

# If you get 404 Not Found → ENDPOINT MISSING
# If you get 401/403 → ENDPOINT EXISTS (good!)
```

#### 3. **CORS Configuration**
CORS might be blocking requests from React frontend to Django backend.

**Symptoms**:
- Browser console shows: `CORS policy: No 'Access-Control-Allow-Origin' header`
- Django admin works (same domain)
- Frontend API calls fail

#### 4. **Frontend Environment Variable**
Frontend might be calling wrong API URL.

**Check**:
```javascript
// In browser console on https://salespulse.arraafiinfotech.com
console.log(import.meta.env.VITE_API_BASE_URL)
// Should be: https://salespulse.arraafiinfotech.com/api/v1/
```

---

## Solution: Deploy Code to AWS Production

### Step 1: Verify What Needs to be Deployed

**Backend Files** (need to be on EC2):
- `crm_backend/core/auth_views.py` (modified - added LoginView)
- `crm_backend/core/urls.py` (modified - added login route)

**Frontend Files** (need to be rebuilt):
- `frontend/src/store/authStore.js` (modified - new endpoint)

### Step 2: Deploy Backend to AWS EC2

```bash
# SSH into your EC2 instance
ssh -i your-key.pem ubuntu@ec2-xx-xx-xx-xx.compute.amazonaws.com

# Navigate to your project
cd /home/ubuntu/CRM1  # Or wherever your code is

# Pull latest changes from Git
git pull origin main  # Or your branch name

# If you haven't pushed to Git yet, manually copy files:
# Option A: Use SCP from local machine
# scp -i your-key.pem crm_backend/core/auth_views.py ubuntu@your-ec2:/home/ubuntu/CRM1/crm_backend/core/
# scp -i your-key.pem crm_backend/core/urls.py ubuntu@your-ec2:/home/ubuntu/CRM1/crm_backend/core/

# Restart Django service
sudo systemctl restart gunicorn
# Or if using different setup:
# sudo supervisorctl restart crm
# Or kill and restart: pkill gunicorn && gunicorn ...

# Check if it's running
sudo systemctl status gunicorn
```

### Step 3: Deploy Frontend

```bash
# On your local machine, build the frontend
cd frontend
npm run build

# This creates a 'dist' folder with optimized React build

# Copy to EC2
scp -i your-key.pem -r dist/* ubuntu@your-ec2:/var/www/crm/html/
# Or wherever your Nginx serves static files from

# Restart Nginx
ssh -i your-key.pem ubuntu@your-ec2
sudo systemctl restart nginx
```

### Step 4: Verify Deployment

```bash
# Test the login endpoint exists
curl -X POST https://salespulse.arraafiinfotech.com/api/v1/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"your_superuser","password":"your_password"}'

# Expected: JSON response with access/refresh tokens
# If 404: Backend not deployed correctly
# If 500: Check Django logs
```

---

## Alternative: Quick Test Without Full Deployment

If you want to test if this solves the issue before full deployment:

### Option 1: Use the Legacy Token Endpoint

Temporarily change frontend to use the old working endpoint:

**File**: `frontend/src/store/authStore.js`

```javascript
// Change this:
const response = await axios.post(`${API_BASE_URL}login/`, {

// Back to:
const response = await axios.post(`${API_BASE_URL}token/`, {
    username: email,
    password: password
    // Remove the "email: email" line
});
```

**Rebuild and redeploy frontend**:
```bash
cd frontend
npm run build
# Copy dist folder to EC2
```

This will use the default JWT endpoint that should already work in production.

---

## Root Cause: Django Session vs JWT Authentication

### Why Django Admin Works but React Doesn't

**Django Admin**:
```
Browser → /admin/
└─> Django Session Auth (Cookie-based)
    └─> Works with createsuperuser password
```

**React Frontend**:
```
Browser → React App → /api/v1/login/
└─> JWT Token Auth
    └─> Requires proper endpoint + CORS
```

They use **different authentication systems**:
- Django admin = Session authentication (cookies)
- React API = Token authentication (JWT)

Both can use the SAME user credentials, but they authenticate differently!

---

## Step-by-Step AWS Production Fix

### 1. SSH into Your EC2 Server

```bash
ssh -i /path/to/your-key.pem ubuntu@your-ec2-instance
```

### 2. Navigate to Your Project

```bash
cd /home/ubuntu/CRM1  # Or your project path
ls -la  # Verify you're in the right place
```

### 3. Check Current Code

```bash
# Check if LoginView exists
grep -n "class LoginView" crm_backend/core/auth_views.py

# If nothing found, you need to update the file
```

### 4. Update Backend Code

**Option A: Via Git** (Recommended)
```bash
# Commit changes on local machine first
git add crm_backend/core/auth_views.py
git add crm_backend/core/urls.py
git commit -m "Add custom LoginView for production"
git push origin main

# Then on EC2:
git pull origin main
```

**Option B: Manual File Copy**
```bash
# On your local machine:
scp -i your-key.pem crm_backend/core/auth_views.py ubuntu@your-ec2:/home/ubuntu/CRM1/crm_backend/core/
scp -i your-key.pem crm_backend/core/urls.py ubuntu@your-ec2:/home/ubuntu/CRM1/crm_backend/core/
```

### 5. Restart Django Service

```bash
# Find out how Django is running
ps aux | grep gunicorn
# or
ps aux | grep uwsgi
# or
sudo systemctl list-units | grep crm

# Restart it
sudo systemctl restart gunicorn
# or
sudo systemctl restart crm-backend
# or
sudo supervisorctl restart crm
```

### 6. Update Frontend

**On local machine**:
```bash
cd frontend
npm run build
```

**Copy to EC2**:
```bash
# Find where Nginx serves files from
ssh -i your-key.pem ubuntu@your-ec2
cat /etc/nginx/sites-available/default | grep root

# Usually something like:
# /var/www/html
# /var/www/crm
# /home/ubuntu/CRM1/frontend/dist

# Copy built files
scp -i your-key.pem -r dist/* ubuntu@your-ec2:/var/www/html/
```

**Restart Nginx**:
```bash
sudo systemctl restart nginx
```

### 7. Test Production Login

Open browser:
```
https://salespulse.arraafiinfotech.com
```

Try to login with your superuser credentials.

---

## Checking Django Logs for Errors

```bash
# On EC2, check logs
sudo journalctl -u gunicorn -f
# or
tail -f /var/log/crm/error.log
# or
tail -f /var/log/nginx/error.log
```

Look for:
- 404 errors → Endpoint not registered
- 500 errors → Code error in LoginView
- CORS errors → CORS configuration issue

---

## CORS Configuration Check

**File**: `crm_backend/crm_backend/settings.py`

Make sure production has:

```python
# Should include your domain
CORS_ALLOWED_ORIGINS = [
    'https://salespulse.arraafiinfotech.com',
]

# Or if using wildcard (not recommended for production):
CORS_ALLOW_ALL_ORIGINS = True  # Only for testing!
```

**After changing settings**:
```bash
sudo systemctl restart gunicorn
```

---

## Environment Variables Check

**On EC2**, verify `.env` file:

```bash
cd /home/ubuntu/CRM1/crm_backend
cat .env | grep -E "DEBUG|ALLOWED_HOSTS|CORS"
```

Should have:
```
DEBUG=False
ALLOWED_HOSTS=salespulse.arraafiinfotech.com,www.salespulse.arraafiinfotech.com
CORS_ALLOWED_ORIGINS=https://salespulse.arraafiinfotech.com
```

---

## Quick Diagnostic Commands

Run these on your EC2 to diagnose:

```bash
# 1. Check if Django is running
ps aux | grep gunicorn

# 2. Check if ports are open
sudo netstat -tlnp | grep :8000

# 3. Test Django endpoint locally on EC2
curl http://localhost:8000/api/v1/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"yourpass"}'

# 4. Check Nginx configuration
sudo nginx -t

# 5. Check Django logs
sudo journalctl -u gunicorn --since "1 hour ago"
```

---

## If Still Not Working: Nuclear Option

If nothing works, do a full redeployment:

```bash
# On EC2
cd /home/ubuntu/CRM1

# Backup current code
cp -r crm_backend crm_backend.backup

# Pull fresh code
git pull --force origin main

# Restart everything
sudo systemctl restart gunicorn
sudo systemctl restart nginx
sudo systemctl restart postgresql  # If using PostgreSQL
```

---

## Security Note for Production

Once working, make sure to:

1. Change default passwords
2. Set `DEBUG=False` in `.env`
3. Use strong `SECRET_KEY`
4. Enable HTTPS only
5. Restrict CORS to your domain
6. Set up rate limiting
7. Enable firewall rules

---

## Summary of What to Do RIGHT NOW

1. **SSH into your EC2 instance**
2. **Check if the new code is there** (`grep "class LoginView" crm_backend/core/auth_views.py`)
3. **If not found**: Copy the updated files or git pull
4. **Restart Django** (gunicorn/uwsgi)
5. **Test the endpoint** with curl
6. **Update frontend if needed** and rebuild
7. **Try logging in again**

**The root issue is**: Your production server doesn't have the new LoginView code yet!

---

Need help with any specific step? Let me know which deployment method you're using (Git, FTP, SCP, etc.) and I'll give you exact commands!
