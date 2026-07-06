# AWS EC2 Deployment Guide - CRM Application

Complete step-by-step guide to deploy the Django + React CRM application on AWS EC2.

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [AWS Setup](#aws-setup)
3. [Server Configuration](#server-configuration)
4. [Database Setup](#database-setup)
5. [Backend Deployment](#backend-deployment)
6. [Frontend Deployment](#frontend-deployment)
7. [Nginx Configuration](#nginx-configuration)
8. [SSL Setup](#ssl-setup)
9. [Final Checks](#final-checks)
10. [Maintenance](#maintenance)

---

## 1. Prerequisites

### Local Machine
- AWS Account with billing enabled
- AWS CLI installed and configured
- SSH client (PuTTY for Windows, built-in for Mac/Linux)
- Git installed locally

### Domain (Optional but Recommended)
- Domain name purchased (e.g., from GoDaddy, Namecheap, AWS Route53)
- Access to DNS management

---

## 2. AWS Setup

### Step 1: Launch EC2 Instance

1. **Login to AWS Console**
   - Navigate to EC2 Dashboard
   - Click "Launch Instance"

2. **Configure Instance**
   ```
   Name: CRM-Production-Server
   
   AMI: Ubuntu Server 22.04 LTS (Free tier eligible)
   
   Instance Type: t3.medium (Recommended)
   - 2 vCPUs
   - 4 GB RAM
   - $0.0416/hour (~$30/month)
   
   Alternative (Smaller): t3.small
   - 2 vCPUs  
   - 2 GB RAM
   - $0.0208/hour (~$15/month)
   - Only for low-traffic sites
   ```

3. **Key Pair**
   - Create new key pair: `crm-production-key.pem`
   - Download and save securely
   - **IMPORTANT:** Never share or commit this file

4. **Network Settings**
   ```
   Auto-assign public IP: Enable
   
   Security Group: Create new
   Name: CRM-SG
   
   Rules:
   - SSH (22) - Your IP only
   - HTTP (80) - 0.0.0.0/0
   - HTTPS (443) - 0.0.0.0/0
   - Custom TCP (8000) - Your IP (for testing, remove later)
   ```

5. **Storage**
   ```
   Root Volume: 30 GB gp3 (General Purpose SSD)
   - Increase if you expect large media uploads
   ```

6. **Launch Instance**
   - Click "Launch Instance"
   - Wait for status to be "Running"
   - Note the Public IPv4 address

### Step 2: Elastic IP (Optional but Recommended)

1. Navigate to **EC2 → Elastic IPs**
2. Click "Allocate Elastic IP address"
3. Click "Allocate"
4. Select the IP → Actions → Associate Elastic IP address
5. Select your instance → Associate

**Why?** Elastic IP ensures your server's IP doesn't change if you restart the instance.

### Step 3: DNS Configuration (If you have a domain)

1. Go to your domain registrar (GoDaddy, Namecheap, etc.)
2. Add DNS records:
   ```
   Type: A Record
   Name: @ (or yourdomain.com)
   Value: <Your Elastic IP>
   TTL: 3600
   
   Type: A Record
   Name: www
   Value: <Your Elastic IP>
   TTL: 3600
   ```
3. Wait 5-30 minutes for DNS propagation

---

## 3. Server Configuration

### Step 1: Connect to EC2

#### Windows (Using PuTTY)
1. Convert .pem to .ppk using PuTTYgen
2. Open PuTTY
3. Host: `ubuntu@<your-ec2-public-ip>`
4. Auth: Load your .ppk file
5. Click "Open"

#### Mac/Linux
```bash
chmod 400 crm-production-key.pem
ssh -i crm-production-key.pem ubuntu@<your-ec2-public-ip>
```

### Step 2: Update System

```bash
sudo apt update && sudo apt upgrade -y
```

### Step 3: Install Required Software

```bash
# Python 3.11
sudo apt install -y python3.11 python3.11-venv python3-pip

# Node.js 20.x (LTS)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Redis
sudo apt install -y redis-server

# Nginx
sudo apt install -y nginx

# Other utilities
sudo apt install -y git curl wget unzip
```

### Step 4: Verify Installations

```bash
python3.11 --version    # Should show 3.11.x
node --version          # Should show v20.x.x
npm --version           # Should show 10.x.x
psql --version          # Should show PostgreSQL 14.x or higher
redis-cli --version     # Should show Redis 6.x or higher
nginx -v                # Should show nginx 1.x
```

---

## 4. Database Setup

### Step 1: Configure PostgreSQL

```bash
# Switch to postgres user
sudo -u postgres psql

# Inside PostgreSQL shell, create database and user
CREATE DATABASE crm_production;
CREATE USER crm_admin WITH PASSWORD 'your-strong-password-here';
ALTER ROLE crm_admin SET client_encoding TO 'utf8';
ALTER ROLE crm_admin SET default_transaction_isolation TO 'read committed';
ALTER ROLE crm_admin SET timezone TO 'UTC';
GRANT ALL PRIVILEGES ON DATABASE crm_production TO crm_admin;

# Exit PostgreSQL
\q
```

### Step 2: Configure Redis

```bash
# Edit Redis config
sudo nano /etc/redis/redis.conf

# Find and change:
supervised no  →  supervised systemd

# Save and exit (Ctrl+X, Y, Enter)

# Restart Redis
sudo systemctl restart redis
sudo systemctl enable redis

# Test Redis
redis-cli ping  # Should return "PONG"
```

---

## 5. Backend Deployment

### Step 1: Clone Repository

```bash
cd /home/ubuntu
git clone https://github.com/yourusername/your-crm-repo.git
cd your-crm-repo
```

**OR** Upload via SCP if repo is private:
```bash
# From your local machine
scp -i crm-production-key.pem -r C:\Users\HP\OneDrive\Desktop\CRM1 ubuntu@<ec2-ip>:/home/ubuntu/
```

### Step 2: Setup Python Environment

```bash
cd /home/ubuntu/CRM1/crm_backend

# Create virtual environment
python3.11 -m venv venv

# Activate it
source venv/bin/activate

# Upgrade pip
pip install --upgrade pip

# Install dependencies
pip install -r requirements.txt

# Install production server
pip install gunicorn psycopg2-binary
```

### Step 3: Create Production .env File

```bash
nano /home/ubuntu/CRM1/crm_backend/.env
```

**Paste this (replace with your values):**
```env
# Django Settings
SECRET_KEY=<generate-using-command-below>
DEBUG=False
ALLOWED_HOSTS=yourdomain.com,www.yourdomain.com,<ec2-ip>

# Database
DB_NAME=crm_production
DB_USER=crm_admin
DB_PASSWORD=your-strong-password-here
DB_HOST=localhost
DB_PORT=5432

# Redis
CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/0

# Email (Configure your SMTP)
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password

# AI API Keys (if needed)
GEMINI_API_KEY=your-gemini-key-here
GROQ_API_KEY=your-groq-key-here
```

**Generate SECRET_KEY:**
```bash
python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"
```

### Step 4: Database Migration

```bash
cd /home/ubuntu/CRM1/crm_backend
source venv/bin/activate

# Run migrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Collect static files
python manage.py collectstatic --noinput

# Test server
python manage.py runserver 0.0.0.0:8000
```

Visit `http://<ec2-ip>:8000/admin` to verify.

**Press Ctrl+C to stop.**

### Step 5: Setup Gunicorn Service

```bash
sudo nano /etc/systemd/system/gunicorn.service
```

**Paste this:**
```ini
[Unit]
Description=Gunicorn daemon for CRM Django app
After=network.target

[Service]
User=ubuntu
Group=www-data
WorkingDirectory=/home/ubuntu/CRM1/crm_backend
Environment="PATH=/home/ubuntu/CRM1/crm_backend/venv/bin"
ExecStart=/home/ubuntu/CRM1/crm_backend/venv/bin/gunicorn \
          --workers 3 \
          --bind unix:/home/ubuntu/CRM1/crm_backend/gunicorn.sock \
          crm_backend.wsgi:application

[Install]
WantedBy=multi-user.target
```

**Start and enable Gunicorn:**
```bash
sudo systemctl start gunicorn
sudo systemctl enable gunicorn
sudo systemctl status gunicorn  # Should show "active (running)"
```

### Step 6: Setup Celery Service

```bash
sudo nano /etc/systemd/system/celery.service
```

**Paste this:**
```ini
[Unit]
Description=Celery Service for CRM
After=network.target redis.service

[Service]
Type=forking
User=ubuntu
Group=www-data
WorkingDirectory=/home/ubuntu/CRM1/crm_backend
Environment="PATH=/home/ubuntu/CRM1/crm_backend/venv/bin"
ExecStart=/home/ubuntu/CRM1/crm_backend/venv/bin/celery -A crm_backend worker --loglevel=info --detach

[Install]
WantedBy=multi-user.target
```

**Start and enable Celery:**
```bash
sudo systemctl start celery
sudo systemctl enable celery
sudo systemctl status celery  # Should show "active (running)"
```

---

## 6. Frontend Deployment

### Step 1: Build React App

```bash
cd /home/ubuntu/CRM1/frontend

# Install dependencies
npm install

# Create production .env
nano .env
```

**Add this:**
```env
VITE_API_BASE_URL=https://yourdomain.com/api/v1/
# OR if using IP: VITE_API_BASE_URL=http://<ec2-ip>/api/v1/
```

**Update axios.js:**
```bash
nano src/api/axios.js
```

Change:
```javascript
const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1/';
```

**Also update authStore.js** - Replace hardcoded URLs with:
```javascript
const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1/';
```

**Build:**
```bash
npm run build

# Verify build
ls -la dist/  # Should see index.html, assets/ folder
```

---

## 7. Nginx Configuration

### Step 1: Create Nginx Config

```bash
sudo nano /etc/nginx/sites-available/crm
```

**Paste this:**
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;  # Replace with your domain or EC2 IP

    # Frontend (React)
    location / {
        root /home/ubuntu/CRM1/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api/ {
        proxy_pass http://unix:/home/ubuntu/CRM1/crm_backend/gunicorn.sock;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Django Admin
    location /admin/ {
        proxy_pass http://unix:/home/ubuntu/CRM1/crm_backend/gunicorn.sock;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Static files (Django)
    location /static/ {
        alias /home/ubuntu/CRM1/crm_backend/staticfiles/;
    }

    # Media files (User uploads)
    location /media/ {
        alias /home/ubuntu/CRM1/crm_backend/media/;
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;

    client_max_body_size 10M;  # Allow file uploads up to 10MB
}
```

### Step 2: Enable Site

```bash
# Create symbolic link
sudo ln -s /etc/nginx/sites-available/crm /etc/nginx/sites-enabled/

# Remove default site
sudo rm /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t

# Should show: "syntax is ok" and "test is successful"

# Restart Nginx
sudo systemctl restart nginx
sudo systemctl status nginx  # Should show "active (running)"
```

### Step 3: Fix Permissions

```bash
# Give Nginx access to application files
sudo usermod -a -G ubuntu www-data
chmod 755 /home/ubuntu
chmod 755 /home/ubuntu/CRM1
chmod 755 /home/ubuntu/CRM1/frontend
chmod 755 /home/ubuntu/CRM1/crm_backend

# Restart services
sudo systemctl restart gunicorn
sudo systemctl restart nginx
```

### Step 4: Test Application

Visit: `http://yourdomain.com` or `http://<ec2-ip>`

You should see the CRM login page!

---

## 8. SSL Setup (HTTPS)

### Using Let's Encrypt (Free SSL)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Follow prompts:
# - Enter email
# - Agree to terms
# - Choose: Redirect HTTP to HTTPS (option 2)

# Certbot will automatically update Nginx config!
```

### Verify Auto-Renewal

```bash
# Test renewal
sudo certbot renew --dry-run

# Should show "Congratulations, all simulated renewals succeeded"
```

**Your site is now accessible at:** `https://yourdomain.com` 🎉

---

## 9. Final Checks

### Health Checks

```bash
# Check all services
sudo systemctl status nginx
sudo systemctl status gunicorn
sudo systemctl status celery
sudo systemctl status postgresql
sudo systemctl status redis

# All should show "active (running)"
```

### Application Tests

1. **Frontend:** Visit `https://yourdomain.com`
   - ✅ Login page loads
   - ✅ No console errors
   - ✅ Assets load correctly

2. **Backend API:** Visit `https://yourdomain.com/api/v1/`
   - ✅ Should show API root (if browsable API enabled)

3. **Admin:** Visit `https://yourdomain.com/admin/`
   - ✅ Admin login page loads
   - ✅ Can login with superuser

4. **Media uploads:** Test profile photo upload
   - ✅ Upload works
   - ✅ Image displays correctly

### Security Audit

```bash
# Check firewall status
sudo ufw status

# If not enabled, enable it:
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
```

---

## 10. Maintenance

### Regular Updates

```bash
# System updates (monthly)
sudo apt update && sudo apt upgrade -y

# Python packages (as needed)
cd /home/ubuntu/CRM1/crm_backend
source venv/bin/activate
pip install --upgrade -r requirements.txt

# Restart services after updates
sudo systemctl restart gunicorn celery nginx
```

### Database Backups

#### Automated Daily Backups

```bash
# Create backup script
sudo nano /usr/local/bin/backup-crm-db.sh
```

**Paste this:**
```bash
#!/bin/bash
BACKUP_DIR="/home/ubuntu/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

# Backup database
sudo -u postgres pg_dump crm_production > "$BACKUP_DIR/crm_backup_$TIMESTAMP.sql"

# Keep only last 7 days of backups
find $BACKUP_DIR -name "crm_backup_*.sql" -mtime +7 -delete

echo "Backup completed: crm_backup_$TIMESTAMP.sql"
```

**Make executable:**
```bash
sudo chmod +x /usr/local/bin/backup-crm-db.sh
```

**Schedule daily backups (cron):**
```bash
crontab -e

# Add this line (runs at 2 AM daily):
0 2 * * * /usr/local/bin/backup-crm-db.sh >> /var/log/crm-backup.log 2>&1
```

#### Manual Backup

```bash
# Backup
sudo -u postgres pg_dump crm_production > crm_backup_$(date +%Y%m%d).sql

# Restore (if needed)
sudo -u postgres psql crm_production < crm_backup_20260629.sql
```

### Log Monitoring

```bash
# Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# Gunicorn logs
sudo journalctl -u gunicorn -f

# Celery logs
sudo journalctl -u celery -f

# Django logs (if configured)
tail -f /home/ubuntu/CRM1/crm_backend/logs/django.log
```

### Application Updates

```bash
# Pull latest code
cd /home/ubuntu/CRM1
git pull origin main

# Backend updates
cd crm_backend
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput

# Frontend updates
cd ../frontend
npm install
npm run build

# Restart services
sudo systemctl restart gunicorn celery nginx
```

---

## 📊 Cost Estimate (Monthly)

### Minimal Setup (Low Traffic)
```
EC2 t3.small:           $15/month
Elastic IP:             $3.60/month (if instance stopped)
Storage (30GB):         $3/month
Data Transfer:          $1-5/month (first 100GB free)
-------------------------------------------
Total:                  ~$22-27/month
```

### Recommended Setup (Medium Traffic)
```
EC2 t3.medium:          $30/month
RDS PostgreSQL (Small): $25/month (optional)
Elastic IP:             $3.60/month (if instance stopped)
Storage (50GB):         $5/month
CloudWatch:             $5/month
Data Transfer:          $5-10/month
-------------------------------------------
Total:                  ~$68-78/month
```

### Production Setup (High Traffic)
```
EC2 t3.large:           $60/month
RDS PostgreSQL (Medium):$50/month
ElastiCache Redis:      $15/month
Load Balancer:          $18/month
S3 + CloudFront (CDN):  $10/month
Route53 (DNS):          $0.50/month
CloudWatch + Logs:      $10/month
Data Transfer:          $20/month
-------------------------------------------
Total:                  ~$183/month
```

---

## 🚨 Troubleshooting

### Issue: Nginx 502 Bad Gateway

**Cause:** Gunicorn not running or socket permission issue

**Fix:**
```bash
sudo systemctl status gunicorn
sudo systemctl restart gunicorn
sudo chmod 755 /home/ubuntu/CRM1/crm_backend/gunicorn.sock
```

### Issue: Static files not loading (404)

**Cause:** Static files not collected or wrong path

**Fix:**
```bash
cd /home/ubuntu/CRM1/crm_backend
source venv/bin/activate
python manage.py collectstatic --noinput
sudo systemctl restart nginx
```

### Issue: Database connection refused

**Cause:** PostgreSQL not running or wrong credentials

**Fix:**
```bash
sudo systemctl status postgresql
sudo systemctl start postgresql

# Test connection
psql -U crm_admin -d crm_production -h localhost
```

### Issue: CORS errors in browser

**Cause:** Wrong CORS configuration in Django

**Fix:** Check `settings.py`:
```python
CORS_ALLOWED_ORIGINS = [
    "https://yourdomain.com",
    "https://www.yourdomain.com",
]
```

### Issue: Celery tasks not running

**Cause:** Celery service not started or Redis not available

**Fix:**
```bash
sudo systemctl status redis
sudo systemctl status celery
sudo systemctl restart celery
redis-cli ping  # Should return PONG
```

---

## 📞 Support Resources

- **AWS Documentation:** https://docs.aws.amazon.com/ec2/
- **Django Deployment:** https://docs.djangoproject.com/en/5.0/howto/deployment/
- **Nginx Documentation:** https://nginx.org/en/docs/
- **Let's Encrypt:** https://letsencrypt.org/docs/
- **PostgreSQL:** https://www.postgresql.org/docs/

---

## ✅ Deployment Complete!

Your CRM application is now live on AWS EC2 with:
- ✅ Django backend running with Gunicorn
- ✅ React frontend served by Nginx
- ✅ PostgreSQL database
- ✅ Redis for caching and Celery
- ✅ SSL/HTTPS enabled
- ✅ Automated backups configured
- ✅ Production-ready configuration

**Next Steps:**
1. Test all features thoroughly
2. Set up monitoring (AWS CloudWatch, Sentry)
3. Configure email notifications
4. Set up CI/CD pipeline (optional)
5. Create documentation for your team

---

**Deployment Guide Version:** 1.0  
**Last Updated:** June 29, 2026  
**Tested On:** Ubuntu 22.04 LTS, AWS EC2 t3.medium
