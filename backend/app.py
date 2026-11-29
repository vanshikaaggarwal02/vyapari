from __future__ import annotations

import json
import os
import re
import uuid
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any, Optional

import httpx
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from sqlalchemy import Date, DateTime, ForeignKey, Numeric, String, Text, create_engine, inspect, select, text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship, sessionmaker

load_dotenv()
PUBLIC_MODE = os.getenv("PUBLIC_MODE", "false").lower() == "true"
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "")
if PUBLIC_MODE and (not SUPABASE_URL or not SUPABASE_ANON_KEY):
    raise RuntimeError("PUBLIC_MODE requires SUPABASE_URL and SUPABASE_ANON_KEY for business-user sign-in.")


def india_today() -> date:
    # India has a fixed UTC+05:30 offset and no daylight-saving transitions.
    return (datetime.now(timezone.utc) + timedelta(hours=5, minutes=30)).date()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./data/boli.db")
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL.removeprefix("postgres://")
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL.removeprefix("postgresql://")
if PUBLIC_MODE and DATABASE_URL.startswith("sqlite"):
    raise RuntimeError("PUBLIC_MODE requires a persistent PostgreSQL DATABASE_URL.")
if DATABASE_URL.startswith("sqlite"):
    Path("data").mkdir(exist_ok=True)
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {})
Session = sessionmaker(bind=engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class Customer(Base):
    __tablename__ = "customers"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    business_id: Mapped[str] = mapped_column(String(128), nullable=False, default="demo-business", index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    phone: Mapped[str] = mapped_column(String(40), default="")
    area: Mapped[str] = mapped_column(String(120), default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    jobs: Mapped[list["Job"]] = relationship(back_populates="customer")


class Job(Base):
    __tablename__ = "jobs"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    business_id: Mapped[str] = mapped_column(String(128), nullable=False, default="demo-business", index=True)
    customer_id: Mapped[str] = mapped_column(ForeignKey("customers.id"))
    service: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="")
    location: Mapped[str] = mapped_column(String(300), default="")
    status: Mapped[str] = mapped_column(String(40), default="In progress")
    appointment: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    paid: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0"))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    customer: Mapped[Customer] = relationship(back_populates="jobs")


class Followup(Base):
    __tablename__ = "followups"
    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    business_id: Mapped[str] = mapped_column(String(128), nullable=False, default="demo-business", index=True)
    customer: Mapped[str] = mapped_column(String(120))
    message: Mapped[str] = mapped_column(Text)
    due: Mapped[date] = mapped_column(Date)
    done: Mapped[bool] = mapped_column(default=False)


Base.metadata.create_all(engine)
if "location" not in {column["name"] for column in inspect(engine).get_columns("jobs")}:
    with engine.begin() as connection:
        connection.execute(text("ALTER TABLE jobs ADD COLUMN location VARCHAR(300) NOT NULL DEFAULT ''"))

# Existing rows belong to the original demo workspace. New authenticated owners
# receive rows keyed to their verified Supabase user ID.
for table_name in ("customers", "jobs", "followups"):
    if "business_id" not in {column["name"] for column in inspect(engine).get_columns(table_name)}:
        with engine.begin() as connection:
            connection.execute(text(f"ALTER TABLE {table_name} ADD COLUMN business_id VARCHAR(128) NOT NULL DEFAULT 'demo-business'"))


def seed() -> None:
    with Session.begin() as db:
        if db.scalar(select(Customer.id).where(Customer.business_id == "demo-business").limit(1)):
            return
        amit = Customer(business_id="demo-business", name="Amit Sharma", phone="+91 98765 43210", area="Indiranagar")
        rahul = Customer(business_id="demo-business", name="Rahul Verma", phone="+91 98765 12345", area="Koramangala")
        priya = Customer(business_id="demo-business", name="Priya Nair", phone="+91 98765 98765", area="HSR Layout")
        db.add_all([amit, rahul, priya])
        db.flush()
        db.add_all([
            Job(business_id="demo-business", customer=amit, service="Phone screen repair", description="Samsung display replacement", status="In progress", appointment=india_today(), amount=Decimal("3500"), paid=Decimal("2000")),
            Job(business_id="demo-business", customer=rahul, service="Battery replacement", description="iPhone battery service", status="Completed", appointment=india_today() + timedelta(days=1), amount=Decimal("1500"), paid=Decimal("0")),
            Job(business_id="demo-business", customer=priya, service="Laptop check-up", description="Laptop running slowly", status="Booking requested", appointment=india_today() + timedelta(days=2), amount=Decimal("800"), paid=Decimal("0")),
        ])
        db.add_all([
            Followup(business_id="demo-business", customer="Rahul Verma", message="Collect ₹1,500 for battery replacement", due=india_today() + timedelta(days=1)),
            Followup(business_id="demo-business", customer="Priya Nair", message="Confirm laptop drop-off time", due=india_today()),
        ])


seed()
app = FastAPI(title="Vyapari business assistant", version="0.1.0")
allowed_origins = os.getenv("APP_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
app.add_middleware(CORSMiddleware, allow_origins=[origin.strip() for origin in allowed_origins if origin.strip()], allow_methods=["GET", "POST"], allow_headers=["Authorization", "Content-Type"])
def require_owner(authorization: Optional[str] = Header(default=None)) -> dict[str, str]:
    if not PUBLIC_MODE and not SUPABASE_URL:
        return {"id": "demo-business", "business_name": "Fix & Go Mobile Care", "owner_name": "Arjun"}
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Please sign in to your business account.")
    try:
        response = httpx.get(f"{SUPABASE_URL}/auth/v1/user", headers={"apikey": SUPABASE_ANON_KEY, "Authorization": authorization}, timeout=8)
    except httpx.HTTPError:
        raise HTTPException(503, "Could not verify your sign-in right now. Please try again.")
    if response.status_code != 200:
        raise HTTPException(401, "Your sign-in expired. Please sign in again.")
    user = response.json()
    metadata = user.get("user_metadata") or {}
    user_id = user.get("id")
    if not user_id:
        raise HTTPException(401, "Could not identify your signed-in account.")
    return {"id": str(user_id), "business_name": str(metadata.get("business_name") or "My business"),
            "owner_name": str(metadata.get("owner_name") or user.get("email", "Business owner").split("@")[0])}


class TextCommand(BaseModel):
    text: str = Field(min_length=2, max_length=2000)
    confirm: bool = False
    pending_action: Optional[dict[str, Any]] = None


class Enquiry(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=7, max_length=40)
    service: str = Field(min_length=2, max_length=120)
    description: str = Field(min_length=3, max_length=2000)
    location: str = Field(default="", max_length=300)
    preferred_date: Optional[date] = None


class CustomerInput(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    phone: str = Field(default="", max_length=40)
    area: str = Field(default="", max_length=120)


class FollowupInput(BaseModel):
    customer: str = Field(min_length=2, max_length=120)
    message: str = Field(min_length=3, max_length=500)
    due: date


class PaymentInput(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)


def as_job(job: Job) -> dict[str, Any]:
    due = Decimal(job.amount or 0) - Decimal(job.paid or 0)
    return {"id": job.id, "customer": job.customer.name, "service": job.service, "description": job.description, "location": job.location or "",
            "status": job.status, "appointment": job.appointment.isoformat() if job.appointment else None,
            "amount": float(job.amount or 0), "paid": float(job.paid or 0), "pending": float(max(due, Decimal(0))),
            "created_at": job.created_at.isoformat()}


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {"ok": True, "database": "connected", "ai_mode": "claude" if os.getenv("ANTHROPIC_API_KEY") else "demo rules", "voice_input": "Wispr Flow text dictation"}


@app.get("/api/config")
def client_config() -> dict[str, Any]:
    return {"owner_access_required": PUBLIC_MODE or bool(SUPABASE_URL), "supabase_url": SUPABASE_URL, "supabase_anon_key": SUPABASE_ANON_KEY}


@app.post("/api/auth/verify")
def verify_owner_access(_: dict[str, str] = Depends(require_owner)) -> dict[str, bool]:
    return {"ok": True}


@app.get("/api/snapshot")
def snapshot(owner: dict[str, str] = Depends(require_owner)) -> dict[str, Any]:
    business_id = owner["id"]
    with Session() as db:
        customers = list(db.scalars(select(Customer).where(Customer.business_id == business_id).order_by(Customer.created_at.desc())))
        jobs = list(db.scalars(select(Job).where(Job.business_id == business_id).order_by(Job.created_at.desc())))
        followups = list(db.scalars(select(Followup).where(Followup.business_id == business_id).order_by(Followup.due)))
        today_jobs = [j for j in jobs if j.appointment == india_today()]
        demo = business_id == "demo-business"
        return {"business": {"name": owner["business_name"], "owner": owner["owner_name"], "category": "Mobile & electronics repair" if demo else "Local service business", "location": "Indiranagar, Bengaluru" if demo else "", "language": "hi-IN"},
                "customers": [{"id": c.id, "name": c.name, "phone": c.phone, "area": c.area} for c in customers],
                "jobs": [as_job(j) for j in jobs],
                "followups": [{"id": f.id, "customer": f.customer, "message": f.message, "due": f.due.isoformat(), "done": f.done} for f in followups],
                "summary": {"today": len(today_jobs), "active": sum(1 for j in jobs if j.status in ("In progress", "Booking requested", "Confirmed")),
                            "pending": round(sum(float(max(Decimal(j.amount or 0)-Decimal(j.paid or 0), Decimal(0))) for j in jobs), 2),
                            "completed": sum(1 for j in jobs if j.status == "Completed")}}


@app.post("/api/enquiries")
def create_enquiry(enquiry: Enquiry) -> dict[str, Any]:
    with Session.begin() as db:
        customer = db.scalar(select(Customer).where(Customer.business_id == "demo-business", Customer.phone == enquiry.phone))
        if not customer:
            customer = Customer(business_id="demo-business", name=enquiry.name, phone=enquiry.phone)
            db.add(customer)
            db.flush()
        job = Job(business_id="demo-business", customer=customer, service=enquiry.service, description=enquiry.description, location=enquiry.location,
                  status="Booking requested", appointment=enquiry.preferred_date)
        db.add(job)
        db.flush()
        job_id = job.id
    # Keep owner records out of this public response; only the enquiry receipt is public.
    return {"message": "Your service request has been sent. The business will follow up with you.", "job_id": job_id}


@app.post("/api/demo/load")
def load_account_demo(owner: dict[str, str] = Depends(require_owner)) -> dict[str, Any]:
    """Add clearly fictional sample records to an empty owner workspace."""
    business_id = owner["id"]
    with Session.begin() as db:
        has_data = any((
            db.scalar(select(Customer.id).where(Customer.business_id == business_id).limit(1)),
            db.scalar(select(Job.id).where(Job.business_id == business_id).limit(1)),
            db.scalar(select(Followup.id).where(Followup.business_id == business_id).limit(1)),
        ))
        if has_data:
            raise HTTPException(409, "Sample data can only be loaded into an empty business workspace.")
        meera = Customer(business_id=business_id, name="Meera Iyer", phone="+91 90000 10011", area="Indiranagar")
        arjun = Customer(business_id=business_id, name="Arjun Patel", phone="+91 90000 10022", area="Koramangala")
        kavya = Customer(business_id=business_id, name="Kavya Rao", phone="+91 90000 10033", area="HSR Layout")
        rohan = Customer(business_id=business_id, name="Rohan Das", phone="+91 90000 10044", area="Jayanagar")
        db.add_all([meera, arjun, kavya, rohan])
        db.flush()
        db.add_all([
            Job(business_id=business_id, customer=meera, service="Screen repair", description="Phone screen replacement; customer asked for a same-day visit", location="12th Main, Indiranagar, near Metro station", status="In progress", appointment=india_today(), amount=Decimal("4200"), paid=Decimal("2000")),
            Job(business_id=business_id, customer=arjun, service="Battery replacement", description="Replace battery and run a device health check", location="Koramangala 5th Block, near Jyoti Nivas College", status="Confirmed", appointment=india_today() + timedelta(days=1), amount=Decimal("2400"), paid=Decimal("0")),
            Job(business_id=business_id, customer=kavya, service="Laptop check-up", description="Slow laptop cleaned and tuned", location="HSR Layout, Sector 2", status="Completed", appointment=india_today() - timedelta(days=1), amount=Decimal("1800"), paid=Decimal("1800")),
            Job(business_id=business_id, customer=rohan, service="Phone repair", description="Customer requested a repair visit; confirm preferred time", location="Jayanagar 4th Block, opposite Cool Joint", status="Booking requested", appointment=india_today() + timedelta(days=2), amount=Decimal("3200"), paid=Decimal("0")),
        ])
        db.add_all([
            Followup(business_id=business_id, customer="Meera Iyer", message="Confirm the screen replacement is working well", due=india_today()),
            Followup(business_id=business_id, customer="Arjun Patel", message="Collect the remaining battery replacement payment", due=india_today() + timedelta(days=1)),
        ])
    return {"message": "Sample business records added. You can remove or edit them like your own records.", "snapshot": snapshot(owner)}


@app.post("/api/customers")
def create_customer(customer_input: CustomerInput, owner: dict[str, str] = Depends(require_owner)) -> dict[str, Any]:
    business_id = owner["id"]
    with Session.begin() as db:
        customer = db.scalar(select(Customer).where(Customer.business_id == business_id, Customer.phone == customer_input.phone)) if customer_input.phone else None
        if not customer:
            customer = Customer(business_id=business_id, name=customer_input.name, phone=customer_input.phone, area=customer_input.area)
            db.add(customer)
    return {"message": f"{customer_input.name} added to your customers.", "snapshot": snapshot(owner)}


@app.post("/api/followups")
def create_followup(followup: FollowupInput, owner: dict[str, str] = Depends(require_owner)) -> dict[str, Any]:
    business_id = owner["id"]
    with Session.begin() as db:
        if not db.scalar(select(Customer.id).where(Customer.business_id == business_id, Customer.name == followup.customer)):
            raise HTTPException(404, "Customer not found. Add the customer first.")
        item = Followup(business_id=business_id, customer=followup.customer, message=followup.message, due=followup.due)
        db.add(item)
    return {"message": f"Reminder added for {followup.customer}.", "snapshot": snapshot(owner)}


@app.post("/api/followups/{followup_id}/done")
def complete_followup(followup_id: str, owner: dict[str, str] = Depends(require_owner)) -> dict[str, Any]:
    with Session.begin() as db:
        item = db.scalar(select(Followup).where(Followup.id == followup_id, Followup.business_id == owner["id"]))
        if not item:
            raise HTTPException(404, "Reminder not found.")
        item.done = True
    return {"message": "Follow-up marked done.", "snapshot": snapshot(owner)}


@app.post("/api/jobs/{job_id}/status")
def update_job_status(job_id: str, payload: dict[str, str], owner: dict[str, str] = Depends(require_owner)) -> dict[str, Any]:
    allowed = {"New enquiry", "Booking requested", "Confirmed", "In progress", "Completed", "Cancelled"}
    status = payload.get("status")
    if status not in allowed:
        raise HTTPException(422, "Choose a valid job status.")
    with Session.begin() as db:
        job = db.scalar(select(Job).where(Job.id == job_id, Job.business_id == owner["id"]))
        if not job:
            raise HTTPException(404, "Job not found.")
        job.status = status
    return {"message": f"Job marked {status.lower()}.", "snapshot": snapshot(owner)}


@app.post("/api/jobs/{job_id}/payment")
def record_job_payment(job_id: str, payload: PaymentInput, owner: dict[str, str] = Depends(require_owner)) -> dict[str, Any]:
    with Session.begin() as db:
        job = db.scalar(select(Job).where(Job.id == job_id, Job.business_id == owner["id"]))
        if not job:
            raise HTTPException(404, "Job not found.")
        outstanding = Decimal(job.amount or 0) - Decimal(job.paid or 0)
        if payload.amount > outstanding:
            raise HTTPException(422, f"Payment exceeds the outstanding balance of ₹{outstanding:,.0f}.")
        job.paid = Decimal(job.paid or 0) + payload.amount
        customer_name = job.customer.name
        amount = payload.amount
    return {"message": f"₹{amount:,.0f} payment recorded for {customer_name}.", "snapshot": snapshot(owner)}


def parse_demo(text: str, owner: dict[str, str]) -> dict[str, Any]:
    low = text.lower()
    business_id = owner["id"]
    with Session() as db:
        customers = list(db.scalars(select(Customer).where(Customer.business_id == business_id)))
    customer = next((c for c in customers if c.name.lower() in low or c.name.split()[0].lower() in low), None)
    amt = re.search(r"(?:₹|rs\.?\s*|(?:rupees?|rupaye|rupay)\s*)([\d,]+)|([\d,]+)\s*(?:rupees?|rupaye|rupay|rs\.?|रुप(?:ये|ए|या)?)", low)
    amount = int((amt.group(1) or amt.group(2)).replace(",", "")) if amt else None
    if any(w in low for w in ("complete", "completed", "khatam", "ho gaya", "पूरा")):
        job = None
        if customer:
            with Session() as db:
                jobs = list(db.scalars(select(Job).where(Job.business_id == business_id, Job.customer_id == customer.id)))
            job = next((j for j in jobs if j.status != "Completed"), jobs[0] if jobs else None)
        return {"intent": "complete_job", "customer_name": customer.name if customer else None, "job_id": job.id if job else None,
                "service": job.service if job else None, "amount": amount, "summary": "Mark the job complete" + (f" and record ₹{amount} received" if amount else ""), "requires_confirmation": True}
    if any(w in low for w in ("paid", "mil gaye", "received", "paise", "रुपये", "payment mila", "payment received", "record payment", "jama")) and customer:
        if amount is None:
            return {"intent": "clarify", "summary": f"How much payment did {customer.name} make? I need the amount before recording it.", "requires_confirmation": False}
        return {"intent": "record_payment", "customer_name": customer.name, "amount": amount, "summary": f"Record payment from {customer.name} of ₹{amount}", "requires_confirmation": True}
    if any(w in low for w in ("payment pending", "pending payment", "outstanding payment", "who still has", "kis customer ka payment")):
        return {"intent": "pending_payments", "summary": "List customers with an outstanding balance", "requires_confirmation": False}
    if any(w in low for w in ("remind", "reminder bhej", "yaad dila", "follow-up banana", "follow up banana")):
        if not customer:
            return {"intent": "clarify", "summary": "Who should I remind? Please tell me the customer's name.", "requires_confirmation": False}
        due_date = india_today() + timedelta(days=1) if any(w in low for w in ("kal", "tomorrow")) else india_today() if any(w in low for w in ("today", "aaj")) else None
        if due_date is None:
            return {"intent": "clarify", "summary": f"When should I remind you to follow up with {customer.name}?", "requires_confirmation": False}
        return {"intent": "create_followup", "customer_name": customer.name, "message": text.strip(), "date": due_date.isoformat(),
                "summary": f"Add a follow-up for {customer.name} on {due_date.strftime('%d %b')}", "requires_confirmation": True}
    if any(w in low for w in ("follow-up", "follow up", "reminder", "yaad dilao", "followup")):
        return {"intent": "followup_list", "summary": "Read your customer follow-ups", "requires_confirmation": False}
    if any(w in low for w in ("appointment", "booking", "kal", "tomorrow", "बुकिंग")):
        if not customer:
            return {"intent": "clarify", "summary": "Whose appointment request should I add? Please tell me the customer's name.", "requires_confirmation": False}
        requested_date = india_today() + timedelta(days=1) if any(w in low for w in ("kal", "tomorrow")) else india_today() if "today" in low or "aaj" in low else None
        if requested_date is None:
            return {"intent": "clarify", "summary": f"Which day should I request for {customer.name}'s appointment?", "requires_confirmation": False}
        return {"intent": "create_booking", "customer_name": customer.name, "service": "Service appointment", "date": requested_date.isoformat(),
                "summary": f"Create a booking request for {customer.name} on {requested_date.strftime('%d %b')}", "requires_confirmation": True}
    if any(w in low for w in ("kitne", "how many", "pending", "summary", "aaj", "today", "show", "list")):
        return {"intent": "business_summary", "summary": "Show your business summary", "requires_confirmation": False}
    if customer:
        return {"intent": "find_customer", "customer_name": customer.name, "summary": f"Look up {customer.name}'s customer history", "requires_confirmation": False}
    return {"intent": "clarify", "summary": "I did not find enough detail to safely create a business action. Please add a customer name, service, date or amount.", "requires_confirmation": False}


async def understand(text: str, owner: dict[str, str]) -> dict[str, Any]:
    key = os.getenv("ANTHROPIC_API_KEY")
    if not key:
        return {**parse_demo(text, owner), "source": "demo rules (Claude key not configured)"}
    business_id = owner["id"]
    with Session() as db:
        known = []
        for customer in db.scalars(select(Customer).where(Customer.business_id == business_id)):
            open_jobs = list(db.scalars(select(Job).where(Job.business_id == business_id, Job.customer_id == customer.id, Job.status != "Completed", Job.status != "Cancelled")))
            known.append({"name": customer.name, "open_jobs": [job.service for job in open_jobs]})
    prompt = f"Extract one action from this business command. Today's date is {india_today().isoformat()} in Asia/Kolkata. Known customers and open jobs: {json.dumps(known, ensure_ascii=False)}. Use the exact customer name from this list when there is a match. Return ONLY JSON with keys intent, customer_name, service, amount, message, date (YYYY-MM-DD only when explicit), time, summary, requires_confirmation. Supported intents: complete_job, record_payment, create_booking, create_followup, business_summary, pending_payments, followup_list, find_customer, clarify. Never infer missing amounts, names, or dates. Never say an SMS or WhatsApp was sent; reminders are in-app only. User text: " + json.dumps(text, ensure_ascii=False)
    async with httpx.AsyncClient(timeout=30) as client:
        res = await client.post("https://api.anthropic.com/v1/messages", headers={"x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json"}, json={"model": os.getenv("ANTHROPIC_MODEL", "claude-haiku-4-5-20251001"), "max_tokens": 500, "messages": [{"role": "user", "content": prompt}]})
    if res.status_code >= 400:
        raise HTTPException(502, "Intent service is unavailable. You can still use the text to describe the action, or try again later.")
    try:
        content = res.json()["content"][0]["text"]
        data = json.loads(content[content.index("{"):content.rindex("}")+1])
        allowed = {"complete_job", "record_payment", "create_booking", "create_followup", "business_summary", "pending_payments", "followup_list", "find_customer", "clarify"}
        if data.get("intent") not in allowed:
            raise ValueError("unsupported intent")
        return {**data, "source": "Claude"}
    except (KeyError, ValueError, json.JSONDecodeError):
        raise HTTPException(502, "The intent service returned an unreadable response. Please rephrase your request.")


@app.post("/api/assistant")
async def assistant(command: TextCommand, owner: dict[str, str] = Depends(require_owner)) -> dict[str, Any]:
    if command.confirm and command.pending_action:
        return execute(command.pending_action, owner)
    action = await understand(command.text, owner)
    if action["intent"] == "business_summary":
        current = snapshot(owner)
        s = current["summary"]
        message = f"You have {s['active']} active jobs and {s['today']} visits today. {s['completed']} jobs are complete, and {s['pending']:,.0f} rupees are pending."
        return {"action": action, "message": message, "snapshot": current}
    if action["intent"] == "pending_payments":
        current = snapshot(owner)
        owing = [job for job in current["jobs"] if job["pending"] > 0]
        detail = "; ".join(f"{j['customer']}: ₹{j['pending']:,.0f}" for j in owing)
        message = f"Pending payments: {detail}. Total ₹{current['summary']['pending']:,.0f} across {len(owing)} jobs." if owing else "All customer payments are up to date."
        return {"action": action, "message": message, "snapshot": current}
    if action["intent"] == "followup_list":
        current = snapshot(owner)
        reminders = [item for item in current["followups"] if not item["done"]]
        message = "; ".join(f"{item['customer']}: {item['message']}" for item in reminders) or "You are all caught up on follow-ups."
        return {"action": action, "message": message, "snapshot": current}
    if action["intent"] == "find_customer" and action.get("customer_name"):
        with Session() as db:
            cust = db.scalar(select(Customer).where(Customer.business_id == owner["id"], Customer.name == action["customer_name"]))
            jobs = list(db.scalars(select(Job).where(Job.business_id == owner["id"], Job.customer_id == cust.id))) if cust else []
        return {"action": action, "message": f"Found {action['customer_name']}. {len(jobs)} service records.", "snapshot": snapshot(owner)}
    return {"action": action, "message": action.get("summary", "Please confirm this action."), "needs_confirmation": action.get("requires_confirmation", False)}


def execute(action: dict[str, Any], owner: dict[str, str]) -> dict[str, Any]:
    intent = action.get("intent")
    business_id = owner["id"]
    with Session.begin() as db:
        if intent == "complete_job":
            job = db.scalar(select(Job).where(Job.id == action.get("job_id"), Job.business_id == business_id)) if action.get("job_id") else None
            if not job and action.get("customer_name"):
                customer = db.scalar(select(Customer).where(Customer.business_id == business_id, Customer.name == action["customer_name"]))
                job = db.scalar(select(Job).where(Job.business_id == business_id, Job.customer_id == customer.id, Job.status != "Completed")) if customer else None
            if not job:
                raise HTTPException(404, "I couldn't find an open job for this customer. Add or select a job first.")
            job.status = "Completed"
            if action.get("amount") is not None:
                try: amount = Decimal(str(action["amount"]))
                except InvalidOperation: raise HTTPException(422, "Payment amount must be a valid number.")
                outstanding = Decimal(job.amount or 0) - Decimal(job.paid or 0)
                if amount <= 0 or (job.amount is not None and amount > outstanding):
                    raise HTTPException(422, "Payment amount must be greater than zero and no more than the outstanding balance.")
                job.paid = Decimal(job.paid or 0) + amount
            message = f"{job.customer.name}'s {job.service} marked complete" + (f". ₹{action['amount']} payment recorded." if action.get("amount") is not None else ".")
        elif intent == "record_payment":
            if action.get("amount") is None: raise HTTPException(422, "Please tell me the payment amount before I record it.")
            customer = db.scalar(select(Customer).where(Customer.business_id == business_id, Customer.name == action.get("customer_name")))
            job = db.scalar(select(Job).where(Job.business_id == business_id, Job.customer_id == customer.id).order_by(Job.created_at.desc())) if customer else None
            if not job: raise HTTPException(404, "I couldn't find a job for that customer.")
            amount = Decimal(str(action["amount"]))
            outstanding = Decimal(job.amount or 0) - Decimal(job.paid or 0)
            if amount <= 0 or (job.amount is not None and amount > outstanding): raise HTTPException(422, "Please check the payment amount against the outstanding balance.")
            job.paid = Decimal(job.paid or 0) + amount
            message = f"₹{amount} payment recorded for {customer.name}."
        elif intent == "create_booking":
            name = action.get("customer_name")
            if not name: raise HTTPException(422, "Please tell me the customer's name before creating a booking.")
            customer = db.scalar(select(Customer).where(Customer.business_id == business_id, Customer.name == name))
            if not customer:
                customer = Customer(business_id=business_id, name=name)
                db.add(customer); db.flush()
            try:
                appointment_date = date.fromisoformat(action["date"]) if action.get("date") else None
            except ValueError:
                raise HTTPException(422, "Please confirm the appointment date in a valid format.")
            job = Job(business_id=business_id, customer=customer, service=action.get("service") or "Service appointment", description="Created by voice assistant", status="Booking requested", appointment=appointment_date)
            db.add(job)
            message = f"Booking request created for {customer.name}."
        elif intent == "create_followup":
            customer = db.scalar(select(Customer).where(Customer.business_id == business_id, Customer.name == action.get("customer_name")))
            if not customer: raise HTTPException(404, "I couldn't find that customer.")
            if not action.get("date") or not action.get("message"): raise HTTPException(422, "Please confirm what the reminder is for and when it is due.")
            try: due_date = date.fromisoformat(action["date"])
            except ValueError: raise HTTPException(422, "Please check the reminder date.")
            db.add(Followup(business_id=business_id, customer=customer.name, message=action["message"], due=due_date))
            message = f"Follow-up reminder added for {customer.name}. This is an in-app reminder; no message was sent."
        else:
            raise HTTPException(422, "This action is not available yet. Please try a job, payment, booking, or summary request.")
    return {"message": message, "executed": True, "snapshot": snapshot(owner)}


@app.post("/api/demo/reset")
def reset_demo(owner: dict[str, str] = Depends(require_owner)) -> dict[str, str]:
    if owner["id"] != "demo-business":
        raise HTTPException(403, "Reset is only available for the local demo workspace.")
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    seed()
    return {"message": "Demo data restored."}


static_directory = Path(os.getenv("STATIC_DIRECTORY", "static"))
if static_directory.is_dir():
    app.mount("/", StaticFiles(directory=static_directory, html=True), name="frontend")
