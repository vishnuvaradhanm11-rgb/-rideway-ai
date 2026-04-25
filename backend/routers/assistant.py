from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List
import logging

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from models import Ride, User
from schemas import ChatRequest, ChatResponse, BookingCreate, RideOut
from services.ai_service import process_booking_intent, extract_entities
from services.booking_service import book_ride
from services.matching_service import find_best_matching_rides
from services.demand_service import get_demand_by_hour, get_analytics_summary
from services.context_service import get_passenger_context
from routers.auth import get_current_user

router = APIRouter(prefix="/assistant", tags=["AI Assistant"])
logger = logging.getLogger(__name__)


@router.post("/chat")
def chat_with_assistant(request: ChatRequest, db: Session = Depends(get_db)):
    """
    Direct AI chat endpoint that bypasses complex intent logic.
    Calls Groq directly with real ride data from database.
    """
    import traceback
    try:
        from groq import Groq
        
        # Get real rides from database
        rides = db.query(Ride).filter(Ride.available_seats > 0).all()
        rides_list = [
            {
                'id': r.id, 
                'pickup': r.pickup, 
                'dropoff': r.dropoff,
                'available_seats': r.available_seats, 
                'fare_estimate': r.fare_estimate,
                'departure_time': r.departure_time, 
                'driver_name': r.driver_name
            }
            for r in rides
        ]
        
        # Build rides text for context
        if rides_list:
            rides_text = '\n'.join([
                f"- Ride #{r['id']}: {r['pickup']} to {r['dropoff']}, {r['available_seats']} seats available, ₹{r['fare_estimate']}, departs {r['departure_time']}, driver {r['driver_name']}"
                for r in rides_list
            ])
        else:
            rides_text = 'No rides currently available in the system.'
        
        # Initialize Groq client directly
        api_key = os.getenv('GROQ_API_KEY')
        if not api_key:
            return ChatResponse(
                reply='AI service unavailable. Please check GROQ_API_KEY in environment.',
                intent='ERROR'
            )
        
        client = Groq(api_key=api_key)
        
        # Call Groq directly with strict system prompt
        # Using llama-3.3-70b-versatile (latest available model)
        response = client.chat.completions.create(
            model='llama-3.3-70b-versatile',
            messages=[
                {
                    'role': 'system',
                    'content': f"""You are RideWay AI, a helpful assistant for a South India carpooling platform.

CURRENT AVAILABLE RIDES:
{rides_text}

YOUR RULES:
1. Answer ONLY questions about rides, bookings, travel, payments, and the RideWay platform.
2. For off-topic questions like "who is Kumar" or general knowledge, say exactly: "I only help with ride bookings and travel on RideWay."
3. When asked about available rides, list the actual rides above with their real details.
4. When asked about bookings, explain the passenger must check the My Bookings tab.
5. When asked about payments, explain the escrow system: passenger pays, money held, released to driver after ride completes.
6. Keep all answers under 3 sentences.
7. Never make up rides or prices not listed above.
8. If no rides match what the user wants, say so clearly."""
                },
                {'role': 'user', 'content': request.message}
            ],
            max_tokens=200,
            temperature=0.1
        )
        
        reply = response.choices[0].message.content.strip()
        
        return ChatResponse(
            reply=reply,
            intent='PROVIDE_INFO',
            action=None,
            data=None
        )
        
    except Exception as e:
        logger.error(f"Chat endpoint error: {traceback.format_exc()}")
        return ChatResponse(
            reply=f'Backend error: {str(e)}',
            intent='ERROR'
        )


@router.get("/demand", response_model=List[dict])
def get_demand(db: Session = Depends(get_db)):
    """
    Get hourly demand analytics for visualization.
    Returns booking distribution across 24 hours.
    """
    demand = get_demand_by_hour(db)
    return demand


@router.get("/search", response_model=List[RideOut])
def search_rides(q: str = Query(...), db: Session = Depends(get_db)):
    """
    Natural language ride search.
    
    Parses user query to extract pickup, dropoff, and seat requirements.
    Returns matching rides.
    
    Query param: q (required) — natural language query
    Example: "I need a ride from Chennai to Coimbatore for 2 people"
    """
    # Parse natural language query
    entities = extract_entities(q, "LIST_RIDES")
    
    # Build ride query based on extracted entities
    query = db.query(Ride)
    
    if entities.get("pickup"):
        query = query.filter(Ride.pickup.ilike(f"%{entities['pickup']}%"))
    
    if entities.get("dropoff"):
        query = query.filter(Ride.dropoff.ilike(f"%{entities['dropoff']}%"))
    
    seats_needed = entities.get("seats_needed") or 1
    query = query.filter(Ride.available_seats >= seats_needed)
    
    rides = query.all()
    return rides


@router.get("/analytics")
def get_analytics(db: Session = Depends(get_db)):
    """
    Get full analytics summary for the ride-sharing system.
    
    Returns:
    - total_rides, total_bookings
    - booking_success_rate
    - available_seats_remaining
    - top_pickup_cities, top_dropoff_cities
    """
    summary = get_analytics_summary(db)
    return summary
