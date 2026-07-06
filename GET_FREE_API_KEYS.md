# 🔑 Get FREE AI API Keys - Quick Guide

Your AI Copilot needs at least ONE API key to work. Both are **100% FREE**!

---

## 🌟 Option 1: Google Gemini API (RECOMMENDED)

### Why Choose Gemini?
- ✅ **Best for CRM**: Most accurate for complex queries
- ✅ **Most generous**: 1500 requests/day FREE
- ✅ **Function calling**: Can use database tools
- ✅ **No credit card**: Never required
- ✅ **Never expires**: Use forever for free

### 📝 Step-by-Step Instructions:

#### Step 1: Visit Google AI Studio
🔗 **Click here**: https://aistudio.google.com/app/apikey

#### Step 2: Sign In
- Use your Google account (Gmail)
- Or create a free Google account

#### Step 3: Create Your API Key
1. Click the **"Get API Key"** button (or "Create API Key")
2. Choose **"Create API key in new project"**
3. **COPY** the key that appears (starts with `AIza...`)

#### Step 4: Add to Your CRM
1. Open the file: `crm_backend/.env`
2. Find this line:
   ```
   GEMINI_API_KEY=your_gemini_key_here
   ```
3. Replace `your_gemini_key_here` with your actual key:
   ```
   GEMINI_API_KEY=AIzaSyC...your_actual_key
   ```
4. Save the file

#### Step 5: Restart Django
```bash
# Stop Django (Ctrl+C in terminal)
# Then restart:
cd crm_backend
python manage.py runserver
```

### ✅ Done! Your AI Copilot is now LIVE!

---

## ⚡ Option 2: Groq API (Super Fast Fallback)

### Why Add Groq?
- ✅ **Fastest**: Responses in < 1 second
- ✅ **Reliable**: Backup if Gemini is down
- ✅ **Free**: 14,400 requests/day
- ✅ **No credit card**: 100% free

### 📝 Step-by-Step Instructions:

#### Step 1: Visit Groq Console
🔗 **Click here**: https://console.groq.com/

#### Step 2: Sign Up
- Click **"Sign In"** (top right)
- Choose one:
  - Sign up with Google
  - Sign up with GitHub
  - Sign up with Email

#### Step 3: Create Your API Key
1. After login, click **"API Keys"** in the left sidebar
2. Click **"Create API Key"**
3. Give it a name: `CRM Copilot`
4. **COPY** the key (starts with `gsk_...`)

#### Step 4: Add to Your CRM
1. Open the file: `crm_backend/.env`
2. Find this line:
   ```
   # GROQ_API_KEY=gsk_your_groq_key_here
   ```
3. Remove the `#` and replace with your key:
   ```
   GROQ_API_KEY=gsk_...your_actual_key
   ```
4. Save the file

#### Step 5: Restart Django
```bash
# Stop Django (Ctrl+C in terminal)
# Then restart:
cd crm_backend
python manage.py runserver
```

---

## 🎯 Where to Find the Floating AI Button?

After adding keys and restarting Django:

1. Open your CRM in the browser: `http://localhost:3000`
2. Login with your credentials
3. Look at the **bottom-right corner** of ANY page
4. You'll see a **glowing AI button** 🤖
5. Click it to open the AI Copilot chat!

---

## 🧪 Test Your AI Copilot

Try these sample queries:

### 📊 Analytics
- "Show pipeline overview"
- "How many deals did we win?"
- "What's our total revenue?"

### 🏆 Team Performance
- "Who is the best BDE?"
- "Show BDE performance ranking"
- "How many leads does each BDE have?"

### 📋 Data Queries
- "How many payments are successful?"
- "List all high-priority tasks"
- "Show me new leads"
- "Count opportunities in negotiation stage"

### ✅ Task Management
- "Create a task to follow up with Acme Corp"
- "Show my active tasks"
- "List tasks due today"

### 🔄 Bulk Operations
- "Convert all full records to leads"
- "Assign unassigned leads to BDEs"

---

## 🛡️ AI Fallback System

Your copilot has 3 AI layers (automatic fallback):

1. **Gemini 1.5 Flash** (if GEMINI_API_KEY is set)
   - Primary AI
   - Most powerful
   - Function calling

2. **Groq Llama3** (if GROQ_API_KEY is set)
   - Backup AI
   - Ultra-fast
   - Activates if Gemini fails

3. **Python ORM Agent** (always available)
   - Built-in fallback
   - Never fails
   - Direct database access

**You only need ONE key, but having both gives you the best experience!**

---

## 🎨 AI Copilot Features

### Beautiful UI
- ✨ Dark theme with gradient effects
- 🔄 Expandable chat window
- 💬 Conversation memory
- 🏷️ AI source badges
- 🛠️ Database tool indicators
- 📋 8 quick suggestion chips

### Smart Capabilities
- 🔍 Real-time database queries
- 📊 Analytics and reports
- ✅ Create tasks and leads
- 🔄 Bulk operations
- 🤖 Natural language understanding
- 📈 Performance insights

---

## ❓ Troubleshooting

### "Connection error" message?
✅ **Solution**: Make sure Django is running (`python manage.py runserver`)

### AI button not showing?
✅ **Solution**: 
1. Refresh the page (Ctrl+R or F5)
2. Check browser console (F12) for errors
3. Make sure you're logged in

### "No response received" error?
✅ **Solution**:
1. Check your API key is correct in `.env` file
2. Make sure there are NO spaces or quotes around the key
3. Restart Django after changing `.env`
4. Check Django terminal for error messages

### Rate limit errors?
✅ **Solution**: 
- Gemini: Wait 1 minute (60 requests/min limit)
- Groq: Wait 1 minute (30 requests/min limit)
- Python fallback activates automatically

---

## 📚 Useful Links

### Gemini AI
- **Get API Key**: https://aistudio.google.com/app/apikey
- **Documentation**: https://ai.google.dev/gemini-api/docs
- **Pricing**: https://ai.google.dev/pricing (Free tier is very generous!)

### Groq
- **Get API Key**: https://console.groq.com/
- **Documentation**: https://console.groq.com/docs/quickstart
- **Models**: https://console.groq.com/docs/models

---

## 🎉 Quick Start Summary

### Minimum Setup (5 minutes):
1. Get Gemini key from https://aistudio.google.com/app/apikey
2. Add to `crm_backend/.env` file
3. Restart Django
4. Click the AI button in bottom-right corner
5. Start chatting!

### Recommended Setup (10 minutes):
1. Get BOTH Gemini AND Groq keys
2. Add both to `.env` file
3. Restart Django
4. Enjoy ultra-reliable AI with fallback support!

---

## 💡 Pro Tips

### 1. Use Natural Language
Just ask normally:
- ✅ "How are we doing today?"
- ✅ "Show me the deals we won"
- ✅ "Who has the most leads?"

### 2. Click Quick Suggestions
The 8 chips at the bottom are your most common queries - click them for instant answers!

### 3. Multi-Turn Conversations
Ask follow-up questions:
- You: "Show pipeline overview"
- AI: [Shows data]
- You: "Now show only won deals"

### 4. Copy AI Responses
Hover over any AI message and click the copy icon to save the response.

### 5. Clear Chat
Click the trash icon in the header to start fresh.

---

## 🚀 That's It!

You now have a **professional AI assistant** that:
- ✅ Understands natural language
- ✅ Queries your database in real-time
- ✅ Creates tasks and records
- ✅ Generates insights and reports
- ✅ Automates bulk operations

**Enjoy your AI-powered CRM!** 🎯

---

*Need help? Check the Django terminal logs or reach out to your tech team.*
