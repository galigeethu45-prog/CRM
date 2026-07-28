#!/usr/bin/env python
"""
User Management Script for SalesPulse CRM
Run this script in production EC2 to manage users
Usage: python manage_users.py
"""
import os
import sys
import django

# Setup Django environment
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'crm_backend.settings')
django.setup()

from django.contrib.auth import get_user_model
from django.db import transaction

User = get_user_model()


def print_header(title):
    """Print a formatted header"""
    print("\n" + "=" * 60)
    print(f"  {title}")
    print("=" * 60)


def print_menu():
    """Print the main menu"""
    print_header("SalesPulse User Management")
    print("\n1. Create New User")
    print("2. List All Users")
    print("3. Change User Role")
    print("4. Make User Admin (Superuser)")
    print("5. Activate/Deactivate User")
    print("6. Delete User")
    print("7. Reset User Password")
    print("8. Create Superuser (Quick)")
    print("9. Exit")
    print("\n" + "-" * 60)


def create_user():
    """Create a new user"""
    print_header("Create New User")
    
    username = input("Enter username: ").strip()
    if not username:
        print("❌ Username cannot be empty!")
        return
    
    if User.objects.filter(username=username).exists():
        print(f"❌ User '{username}' already exists!")
        return
    
    email = input("Enter email: ").strip()
    if not email:
        print("❌ Email cannot be empty!")
        return
    
    if User.objects.filter(email=email).exists():
        print(f"❌ Email '{email}' already exists!")
        return
    
    first_name = input("Enter first name: ").strip()
    last_name = input("Enter last name: ").strip()
    
    print("\nSelect Role:")
    print("1. Admin")
    print("2. Manager")
    print("3. Sales Representative")
    print("4. HR")
    role_choice = input("Enter choice (1-4): ").strip()
    
    role_map = {
        '1': 'ADMIN',
        '2': 'MANAGER',
        '3': 'SALES_REP',
        '4': 'HR'
    }
    
    role = role_map.get(role_choice, 'SALES_REP')
    
    password = input("Enter password (min 8 chars): ").strip()
    if len(password) < 8:
        print("❌ Password must be at least 8 characters!")
        return
    
    # Confirm
    print("\n" + "-" * 60)
    print("Summary:")
    print(f"  Username: {username}")
    print(f"  Email: {email}")
    print(f"  Name: {first_name} {last_name}")
    print(f"  Role: {role}")
    print("-" * 60)
    
    confirm = input("\nCreate this user? (yes/no): ").strip().lower()
    if confirm != 'yes':
        print("❌ User creation cancelled.")
        return
    
    try:
        with transaction.atomic():
            user = User.objects.create_user(
                username=username,
                email=email,
                password=password,
                first_name=first_name,
                last_name=last_name,
                role=role,
                email_verified=True,  # Auto-verify for admin-created users
                is_active=True
            )
            
            # If role is ADMIN, make them superuser
            if role == 'ADMIN':
                user.is_superuser = True
                user.is_staff = True
                user.save()
            
            print(f"\n✅ User '{username}' created successfully!")
            if role == 'ADMIN':
                print("   👑 User has ADMIN (superuser) access")
    except Exception as e:
        print(f"\n❌ Error creating user: {e}")


def list_users():
    """List all users"""
    print_header("All Users")
    
    users = User.objects.all().order_by('-is_superuser', 'username')
    
    if not users:
        print("\n⚠ No users found in the system.")
        return
    
    print(f"\nTotal Users: {users.count()}\n")
    print(f"{'ID':<5} {'Username':<20} {'Email':<35} {'Role':<15} {'Active':<8} {'Admin':<8}")
    print("-" * 100)
    
    for user in users:
        is_admin = "YES" if user.is_superuser else "NO"
        is_active = "YES" if user.is_active else "NO"
        print(f"{user.id:<5} {user.username:<20} {user.email:<35} {user.role:<15} {is_active:<8} {is_admin:<8}")
    
    print("-" * 100)


def change_user_role():
    """Change a user's role"""
    print_header("Change User Role")
    
    username = input("Enter username to modify: ").strip()
    
    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        print(f"❌ User '{username}' not found!")
        return
    
    print(f"\nCurrent role: {user.role}")
    print(f"Is superuser: {'YES' if user.is_superuser else 'NO'}")
    
    print("\nSelect New Role:")
    print("1. Admin (Superuser)")
    print("2. Manager")
    print("3. Sales Representative")
    print("4. HR")
    role_choice = input("Enter choice (1-4): ").strip()
    
    role_map = {
        '1': 'ADMIN',
        '2': 'MANAGER',
        '3': 'SALES_REP',
        '4': 'HR'
    }
    
    new_role = role_map.get(role_choice)
    if not new_role:
        print("❌ Invalid choice!")
        return
    
    confirm = input(f"\nChange {username}'s role to {new_role}? (yes/no): ").strip().lower()
    if confirm != 'yes':
        print("❌ Role change cancelled.")
        return
    
    try:
        with transaction.atomic():
            user.role = new_role
            
            # If changed to ADMIN, make them superuser
            if new_role == 'ADMIN':
                user.is_superuser = True
                user.is_staff = True
            else:
                user.is_superuser = False
                user.is_staff = False
            
            user.save()
            
            print(f"\n✅ Role changed successfully!")
            print(f"   User: {username}")
            print(f"   New Role: {new_role}")
            if new_role == 'ADMIN':
                print("   👑 User now has ADMIN (superuser) access")
    except Exception as e:
        print(f"\n❌ Error changing role: {e}")


def make_admin():
    """Make a user admin/superuser"""
    print_header("Make User Admin (Superuser)")
    
    username = input("Enter username to make admin: ").strip()
    
    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        print(f"❌ User '{username}' not found!")
        return
    
    if user.is_superuser:
        print(f"⚠ User '{username}' is already a superuser!")
        return
    
    confirm = input(f"\nMake '{username}' an ADMIN with superuser access? (yes/no): ").strip().lower()
    if confirm != 'yes':
        print("❌ Operation cancelled.")
        return
    
    try:
        with transaction.atomic():
            user.role = 'ADMIN'
            user.is_superuser = True
            user.is_staff = True
            user.email_verified = True
            user.is_active = True
            user.save()
            
            print(f"\n✅ User '{username}' is now an ADMIN!")
            print("   👑 Superuser access granted")
            print("   ✓ Role set to ADMIN")
            print("   ✓ Staff access enabled")
    except Exception as e:
        print(f"\n❌ Error making admin: {e}")


def toggle_active():
    """Activate or deactivate a user"""
    print_header("Activate/Deactivate User")
    
    username = input("Enter username: ").strip()
    
    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        print(f"❌ User '{username}' not found!")
        return
    
    current_status = "ACTIVE" if user.is_active else "INACTIVE"
    new_status = "INACTIVE" if user.is_active else "ACTIVE"
    
    print(f"\nCurrent status: {current_status}")
    
    confirm = input(f"\nChange status to {new_status}? (yes/no): ").strip().lower()
    if confirm != 'yes':
        print("❌ Operation cancelled.")
        return
    
    try:
        user.is_active = not user.is_active
        user.save()
        
        status_emoji = "✅" if user.is_active else "⏸"
        print(f"\n{status_emoji} User '{username}' is now {new_status}")
    except Exception as e:
        print(f"\n❌ Error changing status: {e}")


def delete_user():
    """Delete a user"""
    print_header("Delete User")
    
    username = input("Enter username to DELETE: ").strip()
    
    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        print(f"❌ User '{username}' not found!")
        return
    
    print(f"\n⚠ WARNING: You are about to DELETE user '{username}'")
    print(f"   Email: {user.email}")
    print(f"   Role: {user.role}")
    print(f"   This action CANNOT be undone!")
    
    confirm = input(f"\nType 'DELETE {username}' to confirm: ").strip()
    
    if confirm != f'DELETE {username}':
        print("❌ Deletion cancelled.")
        return
    
    try:
        user.delete()
        print(f"\n✅ User '{username}' has been deleted permanently.")
    except Exception as e:
        print(f"\n❌ Error deleting user: {e}")


def reset_password():
    """Reset a user's password"""
    print_header("Reset User Password")
    
    username = input("Enter username: ").strip()
    
    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        print(f"❌ User '{username}' not found!")
        return
    
    new_password = input("Enter new password (min 8 chars): ").strip()
    if len(new_password) < 8:
        print("❌ Password must be at least 8 characters!")
        return
    
    confirm = input(f"\nReset password for '{username}'? (yes/no): ").strip().lower()
    if confirm != 'yes':
        print("❌ Operation cancelled.")
        return
    
    try:
        user.set_password(new_password)
        user.save()
        
        print(f"\n✅ Password reset successfully for '{username}'")
    except Exception as e:
        print(f"\n❌ Error resetting password: {e}")


def create_superuser_quick():
    """Quick create superuser"""
    print_header("Quick Create Superuser")
    
    username = input("Enter username: ").strip()
    if not username:
        print("❌ Username cannot be empty!")
        return
    
    if User.objects.filter(username=username).exists():
        print(f"❌ User '{username}' already exists!")
        return
    
    email = input("Enter email: ").strip()
    password = input("Enter password (min 8 chars): ").strip()
    
    if len(password) < 8:
        print("❌ Password must be at least 8 characters!")
        return
    
    print("\n" + "-" * 60)
    print("Creating SUPERUSER with:")
    print(f"  Username: {username}")
    print(f"  Email: {email}")
    print(f"  Role: ADMIN")
    print(f"  Superuser: YES")
    print("-" * 60)
    
    confirm = input("\nCreate superuser? (yes/no): ").strip().lower()
    if confirm != 'yes':
        print("❌ Operation cancelled.")
        return
    
    try:
        with transaction.atomic():
            user = User.objects.create_superuser(
                username=username,
                email=email,
                password=password,
                role='ADMIN',
                email_verified=True
            )
            
            print(f"\n✅ Superuser '{username}' created successfully!")
            print("   👑 Full admin access granted")
            print("   ✓ Can access Django admin")
            print("   ✓ Can manage all users and data")
    except Exception as e:
        print(f"\n❌ Error creating superuser: {e}")


def main():
    """Main function"""
    print("\n🐝 SalesPulse User Management System")
    
    while True:
        print_menu()
        
        choice = input("Enter your choice (1-9): ").strip()
        
        if choice == '1':
            create_user()
        elif choice == '2':
            list_users()
        elif choice == '3':
            change_user_role()
        elif choice == '4':
            make_admin()
        elif choice == '5':
            toggle_active()
        elif choice == '6':
            delete_user()
        elif choice == '7':
            reset_password()
        elif choice == '8':
            create_superuser_quick()
        elif choice == '9':
            print("\n👋 Goodbye!")
            sys.exit(0)
        else:
            print("\n❌ Invalid choice! Please enter 1-9.")
        
        input("\n\nPress Enter to continue...")


if __name__ == '__main__':
    main()
