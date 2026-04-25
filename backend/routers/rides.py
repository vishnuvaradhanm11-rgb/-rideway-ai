from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
import logging
from datetime import datetime

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from models import Ride, RideLocation, Review
from schemas import RideCreate, RideOut

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/rides", tags=["Rides"])


@router.post("/", response_model=RideOut, status_code=201)
def create_ride(ride_data: RideCreate, db: Session = Depends(get_db)):
    """
    Create a new ride.
    Sets available_seats equal to total_seats on creation.
    Uses provided pickup/dropoff coordinates if present.
    """
    try:
        logger.info(f"Creating ride with data: {ride_data.model_dump()}")
        
        # Create ride with available_seats = total_seats (ignore client input)
        ride = Ride(
            **ride_data.model_dump(),
            available_seats=ride_data.total_seats
        )
        
        logger.info(f"Created ride object: driver_name={ride.driver_name}, pickup={ride.pickup}")
        
        if ride.pickup_lat is not None and ride.pickup_lng is not None:
            logger.info("Using provided pickup coordinates for %s", ride.pickup)
        if ride.dropoff_lat is not None and ride.dropoff_lng is not None:
            logger.info("Using provided dropoff coordinates for %s", ride.dropoff)
        
        logger.info(f"Adding ride to database")
        db.add(ride)
        db.commit()
        db.refresh(ride)
        
        logger.info(f"Created ride with ID: {ride.id}")
        return ride
    except Exception as e:
        logger.error(f"Error creating ride: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/", response_model=List[RideOut])
def list_rides(
    pickup: Optional[str] = Query(None),
    dropoff: Optional[str] = Query(None),
    min_seats: Optional[int] = Query(None),
    db: Session = Depends(get_db)
):
    """
    List all rides with optional filters.
    
    Query params:
    - pickup: Filter by pickup location (case-insensitive substring match)
    - dropoff: Filter by dropoff location (case-insensitive substring match)
    - min_seats: Minimum available seats
    """
    query = db.query(Ride)
    
    if pickup:
        query = query.filter(Ride.pickup.ilike(f"%{pickup}%"))
    
    if dropoff:
        query = query.filter(Ride.dropoff.ilike(f"%{dropoff}%"))
    
    if min_seats is not None:
        query = query.filter(Ride.available_seats >= min_seats)
    
    rides = query.all()
    
    # Add review summary metadata for admin/driver views
    ride_ids = [ride.id for ride in rides]
    review_totals = {}
    if ride_ids:
        rows = (
            db.query(
                Review.ride_id,
                func.avg(Review.rating).label("avg_rating"),
                func.count(Review.id).label("review_count")
            )
            .filter(Review.ride_id.in_(ride_ids))
            .group_by(Review.ride_id)
            .all()
        )
        review_totals = {row.ride_id: {"avg_rating": round(row.avg_rating, 1) if row.avg_rating is not None else None, "review_count": row.review_count} for row in rows}

    enriched_rides = []
    for ride in rides:
        totals = review_totals.get(ride.id, {})
        ride_dict = {col.name: getattr(ride, col.name) for col in Ride.__table__.columns}
        # Ensure required fields have default values if None
        if ride_dict.get("vehicle_type") is None:
            ride_dict["vehicle_type"] = "Car"
        if ride_dict.get("status") is None:
            ride_dict["status"] = "active"
        enriched_rides.append({
            **ride_dict,
            "avg_rating": totals.get("avg_rating"),
            "review_count": totals.get("review_count", 0)
        })

    return enriched_rides


@router.get("/{ride_id}", response_model=RideOut)
def get_ride(ride_id: int, db: Session = Depends(get_db)):
    """
    Get a single ride by ID.
    """
    ride = db.query(Ride).filter(Ride.id == ride_id).first()
    if not ride:
        raise HTTPException(status_code=404, detail="Ride not found")
    
    return ride


@router.patch("/{ride_id}/start")
def start_ride(ride_id: int, db: Session = Depends(get_db)):
    """
    Start a ride - change status from scheduled to active, record start time.
    """
    ride = db.query(Ride).filter(Ride.id == ride_id).first()
    if not ride:
        raise HTTPException(status_code=404, detail="Ride not found")
    
    if ride.status != "scheduled":
        raise HTTPException(status_code=400, detail=f"Cannot start ride with status '{ride.status}'")
    
    ride.status = "active"
    ride.actual_start_time = datetime.utcnow().isoformat()
    db.commit()
    
    return {"message": "Ride started", "ride_id": ride_id, "status": "active"}


@router.patch("/{ride_id}/complete")
def complete_ride(ride_id: int, db: Session = Depends(get_db)):
    """
    Complete a ride - change status to completed, record end time, release payments.
    """
    ride = db.query(Ride).filter(Ride.id == ride_id).first()
    if not ride:
        raise HTTPException(status_code=404, detail="Ride not found")
    
    if ride.status != "active":
        raise HTTPException(status_code=400, detail=f"Cannot complete ride with status '{ride.status}'")
    
    ride.status = "completed"
    ride.actual_end_time = datetime.utcnow().isoformat()
    
    # Release payments for all held bookings on this ride
    from models import RideBooking, Payment
    bookings = db.query(RideBooking).filter(RideBooking.ride_id == ride_id).all()
    for booking in bookings:
        payment = db.query(Payment).filter(Payment.booking_id == booking.id, Payment.status == "held").first()
        if payment:
            payment.status = "released"
            payment.released_at = datetime.utcnow().isoformat()
    
    db.commit()
    
    return {"message": "Ride completed", "ride_id": ride_id, "status": "completed", "payments_released": len([b for b in bookings if db.query(Payment).filter(Payment.booking_id == b.id, Payment.status == "released").first()])}


@router.patch("/{ride_id}/status")
def update_ride_status(ride_id: int, status: str, db: Session = Depends(get_db)):
    """
    Update ride status (used by drivers to start/complete/cancel rides).
    """
    ride = db.query(Ride).filter(Ride.id == ride_id).first()
    if not ride:
        raise HTTPException(status_code=404, detail="Ride not found")
    
    valid_statuses = ["scheduled", "active", "completed", "cancelled"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}")
    
    # Status transition validation
    if status == "active" and ride.status != "scheduled":
        raise HTTPException(status_code=400, detail="Can only activate scheduled rides")
    if status == "completed" and ride.status != "active":
        raise HTTPException(status_code=400, detail="Can only complete active rides")
    
    old_status = ride.status
    ride.status = status
    
    # Set timestamps
    if status == "active" and not ride.actual_start_time:
        ride.actual_start_time = datetime.utcnow().isoformat()
    elif status == "completed" and not ride.actual_end_time:
        ride.actual_end_time = datetime.utcnow().isoformat()
        # Release payments when ride is completed
        from models import RideBooking, Payment
        bookings = db.query(RideBooking).filter(RideBooking.ride_id == ride_id).all()
        for booking in bookings:
            payment = db.query(Payment).filter(Payment.booking_id == booking.id, Payment.status == "held").first()
            if payment:
                payment.status = "released"
                payment.released_at = datetime.utcnow().isoformat()
    
    db.commit()
    
    return {"message": f"Ride status updated from {old_status} to {status}", "ride_id": ride_id, "status": status}


@router.patch("/{ride_id}/location")
def update_ride_location(ride_id: int, lat: float, lng: float, db: Session = Depends(get_db)):
    """
    Update driver's location for live tracking.
    """
    from models import RideLocation
    ride = db.query(Ride).filter(Ride.id == ride_id).first()
    if not ride:
        raise HTTPException(status_code=404, detail="Ride not found")
    
    if ride.status != "active":
        raise HTTPException(status_code=400, detail="Can only update location for active rides")
    
    location = RideLocation(ride_id=ride_id, lat=lat, lng=lng)
    db.add(location)
    db.commit()
    
    return {"message": "Location updated"}


@router.get("/{ride_id}/location")
def get_ride_location(ride_id: int, db: Session = Depends(get_db)):
    """
    Get the latest location for a ride.
    """
    from models import RideLocation
    location = db.query(RideLocation).filter(RideLocation.ride_id == ride_id).order_by(RideLocation.timestamp.desc()).first()
    if not location:
        raise HTTPException(status_code=404, detail="No location data available")
    
    return {"lat": location.lat, "lng": location.lng, "timestamp": location.timestamp}


@router.delete("/{ride_id}")
def delete_ride(ride_id: int, db: Session = Depends(get_db)):
    """
    Delete a ride by ID.
    """
    ride = db.query(Ride).filter(Ride.id == ride_id).first()
    if not ride:
        raise HTTPException(status_code=404, detail="Ride not found")
    
    db.delete(ride)
    db.commit()
    
    return {"message": "Ride deleted", "ride_id": ride_id}
