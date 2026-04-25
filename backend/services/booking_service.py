import logging
from datetime import datetime
from sqlalchemy.orm import Session
from fastapi import HTTPException

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from models import Ride, RideBooking, Notification
from schemas import BookingCreate
from services.matching_service import is_route_match

logger = logging.getLogger(__name__)


def book_ride(ride_id: int, booking_data: BookingCreate, db: Session) -> RideBooking:
    """
    Book a seat on a ride with overbooking prevention.
    
    TRICK LOGIC: with_for_update() locks the row preventing concurrent overbooking.
    This ensures atomicity when checking and decrementing available_seats.
    
    Args:
        ride_id: ID of the ride to book
        booking_data: BookingCreate schema with user_name, pickup, dropoff
        db: Database session
    
    Returns:
        Created RideBooking object
    
    Raises:
        HTTPException: If ride not found, location mismatch, or no seats available
    """
    try:
        # CRITICAL: with_for_update() locks the row to prevent race conditions
        ride = db.query(Ride).filter(Ride.id == ride_id).with_for_update().first()
        
        if not ride:
            logger.warning(f"Ride {ride_id} not found")
            raise HTTPException(status_code=404, detail="Ride not found")
        
        logger.info(f"Booking ride {ride_id}: pickup='{ride.pickup}', dropoff='{ride.dropoff}', available_seats={ride.available_seats}")
        
        # Validate pickup location match
        if not is_route_match(booking_data.pickup, ride.pickup):
            logger.warning(
                f"Pickup mismatch: user '{booking_data.pickup}' vs ride '{ride.pickup}'"
            )
            raise HTTPException(
                status_code=400,
                detail=f"Pickup '{booking_data.pickup}' does not match ride pickup '{ride.pickup}'"
            )
        
        # Validate dropoff location match
        if not is_route_match(booking_data.dropoff, ride.dropoff):
            logger.warning(
                f"Dropoff mismatch: user '{booking_data.dropoff}' vs ride '{ride.dropoff}'"
            )
            raise HTTPException(
                status_code=400,
                detail=f"Dropoff '{booking_data.dropoff}' does not match ride dropoff '{ride.dropoff}'"
            )
        
        # Check seat availability
        if ride.available_seats <= 0:
            logger.warning(f"Ride {ride_id} fully booked")
            raise HTTPException(
                status_code=409,
                detail="No seats available. This ride is fully booked."
            )
        
        # Decrement available seats (atomically, within the lock)
        ride.available_seats -= 1
        
        # Create booking record
        booking = RideBooking(
            ride_id=ride_id,
            user_name=booking_data.user_name,
            pickup=booking_data.pickup,
            dropoff=booking_data.dropoff,
            booked_at=datetime.utcnow()
        )
        
        db.add(booking)
        db.commit()
        db.refresh(booking)
        
        # Store booking ID before any potential rollback
        booking_id = booking.id
        booking_user = booking.user_name
        
        # Create notification for the driver
        try:
            driver_notification = Notification(
                user_name=ride.driver_name,  # Driver's name
                message=f"{booking_data.user_name} booked {ride.total_seats - ride.available_seats} seat(s) on your {ride.pickup} → {ride.dropoff} ride",
                created_at=datetime.utcnow().isoformat()
            )
            db.add(driver_notification)
            db.commit()
            logger.info(f"Notification created for driver {ride.driver_name}: {driver_notification.message}")
        except Exception as notification_error:
            logger.warning(f"Failed to create notification for driver {ride.driver_name}: {notification_error}")
            # Don't fail the booking if notification creation fails
            db.rollback()  # Rollback the notification attempt
        
        logger.info(
            f"Booking created: ID={booking_id}, ride_id={ride_id}, "
            f"user={booking_user}, remaining_seats={ride.available_seats}"
        )
        return booking
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error in book_ride: {e}")
        print(f"DEBUG: Unexpected error in book_ride: {e}")
        import traceback
        traceback.print_exc()
        db.rollback()
        raise HTTPException(status_code=500, detail="Internal server error")


def cancel_booking(ride_id: int, booking_id: int, db: Session) -> dict:
    """
    Cancel a booking and restore the seat atomically.
    
    Args:
        ride_id: ID of the ride
        booking_id: ID of the booking to cancel
        db: Database session
    
    Returns:
        Dict with success message and booking_id
    
    Raises:
        HTTPException: If booking or ride not found
    """
    try:
        # Find the booking
        booking = db.query(RideBooking).filter(
            RideBooking.id == booking_id,
            RideBooking.ride_id == ride_id
        ).first()
        
        if not booking:
            logger.warning(f"Booking {booking_id} for ride {ride_id} not found")
            raise HTTPException(status_code=404, detail="Booking not found")
        
        # Lock and retrieve the ride
        ride = db.query(Ride).filter(Ride.id == ride_id).with_for_update().first()
        
        if not ride:
            logger.warning(f"Ride {ride_id} not found during cancellation")
            raise HTTPException(status_code=404, detail="Ride not found")
        
        # Restore the seat (atomic, within the lock)
        ride.available_seats += 1
        
        # Delete booking
        db.delete(booking)
        db.commit()
        
        logger.info(
            f"Booking cancelled: ID={booking_id}, ride_id={ride_id}, "
            f"restored_seats={ride.available_seats}"
        )
        
        return {
            "message": "Booking cancelled successfully",
            "booking_id": booking_id
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error in cancel_booking: {e}")
        db.rollback()
        raise HTTPException(status_code=500, detail="Internal server error")


def get_all_bookings(db: Session) -> list:
    """
    Retrieve all ride bookings from the database.
    
    Args:
        db: Database session
    
    Returns:
        List of RideBooking objects
    """
    try:
        bookings = db.query(RideBooking).all()
        logger.info(f"Retrieved {len(bookings)} bookings")
        return bookings
    except Exception as e:
        logger.error(f"Error retrieving bookings: {e}")
        return []
