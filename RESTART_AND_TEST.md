# Restart Backend and Test Import - Step by Step

## Problem
Bulk import shows success but no records appear in the DB Records list.

## Root Cause
The backend code has been updated but the Django server needs to be restarted to load the changes.

## Solution - Follow These Steps Exactly

### Step 1: Stop Django Server
Open PowerShell and run:
```powershell
cd C:\Users\HP\OneDrive\Desktop\CRM1
Get-Process python | Where-Object {$_.Path -like "*CRM1*"} | Stop-Process -Force
```

### Step 2: Start Django Server Fresh
```powershell
cd crm_backend
python manage.py runserver
```

**Keep this terminal open** - you need to watch the console output!

### Step 3: Test with Sample File
I've created a test file for you at: `C:\Users\HP\OneDrive\Desktop\CRM1\test_import.csv`

This file has 2 test records with all fields filled in correctly.

### Step 4: Import the Test File
1. Open your browser
2. Go to DB Records page
3. Click **"Import"** button
4. Select the file: `test_import.csv`
5. **BDE Assignment Modal** will open
6. Select **"Assign to Me"** or pick a Sales Rep
7. Click **"Import Records"**

### Step 5: Watch Django Console
In the terminal where Django is running, you should see:
```
CSV Headers: ['company_name', 'website', 'industry', 'location', ...]
First row data: {'company_name': 'Test Company 1', 'website': 'https://test1.com', ...}
Total records created: 2
Total errors: 0
```

### Step 6: Check Results
- ✅ You should see: **"Successfully imported 2 DB Records"** toast message
- ✅ Two new records should appear in the list:
  - Test Company 1
  - Test Company 2
- ✅ All fields should be populated
- ✅ BDE should be assigned correctly

## If It Still Doesn't Work

### Check Django Console Output
Look for:
1. **CSV Headers** - Should match your file
2. **First row data** - Should show actual values
3. **Errors** - Any error messages
4. **Records created count** - Should be > 0

### Common Issues:

**Issue:** Console shows "Total records created: 0"
**Solution:** Check CSV format - headers must match exactly

**Issue:** No console output at all
**Solution:** Django server not restarted - repeat Step 1 & 2

**Issue:** Errors in console
**Solution:** Share the exact error message

## Your CSV File Format

Based on your screenshot, your CSV should have these exact headers:
```
company_name,website,industry,location,country,revenue,employee_count,erp_system,contact_name,designation,email,mobile_number,direct_number,linkedin
```

**Important:** No spaces around commas, exact spelling and case!

## Test File Contents
File: `test_import.csv`
```csv
company_name,website,industry,location,country,revenue,employee_count,erp_system,contact_name,designation,email,mobile_number,direct_number,linkedin
Test Company 1,https://test1.com,Technology,Bangalore,India,$1M-$5M,50,SAP,John Doe,CEO,john@test1.com,9876543210,080-12345678,https://linkedin.com/in/johndoe
Test Company 2,https://test2.com,Manufacturing,Mumbai,India,$5M-$10M,100,Oracle,Jane Smith,CTO,jane@test2.com,9876543211,022-87654321,https://linkedin.com/in/janesmith
```

## After Successful Test

Once the test file works:
1. Try your real CSV file
2. Make sure headers match exactly
3. Check for any empty company_name fields
4. Watch Django console for errors

## Quick Debug Commands

### Check Database Directly:
```powershell
cd crm_backend
python manage.py shell
```

Then in the shell:
```python
from core.models import DBRecord
DBRecord.objects.count()  # Show total count
DBRecord.objects.last()   # Show last record
DBRecord.objects.all().delete()  # Clear all (if testing)
```

## Need Help?

Share:
1. Django console output (from Step 5)
2. Browser console errors (F12 → Console tab)
3. Network tab response (F12 → Network tab → bulk_upload request)

---

**Start with Step 1 now and let me know what you see in the Django console after Step 5!**
