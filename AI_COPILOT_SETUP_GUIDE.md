# 🤖 AI Copilot Setup Guide - Free API Keys

Your CRM AI Copilot is ready to go! You just need to configure the AI API keys to activate it.

---

## 🔑 How to Get FREE Gemini API Key (Primary - RECOMMENDED)

### Step 1: Go to Google AI Studio
Visit: **https://aistudio.google.com/app/apikey**

### Step 2: Sign in with Google Account
- Use any Google account (Gmail)
- It's completely **FREE** with generous limits

### Step 3: Create API Key
1. Click **"Get API Key"** or **"Create API Key"**
2. Select **"Create API key in new project"** (or use existing project)
3. Copy the generated API key (starts with `AIza...`)

### Step 4: Free Tier Limits
- ✅ **60 requests per minute**
- ✅ **1500 requests per day**
- ✅ **1 million tokens per day**
- ✅ **No credit card required**
- ✅ **Never expires**

### Step 5: Add to Your CRM Backend
Open the `.env` file in `crm_backend/` folder and add:
```env
GEMINI_API_KEY=AIzaSyC...your_key_here
```

---

## ⚡ How to Get FREE Groq API Key (Fallback - Optional)

Groq provides **super-fast inference** with Llama 3 models.

### Step 1: Go to Groq Console
Visit: **https://console.groq.com/**

### Step 2: Sign Up
1. Click **"Sign In"** (or "Get Started")
2. Sign up with:
   - Google account OR
   - GitHub account OR
   - Email

### Step 3: Create API Key
1. After login, go to **"API Keys"** section
2. Click **"Create API Key"**
3. Give it a name (e.g., "CRM Copilot")
4. Copy the key (starts with `gsk_...`)

### Step 4: Free Tier Limits
- ✅ **30 requests per minute**
- ✅ **14,400 requests per day**
- ✅ **Ultra-fast inference (< 1 second)**
- ✅ **No credit card required**

### Step 5: Add to Your CRM Backend
Open the `.env` file in `crm_backend/` folder and add:
```env
GROQ_API_KEY=gsk_...your_key_here
```

---

## 📝 Complete .env File Example

Your `crm_backend/.env` file should look like this:

```env
# Database
SECRET_KEY=your-django-secret-key

# AI Copilot (Primary)
GEMINI_API_KEY=AIzaSyC...your_gemini_key_here

# AI Copilot (Optional Fallback)
GROQ_API_KEY=gsk_...your_groq_key_here

# Other settings...
DEBUG=True
```

---

## 🚀 How to Activate the AI Copilot

### 1. Add API Keys to .env File
Follow the steps above to add your keys to the `.env` file.

### 2. Restart Django Backend
```bash
cd crm_backend
python manage.py runserver
```

### 3. Open Your CRM Frontend
The AI Copilot floating button will appear in the **bottom-right corner** of every page!

### 4. Test It!
Click the AI button and try these queries:
- "Show pipeline overview"
- "How many payments are successful?"
- "Who is the best BDE?"
- "Create a task to follow up with Acme Corp"
- "Convert all full records to leads"

---

## 🎯 AI Copilot Capabilities

Your AI Copilot can:

### 📊 **Analytics & Reports**
- Pipeline summaries
- Revenue analysis
- Win rate calculations
- BDE performance rankings

### 🔍 **Database Queries**
- Count records ("How many leads?")
- Sum totals ("Total payment amount?")
- List records ("Show me new leads")
- Filter data ("Payments with status SUCCESS")

### ✅ **Task Management**
- Create tasks
- List your active tasks
- Schedule follow-ups

### 🔄 **Bulk Operations**
- Convert DB Records → Leads
- Auto-assign records to BDEs
- Load balancing

### 💡 **Smart Insights**
- Identify bottlenecks
- Suggest next actions
- Performance trends

---

## 🛡️ Fallback System

Your copilot has 3 layers of AI:

1. **Gemini 1.5 Flash** (Primary)
   - Most powerful
   - Function calling
   - Multi-turn conversations

2. **Groq Llama3** (Fallback)
   - Activates if Gemini fails
   - Ultra-fast responses
   - Cloud-based

3. **Python ORM Agent** (Always Available)
   - Never fails
   - Runs locally
   - Direct database access

---

## 🎨 UI Features

The floating AI widget includes:

- ✨ **Beautiful dark theme** with gradient effects
- 🔄 **Expandable interface** (click expand icon)
- 💬 **Conversation history** (remembers context)
- 🏷️ **Source badges** (shows which AI answered)
- 🛠️ **Tool indicators** (shows database operations)
- 📋 **Quick suggestions** (8 preset queries)
- 📋 **Copy messages** (hover over bot replies)
- 🧹 **Clear chat** (trash icon in header)
- ⌨️ **Keyboard shortcuts** (Enter to send)

---

## 🔧 Troubleshooting

### Copilot Not Showing?
1. Make sure Django backend is running
2. Check browser console for errors (F12)
3. Refresh the page (Ctrl+R)

### "Connection Error" Message?
1. Verify Django server is running on `http://localhost:8000`
2. Check CORS settings in Django
3. Verify API endpoint is accessible: `http://localhost:8000/api/copilot/chat/`

### No AI Response?
1. Check `.env` file has GEMINI_API_KEY
2. Verify API key is valid (no spaces, quotes)
3. Restart Django server after adding keys
4. Check Django console for error messages

### Rate Limit Errors?
- Gemini: 60 requests/min (wait 1 minute)
- Groq: 30 requests/min (wait 1 minute)
- Python fallback will activate automatically

---

## 📚 API Documentation

### Gemini AI Studio
- **Docs**: https://ai.google.dev/gemini-api/docs
- **Pricing**: https://ai.google.dev/pricing
- **Limits**: https://ai.google.dev/gemini-api/docs/quota

### Groq
- **Docs**: https://console.groq.com/docs/quickstart
- **Models**: https://console.groq.com/docs/models
- **Limits**: https://console.groq.com/docs/rate-limits

---

## 💡 Pro Tips

### 1. Use Natural Language
Ask questions naturally:
- ✅ "How many deals did we close this month?"
- ✅ "Show me all high-priority tasks"
- ✅ "Who are my top 3 BDEs?"

### 2. Be Specific with Filters
For targeted queries:
- "Show leads with status NEW"
- "Count payments where status is SUCCESS"
- "List opportunities in NEGOTIATION stage"

### 3. Use Quick Suggestions
Click the chips at the bottom for instant common queries.

### 4. Multi-Turn Conversations
Ask follow-up questions:
- You: "Show pipeline overview"
- AI: [Shows stats]
- You: "Now show me only the won deals"

### 5. Bulk Operations
Save time with automation:
- "Convert all full records to leads"
- "Assign all unassigned leads to BDEs"

---

## 🎉 That's It!

Your CRM now has an **enterprise-grade AI assistant** that can:
- Query any data in real-time
- Create records and tasks
- Generate insights and reports
- Automate bulk operations
- Answer questions in natural language

**Enjoy your AI-powered CRM!** 🚀

---

*Last Updated: 2024*
*For support, check the Django logs in the terminal*
