# User Management Guide - SalesPulse CRM

## Quick Start

### On EC2 Production Server:

```bash
# Navigate to backend folder
cd /path/to/crm_backend

# Run the management script
python manage_users.py
```

## Features

The script provides an interactive menu with the following options:

### 1. Create New User
- Create any type of user (Admin, Manager, Sales Rep, HR)
- Set username, email, password, and role
- Auto-verifies email for admin-created users

### 2. List All Users
- View all users in the system
- See their ID, username, email, role, active status, and admin status

### 3. Change User Role
- Change any user's role
- Automatically updates superuser status if changed to/from Admin

### 4. Make User Admin (Superuser)
- Quickly convert any user to Admin with superuser access
- Sets role to ADMIN, enables superuser and staff privileges

### 5. Activate/Deactivate User
- Toggle user active status
- Deactivated users cannot log in

### 6. Delete User
- Permanently delete a user
- Requires typing "DELETE username" to confirm

### 7. Reset User Password
- Change any user's password
- Minimum 8 characters required

### 8. Create Superuser (Quick)
- Fast way to create a superuser/admin
- Perfect for initial setup or emergency admin creation

## User Roles

| Role | Code | Permissions |
|------|------|-------------|
| Admin | ADMIN | Full system access, can manage everything |
| Manager | MANAGER | Can manage team, view reports |
| Sales Representative | SALES_REP | Standard user, manage own leads/deals |
| HR | HR | Human resources access |

## Important Notes

1. **Admin Role = Superuser**: When you set role to ADMIN, the user automatically becomes a superuser with full Django admin access.

2. **Email Verification**: Users created through this script have email automatically verified.

3. **Existing Users**: Your current users will NOT be affected. You can:
   - Convert existing user to admin using option 4
   - Change their role using option 3

4. **Production Safety**: The script requires confirmation for destructive operations (delete, etc.)

## For Your Existing Production Account

To convert your existing EC2 account to proper admin:

1. Run the script: `python manage_users.py`
2. Choose option **4** (Make User Admin)
3. Enter your username
4. Confirm

OR

Use option **3** (Change User Role) and select Admin.

## Examples

### Create a new admin user:
```
Option: 8 (Create Superuser Quick)
Username: admin
Email: admin@arraafiinfotech.com
Password: YourSecurePassword123
```

### Convert existing user to admin:
```
Option: 4 (Make User Admin)
Username: your_username
Confirm: yes
```

### Create a sales rep:
```
Option: 1 (Create New User)
Username: john_doe
Email: john@arraafiinfotech.com
First Name: John
Last Name: Doe
Role: 3 (Sales Representative)
Password: John123456
```

## Security

- Passwords must be at least 8 characters
- All operations require confirmation
- Deletion requires typing "DELETE username"
- Changes are logged in the system

## Troubleshooting

**If script doesn't run:**
```bash
# Make it executable (Linux/Mac)
chmod +x manage_users.py

# Or always use python
python manage_users.py
```

**If Django not found:**
```bash
# Ensure you're in the virtual environment
source venv/bin/activate  # Linux/Mac
venv\Scripts\activate     # Windows

# Then run
python manage_users.py
```

## After Making Changes

After creating/modifying admin users, you can immediately:
- Log in to Django admin: `https://salespulse.arraafiinfotech.com/admin/`
- Log in to React frontend: `https://salespulse.arraafiinfotech.com/`

No server restart needed!
