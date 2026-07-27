#!/usr/bin/env python3
"""
Run this on your AWS server: python3 fix_superuser.py your_username
"""
import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'crm_backend.settings')
django.setup()

from django.contrib.auth import get_user_model, authenticate

User = get_user_model()

if len(sys.argv) < 2:
    print("Usage: python3 fix_superuser.py <username>")
    sys.exit(1)

username = sys.argv[1]

try:
    user = User.objects.get(username=username)
    
    print("Current user state:")
    print(f"  username: {user.username}")
    print(f"  is_active: {user.is_active}")
    print(f"  is_superuser: {user.is_superuser}")
    print(f"  is_staff: {user.is_staff}")
    print(f"  email_verified: {user.email_verified}")
    print(f"  has_usable_password: {user.has_usable_password()}")
    print()
    
    # Fix all issues
    user.is_active = True
    user.is_superuser = True
    user.is_staff = True
    user.email_verified = True
    user.save()
    
    print("✅ Fixed! Set:")
    print("  is_active = True")
    print("  is_superuser = True")
    print("  is_staff = True")
    print("  email_verified = True")
    print()
    print("Now test login on your frontend!")
    
except User.DoesNotExist:
    print(f"User '{username}' not found!")
    print("Available users:")
    for u in User.objects.all():
        print(f"  - {u.username}")

