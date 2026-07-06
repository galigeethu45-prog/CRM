# 🧪 TESTING GUIDE - CRM System

## Quick Testing Steps

### 1. Start Both Servers

**Terminal 1 - Backend:**
```bash
cd c:\Users\HP\OneDrive\Desktop\CRM1\crm_backend
python manage.py runserver
```
✅ Should see: "Starting development server at http://127.0.0.1:8000/"

**Terminal 2 - Frontend:**
```bash
cd c:\Users\HP\OneDrive\Desktop\CRM1\frontend
npm run dev
```
✅ Should see: "Local: http://localhost:5173/"

---

### 2. Login
1. Open browser: http://localhost:5173
2. Login with:
   - Username: `admin`
   - Password: `admin`

---

### 3. Test DB Records (5 minutes)

**Navigate to:** DB Records (from sidebar)

**Test Create:**
1. Click "New Record" button (top right)
2. Fill in required fields:
   - Company Name: "Test Company Inc"
   - Contact Name: "John Doe"
   - Email: "john@testcompany.com"
   - Website: "www.testcompany.com"
3. Click "Create"
4. ✅ Should see new record in the list

**Test Edit:**
1. Click blue Edit icon on the record you just created
2. Change Company Name to "Test Company LLC"
3. Click "Update"
4. ✅ Should see updated name in the list

**Test Search:**
1. Type "Test Company" in search bar
2. ✅ Should filter to show only matching records

**Test Delete:**
1. Click red Trash icon on the test record
2. Confirm deletion
3. ✅ Record should disappear from list

---

### 4. Test Outreach Pipeline (3 minutes)

**Navigate to:** Outreach (from sidebar)

**Test Create:**
1. Click "New Outreach" button
2. Select a DB Record from dropdown
3. Fill in:
   - Source: "LinkedIn"
   - Status: "Fresh"
   - First Outreach Method: "Email"
   - First Outreach Date: Today's date
4. Click "Create"
5. ✅ Should see new outreach record

**Test Edit:**
1. Click blue Edit icon
2. Change Status to "Connected"
3. Click "Update"
4. ✅ Status badge should update

**Test Delete:**
1. Click red Trash icon
2. Confirm deletion
3. ✅ Record removed

---

### 5. Test Follow-ups (3 minutes)

**Navigate to:** Follow-ups (from sidebar)

**Test Create:**
1. Click "New Follow-up" button
2. Select a DB Record
3. Fill in:
   - Date: Today
   - Mode: "Call"
   - Subject: "Initial discussion"
   - Response: "Interested"
   - Next Due Date: Tomorrow
4. Click "Create"
5. ✅ Should see new follow-up with auto-calculated aging and priority

**Test Priority Filter:**
1. Use priority dropdown to filter
2. ✅ Should show only matching priority records

**Test Edit & Delete:**
1. Click Edit icon, modify, save
2. Click Delete icon, confirm
3. ✅ Both should work

---

### 6. Test Final Outcome (3 minutes)

**Navigate to:** Final Outcome (from sidebar)

**Test Create:**
1. Click "New Outcome" button
2. Select:
   - DB Record
   - Company
   - Closing Date: Today
   - Final Status: "Closed-Won"
   - Closed Value: 50000
3. Click "Create"
4. ✅ Should see new outcome with calculated days to close
5. ✅ Stats cards should update (Total Revenue, Win Rate, etc.)

**Test Edit & Delete:**
1. Test Edit and Delete buttons
2. ✅ Both should work

---

### 7. Test Solutions (2 minutes)

**Navigate to:** Solutions (from sidebar)

**Test View:**
1. ✅ Should see 6 pre-loaded solutions:
   - IT Infra Services
   - IT Software Services
   - Out Sourcing
   - AMS
   - HR & Staffing
   - Training

**Test Create:**
1. Click "New Solution" button
2. Fill in:
   - Solution Name: "Cloud Services"
   - Description: "Cloud infrastructure and migration"
   - Active: Checked
3. Click "Create"
4. ✅ Should see new solution card

**Test Edit:**
1. Click Edit icon on any solution
2. Modify description
3. Click "Update"
4. ✅ Changes should save

**Test Delete:**
1. Click Delete icon on test solution
2. Confirm
3. ✅ Card should disappear

---

## 🎯 Quick Verification Checklist

### All Pages Should Have:
- [ ] "New [Item]" button in top right
- [ ] Search bar working
- [ ] Edit button (blue pencil icon) on each record
- [ ] Delete button (red trash icon) on each record
- [ ] Modal opens when clicking New or Edit
- [ ] Modal closes when clicking Cancel or X
- [ ] Data refreshes after Create/Update/Delete
- [ ] Confirmation dialog appears before Delete
- [ ] Loading spinner shows while fetching data
- [ ] Empty state message when no records

### Auto-Calculations to Verify:

**DB Records:**
- [ ] Email Validation shows "Match" when email domain matches website
- [ ] Data Status shows "Full" when all key fields filled

**Follow-ups:**
- [ ] Aging Bucket auto-calculates (Fresh/Warm/Cold/Dead)
- [ ] Priority auto-calculates (High/Medium/Low)
- [ ] Overdue Days shows when past due date
- [ ] Follow-up Status shows "Due Today" or "Overdue" correctly

**Final Outcome:**
- [ ] Days Taken to Close auto-calculates
- [ ] Stats cards update with new data

---

## 🐛 Common Issues & Solutions

### Issue: "New Record" button doesn't work
**Solution:** Check browser console (F12) for errors. Verify modal file exists.

### Issue: Data doesn't appear
**Solution:** 
1. Check backend is running (http://127.0.0.1:8000/admin)
2. Check browser console for API errors
3. Verify you're logged in

### Issue: Delete doesn't work
**Solution:** Check if confirmation dialog appears. Check console for errors.

### Issue: Modal doesn't close after save
**Solution:** Check console for API errors. Data might not be saving.

### Issue: Dropdown is empty (DB Records, Companies, etc.)
**Solution:** Create some records first in the respective sections.

---

## ✅ Success Criteria

Your system is working correctly if:
1. ✅ All 5 pages load without errors
2. ✅ All "New" buttons open modals
3. ✅ All forms can be submitted successfully
4. ✅ All Edit buttons open pre-filled modals
5. ✅ All Delete buttons remove records after confirmation
6. ✅ Search and filters work on all pages
7. ✅ Auto-calculations display correctly
8. ✅ Stats cards show accurate numbers
9. ✅ No console errors in browser
10. ✅ No errors in backend terminal

---

## 🎉 If All Tests Pass

**Congratulations!** Your CRM system is fully functional and ready for production use!

You can now:
- Train your sales team
- Import real data
- Start tracking prospects
- Monitor sales pipeline
- Analyze performance metrics

---

## 📊 Performance Testing (Optional)

### Test with Volume:
1. Import 100+ DB records via CSV
2. Create 50+ follow-ups
3. Verify search still works fast
4. Verify filters work correctly
5. Check page load times

### Test Permissions:
1. Create a BDE user (non-admin)
2. Login as BDE
3. Verify they can only edit their own records
4. Verify admins can edit any record

---

**Happy Testing! 🚀**
