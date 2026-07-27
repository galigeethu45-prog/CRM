#!/bin/bash
# Production Login Debugging Commands
# Run these on your AWS EC2 instance after SSH

echo "=========================================="
echo "CRM Production Login Diagnostic Tool"
echo "=========================================="
echo ""

# 1. Check if new LoginView code exists
echo "1. Checking if LoginView exists in production..."
if grep -q "class LoginView" /home/ubuntu/CRM1/crm_backend/core/auth_views.py 2>/dev/null; then
    echo "✓ LoginView found in auth_views.py"
else
    echo "✗ LoginView NOT found - CODE NOT DEPLOYED!"
    echo "   ACTION: You need to deploy the new code to EC2"
fi
echo ""

# 2. Check if login route exists in urls.py
echo "2. Checking if login route is registered..."
if grep -q "path('login/'" /home/ubuntu/CRM1/crm_backend/core/urls.py 2>/dev/null; then
    echo "✓ Login route found in urls.py"
else
    echo "✗ Login route NOT found"
    echo "   ACTION: Update core/urls.py with login route"
fi
echo ""

# 3. Check Django process
echo "3. Checking Django/Gunicorn process..."
if pgrep -f gunicorn > /dev/null; then
    echo "✓ Gunicorn is running"
    ps aux | grep gunicorn | grep -v grep | head -3
else
    echo "✗ Gunicorn is NOT running"
    echo "   ACTION: Start gunicorn service"
fi
echo ""

# 4. Check which ports are listening
echo "4. Checking open ports..."
sudo netstat -tlnp | grep -E ':(80|443|8000)' || echo "No web ports found listening"
echo ""

# 5. Test login endpoint locally
echo "5. Testing login endpoint locally on EC2..."
response=$(curl -s -X POST http://localhost:8000/api/v1/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"test"}' 2>&1)
  
if echo "$response" | grep -q "error"; then
    echo "✓ Endpoint exists (returned error - expected for wrong password)"
    echo "   Response: $response"
elif echo "$response" | grep -q "404"; then
    echo "✗ Endpoint returns 404 - NOT FOUND"
    echo "   ACTION: Deploy new code or check URL routing"
elif echo "$response" | grep -q "Connection refused"; then
    echo "✗ Django not responding on port 8000"
    echo "   ACTION: Check if Django is running"
else
    echo "Response: $response"
fi
echo ""

# 6. Check environment variables
echo "6. Checking environment configuration..."
if [ -f /home/ubuntu/CRM1/crm_backend/.env ]; then
    echo "✓ .env file exists"
    echo "DEBUG: $(grep '^DEBUG=' /home/ubuntu/CRM1/crm_backend/.env || echo 'Not set')"
    echo "ALLOWED_HOSTS: $(grep '^ALLOWED_HOSTS=' /home/ubuntu/CRM1/crm_backend/.env || echo 'Not set')"
    echo "CORS: $(grep '^CORS_ALLOWED_ORIGINS=' /home/ubuntu/CRM1/crm_backend/.env || echo 'Not set')"
else
    echo "✗ .env file not found"
fi
echo ""

# 7. Check recent Django logs
echo "7. Checking recent Django logs..."
if sudo journalctl -u gunicorn --since "10 minutes ago" --no-pager -n 20 > /tmp/gunicorn_logs.txt 2>&1; then
    echo "Last 20 log entries:"
    cat /tmp/gunicorn_logs.txt
else
    echo "Could not fetch logs - check manually with:"
    echo "  sudo journalctl -u gunicorn -f"
fi
echo ""

# 8. Test from outside (public URL)
echo "8. Testing public endpoint..."
public_response=$(curl -s -X POST https://salespulse.arraafiinfotech.com/api/v1/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test"}' 2>&1)

if echo "$public_response" | grep -q "error\|detail"; then
    echo "✓ Public endpoint is accessible"
elif echo "$public_response" | grep -q "404"; then
    echo "✗ Public endpoint returns 404"
    echo "   ACTION: Check Nginx proxy configuration"
else
    echo "Public response: $public_response"
fi
echo ""

# 9. Check Nginx configuration
echo "9. Checking Nginx configuration..."
if sudo nginx -t > /tmp/nginx_test.txt 2>&1; then
    echo "✓ Nginx configuration is valid"
else
    echo "✗ Nginx configuration has errors:"
    cat /tmp/nginx_test.txt
fi
echo ""

# 10. Check if superuser can authenticate
echo "10. Testing superuser authentication..."
cd /home/ubuntu/CRM1/crm_backend
python3 << 'PYEOF'
import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'crm_backend.settings')
django.setup()

from django.contrib.auth import get_user_model, authenticate
User = get_user_model()

print("Checking users in database...")
users = User.objects.all()
print(f"Total users: {users.count()}")

for user in users[:5]:  # Show first 5
    print(f"\nUsername: {user.username}")
    print(f"  Email: {user.email}")
    print(f"  Is active: {user.is_active}")
    print(f"  Is superuser: {user.is_superuser}")
    print(f"  Email verified: {user.email_verified}")
    print(f"  Has usable password: {user.has_usable_password()}")

print("\n" + "="*50)
print("AUTHENTICATION TEST")
print("="*50)
print("Note: Replace 'admin' and 'password' with your actual credentials")
print("Test command: authenticate(username='admin', password='your_password')")
PYEOF
echo ""

echo "=========================================="
echo "Diagnostic Complete!"
echo "=========================================="
echo ""
echo "COMMON FIXES:"
echo ""
echo "1. If LoginView not found:"
echo "   git pull origin main  # Or copy files manually"
echo "   sudo systemctl restart gunicorn"
echo ""
echo "2. If endpoint returns 404:"
echo "   Check core/urls.py has: path('login/', LoginView.as_view())"
echo "   sudo systemctl restart gunicorn"
echo ""
echo "3. If CORS errors in browser:"
echo "   Update CORS_ALLOWED_ORIGINS in .env"
echo "   sudo systemctl restart gunicorn"
echo ""
echo "4. If authentication fails but admin works:"
echo "   python3 manage.py shell"
echo "   from django.contrib.auth import get_user_model"
echo "   User = get_user_model()"
echo "   user = User.objects.get(username='your_username')"
echo "   user.set_password('your_password')"
echo "   user.email_verified = True"
echo "   user.save()"
echo ""
