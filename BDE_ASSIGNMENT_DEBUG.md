# 🔍 BDE Assignment Debug Guide

## Issue: BDE Not Saving

### Changes Made:

#### 1. Backend (views.py)
**File**: `crm_backend/core/views.py`

**Changed**: `perform_create()` method to check if BDE is provided:
```python
def perform_create(self, serializer):
    """Auto-assign BDE to logged-in user if not provided"""
    if 'bde' not in serializer.validated_data or not serializer.validated_data.get('bde'):
        serializer.save(bde=self.request.user)
    else:
        serializer.save()
```

#### 2. Frontend (DBRecordModal.jsx)
**File**: `frontend/src/components/modals/DBRecordModal.jsx`

**Changed**: BDE field handling in `handleSubmit()`:
```javascript
// Handle BDE field specially
if (submitData.bde && submitData.bde !== '') {
  // Convert to number if it's a string
  submitData.bde = parseInt(submitData.bde);
} else {
  // Remove bde field entirely if empty (let backend auto-assign)
  delete submitData.bde;
}
```

**Added**: Console logging for debugging

---

## How to Test:

### Step 1: Restart Backend
```bash
cd crm_backend
python manage.py runserver
```

### Step 2: Open Browser Console
1. Open your browser
2. Press F12 to open Developer Tools
3. Go to "Console" tab
4. Keep it open

### Step 3: Edit the Record
1. Go to DB Records page
2. Click Edit (blue pencil) on the record
3. In the "Assignment (Admin Only)" section:
   - You should see a dropdown with users
   - Select "Admin" (or any user)
4. Click "Update Record"

### Step 4: Check Console Logs
You should see logs like:
```
Original formData.bde: 1 Type: string
BDE after conversion: 1 Type: number
Submitting data: {company_name: "google", ..., bde: 1}
```

### Step 5: Check Backend Terminal
Look for the PUT request in the backend terminal:
```
"PUT /api/db-records/1/ HTTP/1.1" 200
```

### Step 6: Verify in Table
- The BDE column should now show the assigned user's name
- If it still shows "Unassigned", check the console logs

---

## Debugging Checklist:

### If BDE Still Shows "Unassigned":

#### Check 1: Is the dropdown populated?
- [ ] Open the modal
- [ ] Check if the BDE dropdown has options
- [ ] If empty, the users API might not be working

**Fix**: Check browser console for errors like:
```
Error fetching users: ...
```

#### Check 2: Is the value being sent?
- [ ] Open browser console
- [ ] Edit a record and select a BDE
- [ ] Look for log: `Submitting data: {...}`
- [ ] Check if `bde` field is present and is a number

**Expected**: `bde: 1` (number, not string)
**Wrong**: `bde: "1"` (string) or `bde: null`

#### Check 3: Is the backend receiving it?
- [ ] Check backend terminal
- [ ] Look for the PUT request
- [ ] Check if there are any errors

**Add this to views.py temporarily for debugging**:
```python
def perform_update(self, serializer):
    print("=== DEBUG ===")
    print("Validated data:", serializer.validated_data)
    print("BDE in data:", serializer.validated_data.get('bde'))
    print("=============")
    instance = self.get_object()
    if self.request.user.role != 'ADMIN' and instance.bde != self.request.user:
        raise permissions.PermissionDenied("You can only edit your own DB Records.")
    serializer.save()
```

#### Check 4: Is the data being saved?
- [ ] After updating, refresh the page
- [ ] Check if BDE column updates
- [ ] If not, check the database directly

**Check database**:
```bash
cd crm_backend
python manage.py shell
```
```python
from core.models import DBRecord
record = DBRecord.objects.get(serial_number=1)
print(f"BDE: {record.bde}")
print(f"BDE ID: {record.bde_id}")
```

---

## Common Issues:

### Issue 1: Dropdown is Empty
**Cause**: Users API not returning data
**Fix**: Check if `/api/users/` endpoint works
```bash
# Test in browser or curl
curl http://127.0.0.1:8000/api/users/
```

### Issue 2: BDE is null in submitData
**Cause**: Form value not being captured
**Fix**: Check if `name="bde"` attribute is on the select element

### Issue 3: Backend always auto-assigns
**Cause**: BDE not in validated_data
**Fix**: Check if `bde` is in `read_only_fields` in serializer (it should NOT be)

### Issue 4: Permission Error
**Cause**: Non-admin trying to edit someone else's record
**Fix**: Make sure you're logged in as admin

---

## Expected Behavior:

### When Creating New Record:
1. **BDE dropdown empty** → Auto-assigns to logged-in user
2. **BDE dropdown has selection** → Assigns to selected user

### When Editing Existing Record:
1. **Admin user** → Can change BDE to anyone
2. **Non-admin user** → Can only edit their own records

---

## Quick Test Script:

Open browser console and run:
```javascript
// Test if users API works
fetch('http://127.0.0.1:8000/api/users/', {
  headers: {
    'Authorization': 'Bearer ' + localStorage.getItem('access_token')
  }
})
.then(r => r.json())
.then(data => console.log('Users:', data))
.catch(err => console.error('Error:', err));
```

---

## If Nothing Works:

1. **Clear browser cache**: Ctrl+Shift+Delete
2. **Hard refresh**: Ctrl+F5
3. **Check if backend restarted**: Look for "Starting development server" message
4. **Check for Python errors**: Look in backend terminal
5. **Check for JS errors**: Look in browser console

---

## Success Indicators:

✅ Dropdown shows list of users
✅ Console log shows: `BDE after conversion: 1 Type: number`
✅ Console log shows: `Submitting data: {..., bde: 1}`
✅ Backend terminal shows: `"PUT /api/db-records/1/ HTTP/1.1" 200`
✅ Table shows assigned user name instead of "Unassigned"
✅ Refreshing page keeps the assignment

---

**After following these steps, the BDE assignment should work!**
