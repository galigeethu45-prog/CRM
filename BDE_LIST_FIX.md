# BDE List Not Showing in Import Modal - FIXED

## Problem
When clicking Import and selecting a CSV file, the BDE assignment modal was showing:
- "Assign to Me" option ✅
- "Assign to BDE" as a disabled label ❌
- **No actual Sales Rep names** ❌

## Root Cause
The modal was trying to get BDE list from `uniqueBDEs` which:
1. Only contains BDEs that already have assigned records
2. If no records exist or all are unassigned, the list is empty
3. Was not fetching from the Users API directly

## Solution

### 1. Fetch BDEs from Users API
**File**: `frontend/src/pages/DBRecords.jsx`

Added:
```javascript
const [availableBDEs, setAvailableBDEs] = useState([]);

const fetchBDEList = async () => {
  try {
    const response = await axiosInstance.get('users/');
    // Filter only Sales Reps
    const bdes = response.data
      .filter(user => user.role === 'SALES_REP' && user.is_active)
      .map(user => user.full_name || user.email);
    setAvailableBDEs(bdes);
  } catch (error) {
    console.error("Error fetching BDE list:", error);
  }
};
```

Now calls `fetchBDEList()` on component mount.

### 2. Pass Correct BDE List to Modal
Changed from:
```javascript
bdeList={uniqueBDEs.filter(bde => bde !== 'Unassigned')}
```

To:
```javascript
bdeList={availableBDEs}
```

### 3. Improved Modal Dropdown UI
**File**: `frontend/src/components/modals/BDEAssignmentModal.jsx`

Removed `<optgroup>` (which was showing as selectable in some browsers)

New structure:
```javascript
<option value="SELF">🙋 Assign to Me</option>
{bdeList.length > 0 && <option disabled>── Assign to Sales Rep ──</option>}
{bdeList.map((bde) => (
  <option key={bde} value={bde}>
    👤 {bde}
  </option>
))}
{bdeList.length === 0 && <option disabled>No Sales Reps available</option>}
```

## Now Shows
✅ "Assign to Me" (default)
✅ Visual separator
✅ **All Active Sales Reps:**
   - Kowsalya Shiny
   - Luffy Monkey
   - Sanjay Bairavan
   - zoro hunter

## Testing
1. Go to DB Records page
2. Click "Import" button
3. Select any CSV file
4. Modal should now show:
   - 🙋 Assign to Me
   - ── Assign to Sales Rep ──
   - 👤 Kowsalya Shiny
   - 👤 Luffy Monkey
   - 👤 Sanjay Bairavan
   - 👤 zoro hunter

## Files Changed
- ✅ `frontend/src/pages/DBRecords.jsx` (fetch BDEs from API)
- ✅ `frontend/src/components/modals/BDEAssignmentModal.jsx` (improved dropdown)
