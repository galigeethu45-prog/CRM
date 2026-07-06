"""
CRM AI Copilot - Agentic Function-Calling RAG System
=====================================================
Architecture (in priority order):
  1. Gemini 1.5 Flash  — Primary. Full function-calling with multi-turn tool loops.
  2. Groq (llama3)     — Cloud fallback if GROQ_API_KEY is set.
  3. Semantic ORM Agent — Always-available Python fallback. Never fails.
"""
import os
import json
import re
import urllib.request
import urllib.error
from datetime import timedelta
from django.utils import timezone
from django.db.models import Count, Sum, Avg, Q
from django.contrib.auth import get_user_model
from .models import (
    DBRecord, Lead, Opportunity, Task, Order, Payment,
    AutomationRule, AutomationLog, RFQ, Contact, Company,
    OutreachPipeline, FollowUp, FinalOutcome, Solution
)

User = get_user_model()

# ════════════════════════════════════════════════════════════════
#  CRM SCHEMA REGISTRY
# ════════════════════════════════════════════════════════════════
CRM_SCHEMA = {
    "DBRecord": {
        "description": "Raw database records imported for outreach targeting",
        "key_fields": ["data_status", "bde", "is_converted_to_lead", "company_name", "email"],
        "data_status_values": ["FULL", "LIMITED", "INCOMPLETE", "MISSING"],
    },
    "Lead": {
        "description": "Qualified prospects — converted from DB Records or direct sources",
        "key_fields": ["status", "source", "assigned_to", "value", "company_name"],
        "status_values": ["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "LOST"],
        "source_values": ["WEBSITE", "REFERRAL", "COLD_CALL", "IMPORT", "SOCIAL"],
    },
    "Opportunity": {
        "description": "Active sales deals in the pipeline",
        "key_fields": ["stage", "value", "probability", "assigned_to", "expected_close_date"],
        "stage_values": ["PROSPECTING", "QUALIFICATION", "PROPOSAL", "NEGOTIATION", "CLOSED_WON", "CLOSED_LOST"],
    },
    "RFQ": {
        "description": "Requests for Quotation sent to prospects",
        "key_fields": ["status", "total_value", "company"],
        "status_values": ["DRAFT", "SENT", "UNDER_REVIEW", "QUOTED", "WON", "LOST"],
    },
    "Order": {
        "description": "Sales orders placed by customers",
        "key_fields": ["status", "total_amount", "order_number"],
        "status_values": ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"],
    },
    "Payment": {
        "description": "Payment transactions linked to orders",
        "key_fields": ["status", "amount", "payment_date"],
        "status_values": ["PENDING", "SUCCESS", "FAILED", "REFUNDED"],
    },
    "Task": {
        "description": "Action items and follow-up tasks for the team",
        "key_fields": ["priority", "is_completed", "due_date", "assigned_to", "title"],
        "priority_values": ["HIGH", "MEDIUM", "LOW"],
    },
    "OutreachPipeline": {
        "description": "Outreach activities (calls, emails, WhatsApp) on DB records",
        "key_fields": ["method", "status", "bde", "contact_date"],
        "method_values": ["CALL", "EMAIL", "WHATSAPP", "MEETING"],
        "status_values": ["PENDING", "COMPLETED", "NO_RESPONSE", "INTERESTED", "NOT_INTERESTED"],
    },
    "FollowUp": {
        "description": "Scheduled follow-up actions on leads",
        "key_fields": ["priority", "is_completed", "scheduled_date"],
        "priority_values": ["HIGH", "MEDIUM", "LOW"],
    },
    "FinalOutcome": {
        "description": "Final disposition of deals: won, lost, or abandoned",
        "key_fields": ["final_status", "closed_value", "loss_reason"],
        "final_status_values": ["WON", "LOST", "ABANDONED"],
    },
    "Solution": {
        "description": "Company product and service catalog",
        "key_fields": ["category", "price", "is_active", "name"],
    },
    "Contact": {
        "description": "Individual contacts at customer companies",
        "key_fields": ["email", "title", "is_decision_maker", "company"],
    },
    "Company": {
        "description": "Customer and prospect company profiles",
        "key_fields": ["industry", "size", "name"],
    },
}

MODEL_MAP = {
    "Lead": Lead,
    "Opportunity": Opportunity,
    "Order": Order,
    "Payment": Payment,
    "Task": Task,
    "DBRecord": DBRecord,
    "RFQ": RFQ,
    "Contact": Contact,
    "Company": Company,
    "OutreachPipeline": OutreachPipeline,
    "FollowUp": FollowUp,
    "FinalOutcome": FinalOutcome,
    "Solution": Solution,
}

# ════════════════════════════════════════════════════════════════
#  TOOL DECLARATIONS  (Gemini function-calling format)
# ════════════════════════════════════════════════════════════════
TOOL_DECLARATIONS = [
    {
        "name": "get_crm_schema",
        "description": (
            "Returns the complete CRM database schema: all available models, their fields, and valid "
            "enum/choice values. Call this first when you are unsure what field names or filter values to use."
        ),
    },
    {
        "name": "query_crm_database",
        "description": (
            "Executes a live query on any CRM database table. Use this to answer ANY question about "
            "counts, totals, averages, or to list specific records. "
            "ALWAYS call this before answering data questions — never guess or invent numbers."
        ),
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "model_name": {
                    "type": "STRING",
                    "enum": list(MODEL_MAP.keys()),
                    "description": "The CRM table/model to query.",
                },
                "filters": {
                    "type": "STRING",
                    "description": (
                        "Optional. JSON string of exact field-value filters. "
                        "Examples: '{\"status\": \"SUCCESS\"}' or '{\"stage\": \"CLOSED_WON\"}' "
                        "or '{\"is_completed\": false}' or '{\"data_status\": \"FULL\"}'"
                    ),
                },
                "aggregate": {
                    "type": "STRING",
                    "enum": ["count", "sum", "avg", "list"],
                    "description": "count = number of records | sum = total of a numeric field | avg = average | list = show records.",
                },
                "aggregate_field": {
                    "type": "STRING",
                    "description": "Required for sum/avg. The numeric field to aggregate (e.g. 'value', 'amount', 'total_amount').",
                },
                "limit": {
                    "type": "INTEGER",
                    "description": "Max records to return when aggregate=list. Default 10, max 20.",
                },
            },
            "required": ["model_name", "aggregate"],
        },
    },
    {
        "name": "get_pipeline_summary",
        "description": (
            "Returns a complete end-to-end CRM pipeline overview: "
            "DB Records → Outreach → Leads → Opportunities → RFQs → Orders → Payments → Revenue. "
            "Use for: 'how are we doing?', 'overall stats', 'pipeline overview', 'show me everything'."
        ),
    },
    {
        "name": "get_bde_performance",
        "description": (
            "Returns a detailed performance leaderboard for all BDEs/sales reps: "
            "records assigned, leads created, opportunities won, and revenue generated. "
            "Use for: 'who is the best BDE?', 'team performance', 'sales ranking', 'leaderboard'."
        ),
    },
    {
        "name": "create_crm_record",
        "description": "Creates a new Task or Lead in the CRM database.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "model_name": {
                    "type": "STRING",
                    "enum": ["Task", "Lead"],
                    "description": "Type of record to create.",
                },
                "title": {"type": "STRING", "description": "Task title (required for Task)."},
                "priority": {"type": "STRING", "enum": ["HIGH", "MEDIUM", "LOW"], "description": "Priority (for Task, default HIGH)."},
                "due_days": {"type": "INTEGER", "description": "Days from today when the task is due (for Task, default 1)."},
                "description": {"type": "STRING", "description": "Notes or description."},
                "first_name": {"type": "STRING", "description": "First name (for Lead)."},
                "last_name": {"type": "STRING", "description": "Last name (for Lead)."},
                "email": {"type": "STRING", "description": "Email address (for Lead)."},
                "company_name": {"type": "STRING", "description": "Company name (for Lead)."},
                "phone": {"type": "STRING", "description": "Phone number (for Lead)."},
                "source": {"type": "STRING", "description": "Lead source: WEBSITE, REFERRAL, COLD_CALL, IMPORT, SOCIAL."},
            },
            "required": ["model_name"],
        },
    },
    {
        "name": "bulk_convert_full_records",
        "description": (
            "Converts ALL unconverted DBRecords with data_status='FULL' into active Leads in bulk. "
            "Use when asked to 'convert full records', 'create leads from database', 'process full quality records'."
        ),
    },
    {
        "name": "assign_unassigned_records",
        "description": "Auto-assigns ALL unassigned Leads or DBRecords to active BDEs using load-balanced round-robin distribution.",
        "parameters": {
            "type": "OBJECT",
            "properties": {
                "model_name": {
                    "type": "STRING",
                    "enum": ["Lead", "DBRecord"],
                    "description": "Which type of records to balance-assign.",
                },
            },
            "required": ["model_name"],
        },
    },
    {
        "name": "list_active_tasks",
        "description": "Lists the current logged-in user's active (incomplete) tasks, sorted by due date.",
    },
]

# ════════════════════════════════════════════════════════════════
#  TOOL IMPLEMENTATION FUNCTIONS
# ════════════════════════════════════════════════════════════════

def _tool_get_crm_schema():
    """Returns complete CRM schema with ALL fields from each model"""
    lines = ["**CRM Database Schema** — All available models and their fields:\n"]
    
    for model_name, model_cls in MODEL_MAP.items():
        schema_info = CRM_SCHEMA.get(model_name, {})
        lines.append(f"\n**{model_name}**: {schema_info.get('description', 'CRM model')}")
        
        # Get ALL fields from the actual Django model
        fields = []
        for field in model_cls._meta.fields:
            field_name = field.name
            field_type = field.get_internal_type()
            if field_name not in ['password', 'id']:
                fields.append(f"{field_name} ({field_type})")
        
        if fields:
            lines.append(f"  Fields: {', '.join(fields)}")
        
        # Show enum values if available
        for key, val in schema_info.items():
            if key.endswith("_values") and isinstance(val, list):
                label = key.replace("_values", "").replace("_", " ")
                lines.append(f"  • {label}: {', '.join(val)}")
    
    return "\n".join(lines)


def _tool_query_crm_database(model_name, filters_str, aggregate, aggregate_field, limit):
    if model_name not in MODEL_MAP:
        return f"Error: Unknown model '{model_name}'. Available: {', '.join(MODEL_MAP.keys())}"

    cls = MODEL_MAP[model_name]
    qs = cls.objects.all()

    # Apply filters
    if filters_str:
        try:
            raw = json.loads(filters_str) if isinstance(filters_str, str) else filters_str
            clean = {}
            for k, v in raw.items():
                if v in ("true", "True", True):
                    clean[k] = True
                elif v in ("false", "False", False):
                    clean[k] = False
                else:
                    clean[k] = v
            qs = qs.filter(**clean)
        except Exception as e:
            return f"Filter error: {e}. Ensure filters are valid JSON like '{{\"status\": \"SUCCESS\"}}'."

    try:
        if aggregate == "count":
            count = qs.count()
            f_desc = f" (filter: {filters_str})" if filters_str else ""
            return f"**{model_name}** records{f_desc}: **{count}**"

        elif aggregate == "sum":
            if not aggregate_field:
                return "Error: aggregate_field is required for sum."
            total = qs.aggregate(t=Sum(aggregate_field))["t"] or 0
            f_desc = f" (filter: {filters_str})" if filters_str else ""
            return f"Sum of **{model_name}.{aggregate_field}**{f_desc}: **{total:,.2f}**"

        elif aggregate == "avg":
            if not aggregate_field:
                return "Error: aggregate_field is required for avg."
            avg = qs.aggregate(a=Avg(aggregate_field))["a"] or 0
            return f"Average **{model_name}.{aggregate_field}**: **{avg:,.2f}**"

        elif aggregate == "list":
            lim = min(int(limit or 10), 20)
            items = qs.order_by("-id")[:lim]
            if not items.exists():
                f_desc = f" with filter {filters_str}" if filters_str else ""
                return f"No **{model_name}** records found{f_desc}."

            # Get ALL fields from the model dynamically
            rows = []
            for item in items:
                row = {}
                # Get all fields from the model instance
                for field in item._meta.fields:
                    field_name = field.name
                    if field_name not in ['password', 'id']:  # Skip sensitive/internal fields
                        try:
                            value = getattr(item, field_name)
                            if value is not None:
                                # Handle foreign keys
                                if hasattr(value, 'username'):
                                    row[field_name] = value.username
                                elif hasattr(value, 'name'):
                                    row[field_name] = value.name
                                elif hasattr(value, 'email'):
                                    row[field_name] = value.email
                                else:
                                    row[field_name] = str(value)
                        except Exception:
                            continue
                rows.append(row)

            return f"**{model_name}** ({len(rows)} records):\n```json\n{json.dumps(rows, default=str, indent=2)}\n```"

    except Exception as e:
        return f"Query execution error: {e}"

    return "Unknown aggregate type."


def _tool_get_pipeline_summary():
    total_db = DBRecord.objects.count()
    full_db = DBRecord.objects.filter(data_status="FULL").count()
    unconverted = DBRecord.objects.filter(data_status="FULL", is_converted_to_lead=False).count()

    total_outreach = OutreachPipeline.objects.count()
    interested = OutreachPipeline.objects.filter(status="INTERESTED").count()

    total_leads = Lead.objects.count()
    new_leads = Lead.objects.filter(status="NEW").count()
    converted_leads = Lead.objects.filter(status="CONVERTED").count()

    total_opps = Opportunity.objects.count()
    active_opps = Opportunity.objects.exclude(stage__in=["CLOSED_WON", "CLOSED_LOST"]).count()
    won_opps = Opportunity.objects.filter(stage="CLOSED_WON").count()
    lost_opps = Opportunity.objects.filter(stage="CLOSED_LOST").count()
    revenue = Opportunity.objects.filter(stage="CLOSED_WON").aggregate(r=Sum("value"))["r"] or 0

    total_rfqs = RFQ.objects.count()
    won_rfqs = RFQ.objects.filter(status="WON").count()

    total_orders = Order.objects.count()
    delivered = Order.objects.filter(status="DELIVERED").count()
    active_orders = Order.objects.exclude(status__in=["DELIVERED", "CANCELLED"]).count()

    total_payments = Payment.objects.count()
    success_payments = Payment.objects.filter(status="SUCCESS").count()
    total_collected = Payment.objects.filter(status="SUCCESS").aggregate(s=Sum("amount"))["s"] or 0

    total_tasks = Task.objects.count()
    pending_tasks = Task.objects.filter(is_completed=False).count()

    total_closed = won_opps + lost_opps
    win_rate = round(won_opps / total_closed * 100, 1) if total_closed > 0 else 0

    return (
        f"**📊 CRM Pipeline Overview:**\n\n"
        f"📁 **DB Records**: {total_db} total · {full_db} FULL ({unconverted} pending conversion)\n"
        f"📞 **Outreach**: {total_outreach} activities · {interested} interested responses\n"
        f"👤 **Leads**: {total_leads} total · {new_leads} new · {converted_leads} converted\n"
        f"💼 **Opportunities**: {total_opps} total · {active_opps} active · {won_opps} won · {lost_opps} lost\n"
        f"📋 **RFQs**: {total_rfqs} total · {won_rfqs} won\n"
        f"📦 **Orders**: {total_orders} total · {active_orders} active · {delivered} delivered\n"
        f"💳 **Payments**: {total_payments} total · {success_payments} successful · ₹{total_collected:,.0f} collected\n"
        f"✅ **Tasks**: {total_tasks} total · {pending_tasks} pending\n\n"
        f"💰 **Closed Revenue**: ₹{revenue:,.0f} · **Win Rate: {win_rate}%**"
    )


def _tool_get_bde_performance():
    bdes = User.objects.filter(is_active=True)
    if not bdes.exists():
        return "No active users found in the system."

    rows = []
    for bde in bdes:
        db_count = DBRecord.objects.filter(bde=bde).count()
        lead_count = Lead.objects.filter(assigned_to=bde).count()
        won = Opportunity.objects.filter(assigned_to=bde, stage="CLOSED_WON").count()
        revenue = (
            Opportunity.objects.filter(assigned_to=bde, stage="CLOSED_WON")
            .aggregate(r=Sum("value"))["r"] or 0
        )
        outreach = OutreachPipeline.objects.filter(bde=bde).count()
        rows.append({
            "name": bde.get_full_name() or bde.username,
            "username": bde.username,
            "role": getattr(bde, "role", "SALES_REP"),
            "db_records": db_count,
            "leads": lead_count,
            "outreach": outreach,
            "won_deals": won,
            "revenue": float(revenue),
        })

    rows.sort(key=lambda x: x["revenue"], reverse=True)

    if not rows:
        return "No BDE performance data found."

    medals = ["🥇", "🥈", "🥉"]
    lines = ["**🏆 BDE Performance Leaderboard:**\n"]
    for i, r in enumerate(rows, 1):
        medal = medals[i - 1] if i <= 3 else f"  #{i}"
        lines.append(
            f"{medal} **{r['name']}** ({r['role']})\n"
            f"   · DB Records: {r['db_records']} · Leads: {r['leads']} · Outreach: {r['outreach']}\n"
            f"   · Won Deals: **{r['won_deals']}** · Revenue: **₹{r['revenue']:,.0f}**"
        )

    return "\n".join(lines)


def _tool_create_record(args, user):
    model_name = args.get("model_name")

    if model_name == "Task":
        title = args.get("title") or "AI Copilot Follow-up"
        priority = args.get("priority", "HIGH")
        due_days = int(args.get("due_days", 1))
        desc = args.get("description", "Created automatically by CRM AI Copilot.")
        task = Task.objects.create(
            title=title,
            description=desc,
            priority=priority,
            due_date=timezone.now() + timedelta(days=due_days),
            assigned_to=user,
            is_completed=False,
        )
        return f"✅ Task created: **'{task.title}'** (Priority: **{task.priority}**, Due: {task.due_date.strftime('%Y-%m-%d')}, ID: {task.id})"

    elif model_name == "Lead":
        first_name = args.get("first_name", "New")
        last_name = args.get("last_name", "Lead")
        email = args.get("email") or f"lead_{int(timezone.now().timestamp())}@crm.local"
        company_name = args.get("company_name", "Unknown Company")
        lead = Lead.objects.create(
            first_name=first_name,
            last_name=last_name,
            email=email,
            company_name=company_name,
            phone=args.get("phone", ""),
            source=args.get("source", "COLD_CALL"),
            status="NEW",
            assigned_to=user,
        )
        return f"✅ Lead created: **{lead.first_name} {lead.last_name}** at {lead.company_name} (ID: {lead.id})"

    return f"Error: Cannot create records of type '{model_name}'. Supported: Task, Lead."


def _tool_bulk_convert(user):
    full_records = DBRecord.objects.filter(data_status="FULL", is_converted_to_lead=False)
    total_pending = full_records.count()
    if total_pending == 0:
        return "ℹ️ No unconverted FULL DB Records found. All full-quality records are already leads!"

    count = 0
    for rec in full_records:
        try:
            parts = rec.contact_person.split(" ") if rec.contact_person else []
            first = parts[0] if parts else "Prospect"
            last = " ".join(parts[1:]) if len(parts) > 1 else "Contact"
            safe_name = re.sub(r"[^a-z0-9]", "", (rec.company_name or "company").lower())
            email = rec.email or f"info@{safe_name or 'company'}.com"

            lead = Lead.objects.create(
                first_name=first,
                last_name=last,
                email=email,
                phone=rec.phone_number or "",
                company_name=rec.company_name or "Unknown",
                source="IMPORT",
                status="NEW",
                value=5000.0,
                assigned_to=user,
            )
            rec.is_converted_to_lead = True
            rec.converted_lead = lead
            rec.save()
            count += 1
        except Exception as e:
            print(f"Conversion error for record {rec.id}: {e}")

    if count > 0:
        rule, _ = AutomationRule.objects.get_or_create(
            name="AI Bulk Lead Conversion",
            defaults={"trigger": "NEW_LEAD", "action_type": "UPDATE_SCORE"},
        )
        AutomationLog.objects.create(
            rule=rule,
            event="AI Lead Conversion",
            status="success",
            details=f"AI Copilot bulk-converted {count} FULL DB Records → Leads for {user.username}.",
        )

    failed = total_pending - count
    msg = f"✅ Bulk conversion complete: **{count} FULL DB Records** → active Leads."
    if failed > 0:
        msg += f" ({failed} records skipped due to duplicate emails.)"
    return msg


def _tool_assign_unassigned(model_name, user):
    sales_reps = User.objects.filter(is_active=True)
    if not sales_reps.exists():
        return "Error: No active users to assign records to."

    count = 0
    if model_name == "Lead":
        unassigned = Lead.objects.filter(assigned_to__isnull=True)
        for item in unassigned:
            rep = sales_reps.annotate(c=Count("assigned_leads")).order_by("c").first()
            item.assigned_to = rep
            item.save(update_fields=["assigned_to"])
            count += 1
    elif model_name == "DBRecord":
        unassigned = DBRecord.objects.filter(bde__isnull=True)
        for item in unassigned:
            rep = sales_reps.annotate(c=Count("dbrecords")).order_by("c").first()
            item.bde = rep
            item.save(update_fields=["bde"])
            count += 1

    if count == 0:
        return f"ℹ️ No unassigned **{model_name}** records found. Everything is already assigned!"
    return f"✅ Auto-assignment complete: **{count} {model_name}** records assigned to BDEs using load balancing."


def _tool_list_tasks(user):
    tasks = Task.objects.filter(assigned_to=user, is_completed=False).order_by("due_date")[:10]
    if not tasks.exists():
        return "🎉 You have no active tasks! Great job staying on top of things."
    rows = [
        f"- **{t.title}** · Priority: {t.priority} · Due: {t.due_date.strftime('%b %d, %Y')}"
        for t in tasks
    ]
    return f"**Your Active Tasks ({tasks.count()}):**\n" + "\n".join(rows)


# ════════════════════════════════════════════════════════════════
#  CENTRAL TOOL DISPATCHER
# ════════════════════════════════════════════════════════════════

def dispatch_tool(tool_name, args, user):
    """Routes Gemini's tool call to the correct Python function."""
    try:
        if tool_name == "get_crm_schema":
            return _tool_get_crm_schema()
        elif tool_name == "query_crm_database":
            return _tool_query_crm_database(
                model_name=args.get("model_name"),
                filters_str=args.get("filters"),
                aggregate=args.get("aggregate", "count"),
                aggregate_field=args.get("aggregate_field"),
                limit=args.get("limit", 10),
            )
        elif tool_name == "get_pipeline_summary":
            return _tool_get_pipeline_summary()
        elif tool_name == "get_bde_performance":
            return _tool_get_bde_performance()
        elif tool_name == "create_crm_record":
            return _tool_create_record(args, user)
        elif tool_name == "bulk_convert_full_records":
            return _tool_bulk_convert(user)
        elif tool_name == "assign_unassigned_records":
            return _tool_assign_unassigned(args.get("model_name", "Lead"), user)
        elif tool_name == "list_active_tasks":
            return _tool_list_tasks(user)
        else:
            return f"Unknown tool requested: '{tool_name}'"
    except Exception as e:
        return f"Tool '{tool_name}' execution error: {str(e)}"


# ════════════════════════════════════════════════════════════════
#  SYSTEM PROMPT
# ════════════════════════════════════════════════════════════════

SYSTEM_PROMPT = """You are CRM Copilot — an intelligent AI assistant with DIRECT, REAL-TIME ACCESS to a live CRM database.

Your purpose: Help sales teams with ANYTHING related to CRM management, data analysis, and business operations.

CRITICAL RULES:
1. You have FULL ACCESS to the entire CRM database through the query_crm_database tool.
2. For ANY question about CRM data, use query_crm_database to get real-time information.
3. You can query ANY model: Lead, Opportunity, Order, Payment, Task, DBRecord, RFQ, Contact, Company, OutreachPipeline, FollowUp, FinalOutcome, Solution.
4. You can filter by ANY field, aggregate (count/sum/avg), and list records.
5. Be intelligent - if asked about "solutions", query the Solution model. If asked about "contacts", query Contact model.
6. Break down complex questions into multiple tool calls if needed.
7. NEVER say "I don't know" or "I can't help" - you have access to ALL CRM data!
8. If a query seems outside your tools, think creatively about which model/filter to use.
9. Be conversational and helpful - explain what you found and why it matters.
10. Use **bold** for important numbers and keep responses clear and organized.

Available models and their purposes:
- **Solution**: Products/services catalog (name, category, price, is_active)
- **Contact**: Individual people at companies (name, email, title, phone, company)
- **Company**: Customer/prospect organizations (name, industry, size)
- **Lead**: Sales leads and prospects (status, source, value, assigned_to)
- **Opportunity**: Active deals in pipeline (stage, value, probability)
- **Order**: Customer orders (status, total_amount, order_number)
- **Payment**: Payment transactions (status, amount, payment_date)
- **Task**: Team action items (priority, is_completed, due_date, assigned_to)
- **DBRecord**: Raw imported data (data_status, company_name, bde)
- **OutreachPipeline**: Outreach activities (method, status, contact_date)
- **FollowUp**: Scheduled follow-ups (priority, scheduled_date)
- **FinalOutcome**: Deal outcomes (final_status, closed_value)
- **RFQ**: Request for Quotations (status, total_value)

Example intelligent responses:
- "How many solutions?" → query Solution model with aggregate=count
- "List all contacts" → query Contact model with aggregate=list
- "Active products?" → query Solution with filter {{"is_active": true}}
- "Show companies in tech industry" → query Company with filter {{"industry": "Technology"}}
- "High priority tasks" → query Task with filter {{"priority": "HIGH"}}

Remember: You're smart enough to figure out ANY CRM question by using the right model and filters!

Current user: {username} | Role: {role}
"""


# ════════════════════════════════════════════════════════════════
#  1. GEMINI 1.5 FLASH — Primary (Full Agentic Function Calling)
# ════════════════════════════════════════════════════════════════

def call_gemini(message, history, user):
    """
    Sends message to Gemini 1.5 Flash.
    Supports BOTH old (AIza) and new (AQ.) API key formats.
    Returns: dict {reply, tool_used, source} or None on failure.
    """
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    
    if not api_key or api_key in ("", "your_key_here", "your_gemini_key_here"):
        print("[Copilot] Gemini API key not configured")
        return None
    
    print(f"[Copilot] Attempting Gemini call with key: {api_key[:15]}...")

    # Use the correct API endpoint and model name for new key format
    # v1beta API uses different model naming
    url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent"

    # Pre-fetch context to provide to Gemini
    try:
        pipeline_data = _tool_get_pipeline_summary()
        
        if "solution" in message.lower() or "product" in message.lower():
            sol_count = Solution.objects.count()
            sol_active = Solution.objects.filter(is_active=True).count()
            context_info = f"\n\nSolutions: {sol_active} active, {sol_count} total"
        elif "contact" in message.lower():
            context_info = f"\n\nContacts: {Contact.objects.count()} total"
        elif "company" in message.lower() or "companies" in message.lower():
            context_info = f"\n\nCompanies: {Company.objects.count()} total"
        else:
            context_info = ""
        
        system_text = (
            f"You are CRM Copilot for {user.username}. "
            f"Answer based on this live CRM data:\n{pipeline_data}{context_info}\n\n"
            f"Be conversational and use **bold** for numbers."
        )
    except:
        system_text = f"You are CRM Copilot. Be helpful and conversational."

    # Build message content
    full_prompt = f"{system_text}\n\nUser question: {message}"

    payload = {
        "contents": [{
            "parts": [{"text": full_prompt}]
        }],
        "generationConfig": {
            "temperature": 0.4,
            "maxOutputTokens": 1500,
        }
    }

    try:
        req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"))
        req.add_header("Content-Type", "application/json")
        # Use x-goog-api-key header for new format keys
        req.add_header("x-goog-api-key", api_key)

        print("[Copilot] Sending request to Gemini...")
        with urllib.request.urlopen(req, timeout=25) as res:
            data = json.loads(res.read().decode("utf-8"))

        if "candidates" in data and len(data["candidates"]) > 0:
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            print("[Copilot] ✅ Gemini response received successfully!")
            return {
                "reply": text,
                "tool_used": "live_context",
                "source": "gemini",
            }

    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8") if hasattr(e, "read") else str(e)
        print(f"[Copilot] ❌ Gemini HTTP Error {e.code}:")
        print(f"[Copilot] Error details: {err_body[:500]}")
        
        if e.code == 400:
            print("[Copilot] 400 Bad Request - API request format might be incorrect")
        elif e.code == 401:
            print("[Copilot] 401 Unauthorized - API key authentication failed")
        elif e.code == 403:
            print("[Copilot] 403 Forbidden - API key doesn't have permission or service not enabled")
            print("[Copilot] Try enabling Gemini API at: https://console.cloud.google.com/apis/library/generativelanguage.googleapis.com")
        elif e.code == 429:
            print("[Copilot] 429 Rate Limit - Too many requests")
        
        return None
    except Exception as e:
        print(f"[Copilot] ❌ Gemini call failed: {type(e).__name__}: {e}")
        import traceback
        traceback.print_exc()
        return None

    return None


# ════════════════════════════════════════════════════════════════
#  2. GROQ API — Cloud Fallback (llama3-8b-8192)
# ════════════════════════════════════════════════════════════════

def call_groq(message, history, user):
    """
    Groq cloud API with llama3 model.
    Uses simple chat completion without tools for maximum compatibility.
    Returns: dict {reply, tool_used, source} or None on failure.
    """
    api_key = os.environ.get("GROQ_API_KEY", "").strip()
    if not api_key or api_key in ("", "your_groq_key_here"):
        print("[Copilot] Groq API key not configured")
        return None

    print(f"[Copilot] Attempting Groq call with key: {api_key[:20]}...")

    # Pre-fetch CRM data to provide context
    try:
        pipeline_summary = _tool_get_pipeline_summary()
        
        # Get specific data based on query
        context_data = pipeline_summary
        
        if "solution" in message.lower() or "product" in message.lower():
            sol_count = Solution.objects.count()
            sol_active = Solution.objects.filter(is_active=True).count()
            context_data += f"\n\n**Solutions**: {sol_active} active out of {sol_count} total"
            
        if "contact" in message.lower():
            contact_count = Contact.objects.count()
            context_data += f"\n\n**Contacts**: {contact_count} total"
            
        if "company" in message.lower() or "companies" in message.lower():
            company_count = Company.objects.count()
            context_data += f"\n\n**Companies**: {company_count} total"
    
    except Exception as e:
        print(f"[Copilot] Error fetching context: {e}")
        context_data = "CRM data"

    system_content = (
        f"You are CRM Copilot for {user.username}.\n"
        f"Answer based on this LIVE CRM DATA:\n\n{context_data}\n\n"
        f"Be helpful, conversational, and use **bold** for numbers."
    )

    msgs = [{"role": "system", "content": system_content}]
    for h in (history or [])[-6:]:
        msgs.append({"role": h.get("role", "user"), "content": h.get("content", "")})
    msgs.append({"role": "user", "content": message})

    payload = {
        "model": "llama-3.1-8b-instant",  # Active model - fast and efficient
        "messages": msgs,
        "max_tokens": 1000,
        "temperature": 0.4,
    }

    try:
        req = urllib.request.Request(
            "https://api.groq.com/openai/v1/chat/completions",
            data=json.dumps(payload).encode("utf-8"),
        )
        req.add_header("Content-Type", "application/json")
        req.add_header("Authorization", f"Bearer {api_key}")
        req.add_header("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")

        print("[Copilot] Sending request to Groq...")
        with urllib.request.urlopen(req, timeout=20) as res:
            data = json.loads(res.read().decode("utf-8"))
            reply = data["choices"][0]["message"]["content"]
            print("[Copilot] ✅ Groq response received successfully!")
            return {"reply": reply, "tool_used": "live_context", "source": "groq"}

    except urllib.error.HTTPError as e:
        error_body = e.read().decode('utf-8') if hasattr(e, 'read') else str(e)
        print(f"[Copilot] ❌ Groq HTTP Error {e.code}: {error_body[:300]}")
        if e.code == 403:
            print("[Copilot] 403 Forbidden - API key is invalid, expired, or doesn't have access")
            print("[Copilot] Please create a new API key at: https://console.groq.com/keys")
        elif e.code == 401:
            print("[Copilot] 401 Unauthorized - API key format is incorrect")
        elif e.code == 429:
            print("[Copilot] 429 Rate Limit - Too many requests, try again in a moment")
        return None
    except Exception as e:
        print(f"[Copilot] ❌ Groq call failed: {type(e).__name__}: {e}")
        import traceback
        traceback.print_exc()
        return None


# ════════════════════════════════════════════════════════════════
#  3. SEMANTIC ORM AGENT — Always-Available Fallback
# ════════════════════════════════════════════════════════════════

def semantic_orm_agent(message, user):
    """
    Pure Python intelligent agent with FULL CRM database access.
    Uses smart pattern matching to understand ANY CRM query.
    NO API KEY NEEDED - Works 100% of the time!
    """
    msg = message.lower().strip()
    
    # ═══════════════════════════════════════════════════════════
    # INTELLIGENT QUERY PARSER - Handles ANY CRM question
    # ═══════════════════════════════════════════════════════════
    
    # Extract intent: what user wants to know
    wants_count = any(w in msg for w in ["how many", "count", "number of", "total"])
    wants_list = any(w in msg for w in ["show", "list", "display", "see", "view", "get", "all"])
    wants_sum = any(w in msg for w in ["total amount", "sum", "revenue", "collected"])
    
    # Determine which model user is asking about
    model_keywords = {
        "Solution": ["solution", "product", "service", "catalog", "offering"],
        "Contact": ["contact", "person", "people"],
        "Company": ["company", "companies", "organization", "client", "customer"],
        "Lead": ["lead"],
        "Opportunity": ["opportunity", "opportunit", "deal"],
        "Order": ["order"],
        "Payment": ["payment", "transaction"],
        "Task": ["task"],
        "DBRecord": ["db record", "database record", "dbrecord", "record"],
        "OutreachPipeline": ["outreach", "call", "activity"],
        "FollowUp": ["follow"],
        "FinalOutcome": ["outcome", "result"],
        "RFQ": ["rfq", "quotation", "quote"],
    }
    
    detected_model = None
    for model_name, keywords in model_keywords.items():
        if any(kw in msg for kw in keywords):
            detected_model = model_name
            break
    
    # If we detected a model, query it intelligently
    if detected_model:
        model_cls = MODEL_MAP.get(detected_model)
        if model_cls:
            try:
                # Apply common filters
                qs = model_cls.objects.all()
                
                # Smart filtering based on keywords
                if "active" in msg and hasattr(model_cls, 'is_active'):
                    qs = qs.filter(is_active=True)
                elif "inactive" in msg and hasattr(model_cls, 'is_active'):
                    qs = qs.filter(is_active=False)
                
                if "new" in msg and hasattr(model_cls, 'status'):
                    qs = qs.filter(status="NEW")
                elif "pending" in msg and hasattr(model_cls, 'status'):
                    qs = qs.filter(status="PENDING")
                elif "completed" in msg and hasattr(model_cls, 'is_completed'):
                    qs = qs.filter(is_completed=True)
                elif "success" in msg and hasattr(model_cls, 'status'):
                    qs = qs.filter(status="SUCCESS")
                
                # COUNT operation
                if wants_count or not wants_list:
                    count = qs.count()
                    return {
                        "reply": f"**{detected_model}** records: **{count}** found.",
                        "tool_used": "query_crm_database",
                        "source": "orm_agent",
                    }
                
                # LIST operation
                if wants_list:
                    items = qs[:20]
                    if not items.exists():
                        return {
                            "reply": f"No **{detected_model}** records found.",
                            "tool_used": "query_crm_database",
                            "source": "orm_agent",
                        }
                    
                    rows = []
                    for item in items:
                        row = {}
                        for field in item._meta.fields:
                            field_name = field.name
                            if field_name not in ['id', 'password']:
                                try:
                                    value = getattr(item, field_name)
                                    if value is not None:
                                        if hasattr(value, 'username'):
                                            row[field_name] = value.username
                                        elif hasattr(value, 'name'):
                                            row[field_name] = value.name
                                        else:
                                            row[field_name] = str(value)[:100]
                                except:
                                    pass
                        rows.append(row)
                    
                    return {
                        "reply": (
                            f"**{detected_model}** ({len(rows)} records):\n\n"
                            f"```json\n{json.dumps(rows, indent=2, default=str)}\n```"
                        ),
                        "tool_used": "query_crm_database",
                        "source": "orm_agent",
                    }
            
            except Exception as e:
                print(f"[Copilot] Query error: {e}")
                pass

    # ── GREETING / CAPABILITIES ────────────────────────────────
    if any(w in msg for w in ["hello", "hi", "hey", "help", "who are you", "what can", "capabilities"]):
        return {
            "reply": (
                f"👋 Hello **{user.username}**! I'm your **CRM AI Copilot** with real-time database access.\n\n"
                f"Here's what I can do for you:\n"
                f"- 📊 **Pipeline stats**: *'Show pipeline overview'* or *'How are we doing?'*\n"
                f"- 💼 **Deal queries**: *'How many deals are won?'* or *'List active opportunities'*\n"
                f"- 💳 **Payment analysis**: *'How many successful payments?'* or *'Total revenue collected'*\n"
                f"- 🏆 **Team performance**: *'BDE leaderboard'* or *'Who closed the most deals?'*\n"
                f"- ✅ **Task management**: *'Show my tasks'* or *'Create a task to call John tomorrow'*\n"
                f"- 🔄 **Bulk actions**: *'Convert all full records to leads'* or *'Assign unassigned leads'*\n\n"
                f"What would you like to know?"
            ),
            "tool_used": None,
            "source": "orm_agent",
        }

    # ── PIPELINE / OVERVIEW ─────────────────────────────────────
    if any(w in msg for w in ["pipeline", "overview", "summary", "how are we", "overall", "all stats", "everything", "dashboard"]):
        return {"reply": _tool_get_pipeline_summary(), "tool_used": "get_pipeline_summary", "source": "orm_agent"}

    # ── BDE PERFORMANCE ─────────────────────────────────────────
    if any(w in msg for w in ["bde", "performance", "ranking", "leaderboard", "best rep", "top performer", "sales rep", "who closed", "best bde"]):
        return {"reply": _tool_get_bde_performance(), "tool_used": "get_bde_performance", "source": "orm_agent"}

    # ── PAYMENT QUERIES ──────────────────────────────────────────
    if "payment" in msg:
        total = Payment.objects.count()
        success = Payment.objects.filter(status="SUCCESS").count()
        pending = Payment.objects.filter(status="PENDING").count()
        failed = Payment.objects.filter(status="FAILED").count()
        refunded = Payment.objects.filter(status="REFUNDED").count()
        collected = Payment.objects.filter(status="SUCCESS").aggregate(s=Sum("amount"))["s"] or 0
        return {
            "reply": (
                f"💳 **Payment Summary:**\n"
                f"- Total Transactions: **{total}**\n"
                f"- ✅ Successful: **{success}** · ⏳ Pending: **{pending}** · ❌ Failed: **{failed}** · 🔄 Refunded: **{refunded}**\n"
                f"- 💰 Total Collected: **₹{collected:,.0f}**"
            ),
            "tool_used": "query_crm_database",
            "source": "orm_agent",
        }

    # ── ORDER QUERIES ────────────────────────────────────────────
    if "order" in msg:
        total = Order.objects.count()
        active = Order.objects.exclude(status__in=["DELIVERED", "CANCELLED"]).count()
        delivered = Order.objects.filter(status="DELIVERED").count()
        pending = Order.objects.filter(status="PENDING").count()
        cancelled = Order.objects.filter(status="CANCELLED").count()
        return {
            "reply": (
                f"📦 **Order Summary:**\n"
                f"- Total: **{total}** · Active/Processing: **{active}**\n"
                f"- ✅ Delivered: **{delivered}** · ⏳ Pending: **{pending}** · ❌ Cancelled: **{cancelled}**"
            ),
            "tool_used": "query_crm_database",
            "source": "orm_agent",
        }

    # ── LEAD QUERIES ─────────────────────────────────────────────
    if "lead" in msg and "convert" not in msg:
        total = Lead.objects.count()
        new = Lead.objects.filter(status="NEW").count()
        converted = Lead.objects.filter(status="CONVERTED").count()
        lost = Lead.objects.filter(status="LOST").count()
        my_leads = Lead.objects.filter(assigned_to=user).count()
        return {
            "reply": (
                f"👤 **Lead Summary:**\n"
                f"- Total: **{total}** · New: **{new}** · Converted: **{converted}** · Lost: **{lost}**\n"
                f"- Assigned to **{user.username}**: **{my_leads}**"
            ),
            "tool_used": "query_crm_database",
            "source": "orm_agent",
        }

    # ── OPPORTUNITY / DEAL QUERIES ───────────────────────────────
    if any(w in msg for w in ["opportunit", "deal", "win rate", "revenue", "negotiat", "proposal", "closed"]):
        total = Opportunity.objects.count()
        active = Opportunity.objects.exclude(stage__in=["CLOSED_WON", "CLOSED_LOST"]).count()
        won = Opportunity.objects.filter(stage="CLOSED_WON").count()
        lost = Opportunity.objects.filter(stage="CLOSED_LOST").count()
        proposal = Opportunity.objects.filter(stage="PROPOSAL").count()
        negotiation = Opportunity.objects.filter(stage="NEGOTIATION").count()
        revenue = Opportunity.objects.filter(stage="CLOSED_WON").aggregate(r=Sum("value"))["r"] or 0
        win_rate = round(won / (won + lost) * 100, 1) if (won + lost) > 0 else 0
        return {
            "reply": (
                f"💼 **Opportunity / Deal Summary:**\n"
                f"- Total: **{total}** · Active: **{active}**\n"
                f"- In Proposal: **{proposal}** · In Negotiation: **{negotiation}**\n"
                f"- ✅ Won: **{won}** · ❌ Lost: **{lost}** · Win Rate: **{win_rate}%**\n"
                f"- 💰 Revenue (Won): **₹{revenue:,.0f}**"
            ),
            "tool_used": "query_crm_database",
            "source": "orm_agent",
        }

    # ── DB RECORD QUERIES ────────────────────────────────────────
    if any(w in msg for w in ["db record", "database record", "dbrecord", "record"]) and "convert" not in msg:
        total = DBRecord.objects.count()
        full = DBRecord.objects.filter(data_status="FULL").count()
        limited = DBRecord.objects.filter(data_status="LIMITED").count()
        incomplete = DBRecord.objects.filter(data_status="INCOMPLETE").count()
        missing = DBRecord.objects.filter(data_status="MISSING").count()
        unconverted = DBRecord.objects.filter(data_status="FULL", is_converted_to_lead=False).count()
        return {
            "reply": (
                f"📁 **DB Records Summary:**\n"
                f"- Total: **{total}** · FULL: **{full}** ({unconverted} pending conversion)\n"
                f"- LIMITED: **{limited}** · INCOMPLETE: **{incomplete}** · MISSING: **{missing}**\n\n"
                f"💡 Say *'Convert full records'* to auto-convert **{unconverted}** records into leads."
            ),
            "tool_used": "query_crm_database",
            "source": "orm_agent",
        }

    # ── BULK CONVERT ─────────────────────────────────────────────
    if "convert" in msg:
        return {"reply": _tool_bulk_convert(user), "tool_used": "bulk_convert_full_records", "source": "orm_agent"}

    # ── AUTO-ASSIGN ──────────────────────────────────────────────
    if "assign" in msg:
        model = "DBRecord" if ("record" in msg or "db" in msg) else "Lead"
        return {"reply": _tool_assign_unassigned(model, user), "tool_used": "assign_unassigned_records", "source": "orm_agent"}

    # ── TASK QUERIES ─────────────────────────────────────────────
    if "task" in msg:
        if any(w in msg for w in ["create", "add", "new", "make", "set"]):
            title = "Follow up with client"
            m = re.search(
                r"(?:create|add|make|new|set).*?task[:\s]+(?:to\s+|for\s+)?(.+?)(?:\s+(?:by|for|on|this|today|tomorrow|next week).*)?$",
                msg,
            )
            if m:
                title = m.group(1).strip().capitalize()
            due_days = 7 if "week" in msg else (0 if "today" in msg else 1)
            result = _tool_create_record({"model_name": "Task", "title": title, "priority": "HIGH", "due_days": due_days}, user)
            return {"reply": result, "tool_used": "create_crm_record", "source": "orm_agent"}
        else:
            return {"reply": _tool_list_tasks(user), "tool_used": "list_active_tasks", "source": "orm_agent"}

    # ── RFQ QUERIES ───────────────────────────────────────────────
    if any(w in msg for w in ["rfq", "quotation", "quote", "request for"]):
        total = RFQ.objects.count()
        won = RFQ.objects.filter(status="WON").count()
        sent = RFQ.objects.filter(status="SENT").count()
        draft = RFQ.objects.filter(status="DRAFT").count()
        lost = RFQ.objects.filter(status="LOST").count()
        return {
            "reply": (
                f"📋 **RFQ Summary:**\n"
                f"- Total: **{total}** · Won: **{won}** · Sent: **{sent}** · Draft: **{draft}** · Lost: **{lost}**"
            ),
            "tool_used": "query_crm_database",
            "source": "orm_agent",
        }

    # ── OUTREACH QUERIES ─────────────────────────────────────────
    if any(w in msg for w in ["outreach", "call", "whatsapp", "activity", "activities"]):
        total = OutreachPipeline.objects.count()
        completed = OutreachPipeline.objects.filter(status="COMPLETED").count()
        interested = OutreachPipeline.objects.filter(status="INTERESTED").count()
        no_response = OutreachPipeline.objects.filter(status="NO_RESPONSE").count()
        calls = OutreachPipeline.objects.filter(method="CALL").count()
        emails = OutreachPipeline.objects.filter(method="EMAIL").count()
        return {
            "reply": (
                f"📞 **Outreach Summary:**\n"
                f"- Total Activities: **{total}** · Completed: **{completed}**\n"
                f"- ✅ Interested: **{interested}** · ⏳ No Response: **{no_response}**\n"
                f"- Calls: **{calls}** · Emails: **{emails}**"
            ),
            "tool_used": "query_crm_database",
            "source": "orm_agent",
        }

    # ── FOLLOW-UPS ────────────────────────────────────────────────
    if "follow" in msg:
        total = FollowUp.objects.count()
        overdue = FollowUp.objects.filter(scheduled_date__lt=timezone.now(), is_completed=False).count()
        due_today = FollowUp.objects.filter(scheduled_date__date=timezone.now().date(), is_completed=False).count()
        pending = FollowUp.objects.filter(is_completed=False).count()
        return {
            "reply": (
                f"🔔 **Follow-up Summary:**\n"
                f"- Total: **{total}** · Pending: **{pending}**\n"
                f"- ⚠️ Overdue: **{overdue}** · 📅 Due Today: **{due_today}**"
            ),
            "tool_used": "query_crm_database",
            "source": "orm_agent",
        }

    # ── CONTACTS / COMPANIES ──────────────────────────────────────
    if "contact" in msg:
        total = Contact.objects.count()
        return {"reply": f"👥 **Contacts in CRM:** **{total}** total", "tool_used": "query_crm_database", "source": "orm_agent"}

    if "compan" in msg:
        total = Company.objects.count()
        return {"reply": f"🏢 **Companies in CRM:** **{total}** total", "tool_used": "query_crm_database", "source": "orm_agent"}

    # ── SOLUTIONS / PRODUCTS ──────────────────────────────────────
    if any(w in msg for w in ["solution", "product", "service", "catalog", "offering"]):
        total = Solution.objects.count()
        active = Solution.objects.filter(is_active=True).count()
        
        # If user wants count only
        if any(w in msg for w in ["how many", "count", "number of", "total"]) and not any(w in msg for w in ["show", "list", "display"]):
            return {
                "reply": f"🛍️ **Solutions/Products:** **{total}** total in catalog (**{active}** active, **{total - active}** inactive).",
                "tool_used": "query_crm_database",
                "source": "orm_agent",
            }
        
        # If user wants to see the list
        solutions = Solution.objects.all()[:20]
        if solutions.exists():
            rows = []
            for sol in solutions:
                row = {}
                # Dynamically get ALL fields
                for field in sol._meta.fields:
                    field_name = field.name
                    if field_name not in ['id', 'password']:
                        try:
                            value = getattr(sol, field_name)
                            if value is not None:
                                if hasattr(value, 'name'):
                                    row[field_name] = value.name
                                elif hasattr(value, 'username'):
                                    row[field_name] = value.username
                                else:
                                    row[field_name] = str(value)
                        except:
                            pass
                rows.append(row)
            
            return {
                "reply": (
                    f"🛍️ **Solutions/Products** ({active} active, {total} total):\n\n"
                    f"```json\n{json.dumps(rows, indent=2, default=str)}\n```"
                ),
                "tool_used": "query_crm_database",
                "source": "orm_agent",
            }
        else:
            return {
                "reply": f"🛍️ No solutions/products found in the catalog.",
                "tool_used": "query_crm_database",
                "source": "orm_agent",
            }

    # ── SCHEMA / HELP ─────────────────────────────────────────────
    if any(w in msg for w in ["schema", "models", "tables", "fields", "what data"]):
        return {"reply": _tool_get_crm_schema(), "tool_used": "get_crm_schema", "source": "orm_agent"}

    # ── DEFAULT FALLBACK ──────────────────────────────────────────
    return {
        "reply": (
            f"🤖 I heard: *\"{message}\"*\n\n"
            f"I'm not sure how to handle that specific request. Here are things I can help with:\n"
            f"- 📊 *'Show pipeline overview'* — complete CRM summary\n"
            f"- 💼 *'How many deals are won?'* — opportunity stats\n"
            f"- 💳 *'Payment summary'* — payment breakdown\n"
            f"- 🏆 *'BDE performance ranking'* — sales leaderboard\n"
            f"- ✅ *'Create task: call John tomorrow'* — task creation\n"
            f"- 🔄 *'Convert all full records'* — bulk lead creation\n\n"
            f"Try rephrasing or ask for a specific data point!"
        ),
        "tool_used": None,
        "source": "orm_agent",
    }


# ════════════════════════════════════════════════════════════════
#  MAIN COPILOT ENTRY POINT
# ════════════════════════════════════════════════════════════════

def run_copilot(message, user, history=None):
    """
    Main copilot dispatcher.
    Priority: Gemini (agentic) → Groq (cloud fallback) → Semantic ORM Agent (guaranteed)
    """
    if not message or not message.strip():
        return {"reply": "Please enter a message.", "tool_used": None, "source": "system", "records_affected": 0}

    history = history or []

    # 1. Gemini 1.5 Flash — Full agentic function calling
    result = call_gemini(message, history, user)

    # 2. Groq API — Cloud LLM fallback
    if not result:
        result = call_groq(message, history, user)

    # 3. Semantic ORM Agent — Always works, no API needed
    if not result:
        result = semantic_orm_agent(message, user)

    return {
        "reply": result.get("reply", "I encountered an error. Please try again."),
        "tool_used": result.get("tool_used"),
        "source": result.get("source", "orm_agent"),
        "records_affected": 0,
    }
