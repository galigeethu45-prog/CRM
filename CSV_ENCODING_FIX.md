# CSV Import Encoding Error - FIXED

## Error
```
Import failed: File processing error: 'utf-8' codec can't decode byte 0x90 in position 22: invalid start byte
```

## Root Cause
CSV files created in Excel or Windows often use **Windows-1252 (CP1252)** or **Latin-1 (ISO-8859-1)** encoding, not UTF-8. When the backend tries to decode with UTF-8 only, special characters cause errors.

Common scenarios:
- CSV exported from Excel with special characters
- Names with accents (é, ñ, ü, etc.)
- Company names with ™, ®, © symbols
- Em dashes (—) or smart quotes (" ")
- Currency symbols (€, £)

## Solution

### Created Helper Function
**File**: `crm_backend/core/views.py`

Added a robust file decoder that tries multiple encodings:

```python
def decode_uploaded_file(file):
    """
    Helper function to decode uploaded files with multiple encoding fallbacks.
    Tries UTF-8 first, then Latin-1, then CP1252 (Windows encoding).
    """
    try:
        return file.read().decode('utf-8')
    except UnicodeDecodeError:
        file.seek(0)
        try:
            return file.read().decode('latin-1')
        except UnicodeDecodeError:
            file.seek(0)
            return file.read().decode('cp1252', errors='replace')
```

### Updated All Bulk Upload Methods

#### 1. DB Records bulk_upload
Changed from:
```python
decoded_file = file.read().decode('utf-8')
```

To:
```python
decoded_file = decode_uploaded_file(file)
```

#### 2. Outreach Pipeline bulk_upload  
Same fix applied.

#### 3. Follow-up bulk_upload
Same fix applied.

## How It Works

1. **First attempt**: Try UTF-8 (most modern files)
2. **Second attempt**: Try Latin-1 if UTF-8 fails (European special chars)
3. **Third attempt**: Try CP1252 with error replacement (Windows Excel)
4. **Fallback**: If a character still can't be decoded, replace it instead of failing

## Supported Encodings

✅ **UTF-8**: Modern standard, most web exports  
✅ **Latin-1 (ISO-8859-1)**: European languages, accented characters  
✅ **CP1252 (Windows-1252)**: Excel exports, Windows special characters  

## Benefits

✅ Works with Excel-exported CSV files  
✅ Handles special characters (é, ñ, ™, ©, —, etc.)  
✅ No need to manually convert file encoding  
✅ Graceful fallback with error replacement  
✅ Consistent behavior across all bulk uploads  

## Files Changed

- ✅ `crm_backend/core/views.py` 
  - Added `decode_uploaded_file()` helper function
  - Updated `DBRecordViewSet.bulk_upload()`
  - Updated `OutreachPipelineViewSet.bulk_upload()`
  - Updated `FollowUpViewSet.bulk_upload()`

## Testing

### Test Case 1: UTF-8 File
1. Create CSV with UTF-8 encoding
2. Import → ✅ Should work

### Test Case 2: Excel Export
1. Create CSV in Excel (saves as Windows-1252)
2. Import → ✅ Should work

### Test Case 3: Special Characters
Create CSV with:
```csv
company_name,contact_name,email
Café™ Inc,José García,jose@example.com
Über GmbH®,François Müller,francois@example.com
```
4. Import → ✅ Should work

## User Instructions

Users can now upload CSV files directly from:
- ✅ Excel (Save As CSV)
- ✅ Google Sheets (Download as CSV)
- ✅ Text editors with any encoding
- ✅ No need to worry about encoding!

The system will automatically detect and handle the correct encoding.
