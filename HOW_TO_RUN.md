# 🚀 CRM System - Quick Start Guide

## ✅ System is Now Running!

### 📍 Access URLs:
- **Frontend (React)**: http://localhost:5173
- **Backend (Django)**: http://127.0.0.1:8000
- **Admin Panel**: http://127.0.0.1:8000/admin

---

## 🔐 Login Credentials:

**Username**: `admin`  
**Password**: `admin`

---

## 🎯 How to Start the System (Next Time):

### Option 1: Using Batch Files (Easiest)
1. Double-click `START_BACKEND.bat` (starts Django server)
2. Double-click `START_FRONTEND.bat` (starts React app)
3. Open browser: http://localhost:5173

### Option 2: Manual Start

**Terminal 1 - Backend:**
```bash
cd crm_backend
..\venv\Scripts\activate
python manage.py runserver![alt text](image.png)
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

---

## 📱 Available Pages:

After logging in, you can access:

1. **Dashboard** - Analytics and metrics
2. **Leads** - Lead management
3. **Opportunities** - Deal pipeline
4. **Contacts** - Contact management
5. **Companies** - Company records
6. **Products** - Product catalog
7. **RFQ** - Request for Quotations
8. **Orders** - Order management
9. **Tasks** - Task tracking
10. **Payments** - Payment records
11. **Pipeline** - Visual sales pipeline
12. **Email Extractor** - AI email parsing
13. **Website Inquiry** - Webhook logs
14. **Automations** - Automation rules
15. **Settings** - User settings

---

## 🛑 How to Stop the Servers:

- Press `Ctrl + C` in each terminal window
- Or close the terminal windows

---

## 🔧 Troubleshooting:

### Backend won't start:
```bash
cd crm_backend
..\venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
```

### Frontend won't start:
```bash
cd frontend
npm install
npm run dev
```

### Can't login:
Create a new superuser:
```bash
cd crm_backend
..\venv\Scripts\activate
python manage.py createsuperuser
```

---

## 📊 Current System Features:

✅ User Authentication (JWT)
✅ Lead Management
✅ Opportunity Tracking
✅ Contact & Company Management
✅ Product Catalog
✅ RFQ & Order Processing
✅ Task Management
✅ Payment Tracking
✅ Dashboard Analytics
✅ CSV Import/Export
✅ Automation Rules
✅ Webhook Integration

---

## 🎨 Tech Stack:

**Backend:**
- Django 5.0.3
- Django REST Framework
- JWT Authentication
- SQLite Database
- Celery (Background Tasks)

**Frontend:**
- React 19.2.4
- Vite (Build Tool)
- TailwindCSS (Styling)
- Framer Motion (Animations)
- Recharts (Charts)
- Zustand (State Management)
- Axios (API Calls)

---

## 📝 Notes:

- The system is currently in **development mode**
- Database: SQLite (located at `crm_backend/db.sqlite3`)
- All data is stored locally
- CORS is enabled for localhost

---

**Enjoy your CRM System! 🎉**


---

## 🤖 AI Copilot Setup (Optional but Recommended)

Your CRM includes a **production-ready AI Assistant** powered by Google Gemini!

### Quick Setup (5 minutes):

1. **Get FREE Gemini API Key**:
   - Visit: https://aistudio.google.com/app/apikey
   - Sign in with Google account
   - Click "Create API Key"
   - Copy the key (starts with `AIza...`)

2. **Add to .env file**:
   ```bash
   # Open crm_backend/.env and add:
   GEMINI_API_KEY=AIzaSyC...your_actual_key_here
   ```

3. **Restart Django**:
   ```bash
   # Stop Django (Ctrl+C) then restart:
   cd crm_backend
   python manage.py runserver
   ```

4. **Test it**:
   - Open CRM in browser
   - Look for **glowing AI button** in bottom-right corner
   - Click and start chatting!

### AI Copilot Features:
- ✅ Real-time database queries
- ✅ Natural language analytics
- ✅ BDE performance rankings
- ✅ Create tasks and leads
- ✅ Bulk operations (convert, assign)
- ✅ Pipeline insights

### Example Queries:
- "Show pipeline overview"
- "How many payments are successful?"
- "Who is the best BDE?"
- "Create a task to follow up with Acme Corp"
- "Convert all full records to leads"

### Documentation:
- **Quick Start**: See `AI_COPILOT_QUICK_START.md`
- **API Keys Guide**: See `GET_FREE_API_KEYS.md`
- **Complete Setup**: See `AI_COPILOT_SETUP_GUIDE.md`

---
