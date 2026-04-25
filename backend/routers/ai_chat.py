from datetime import datetime
import json
import logging
from typing import Optional

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from models import Ride, RideBooking, User
from services.ai_service import get_client

router = APIRouter(prefix="/api/ai", tags=["AI"])
logger = logging.getLogger(__name__)


class AiChatRequest(BaseModel):
    message: str
    userId: Optional[str] = None


def _serialize_booking(booking: RideBooking, ride: Ride) -> dict:
    pickup = booking.pickup or ride.pickup
    dropoff = booking.dropoff or ride.dropoff
    return {
        "booking_id": booking.id,
        "ride_id": ride.id,
        "route": f"{pickup}->{dropoff}",
        "pickup": pickup,
        "dropoff": dropoff,
        "departure_time": ride.departure_time,
        "driver_name": ride.driver_name,
        "payment_status": booking.payment_status,
        "booking_status": booking.ride_status
    }


def _serialize_ride(ride: Ride) -> dict:
    return {
        "id": ride.id,
        "pickup": ride.pickup,
        "dropoff": ride.dropoff,
        "available_seats": ride.available_seats,
        "total_seats": ride.total_seats,
        "fare_estimate": ride.fare_estimate,
        "departure_time": ride.departure_time,
        "driver_name": ride.driver_name,
        "status": ride.status
    }


@router.post("/chat")
def ai_chat(request: AiChatRequest, db: Session = Depends(get_db)):
    message = (request.message or "").strip()
    if not message:
        return {"reply": "Please enter a message to continue."}

    user = None
    if request.userId:
        try:
            user_id = int(request.userId)
            user = db.query(User).filter(User.id == user_id).first()
        except ValueError:
            user = None

    booking_rows = []
    if user:
        booking_rows = (
            db.query(RideBooking, Ride)
            .join(Ride, Ride.id == RideBooking.ride_id)
            .filter(RideBooking.user_name == user.name)
            .all()
        )

    available_rides = (
        db.query(Ride)
        .filter(Ride.status.in_(["active", "scheduled"]))
        .all()
    )

    user_bookings = [_serialize_booking(booking, ride) for booking, ride in booking_rows]
    available_rides_payload = [_serialize_ride(ride) for ride in available_rides]

    system_prompt = (
        "You are RideWay AI assistant for a carpooling platform in Tamil Nadu, India.\n"
        "Current user data:\n"
        f"- User ID: {request.userId}\n"
        f"- Their bookings: {json.dumps(user_bookings, ensure_ascii=True)}\n"
        f"- Available rides right now: {json.dumps(available_rides_payload, ensure_ascii=True)}\n\n"
        "Rules:\n"
        "- Answer ONLY based on the data above\n"
        "- Never invent rides or bookings that are not in the data\n"
        "- If user asks about bookings and userBookings is empty, say \"You have no bookings yet\"\n"
        "- If user asks about available rides, list only what is in availableRides array\n"
        "- Help with: finding rides, booking info, payment status, how the platform works\n"
        "- Be concise and friendly"
    )

    # Call Groq AI directly - no hardcoded fallbacks
    try:
        from groq import Groq
        import os
        
        api_key = os.getenv('GROQ_API_KEY')
        if not api_key:
            raise Exception("GROQ_API_KEY environment variable not set")
        
        client = Groq(api_key=api_key)

        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": message}
            ],
            max_tokens=220,
            temperature=0.3
        )
        reply = response.choices[0].message.content.strip()
        return {"reply": reply}

    except Exception as exc:
        # Return actual error message, not a canned response
        error_msg = f"AI Error: {str(exc)}"
        logger.error(f"Groq AI failed: {exc}")
        return {"reply": error_msg}
