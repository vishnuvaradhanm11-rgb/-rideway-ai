from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
import logging

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from schemas import BookingCreate, BookingOut
from services.booking_service import book_ride, cancel_booking, get_all_bookings
from services.payment_service import create_payment
from models import Ride, RideBooking, Notification, Review

router = APIRouter(prefix="/rides", tags=["Bookings"])


@router.post("/{ride_id}/book", response_model=BookingOut, status_code=201)
def book_ride_endpoint(ride_id: int, booking_data: BookingCreate, db: Session = Depends(get_db)):
    """
    Book a seat on a ride.
    Handles overbooking prevention via booking_service.
    """
    # Check for duplicate booking
    existing = db.query(RideBooking).filter(
        RideBooking.ride_id == ride_id,
        RideBooking.user_name == booking_data.user_name
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="You have already booked this ride")
    
    booking = book_ride(ride_id, booking_data, db)

    ride = db.query(Ride).filter(Ride.id == ride_id).first()
    if not ride:
        raise HTTPException(status_code=404, detail="Ride not found")

    fare_amount = ride.fare_estimate or 0
    payment_id = None
    
    try:
        payment = create_payment(
            booking.id,
            booking_data.user_name,
            ride.driver_name,
            fare_amount,
            db
        )
        payment_id = payment.id
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Failed to create payment for booking {booking.id}: {str(e)}")

    booking.payment_amount = fare_amount
    db.commit()

    return {
        "id": booking.id,
        "ride_id": booking.ride_id,
        "user_name": booking.user_name,
        "pickup": booking.pickup,
        "dropoff": booking.dropoff,
        "booked_at": booking.booked_at,
        "payment_status": booking.payment_status,
        "payment_amount": booking.payment_amount,
        "payment_id": payment_id
    }


@router.post("/{ride_id}/cancel/{booking_id}")
def cancel_booking_endpoint(
    ride_id: int, 
    booking_id: int, 
    db: Session = Depends(get_db)
):
    """
    Cancel a booking and restore the seat.
    """
    result = cancel_booking(ride_id, booking_id, db)
    return result


@router.get("/bookings/all", response_model=List[BookingOut])
def get_all_bookings_endpoint(db: Session = Depends(get_db)):
    """
    Get all ride bookings (operator/admin view).
    """
    bookings = get_all_bookings(db)
    booking_ids = [booking.id for booking in bookings]
    reviews = db.query(Review).filter(Review.booking_id.in_(booking_ids)).all() if booking_ids else []
    reviews_by_booking = {review.booking_id: review for review in reviews}

    enriched_bookings = []
    for booking in bookings:
        ride = db.query(Ride).filter(Ride.id == booking.ride_id).first()
        review = reviews_by_booking.get(booking.id)
        enriched_bookings.append({
            "id": booking.id,
            "ride_id": booking.ride_id,
            "user_name": booking.user_name,
            "pickup": booking.pickup,
            "dropoff": booking.dropoff,
            "booked_at": booking.booked_at,
            "created_at": booking.created_at,
            "payment_status": booking.payment_status,
            "payment_amount": booking.payment_amount,
            "payment_id": None,
            "ride_status": booking.ride_status,
            "ride_started_at": booking.ride_started_at,
            "ride_completed_at": booking.ride_completed_at,
            "driver_name": ride.driver_name if ride else None,
            "review_exists": bool(review),
            "review_rating": review.rating if review else None,
            "review_comment": review.comment if review else None
        })
    return enriched_bookings


@router.post("/{ride_id}/complete")
def complete_ride_endpoint(ride_id: int, db: Session = Depends(get_db)):
    """
    Driver marks a ride as completed.
    Creates notifications for paid bookings pending release.
    """
    ride = db.query(Ride).filter(Ride.id == ride_id).first()
    if not ride:
        raise HTTPException(status_code=404, detail="Ride not found")

    ride.status = "completed"

    paid_bookings = db.query(RideBooking).filter(
        RideBooking.ride_id == ride_id,
        RideBooking.payment_status == "paid"
    ).all()

    for booking in paid_bookings:
        message = (
            f"Payment of ₹{booking.payment_amount or 0} pending release for your ride "
            f"{booking.pickup or ride.pickup}->{booking.dropoff or ride.dropoff}"
        )
        db.add(Notification(user_name=ride.driver_name, message=message))

    db.commit()


@router.post("/passenger/start/{booking_id}")
def start_ride_endpoint(booking_id: int, db: Session = Depends(get_db)):
    """
    Passenger starts their ride journey.
    Updates booking status to 'started'.
    """
    booking = db.query(RideBooking).filter(RideBooking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    if booking.ride_status != "booked":
        raise HTTPException(status_code=400, detail="Ride already started or completed")

    booking.ride_status = "started"
    booking.ride_started_at = datetime.utcnow().isoformat()
    db.commit()

    return {"message": "Ride started successfully", "started_at": booking.ride_started_at}


@router.post("/passenger/end/{booking_id}")
def end_ride_endpoint(booking_id: int, db: Session = Depends(get_db)):
    """
    Passenger ends their ride journey.
    Updates booking status to 'completed'.
    """
    booking = db.query(RideBooking).filter(RideBooking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    if booking.ride_status != "started":
        raise HTTPException(status_code=400, detail="Ride not started or already completed")

    booking.ride_status = "completed"
    booking.ride_completed_at = datetime.utcnow().isoformat()
    db.commit()

    return {"message": "Ride completed successfully", "completed_at": booking.ride_completed_at}


@router.post("/driver/end/{booking_id}")
def driver_end_ride_endpoint(booking_id: int, db: Session = Depends(get_db)):
    """
    Driver ends a ride for a passenger.
    Updates booking status to 'completed' and triggers payment release.
    """
    booking = db.query(RideBooking).filter(RideBooking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    if booking.ride_status != "started":
        raise HTTPException(status_code=400, detail="Ride not started or already completed")

    # Update booking status
    booking.ride_status = "completed"
    booking.ride_completed_at = datetime.utcnow().isoformat()

    # Get the ride to find the driver
    ride = db.query(Ride).filter(Ride.id == booking.ride_id).first()
    if not ride:
        raise HTTPException(status_code=404, detail="Ride not found")

    # Import payment service to release payment
    from services.payment_service import release_payment

    # Release payment from escrow to driver
    try:
        release_payment(booking.id, db)
    except Exception as e:
        # Log error but don't fail the ride completion
        print(f"Payment release failed: {e}")

    db.commit()

    return {"message": "Ride completed and payment released to driver", "completed_at": booking.ride_completed_at}
