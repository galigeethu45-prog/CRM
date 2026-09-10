# Complete Bulk Import Guide & Troubleshooting

## Overview
This guide covers the complete bulk import functionality for DB Records, including setup, testing, and troubleshooting.

## CSV File Format

### Required Columns (Headers must match exactly):
```csv
company_name,website,industry,location,country,revenue,employee_count,erp_system,contact_name,designation,email,mobile_number,direct_number,linkedin
```

### Example CSV:
```csv
company_name,website,industry,location,country,revenue,employee_count,erp_system,contact_name,designation,email,mobile_number,direct_number,linkedin
Company Indo-MIM Pvt Ltd2,https://www.indo-mim.com/,Precision manufacturing,Hosekote Bangalore Karnataka,India,$10M-$50M,500,SAP,Rajesh Kumar,CEO,rajesh@indo-mim.com,9876543210,080-12345678,https://linkedin.com/in/rajeshkumar
TransFunnel Consulting,https://www.transfunnel.com,Business Consulting and Services,Bengaluru Karnataka,India,$1M-$5M,100,Oracle,Priya Sharma,Director,priya@transfunnel.com,9876543211,080-87654321,https://linkedin.com/in/priyasharma
```

### Important Notes:
1. **Header names must match exactly** (case-sensitive)
2. **company_name** is required (rows without it will be skipped)
3. **employee_count** must be a number or empty
4. All other fields can be empty
5. Save as CSV (UTF-8) for best compatibility

## Backend Changes Made

### 1. Helper Function for Encoding (`views.py`)
```python
def decode_uploaded_file(file):
    """
    Handles UTF-8, Latin-1, and CP1252 encodings.
    Normalizes line endings for cross-platform compatibility.
    """
```

### 2. User Lookup Enhancement
Backend now accepts:
- Email (primary)
- Username
- First name
- Last name
- Full name (first + last)

### 3. Robust CSV Parsing
- Skips empty rows
- Handles multi-line fields
- Strips whitespace from all fields
- Safely parses employee_count
- Detailed error reporting per row

### 4. Debug Logging
Added console output to help troubleshoot:
- CSV headers detected
- First row data
- Records created count
- Errors per row

## How to Test

### Step 1: Restart Django Server
```bash
# Stop existing Django processes
# On Windows PowerShell:
Get-Process python | Where-Object {$_.Path -like "*CRM1*"} | Stop-Process

# Navigate to backend directory
cd crm_backend

# Start Django server
python manage.py runserver
```

### Step 2: Check Backend Console
Watch the Django console for debug output when you upload:
```
CSV Headers: ['company_name', 'website', 'industry', ...]
First row data: {'company_name': 'Company Indo-MIM Pvt Ltd2', ...}
Total records created: 20
Total errors: 0
```

### Step 3: Upload Test File
1. Use the `test_import.csv` file created in the project root
2. Or create your own following the format above
3. Go to DB Records page
4. Click Import
5. Select file
6. Choose BDE assignment
7. Click "Import Records"

### Step 4: Verify Results
- Check success message: "Successfully imported X DB Records"
- Records should appear in the list
- Check BDE assignment is correct
- Verify all fields populated correctly

## Troubleshooting

### Issue 1: No Records Imported (0 records)

**Possible Causes:**
1. CSV headers don't match exactly
2. All rows have empty company_name
3. Silent errors not being shown

**Solutions:**
```bash
# Check Django console logs
# Look for:
CSV Headers: [...]  # Should match expected headers
First row data: {...}  # Should show actual data
Error: Row X: ...  # Any error messages
```

**Fix CSV Headers:**
Make sure your CSV has exactly:
```
company_name,website,industry,location,country,revenue,employee_count,erp_system,contact_name,designation,email,mobile_number,direct_number,linkedin
```

### Issue 2: Encoding Errors

**Error:** `'utf-8' codec can't decode...`

**Solution:** Already fixed! Backend now tries:
1. UTF-8
2. Latin-1  
3. CP1252

If still failing, resave CSV as UTF-8 in your editor.

### Issue 3: Newline Errors

**Error:** `new-line character seen in unquoted field`

**Solution:** Already fixed! Line endings are now normalized.

### Issue 4: BDE User Not Found

**Error:** `BDE user "X" not found`

**Solution:** Already fixed! Backend now accepts:
- Email
- Username
- Full name

Make sure the user exists and is active.

### Issue 5: Records Not Showing in UI

**Possible Causes:**
1. Records created but not refreshed
2. Filter hiding records
3. BDE filter not including new records

**Solutions:**
1. Refresh page manually (F5)
2. Clear all filters
3. Check "All BDEs" filter
4. Check backend database directly:

```bash
# In Django shell
python manage.py shell

>>> from core.models import DBRecord
>>> DBRecord.objects.count()  # Should show total records
>>> DBRecord.objects.last()  # Show most recent record
```

## API Endpoint Details

### Endpoint: `/api/v1/db-records/bulk_upload/`

**Method:** POST

**Content-Type:** multipart/form-data

**Parameters:**
- `file`: CSV file (required)
- `assign_to`: Email/username of BDE or "SELF" (required)
- `use_today_date`: "true" or "false" (optional, defaults to "true")

**Success Response:**
```json
{
  "detail": "Successfully imported 20 DB Records. Assigned to: John Doe.",
  "errors": null
}
```

**Error Response:**
```json
{
  "error": "File processing error: ..."
}
```

**Partial Success Response:**
```json
{
  "detail": "Successfully imported 18 DB Records. Assigned to: John Doe.",
  "errors": [
    "Row 5 (Company X): Invalid email format",
    "Row 12 (Company Y): Missing required field"
  ]
}
```

## Frontend Flow

1. User clicks "Import" button
2. User selects CSV file
3. **BDEAssignmentModal opens** with dropdown
4. User selects:
   - "Assign to Me" (default), or
   - Specific Sales Rep from list
5. User clicks "Import Records"
6. **Frontend:**
   - Creates FormData with file + assign_to + use_today_date
   - POSTs to `/api/v1/db-records/bulk_upload/`
   - Shows loading spinner
7. **Backend:**
   - Decodes file with multiple encoding fallbacks
   - Parses CSV with DictReader
   - Validates and creates records
   - Returns success/error response
8. **Frontend:**
   - Shows toast notification
   - Refreshes records list
   - Closes modal

## Database Schema

### DBRecord Model Fields:
- `company_name` (required)
- `website`
- `industry`
- `location`
- `country`
- `revenue`
- `employee_count` (integer, nullable)
- `erp_system`
- `contact_name`
- `designation`
- `email`
- `mobile_number`
- `direct_number`
- `linkedin`
- `db_date` (auto-set to today)
- `bde` (ForeignKey to User)
- `created_by` (ForeignKey to User)

## Files Modified

### Backend:
- ✅ `crm_backend/core/views.py`
  - Added `decode_uploaded_file()` helper
  - Enhanced `DBRecordViewSet.bulk_upload()`
  - Added flexible user lookup
  - Added error handling and logging

### Frontend:
- ✅ `frontend/src/pages/DBRecords.jsx`
  - Added `fetchBDEList()` to get Sales Reps
  - Added `handleBulkImport()` with FormData
  - Integrated BDEAssignmentModal

- ✅ `frontend/src/components/modals/BDEAssignmentModal.jsx` (NEW)
  - Dropdown with Sales Reps list
  - Email as value, display name as label

## Next Steps If Still Not Working

1. **Check Django Console:**
   ```bash
   # You should see:
   CSV Headers: [...]
   First row data: {...}
   Total records created: X
   ```

2. **Check Django Database:**
   ```bash
   python manage.py shell
   >>> from core.models import DBRecord
   >>> DBRecord.objects.all()
   >>> DBRecord.objects.last().__dict__
   ```

3. **Enable Django Debug Mode:**
   In `crm_backend/crm_backend/settings.py`:
   ```python
   DEBUG = True
   ```

4. **Check Network Tab in Browser:**
   - Open DevTools (F12)
   - Go to Network tab
   - Upload file
   - Check POST request to `bulk_upload/`
   - Look at Response

5. **Test with curl:**
   ```bash
   curl -X POST http://localhost:8000/api/v1/db-records/bulk_upload/ \
     -H "Authorization: Bearer YOUR_TOKEN" \
     -F "file=@test_import.csv" \
     -F "assign_to=SELF" \
     -F "use_today_date=true"
   ```

## Success Criteria

✅ Upload CSV file  
✅ Select BDE from dropdown  
✅ See "Successfully imported X records" message  
✅ Records appear in DB Records list  
✅ All fields populated correctly  
✅ BDE assignment is correct  
✅ created_by is set to current user  
✅ db_date is set to today  

If you're still having issues after following this guide, check the Django console output and share the logs!
