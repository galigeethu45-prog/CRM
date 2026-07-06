# Role-Based Access Control (RBAC) System Design

## 📊 Current System Analysis

### Existing Roles in Database:
```python
ROLE_CHOICES = (
    ('ADMIN', 'Admin'),
    ('MANAGER', 'Manager'),
    ('SALES_REP', 'Sales Representative'),
)
```

### Current Issues:
- ❌ No role-based permission checking in views
- ❌ All authenticated users can access all endpoints
- ❌ No user registration endpoint
- ❌ Only manual user creation via Django admin
- ❌ No frontend role-based UI rendering
- ❌ No audit logging for sensitive actions

---

## 🎯 Proposed RBAC System

### 1. **User Roles & Hierarchy**

```
┌─────────────────────────────────────────┐
│              SUPER ADMIN                │  Django Superuser
│  (Full system access + user management) │  Created via manage.py
└─────────────────────────────────────────┘
                  │
      ┌───────────┴───────────┐
      │                       │
┌─────▼──────┐         ┌──────▼──────┐
│   ADMIN    │         │   MANAGER   │
│ (Company)  │         │ (Team Lead) │
└─────┬──────┘         └──────┬──────┘
      │                       │
      └───────────┬───────────┘
                  │
           ┌──────▼───────┐
           │  SALES_REP   │
           │ (Team Member)│
           └──────────────┘
```

---

## 2. **Permission Matrix**

### Lead Management

| Action | Super Admin | Admin | Manager | Sales Rep |
|--------|------------|-------|---------|-----------|
| View All Leads | ✅ | ✅ | ✅ | ❌ (Only assigned) |
| Create Lead | ✅ | ✅ | ✅ | ✅ |
| Edit Own Lead | ✅ | ✅ | ✅ | ✅ |
| Edit Any Lead | ✅ | ✅ | ✅ | ❌ |
| Delete Lead | ✅ | ✅ | ✅ | ❌ |
| Assign Lead | ✅ | ✅ | ✅ | ❌ |
| Convert to Opportunity | ✅ | ✅ | ✅ | ✅ (own leads) |
| Bulk Operations | ✅ | ✅ | ✅ | ❌ |

### Opportunity Management

| Action | Super Admin | Admin | Manager | Sales Rep |
|--------|------------|-------|---------|-----------|
| View All Opportunities | ✅ | ✅ | ✅ | ❌ (Only assigned) |
| Create Opportunity | ✅ | ✅ | ✅ | ✅ |
| Edit Own Opportunity | ✅ | ✅ | ✅ | ✅ |
| Edit Any Opportunity | ✅ | ✅ | ✅ | ❌ |
| Delete Opportunity | ✅ | ✅ | ✅ | ❌ |
| Change Stage | ✅ | ✅ | ✅ | ✅ (own opps) |
| View Revenue | ✅ | ✅ | ✅ | ❌ (Only own) |

### Contact & Company Management

| Action | Super Admin | Admin | Manager | Sales Rep |
|--------|------------|-------|---------|-----------|
| View All Contacts | ✅ | ✅ | ✅ | ✅ |
| Create Contact | ✅ | ✅ | ✅ | ✅ |
| Edit Contact | ✅ | ✅ | ✅ | ✅ |
| Delete Contact | ✅ | ✅ | ✅ | ❌ |
| View All Companies | ✅ | ✅ | ✅ | ✅ |
| Create Company | ✅ | ✅ | ✅ | ✅ |
| Edit Company | ✅ | ✅ | ✅ | ❌ |
| Delete Company | ✅ | ✅ | ❌ | ❌ |

### Task Management

| Action | Super Admin | Admin | Manager | Sales Rep |
|--------|------------|-------|---------|-----------|
| View All Tasks | ✅ | ✅ | ✅ | ❌ (Only assigned) |
| Create Task | ✅ | ✅ | ✅ | ✅ |
| Edit Own Task | ✅ | ✅ | ✅ | ✅ |
| Edit Any Task | ✅ | ✅ | ✅ | ❌ |
| Delete Task | ✅ | ✅ | ✅ | ❌ |
| Assign Task | ✅ | ✅ | ✅ | ❌ |

### Automation & Settings

| Action | Super Admin | Admin | Manager | Sales Rep |
|--------|------------|-------|---------|-----------|
| View Automations | ✅ | ✅ | ✅ | ❌ |
| Create Automation | ✅ | ✅ | ❌ | ❌ |
| Edit Automation | ✅ | ✅ | ❌ | ❌ |
| Delete Automation | ✅ | ✅ | ❌ | ❌ |
| Enable/Disable Automation | ✅ | ✅ | ✅ | ❌ |
| View Solutions | ✅ | ✅ | ✅ | ✅ |
| Manage Solutions | ✅ | ✅ | ❌ | ❌ |

### User Management

| Action | Super Admin | Admin | Manager | Sales Rep |
|--------|------------|-------|---------|-----------|
| View All Users | ✅ | ✅ | ✅ (team only) | ❌ |
| Create User | ✅ | ✅ | ❌ | ❌ |
| Edit User | ✅ | ✅ | ❌ | ❌ |
| Delete User | ✅ | ✅ | ❌ | ❌ |
| Change User Role | ✅ | ✅ | ❌ | ❌ |
| View User Activity | ✅ | ✅ | ✅ (team only) | ❌ |

### Dashboard & Reports

| Action | Super Admin | Admin | Manager | Sales Rep |
|--------|------------|-------|---------|-----------|
| View Company Dashboard | ✅ | ✅ | ✅ | ❌ |
| View Team Dashboard | ✅ | ✅ | ✅ | ❌ |
| View Personal Dashboard | ✅ | ✅ | ✅ | ✅ |
| Export Reports | ✅ | ✅ | ✅ | ❌ |
| View All Revenue | ✅ | ✅ | ✅ | ❌ (Own only) |
| View Team Performance | ✅ | ✅ | ✅ | ❌ |

---

## 3. **User Registration & Onboarding Flow**

### Option A: Admin-Created Accounts (Current - Recommended for B2B)

```
1. Admin logs into Django Admin
   ↓
2. Admin creates user account
   - Username
   - Email
   - Temporary password
   - Assign role (Admin/Manager/Sales Rep)
   ↓
3. Email sent to new user
   - Welcome message
   - Temporary password
   - Link to login
   ↓
4. User logs in with temporary credentials
   ↓
5. System forces password change
   ↓
6. User completes profile
   - First name, Last name
   - Phone number
   - Upload avatar (optional)
   ↓
7. User redirected to dashboard
```

**Pros:**
- ✅ Controlled user creation
- ✅ No spam accounts
- ✅ Company maintains control
- ✅ Suitable for internal CRM

**Cons:**
- ⚠️ Manual admin work
- ⚠️ Not self-service

---

### Option B: Self-Registration (For SaaS/Public CRM)

```
1. User visits /register page
   ↓
2. User fills registration form
   - Company name (creates new company)
   - First name, Last name
   - Email
   - Password
   - Phone (optional)
   ↓
3. Email verification sent
   ↓
4. User clicks verification link
   ↓
5. Account activated as "ADMIN" role
   (First user becomes admin of their company)
   ↓
6. User can invite team members
   (Who join as Manager or Sales Rep)
   ↓
7. Complete profile & preferences
   ↓
8. Start using CRM
```

**Pros:**
- ✅ Self-service
- ✅ Fast onboarding
- ✅ Scales automatically
- ✅ Good for SaaS model

**Cons:**
- ⚠️ Potential spam
- ⚠️ Needs email verification
- ⚠️ More complex logic

---

### Option C: Hybrid (Invite-Only)

```
1. Admin invites user via email
   ↓
2. User receives invite link
   (Expires in 48 hours)
   ↓
3. User clicks link → Registration form
   - Pre-filled email (cannot change)
   - User sets password
   - Completes profile
   ↓
4. Account auto-activated
   ↓
5. User can access CRM immediately
```

**Pros:**
- ✅ Controlled growth
- ✅ Semi self-service
- ✅ No spam
- ✅ Better UX than Option A

**Cons:**
- ⚠️ Requires invite system
- ⚠️ Link expiration management

---

## 4. **Recommended Authentication Flow**

### For Your CRM (Option C - Invite-Only) ✅

```python
# Step 1: Admin creates invitation
POST /api/v1/users/invite/
{
  "email": "newuser@company.com",
  "role": "SALES_REP",
  "first_name": "John",
  "last_name": "Doe"
}

Response:
{
  "message": "Invitation sent",
  "invitation_id": "abc123",
  "expires_at": "2026-07-01T12:00:00Z"
}

# Step 2: User receives email with link
https://yourcrm.com/accept-invite/abc123

# Step 3: User completes registration
POST /api/v1/users/accept-invite/
{
  "invitation_token": "abc123",
  "password": "SecurePass123!",
  "phone_number": "+1234567890"
}

Response:
{
  "message": "Account created successfully",
  "user": {
    "id": 5,
    "email": "newuser@company.com",
    "role": "SALES_REP",
    "first_name": "John",
    "last_name": "Doe"
  },
  "tokens": {
    "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
    "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc..."
  }
}

# Step 4: User is automatically logged in
# Frontend stores tokens and redirects to dashboard
```

---

## 5. **Login Flows by Role**

### Super Admin Login
```
Login → Full Dashboard → Can access:
  ├─ All CRM features
  ├─ Django Admin panel
  ├─ User management
  ├─ System settings
  ├─ Automation management
  └─ All reports
```

### Admin Login
```
Login → Company Dashboard → Can access:
  ├─ All leads/opportunities/contacts
  ├─ Team management
  ├─ User creation (within company)
  ├─ All reports
  ├─ Automation management
  └─ Settings (company-wide)
```

### Manager Login
```
Login → Team Dashboard → Can access:
  ├─ Team leads/opportunities
  ├─ Team tasks
  ├─ Team performance reports
  ├─ Can assign leads to team
  ├─ Can view automations
  └─ Personal settings only
```

### Sales Rep Login
```
Login → Personal Dashboard → Can access:
  ├─ Own leads/opportunities
  ├─ Assigned tasks
  ├─ Personal performance
  ├─ Create leads/contacts
  ├─ All contacts (read-only)
  └─ Personal settings only
```

---

## 6. **Frontend UI by Role**

### Navigation Menu (Sidebar)

```javascript
// Example of role-based sidebar items
const sidebarItems = {
  ADMIN: [
    'Dashboard',
    'DB Records',
    'Outreach Pipeline',
    'Follow-Ups',
    'Leads',
    'Opportunities',
    'Pipeline',
    'Contacts',
    'Tasks',
    'RFQ Management',
    'Orders',
    'Payments',
    'Final Outcome',
    'Solutions',
    'Automations',
    'Settings',
    'User Management', // Admin only
    'Reports'          // Admin only
  ],
  
  MANAGER: [
    'Dashboard',
    'DB Records',
    'Outreach Pipeline',
    'Follow-Ups',
    'Leads',
    'Opportunities',
    'Contacts',
    'Tasks',
    'Solutions',
    'Settings'
  ],
  
  SALES_REP: [
    'Dashboard',         // Personal only
    'My Leads',
    'My Opportunities',
    'Contacts',
    'My Tasks',
    'Solutions',         // Read-only
    'Settings'          // Personal only
  ]
};
```

### Dashboard Views by Role

```
ADMIN Dashboard:
┌─────────────────────────────────────────┐
│  Company Overview                        │
│  ├─ Total Revenue                        │
│  ├─ Active Deals (All teams)            │
│  ├─ Conversion Rate (Company-wide)      │
│  └─ Team Performance                     │
├──────────────────────────────────────────┤
│  Sales Pipeline (All opportunities)      │
├──────────────────────────────────────────┤
│  Recent Activities (All users)           │
└──────────────────────────────────────────┘

MANAGER Dashboard:
┌─────────────────────────────────────────┐
│  Team Overview                           │
│  ├─ Team Revenue                         │
│  ├─ Team Active Deals                    │
│  ├─ Team Tasks                           │
│  └─ Team Members Performance             │
├──────────────────────────────────────────┤
│  Pipeline (Team opportunities)           │
├──────────────────────────────────────────┤
│  Team Activities                         │
└──────────────────────────────────────────┘

SALES_REP Dashboard:
┌─────────────────────────────────────────┐
│  My Performance                          │
│  ├─ My Revenue                           │
│  ├─ My Active Deals                      │
│  ├─ My Pending Tasks                     │
│  └─ My Conversion Rate                   │
├──────────────────────────────────────────┤
│  My Pipeline (Own opportunities only)    │
├──────────────────────────────────────────┤
│  My Activities                           │
└──────────────────────────────────────────┘
```

---

## 7. **Action Buttons by Role**

### Leads Page

```javascript
// Example: Dynamic button rendering based on role

<LeadsPage>
  {/* Everyone can see */}
  <Button onClick={createLead}>+ New Lead</Button>
  
  {/* Only Admin/Manager */}
  {(user.role === 'ADMIN' || user.role === 'MANAGER') && (
    <>
      <Button onClick={bulkAssign}>Bulk Assign</Button>
      <Button onClick={bulkDelete}>Bulk Delete</Button>
      <Button onClick={exportLeads}>Export CSV</Button>
    </>
  )}
  
  {/* Lead actions in table */}
  <LeadRow lead={lead}>
    {/* Everyone can edit own leads */}
    {(lead.assigned_to === user.id || user.role !== 'SALES_REP') && (
      <Button onClick={editLead}>Edit</Button>
    )}
    
    {/* Only Admin/Manager can delete */}
    {(user.role === 'ADMIN' || user.role === 'MANAGER') && (
      <Button onClick={deleteLead}>Delete</Button>
    )}
    
    {/* Everyone can convert own leads */}
    {(lead.assigned_to === user.id || user.role !== 'SALES_REP') && (
      <Button onClick={convertLead}>Convert</Button>
    )}
  </LeadRow>
</LeadsPage>
```

---

## 8. **Implementation Priority**

### Phase 1: Basic RBAC (Week 1)
1. ✅ Create custom permission classes
2. ✅ Add role checks to all ViewSets
3. ✅ Filter querysets by role (Sales Rep sees only assigned)
4. ✅ Create user invitation system
5. ✅ Add email sending for invitations

### Phase 2: Frontend Integration (Week 2)
1. ✅ Store user role in authStore
2. ✅ Create RoleProvider component
3. ✅ Add role-based sidebar rendering
4. ✅ Add role-based button visibility
5. ✅ Add role-based route protection

### Phase 3: Dashboard Customization (Week 3)
1. ✅ Create role-specific dashboard views
2. ✅ Filter dashboard data by role
3. ✅ Add team/personal data switches
4. ✅ Optimize queries for performance

### Phase 4: Advanced Features (Week 4)
1. ✅ Audit logging for sensitive actions
2. ✅ Email notifications for role changes
3. ✅ User activity tracking
4. ✅ Advanced permission granularity

---

## 9. **Security Considerations**

### Backend Security
- ✅ Never trust frontend role checks
- ✅ Always verify permissions on backend
- ✅ Use Django permissions system
- ✅ Log all permission denials
- ✅ Rate limit user creation/invitations

### Frontend Security
- ✅ Hide UI elements (but backend must still check)
- ✅ Don't expose sensitive data in API responses
- ✅ Validate role on every API request
- ✅ Clear auth data on logout
- ✅ Handle 403 Forbidden responses gracefully

---

## 10. **Your Decision Matrix**

### Question 1: User Creation Method
**Choose One:**
- [ ] Option A: Admin creates accounts (Manual, Controlled)
- [ ] Option B: Self-registration (Automatic, SaaS-style)
- [✅] Option C: Invite-only (Hybrid, Recommended)

### Question 2: Role Granularity
**Do you need more roles?**
- [ ] Yes, add custom roles (e.g., "Account Manager", "Team Leader")
- [✅] No, 3 roles are sufficient (Admin, Manager, Sales Rep)

### Question 3: Data Isolation
**Sales Reps should see:**
- [✅] Only their assigned leads/opportunities
- [ ] All leads but edit only assigned ones
- [ ] Team leads (all in their team)

### Question 4: Manager Access
**Managers should manage:**
- [✅] Their team only (assigned sales reps)
- [ ] All sales reps in company
- [ ] Custom team groups

### Question 5: Dashboard
**Default landing page:**
- [✅] Role-specific dashboard
- [ ] Same dashboard for all (filtered by role)
- [ ] User can choose their default page

---

## 📞 Next Steps

**Tell me your preferences:**
1. Which user creation method? (A, B, or C)
2. Do you need additional roles beyond Admin/Manager/Sales Rep?
3. Should Sales Reps see all contacts or only related to their leads?
4. Should Managers see all company data or only their team?
5. Do you need audit logging for compliance?

Based on your answers, I'll create:
- ✅ Custom permission classes for Django
- ✅ User invitation system (backend + frontend)
- ✅ Role-based UI components
- ✅ Database migrations for invitation system
- ✅ Complete implementation guide

---

**Document Version:** 1.0  
**Last Updated:** June 29, 2026  
**Status:** Awaiting User Decisions
