from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File, Form
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import asyncio
import qrcode
from io import BytesIO
import base64
import json
import zipfile
import resend
import secrets
import shutil
import stripe

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Create uploads directory
UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Stripe setup
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest

STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY')
JWT_SECRET = os.environ.get('JWT_SECRET', 'default_secret')
RESEND_API_KEY = os.environ.get('RESEND_API_KEY')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
FRONTEND_URL = os.environ.get('FRONTEND_URL', 'https://event-platform-v1.preview.emergentagent.com')

# Initialize Resend
resend.api_key = RESEND_API_KEY

# Initialize Stripe for refunds
stripe.api_key = STRIPE_API_KEY

# Create the main app
app = FastAPI()

# Create routers
api_router = APIRouter(prefix="/api")
auth_router = APIRouter(prefix="/auth", tags=["auth"])
events_router = APIRouter(prefix="/events", tags=["events"])
tickets_router = APIRouter(prefix="/tickets", tags=["tickets"])
wallet_router = APIRouter(prefix="/wallet", tags=["wallet"])
checkin_router = APIRouter(prefix="/checkin", tags=["checkin"])
upload_router = APIRouter(prefix="/upload", tags=["upload"])

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = Field(default="attendee", pattern="^(organizer|attendee)$")

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    role: Optional[str] = None  # Optional role filter for login

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    created_at: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

class EventCreate(BaseModel):
    title: str
    description: str
    date: str
    location: str
    location_type: str = Field(default="physical", pattern="^(physical|virtual)$")
    capacity: int
    price: float
    image_url: Optional[str] = None

class EventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    date: Optional[str] = None
    location: Optional[str] = None
    location_type: Optional[str] = None
    capacity: Optional[int] = None
    price: Optional[float] = None
    image_url: Optional[str] = None

class EventResponse(BaseModel):
    id: str
    title: str
    description: str
    date: str
    location: str
    location_type: str
    capacity: int
    price: float
    creator_id: str
    creator_name: str
    tickets_sold: int
    created_at: str
    image_url: Optional[str] = None
    status: str = "active"
    interested_count: int = 0

class TicketResponse(BaseModel):
    id: str
    ticket_uuid: str
    user_id: str
    user_name: str
    user_email: str
    event_id: str
    event_title: str
    event_date: str
    event_location: str
    status: str
    checked_in: bool
    qr_code_data: str
    created_at: str
    payment_intent_id: Optional[str] = None

class CheckoutRequest(BaseModel):
    event_id: str
    origin_url: str

class AnnounceRequest(BaseModel):
    event_id: str
    subject: str
    message: str

class EventPostRequest(BaseModel):
    event_id: str
    title: str
    content: str
    send_to_interested: bool = True
    send_to_ticket_holders: bool = True

class CancelEventRequest(BaseModel):
    reason: str

# ==================== AUTH HELPERS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

def create_reset_token() -> str:
    return secrets.token_urlsafe(32)

async def get_current_user(request: Request) -> dict:
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    token = auth_header.split(" ")[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_optional_user(request: Request) -> Optional[dict]:
    """Get current user if authenticated, otherwise return None"""
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None
    
    token = auth_header.split(" ")[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0})
        return user
    except:
        return None

def generate_qr_code(data: str) -> str:
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = BytesIO()
    img.save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode()

# ==================== AUTH ROUTES ====================

@auth_router.post("/register", response_model=dict)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "name": user_data.name,
        "role": user_data.role,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id, user_data.email, user_data.role)
    return {
        "token": token,
        "user": {
            "id": user_id,
            "email": user_data.email,
            "name": user_data.name,
            "role": user_data.role
        }
    }

@auth_router.post("/login", response_model=dict)
async def login(credentials: UserLogin):
    query = {"email": credentials.email}
    # If role is specified, filter by role (for separate login pages)
    if credentials.role:
        query["role"] = credentials.role
    
    user = await db.users.find_one(query, {"_id": 0})
    if not user:
        if credentials.role:
            raise HTTPException(status_code=401, detail=f"No {credentials.role} account found with this email")
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["email"], user["role"])
    return {
        "token": token,
        "user": {
            "id": user["id"],
            "email": user["email"],
            "name": user["name"],
            "role": user["role"]
        }
    }

@auth_router.get("/me", response_model=dict)
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user["id"],
        "email": current_user["email"],
        "name": current_user["name"],
        "role": current_user["role"]
    }

@auth_router.post("/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):
    """Send password reset email"""
    user = await db.users.find_one({"email": request.email}, {"_id": 0})
    if not user:
        # Don't reveal if email exists
        return {"message": "If an account exists with this email, you will receive a reset link"}
    
    # Generate reset token
    reset_token = create_reset_token()
    expires_at = datetime.now(timezone.utc) + timedelta(hours=1)
    
    # Store reset token
    await db.password_resets.insert_one({
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "email": request.email,
        "token": reset_token,
        "expires_at": expires_at.isoformat(),
        "used": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    # Send reset email
    reset_url = f"{FRONTEND_URL}/reset-password?token={reset_token}"
    
    try:
        html_content = f"""
        <div style="font-family: 'Manrope', sans-serif; max-width: 600px; margin: 0 auto; background: #0A0A0A; color: #FAFAFA; padding: 40px;">
            <h1 style="color: #10B981; margin-bottom: 20px;">Reset Your Password</h1>
            <p style="font-size: 18px;">Hi {user['name']},</p>
            <p>We received a request to reset your password. Click the button below to create a new password:</p>
            <div style="text-align: center; margin: 30px 0;">
                <a href="{reset_url}" style="display: inline-block; background: #10B981; color: #000; padding: 15px 30px; border-radius: 50px; text-decoration: none; font-weight: bold;">
                    Reset Password
                </a>
            </div>
            <p style="color: #A1A1AA;">This link will expire in 1 hour.</p>
            <p style="color: #A1A1AA;">If you didn't request this, you can safely ignore this email.</p>
        </div>
        """
        
        params = {
            "from": SENDER_EMAIL,
            "to": [request.email],
            "subject": "Reset your Nectar password",
            "html": html_content
        }
        await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Password reset email sent to {request.email}")
    except Exception as e:
        logger.error(f"Failed to send reset email: {str(e)}")
    
    return {"message": "If an account exists with this email, you will receive a reset link"}

@auth_router.post("/reset-password")
async def reset_password(request: ResetPasswordRequest):
    """Reset password using token"""
    # Find valid reset token
    reset_doc = await db.password_resets.find_one({
        "token": request.token,
        "used": False
    }, {"_id": 0})
    
    if not reset_doc:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    
    # Check expiration
    expires_at = datetime.fromisoformat(reset_doc["expires_at"])
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="Reset token has expired")
    
    # Update password
    new_hash = hash_password(request.new_password)
    await db.users.update_one(
        {"id": reset_doc["user_id"]},
        {"$set": {"password_hash": new_hash}}
    )
    
    # Mark token as used
    await db.password_resets.update_one(
        {"token": request.token},
        {"$set": {"used": True}}
    )
    
    return {"message": "Password reset successfully"}

# ==================== UPLOAD ROUTES ====================

@upload_router.post("/image")
async def upload_image(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Upload event image"""
    if current_user["role"] != "organizer":
        raise HTTPException(status_code=403, detail="Only organizers can upload images")
    
    # Validate file type
    allowed_types = ["image/jpeg", "image/png", "image/webp", "image/gif"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Invalid file type. Allowed: JPEG, PNG, WebP, GIF")
    
    # Generate unique filename
    ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
    filename = f"{uuid.uuid4()}.{ext}"
    filepath = UPLOAD_DIR / filename
    
    # Save file
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Return URL
    return {"url": f"/api/uploads/{filename}", "filename": filename}

@api_router.get("/uploads/{filename}")
async def get_upload(filename: str):
    """Serve uploaded files"""
    filepath = UPLOAD_DIR / filename
    if not filepath.exists():
        raise HTTPException(status_code=404, detail="File not found")
    return FileResponse(filepath)

# ==================== EVENTS ROUTES ====================

EVENT_IMAGES = [
    "https://images.unsplash.com/photo-1709731191876-899e32264420?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDJ8MHwxfHNlYXJjaHwzfHxjb25jZXJ0JTIwY3Jvd2QlMjBuaWdodCUyMGxpZ2h0c3xlbnwwfHx8fDE3NzM3MDI0MzB8MA&ixlib=rb-4.1.0&q=85",
    "https://images.unsplash.com/photo-1626771653769-c7d3dd810e33?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1ODh8MHwxfHNlYXJjaHwzfHxvdXRkb29yJTIweW9nYSUyMGV2ZW50JTIwc3Vuc2V0fGVufDB8fHx8MTc3MzcwMjQzMXww&ixlib=rb-4.1.0&q=85",
    "https://images.unsplash.com/photo-1698899114689-1d150e8cfa7e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Njl8MHwxfHNlYXJjaHwzfHx0ZWNoJTIwd29ya3Nob3AlMjBjb2RpbmclMjBkYXJrJTIwcm9vbXxlbnwwfHx8fDE3NzM3MDI0MzJ8MA&ixlib=rb-4.1.0&q=85",
    "https://images.unsplash.com/photo-1769117619995-78fc971f041b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NTJ8MHwxfHNlYXJjaHwxfHxtb2Rlcm4lMjBhcnQlMjBnYWxsZXJ5JTIwZXZlbnR8ZW58MHx8fHwxNzczNzAyNDMyfDA&ixlib=rb-4.1.0&q=85"
]

@events_router.post("", response_model=EventResponse)
async def create_event(event_data: EventCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "organizer":
        raise HTTPException(status_code=403, detail="Only organizers can create events")
    
    event_id = str(uuid.uuid4())
    import random
    image_url = event_data.image_url or random.choice(EVENT_IMAGES)
    
    event_doc = {
        "id": event_id,
        "title": event_data.title,
        "description": event_data.description,
        "date": event_data.date,
        "location": event_data.location,
        "location_type": event_data.location_type,
        "capacity": event_data.capacity,
        "price": event_data.price,
        "creator_id": current_user["id"],
        "creator_name": current_user["name"],
        "tickets_sold": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "image_url": image_url,
        "status": "active",
        "interested_count": 0
    }
    await db.events.insert_one(event_doc)
    
    return EventResponse(**event_doc)

@events_router.get("", response_model=List[EventResponse])
async def list_events(creator_id: Optional[str] = None, status: Optional[str] = None):
    query = {}
    if creator_id:
        query["creator_id"] = creator_id
    if status:
        query["status"] = status
    else:
        # By default, only show active events
        query["status"] = {"$ne": "cancelled"}
    
    events = await db.events.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [EventResponse(**e) for e in events]

@events_router.get("/{event_id}", response_model=EventResponse)
async def get_event(event_id: str, request: Request):
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Get interested count
    interested_count = await db.interested_users.count_documents({"event_id": event_id})
    event["interested_count"] = interested_count
    
    return EventResponse(**event)

@events_router.put("/{event_id}", response_model=EventResponse)
async def update_event(event_id: str, event_data: EventUpdate, current_user: dict = Depends(get_current_user)):
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if event["creator_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_data = {k: v for k, v in event_data.model_dump().items() if v is not None}
    if update_data:
        await db.events.update_one({"id": event_id}, {"$set": update_data})
        event.update(update_data)
    
    return EventResponse(**event)

@events_router.delete("/{event_id}")
async def delete_event(event_id: str, current_user: dict = Depends(get_current_user)):
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if event["creator_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.events.delete_one({"id": event_id})
    return {"message": "Event deleted"}

@events_router.post("/{event_id}/cancel")
async def cancel_event(event_id: str, cancel_data: CancelEventRequest, current_user: dict = Depends(get_current_user)):
    """Cancel event and automatically refund all ticket holders"""
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if event["creator_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    if event.get("status") == "cancelled":
        raise HTTPException(status_code=400, detail="Event is already cancelled")
    
    # Get all paid tickets
    tickets = await db.tickets.find({"event_id": event_id, "status": "paid"}, {"_id": 0}).to_list(1000)
    
    refund_results = []
    refund_success = 0
    refund_failed = 0
    
    # Process refunds for each ticket
    for ticket in tickets:
        payment_intent_id = ticket.get("payment_intent_id")
        if payment_intent_id:
            try:
                # Create refund via Stripe
                refund = stripe.Refund.create(payment_intent=payment_intent_id)
                refund_results.append({
                    "ticket_uuid": ticket["ticket_uuid"],
                    "user_email": ticket["user_email"],
                    "status": "refunded",
                    "refund_id": refund.id
                })
                refund_success += 1
                
                # Update ticket status
                await db.tickets.update_one(
                    {"ticket_uuid": ticket["ticket_uuid"]},
                    {"$set": {"status": "refunded", "refund_id": refund.id}}
                )
            except Exception as e:
                logger.error(f"Refund failed for ticket {ticket['ticket_uuid']}: {str(e)}")
                refund_results.append({
                    "ticket_uuid": ticket["ticket_uuid"],
                    "user_email": ticket["user_email"],
                    "status": "failed",
                    "error": str(e)
                })
                refund_failed += 1
        else:
            # No payment intent, mark as refunded anyway (free or test ticket)
            await db.tickets.update_one(
                {"ticket_uuid": ticket["ticket_uuid"]},
                {"$set": {"status": "refunded"}}
            )
            refund_success += 1
    
    # Update event status
    await db.events.update_one(
        {"id": event_id},
        {"$set": {
            "status": "cancelled",
            "cancelled_at": datetime.now(timezone.utc).isoformat(),
            "cancellation_reason": cancel_data.reason
        }}
    )
    
    # Send cancellation emails to all ticket holders
    for ticket in tickets:
        try:
            html_content = f"""
            <div style="font-family: 'Manrope', sans-serif; max-width: 600px; margin: 0 auto; background: #0A0A0A; color: #FAFAFA; padding: 40px;">
                <h1 style="color: #EF4444; margin-bottom: 20px;">Event Cancelled</h1>
                <p style="font-size: 18px;">Hi {ticket['user_name']},</p>
                <p>We're sorry to inform you that the following event has been cancelled:</p>
                <div style="background: #121212; border: 1px solid #27272A; border-radius: 12px; padding: 20px; margin: 20px 0;">
                    <h2 style="color: #F59E0B; margin: 0;">{event['title']}</h2>
                    <p style="color: #A1A1AA; margin: 10px 0;">📅 {event['date']}</p>
                </div>
                <p><strong>Reason:</strong> {cancel_data.reason}</p>
                <p style="color: #10B981; font-weight: bold;">Your payment has been automatically refunded. Please allow 5-10 business days for the refund to appear in your account.</p>
            </div>
            """
            
            params = {
                "from": SENDER_EMAIL,
                "to": [ticket["user_email"]],
                "subject": f"Event Cancelled: {event['title']} - Automatic Refund Processed",
                "html": html_content
            }
            await asyncio.to_thread(resend.Emails.send, params)
        except Exception as e:
            logger.error(f"Failed to send cancellation email to {ticket['user_email']}: {str(e)}")
    
    # Also notify interested users
    interested_users = await db.interested_users.find({"event_id": event_id}, {"_id": 0}).to_list(1000)
    for interested in interested_users:
        try:
            user = await db.users.find_one({"id": interested["user_id"]}, {"_id": 0})
            if user:
                html_content = f"""
                <div style="font-family: 'Manrope', sans-serif; max-width: 600px; margin: 0 auto; background: #0A0A0A; color: #FAFAFA; padding: 40px;">
                    <h1 style="color: #EF4444; margin-bottom: 20px;">Event Cancelled</h1>
                    <p style="font-size: 18px;">Hi {user['name']},</p>
                    <p>An event you were interested in has been cancelled:</p>
                    <div style="background: #121212; border: 1px solid #27272A; border-radius: 12px; padding: 20px; margin: 20px 0;">
                        <h2 style="color: #F59E0B; margin: 0;">{event['title']}</h2>
                    </div>
                    <p><strong>Reason:</strong> {cancel_data.reason}</p>
                </div>
                """
                
                params = {
                    "from": SENDER_EMAIL,
                    "to": [user["email"]],
                    "subject": f"Event Cancelled: {event['title']}",
                    "html": html_content
                }
                await asyncio.to_thread(resend.Emails.send, params)
        except Exception as e:
            logger.error(f"Failed to send cancellation email: {str(e)}")
    
    return {
        "message": "Event cancelled and refunds processed",
        "refunds_successful": refund_success,
        "refunds_failed": refund_failed,
        "details": refund_results
    }

@events_router.get("/{event_id}/stats")
async def get_event_stats(event_id: str):
    """Get recent booking stats for FOMO/social proof"""
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Count tickets from last 24 hours
    yesterday = (datetime.now(timezone.utc) - timedelta(hours=24)).isoformat()
    recent_bookings = await db.tickets.count_documents({
        "event_id": event_id,
        "created_at": {"$gte": yesterday}
    })
    
    # Count interested users
    interested_count = await db.interested_users.count_documents({"event_id": event_id})
    
    tickets_left = event["capacity"] - event["tickets_sold"]
    
    return {
        "recent_bookings": recent_bookings,
        "tickets_left": tickets_left,
        "capacity": event["capacity"],
        "tickets_sold": event["tickets_sold"],
        "interested_count": interested_count
    }

# ==================== INTEREST ROUTES ====================

@events_router.post("/{event_id}/interest")
async def mark_interested(event_id: str, current_user: dict = Depends(get_current_user)):
    """Mark user as interested in an event"""
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Check if already interested
    existing = await db.interested_users.find_one({
        "event_id": event_id,
        "user_id": current_user["id"]
    })
    
    if existing:
        raise HTTPException(status_code=400, detail="Already marked as interested")
    
    interest_doc = {
        "id": str(uuid.uuid4()),
        "event_id": event_id,
        "user_id": current_user["id"],
        "user_email": current_user["email"],
        "user_name": current_user["name"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.interested_users.insert_one(interest_doc)
    
    # Update event interested count
    await db.events.update_one({"id": event_id}, {"$inc": {"interested_count": 1}})
    
    return {"message": "Marked as interested", "interested": True}

@events_router.delete("/{event_id}/interest")
async def remove_interest(event_id: str, current_user: dict = Depends(get_current_user)):
    """Remove interest from an event"""
    result = await db.interested_users.delete_one({
        "event_id": event_id,
        "user_id": current_user["id"]
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Interest not found")
    
    # Update event interested count
    await db.events.update_one({"id": event_id}, {"$inc": {"interested_count": -1}})
    
    return {"message": "Interest removed", "interested": False}

@events_router.get("/{event_id}/interest/check")
async def check_interest(event_id: str, current_user: dict = Depends(get_current_user)):
    """Check if user is interested in an event"""
    existing = await db.interested_users.find_one({
        "event_id": event_id,
        "user_id": current_user["id"]
    })
    
    return {"interested": existing is not None}

# ==================== EVENT POSTS ROUTES ====================

@events_router.post("/{event_id}/post")
async def create_event_post(event_id: str, post_data: EventPostRequest, current_user: dict = Depends(get_current_user)):
    """Create a post/update for an event and notify relevant users"""
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    if event["creator_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Only the event organizer can post updates")
    
    # Create post record
    post_doc = {
        "id": str(uuid.uuid4()),
        "event_id": event_id,
        "title": post_data.title,
        "content": post_data.content,
        "created_by": current_user["id"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.event_posts.insert_one(post_doc)
    
    recipients = []
    
    # Get ticket holders
    if post_data.send_to_ticket_holders:
        tickets = await db.tickets.find({"event_id": event_id, "status": "paid"}, {"_id": 0}).to_list(1000)
        for ticket in tickets:
            if ticket["user_email"] not in [r["email"] for r in recipients]:
                recipients.append({"email": ticket["user_email"], "name": ticket["user_name"]})
    
    # Get interested users
    if post_data.send_to_interested:
        interested = await db.interested_users.find({"event_id": event_id}, {"_id": 0}).to_list(1000)
        for i in interested:
            if i["user_email"] not in [r["email"] for r in recipients]:
                recipients.append({"email": i["user_email"], "name": i["user_name"]})
    
    # Send emails
    sent_count = 0
    for recipient in recipients:
        try:
            html_content = f"""
            <div style="font-family: 'Manrope', sans-serif; max-width: 600px; margin: 0 auto; background: #0A0A0A; color: #FAFAFA; padding: 40px;">
                <h1 style="color: #10B981; margin-bottom: 20px;">{post_data.title}</h1>
                <p style="font-size: 18px;">Hi {recipient['name']},</p>
                <p>New update for <strong>{event['title']}</strong>:</p>
                <div style="background: #121212; border: 1px solid #27272A; border-radius: 12px; padding: 20px; margin: 20px 0;">
                    <p style="white-space: pre-wrap;">{post_data.content}</p>
                </div>
                <p style="color: #A1A1AA;">- {current_user['name']}</p>
            </div>
            """
            
            params = {
                "from": SENDER_EMAIL,
                "to": [recipient["email"]],
                "subject": f"Update: {post_data.title} - {event['title']}",
                "html": html_content
            }
            await asyncio.to_thread(resend.Emails.send, params)
            sent_count += 1
        except Exception as e:
            logger.error(f"Failed to send post email to {recipient['email']}: {str(e)}")
    
    return {
        "message": f"Post created and sent to {sent_count} users",
        "post_id": post_doc["id"],
        "sent_count": sent_count,
        "total_recipients": len(recipients)
    }

@events_router.get("/{event_id}/posts")
async def get_event_posts(event_id: str):
    """Get all posts for an event"""
    posts = await db.event_posts.find({"event_id": event_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"posts": posts}

# ==================== TICKETS ROUTES ====================

@tickets_router.post("/create-checkout-session")
async def create_checkout_session(checkout_data: CheckoutRequest, request: Request, current_user: dict = Depends(get_current_user)):
    event = await db.events.find_one({"id": checkout_data.event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    if event.get("status") == "cancelled":
        raise HTTPException(status_code=400, detail="This event has been cancelled")
    
    if event["tickets_sold"] >= event["capacity"]:
        raise HTTPException(status_code=400, detail="Event is sold out")
    
    # Check if user already has a ticket
    existing_ticket = await db.tickets.find_one({
        "user_id": current_user["id"],
        "event_id": checkout_data.event_id,
        "status": {"$in": ["paid", "pending"]}
    })
    if existing_ticket:
        raise HTTPException(status_code=400, detail="You already have a ticket for this event")
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    success_url = f"{checkout_data.origin_url}/checkout/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{checkout_data.origin_url}/events/{checkout_data.event_id}"
    
    checkout_request = CheckoutSessionRequest(
        amount=float(event["price"]),
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "event_id": checkout_data.event_id,
            "user_id": current_user["id"],
            "user_email": current_user["email"],
            "user_name": current_user["name"],
            "event_title": event["title"]
        }
    )
    
    session = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Create payment transaction record
    transaction_doc = {
        "id": str(uuid.uuid4()),
        "session_id": session.session_id,
        "user_id": current_user["id"],
        "event_id": checkout_data.event_id,
        "amount": float(event["price"]),
        "currency": "usd",
        "status": "pending",
        "payment_status": "initiated",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payment_transactions.insert_one(transaction_doc)
    
    return {"url": session.url, "session_id": session.session_id}

@tickets_router.get("/checkout-status/{session_id}")
async def get_checkout_status(session_id: str, request: Request, current_user: dict = Depends(get_current_user)):
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    status = await stripe_checkout.get_checkout_status(session_id)
    
    # Update transaction
    transaction = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if transaction:
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {"status": status.status, "payment_status": status.payment_status}}
        )
        
        # If paid and no ticket exists, create ticket
        if status.payment_status == "paid":
            existing_ticket = await db.tickets.find_one({
                "user_id": transaction["user_id"],
                "event_id": transaction["event_id"],
                "status": "paid"
            })
            
            if not existing_ticket:
                # Get payment intent from session for refund capability
                try:
                    checkout_session = stripe.checkout.Session.retrieve(session_id)
                    payment_intent_id = checkout_session.payment_intent
                except:
                    payment_intent_id = None
                
                await create_ticket_after_payment(
                    transaction["event_id"],
                    transaction["user_id"],
                    status.metadata,
                    payment_intent_id
                )
    
    return {
        "status": status.status,
        "payment_status": status.payment_status,
        "amount_total": status.amount_total,
        "currency": status.currency
    }

async def create_ticket_after_payment(event_id: str, user_id: str, metadata: dict, payment_intent_id: str = None):
    """Create ticket after successful payment"""
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    
    if not event or not user:
        logger.error(f"Event or user not found: event_id={event_id}, user_id={user_id}")
        return
    
    ticket_uuid = str(uuid.uuid4())
    qr_data = json.dumps({"ticket_uuid": ticket_uuid, "event_id": event_id})
    qr_code_base64 = generate_qr_code(qr_data)
    
    ticket_doc = {
        "id": str(uuid.uuid4()),
        "ticket_uuid": ticket_uuid,
        "user_id": user_id,
        "user_name": user["name"],
        "user_email": user["email"],
        "event_id": event_id,
        "event_title": event["title"],
        "event_date": event["date"],
        "event_location": event["location"],
        "status": "paid",
        "checked_in": False,
        "qr_code_data": qr_code_base64,
        "payment_intent_id": payment_intent_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.tickets.insert_one(ticket_doc)
    
    # Update tickets sold count
    await db.events.update_one({"id": event_id}, {"$inc": {"tickets_sold": 1}})
    
    # Add follower relationship
    existing_follower = await db.followers.find_one({
        "organizer_id": event["creator_id"],
        "attendee_id": user_id
    })
    if not existing_follower:
        follower_doc = {
            "id": str(uuid.uuid4()),
            "organizer_id": event["creator_id"],
            "attendee_id": user_id,
            "attendee_email": user["email"],
            "attendee_name": user["name"],
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.followers.insert_one(follower_doc)
    
    # Remove from interested if they were interested
    await db.interested_users.delete_one({"event_id": event_id, "user_id": user_id})
    
    # Send confirmation email
    await send_ticket_confirmation_email(user, event, ticket_uuid)
    
    # Send notification to organizer
    organizer = await db.users.find_one({"id": event["creator_id"]}, {"_id": 0})
    if organizer:
        await send_organizer_notification_email(organizer, user, event)
    
    logger.info(f"Ticket created: {ticket_uuid} for event {event_id}")

async def send_ticket_confirmation_email(user: dict, event: dict, ticket_uuid: str):
    """Send ticket confirmation email with QR code"""
    try:
        html_content = f"""
        <div style="font-family: 'Manrope', sans-serif; max-width: 600px; margin: 0 auto; background: #0A0A0A; color: #FAFAFA; padding: 40px;">
            <h1 style="color: #10B981; margin-bottom: 20px;">Your Ticket is Confirmed!</h1>
            <p style="font-size: 18px;">Hi {user['name']},</p>
            <p>Thank you for booking. Here are your event details:</p>
            <div style="background: #121212; border: 1px solid #27272A; border-radius: 12px; padding: 20px; margin: 20px 0;">
                <h2 style="color: #F59E0B; margin: 0;">{event['title']}</h2>
                <p style="color: #A1A1AA; margin: 10px 0;">📅 {event['date']}</p>
                <p style="color: #A1A1AA; margin: 10px 0;">📍 {event['location']}</p>
                <p style="color: #A1A1AA; margin: 10px 0;">🎫 Ticket ID: {ticket_uuid[:8]}...</p>
            </div>
            <p style="color: #A1A1AA;">Show your QR code at the entrance for check-in.</p>
            <p style="color: #10B981; font-weight: bold;">See you there!</p>
        </div>
        """
        
        params = {
            "from": SENDER_EMAIL,
            "to": [user["email"]],
            "subject": f"🎫 Your ticket for {event['title']} is confirmed!",
            "html": html_content
        }
        await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Confirmation email sent to {user['email']}")
    except Exception as e:
        logger.error(f"Failed to send confirmation email: {str(e)}")

async def send_organizer_notification_email(organizer: dict, buyer: dict, event: dict):
    """Send new sale notification to organizer"""
    try:
        html_content = f"""
        <div style="font-family: 'Manrope', sans-serif; max-width: 600px; margin: 0 auto; background: #0A0A0A; color: #FAFAFA; padding: 40px;">
            <h1 style="color: #F59E0B; margin-bottom: 20px;">New Ticket Sale!</h1>
            <p style="font-size: 18px;">Hi {organizer['name']},</p>
            <p>Great news! Someone just booked a ticket for your event.</p>
            <div style="background: #121212; border: 1px solid #27272A; border-radius: 12px; padding: 20px; margin: 20px 0;">
                <h2 style="color: #10B981; margin: 0;">{event['title']}</h2>
                <p style="color: #A1A1AA; margin: 10px 0;">👤 Attendee: {buyer['name']}</p>
                <p style="color: #A1A1AA; margin: 10px 0;">📧 Email: {buyer['email']}</p>
            </div>
            <p style="color: #10B981; font-weight: bold;">Keep up the great work!</p>
        </div>
        """
        
        params = {
            "from": SENDER_EMAIL,
            "to": [organizer["email"]],
            "subject": f"💰 New sale for {event['title']}!",
            "html": html_content
        }
        await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Organizer notification sent to {organizer['email']}")
    except Exception as e:
        logger.error(f"Failed to send organizer notification: {str(e)}")

@tickets_router.get("/my-tickets", response_model=List[TicketResponse])
async def get_my_tickets(current_user: dict = Depends(get_current_user)):
    tickets = await db.tickets.find({"user_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return [TicketResponse(**t) for t in tickets]

@tickets_router.get("/{ticket_uuid}", response_model=TicketResponse)
async def get_ticket(ticket_uuid: str, current_user: dict = Depends(get_current_user)):
    ticket = await db.tickets.find_one({"ticket_uuid": ticket_uuid}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Allow access if user owns the ticket or is the event organizer
    if ticket["user_id"] != current_user["id"]:
        event = await db.events.find_one({"id": ticket["event_id"]}, {"_id": 0})
        if not event or event["creator_id"] != current_user["id"]:
            raise HTTPException(status_code=403, detail="Not authorized")
    
    return TicketResponse(**ticket)

# ==================== STRIPE WEBHOOK ====================

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    
    try:
        host_url = str(request.base_url).rstrip('/')
        webhook_url = f"{host_url}/api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
        
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        logger.info(f"Webhook received: {webhook_response.event_type}, session: {webhook_response.session_id}")
        
        if webhook_response.event_type == "checkout.session.completed" and webhook_response.payment_status == "paid":
            metadata = webhook_response.metadata
            if metadata:
                event_id = metadata.get("event_id")
                user_id = metadata.get("user_id")
                
                if event_id and user_id:
                    # Check if ticket already exists
                    existing = await db.tickets.find_one({
                        "user_id": user_id,
                        "event_id": event_id,
                        "status": "paid"
                    })
                    if not existing:
                        # Get payment intent for refund capability
                        try:
                            checkout_session = stripe.checkout.Session.retrieve(webhook_response.session_id)
                            payment_intent_id = checkout_session.payment_intent
                        except:
                            payment_intent_id = None
                        
                        await create_ticket_after_payment(event_id, user_id, metadata, payment_intent_id)
        
        return {"status": "success"}
    except Exception as e:
        logger.error(f"Webhook error: {str(e)}")
        return {"status": "error", "message": str(e)}

# ==================== CHECK-IN ROUTES ====================

@checkin_router.post("/{ticket_uuid}")
async def checkin_ticket(ticket_uuid: str, current_user: dict = Depends(get_current_user)):
    ticket = await db.tickets.find_one({"ticket_uuid": ticket_uuid}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    # Verify organizer
    event = await db.events.find_one({"id": ticket["event_id"]}, {"_id": 0})
    if not event or event["creator_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Only the event organizer can check in tickets")
    
    if ticket["checked_in"]:
        raise HTTPException(status_code=400, detail="Ticket already checked in")
    
    if ticket["status"] != "paid":
        raise HTTPException(status_code=400, detail="Ticket not paid")
    
    await db.tickets.update_one(
        {"ticket_uuid": ticket_uuid},
        {"$set": {"checked_in": True, "checked_in_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {
        "success": True,
        "message": f"Checked in: {ticket['user_name']}",
        "ticket": {
            "user_name": ticket["user_name"],
            "event_title": ticket["event_title"]
        }
    }

@checkin_router.get("/event/{event_id}/tickets")
async def get_event_tickets_for_checkin(event_id: str, current_user: dict = Depends(get_current_user)):
    """Get all tickets for an event (organizer only)"""
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    if event["creator_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Only the event organizer can view this")
    
    tickets = await db.tickets.find({"event_id": event_id}, {"_id": 0}).to_list(1000)
    
    checked_in = sum(1 for t in tickets if t.get("checked_in"))
    total = len(tickets)
    
    return {
        "event": event,
        "tickets": tickets,
        "stats": {
            "total": total,
            "checked_in": checked_in,
            "pending": total - checked_in
        }
    }

# ==================== WALLET ROUTES ====================

@wallet_router.get("/apple/{ticket_uuid}")
async def get_apple_wallet_pass(ticket_uuid: str, current_user: dict = Depends(get_current_user)):
    """Generate mock Apple Wallet .pkpass file"""
    ticket = await db.tickets.find_one({"ticket_uuid": ticket_uuid}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    if ticket["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Create pass.json
    pass_json = {
        "formatVersion": 1,
        "passTypeIdentifier": "pass.com.nectar.event",
        "serialNumber": ticket_uuid,
        "teamIdentifier": "NECTAR",
        "organizationName": "Nectar Events",
        "description": f"Ticket for {ticket['event_title']}",
        "foregroundColor": "rgb(255, 255, 255)",
        "backgroundColor": "rgb(16, 185, 129)",
        "labelColor": "rgb(255, 255, 255)",
        "eventTicket": {
            "primaryFields": [
                {
                    "key": "event",
                    "label": "EVENT",
                    "value": ticket["event_title"]
                }
            ],
            "secondaryFields": [
                {
                    "key": "date",
                    "label": "DATE",
                    "value": ticket["event_date"]
                },
                {
                    "key": "location",
                    "label": "LOCATION",
                    "value": ticket["event_location"]
                }
            ],
            "auxiliaryFields": [
                {
                    "key": "attendee",
                    "label": "ATTENDEE",
                    "value": ticket["user_name"]
                }
            ],
            "backFields": [
                {
                    "key": "ticket_id",
                    "label": "Ticket ID",
                    "value": ticket_uuid
                }
            ]
        },
        "barcode": {
            "message": json.dumps({"ticket_uuid": ticket_uuid}),
            "format": "PKBarcodeFormatQR",
            "messageEncoding": "iso-8859-1"
        }
    }
    
    # Create mock .pkpass (zip file)
    buffer = BytesIO()
    with zipfile.ZipFile(buffer, 'w', zipfile.ZIP_DEFLATED) as zf:
        zf.writestr('pass.json', json.dumps(pass_json, indent=2))
    
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/vnd.apple.pkpass",
        headers={"Content-Disposition": f"attachment; filename=ticket-{ticket_uuid[:8]}.pkpass"}
    )

@wallet_router.get("/google/{ticket_uuid}")
async def get_google_wallet_link(ticket_uuid: str, current_user: dict = Depends(get_current_user)):
    """Generate mock Google Wallet save link"""
    ticket = await db.tickets.find_one({"ticket_uuid": ticket_uuid}, {"_id": 0})
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    if ticket["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    mock_jwt_payload = {
        "iss": "nectar-events@nectar.iam.gserviceaccount.com",
        "aud": "google",
        "typ": "savetowallet",
        "payload": {
            "eventTicketObjects": [{
                "id": f"nectar.{ticket_uuid}",
                "classId": "nectar.event_ticket",
                "state": "ACTIVE",
                "ticketHolderName": ticket["user_name"],
                "ticketNumber": ticket_uuid[:8].upper(),
                "barcode": {
                    "type": "QR_CODE",
                    "value": json.dumps({"ticket_uuid": ticket_uuid})
                }
            }]
        }
    }
    
    mock_save_url = f"https://pay.google.com/gp/v/save/mock?ticket={ticket_uuid}"
    
    return {
        "save_url": mock_save_url,
        "jwt_preview": mock_jwt_payload,
        "message": "This is a mock implementation. In production, you would redirect to the actual Google Wallet save URL."
    }

# ==================== ANNOUNCE/FOLLOWERS ROUTES ====================

@api_router.post("/announce")
async def announce_event(announce_data: AnnounceRequest, current_user: dict = Depends(get_current_user)):
    """Send announcement to all followers of an organizer"""
    if current_user["role"] != "organizer":
        raise HTTPException(status_code=403, detail="Only organizers can send announcements")
    
    event = await db.events.find_one({"id": announce_data.event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    if event["creator_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Not your event")
    
    # Get all followers
    followers = await db.followers.find({"organizer_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    
    if not followers:
        return {"message": "No followers to notify", "sent_count": 0}
    
    sent_count = 0
    for follower in followers:
        try:
            html_content = f"""
            <div style="font-family: 'Manrope', sans-serif; max-width: 600px; margin: 0 auto; background: #0A0A0A; color: #FAFAFA; padding: 40px;">
                <h1 style="color: #10B981; margin-bottom: 20px;">{announce_data.subject}</h1>
                <p style="font-size: 18px;">Hi {follower['attendee_name']},</p>
                <p>{announce_data.message}</p>
                <div style="background: #121212; border: 1px solid #27272A; border-radius: 12px; padding: 20px; margin: 20px 0;">
                    <h2 style="color: #F59E0B; margin: 0;">{event['title']}</h2>
                    <p style="color: #A1A1AA; margin: 10px 0;">📅 {event['date']}</p>
                    <p style="color: #A1A1AA; margin: 10px 0;">📍 {event['location']}</p>
                    <p style="color: #A1A1AA; margin: 10px 0;">💵 ${event['price']}</p>
                </div>
                <p style="color: #10B981;">Don't miss out!</p>
                <p style="color: #A1A1AA;">- {current_user['name']}</p>
            </div>
            """
            
            params = {
                "from": SENDER_EMAIL,
                "to": [follower["attendee_email"]],
                "subject": announce_data.subject,
                "html": html_content
            }
            await asyncio.to_thread(resend.Emails.send, params)
            sent_count += 1
        except Exception as e:
            logger.error(f"Failed to send to {follower['attendee_email']}: {str(e)}")
    
    return {"message": f"Announcement sent to {sent_count} followers", "sent_count": sent_count}

@api_router.get("/followers")
async def get_followers(current_user: dict = Depends(get_current_user)):
    """Get all followers for an organizer"""
    if current_user["role"] != "organizer":
        raise HTTPException(status_code=403, detail="Only organizers have followers")
    
    followers = await db.followers.find({"organizer_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    return {"followers": followers, "count": len(followers)}

@api_router.get("/my-interested-events")
async def get_my_interested_events(current_user: dict = Depends(get_current_user)):
    """Get all events user is interested in"""
    interested = await db.interested_users.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(100)
    event_ids = [i["event_id"] for i in interested]
    
    events = await db.events.find({"id": {"$in": event_ids}}, {"_id": 0}).to_list(100)
    return {"events": events}

# ==================== ROOT ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "Nectar Event Platform API", "version": "1.0.0"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

# Include all routers
api_router.include_router(auth_router)
api_router.include_router(events_router)
api_router.include_router(tickets_router)
api_router.include_router(wallet_router)
api_router.include_router(checkin_router)
api_router.include_router(upload_router)

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
