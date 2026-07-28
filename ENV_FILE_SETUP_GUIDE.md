# Environment Files Setup Guide

## Understanding Environment Files

### Files in Git (Safe to Commit):
✅ `.env.example` - Template files with placeholder values (COMMITTED)
✅ Source code files

### Files NOT in Git (Never Commit):
❌ `.env` - Actual environment variables with real secrets (IGNORED)
❌ `.env.production` - Production environment variables (IGNORED)
❌ `.env.local` - Any .env variants (IGNORED)

## Current Setup

### Backend (.env files):
- **Tracked in Git**: `crm_backend/.env.example` ✅
- **Not tracked**: `crm_backend/.env` ✅

### Frontend (.env files):
- **Tracked in Git**: `frontend/.env.example` ✅
- **Not tracked**: `frontend/.env` ✅
- **Not tracked**: `frontend/.env.production` ✅

## How to Deploy to EC2

### Step 1: Push Code to GitHub (Localhost)
```bash
git add .
git commit -m "Your changes"
git push origin main
```

### Step 2: Pull Code on EC2
```bash
# SSH into EC2
ssh your-ec2-instance

# Navigate to project
cd /path/to/CRM1

# Pull latest code
git pull origin main
```

### Step 3: Create Environment Files on EC2 (ONE TIME ONLY)

#### Backend .env file:
```bash
# Navigate to backend
cd crm_backend

# Create .env from example
cp .env.example .env

# Edit with production values
nano .env
```

**Edit these values:**
```env
DEBUG=False
SECRET_KEY=your-very-long-random-secret-key-here
ALLOWED_HOSTS=salespulse.arraafiinfotech.com,your-ec2-ip

DATABASE_NAME=your_db_name
DATABASE_USER=your_db_user
DATABASE_PASSWORD=your_db_password

# Email settings (if needed)
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-email-app-password
```

#### Frontend .env.production file:
```bash
# Navigate to frontend
cd ../frontend

# Create production env file
nano .env.production
```

**Add this:**
```env
VITE_API_BASE_URL=https://salespulse.arraafiinfotech.com/api/v1/
```

### Step 4: Build Frontend
```bash
# Still in frontend folder
npm run build
```

### Step 5: Restart Backend
```bash
cd ../crm_backend
sudo systemctl restart gunicorn
sudo systemctl restart nginx
```

## After Initial Setup

Once you've created `.env` and `.env.production` on EC2, you **DON'T need to create them again**!

### Regular Deployment Process:
```bash
# On EC2
cd /path/to/CRM1
git pull origin main
cd frontend
npm run build
cd ../crm_backend
sudo systemctl restart gunicorn
```

**Your .env files stay intact!** Git ignores them, so they won't be overwritten.

## If You Need to Update Environment Variables

### Update Backend Environment:
```bash
# SSH into EC2
cd /path/to/CRM1/crm_backend
nano .env
# Make your changes
# Save and exit
sudo systemctl restart gunicorn
```

### Update Frontend Environment:
```bash
# SSH into EC2
cd /path/to/CRM1/frontend
nano .env.production
# Make your changes
# Save and exit
npm run build
sudo systemctl restart nginx
```

## Troubleshooting

### Problem: "Git shows .env files as modified"
**Solution:**
```bash
# Check what's tracked
git ls-files | grep .env

# If .env files appear (except .example files):
git rm --cached path/to/.env
git rm --cached path/to/.env.production

# Commit the removal
git commit -m "Remove env files from git tracking"
git push
```

### Problem: "Lost .env file on EC2 after git pull"
**Cause:** You committed .env file to git, then deleted it, so git deleted it on EC2 too.

**Solution:**
```bash
# Recreate from example
cp .env.example .env
nano .env
# Add your production values
```

### Problem: "Frontend shows 'Cannot reach server'"
**Cause:** `.env.production` has wrong API URL or doesn't exist.

**Solution:**
```bash
cd frontend
nano .env.production

# Ensure it has:
VITE_API_BASE_URL=https://salespulse.arraafiinfotech.com/api/v1/

# Rebuild
npm run build
```

## Best Practices

✅ **DO:**
- Keep `.env.example` files updated with new variables (without real values)
- Create actual `.env` files directly on each server (localhost, EC2)
- Use different values for localhost vs production
- Commit `.env.example` files
- Document any new environment variables

❌ **DON'T:**
- Never commit actual `.env` files
- Never commit `.env.production` files
- Never push secrets/passwords to GitHub
- Never share `.env` files in chat/email

## Quick Reference

### Localhost (Development):
- `crm_backend/.env` → Points to localhost:8000
- `frontend/.env` → Points to http://127.0.0.1:8000/api/v1/

### EC2 (Production):
- `crm_backend/.env` → Production database, DEBUG=False
- `frontend/.env.production` → Points to https://salespulse.arraafiinfotech.com/api/v1/

### Committed to Git:
- `crm_backend/.env.example`
- `frontend/.env.example`

## Current Git Status

After running the fix commands, Git now:
- ✅ Tracks `.env.example` files
- ❌ Ignores all `.env` and `.env.production` files
- ✅ Your local files remain untouched
- ✅ Future git pulls won't affect your .env files
