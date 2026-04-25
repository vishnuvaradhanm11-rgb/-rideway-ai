from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from models import Driver, Ride, RideBooking, Payment, Review
from datetime import datetime, timedelta
import logging

router = APIRouter(prefix="/public", tags=["Public"])
logger = logging.getLogger(__name__)


@router.get("/stats/platform")
async def get_public_platform_stats(db: Session = Depends(get_db)):
    """
    Get public platform statistics for the admin landing page.
    No authentication required.
    
    Returns:
    - total_drivers_approved: Count of verified drivers
    - total_active_rides: Count of rides with status='active'
    - total_rides_completed: Count of rides with status='completed'
    - total_platform_revenue: Sum of (fare_estimate * booked_seats) for all completed rides
    """
    try:
        # Total approved drivers
        total_drivers_approved = db.query(Driver).filter(Driver.driver_verified == True).count()
        
        # Total active rides
        total_active_rides = db.query(Ride).filter(Ride.status == "active").count()
        
        # Total completed rides
        total_rides_completed = db.query(Ride).filter(Ride.status == "completed").count()
        
        # Calculate total platform revenue from completed rides
        completed_rides = db.query(Ride).filter(Ride.status == "completed").all()
        bookings = db.query(RideBooking).all()
        bookings_by_ride = {}
        for booking in bookings:
            bookings_by_ride[booking.ride_id] = bookings_by_ride.get(booking.ride_id, 0) + 1
        
        total_platform_revenue = 0.0
        for ride in completed_rides:
            booked_seats = bookings_by_ride.get(ride.id, 0)
            total_platform_revenue += (ride.fare_estimate or 0) * booked_seats
        
        return {
            "total_drivers_approved": total_drivers_approved,
            "total_active_rides": total_active_rides,
            "total_rides_completed": total_rides_completed,
            "total_platform_revenue": round(total_platform_revenue, 2)
        }
    except Exception as e:
        logger.error(f"Error fetching public platform stats: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch platform statistics")


@router.get("/stats/driver-landing")
async def get_public_driver_landing_stats(db: Session = Depends(get_db)):
    """
    Get public aggregated statistics for the driver landing page.
    No authentication required. Shows prospective drivers realistic earning potential.
    
    Returns:
    - total_rides_completed_today: Count of completed rides today
    - avg_earnings_per_ride: Average fare_estimate across all rides
    - total_passengers_this_week: Count of unique passengers in rides from last 7 days
    """
    try:
        # Today's date range
        today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
        today_end = datetime.utcnow().isoformat()
        
        # Total rides completed today
        today_rides = db.query(Ride).filter(
            Ride.status == "completed",
            Ride.actual_end_time >= today_start,
            Ride.actual_end_time <= today_end
        ).all()
        total_rides_completed_today = len(today_rides)
        
        # Average earnings per ride (based on fare_estimate)
        all_rides = db.query(Ride).filter(Ride.fare_estimate.isnot(None)).all()
        if all_rides:
            avg_earnings_per_ride = round(sum(r.fare_estimate for r in all_rides) / len(all_rides), 2)
        else:
            avg_earnings_per_ride = 0.0
        
        # Total passengers this week
        week_ago = (datetime.utcnow() - timedelta(days=7)).isoformat()
        week_rides = db.query(Ride).filter(
            Ride.created_at >= week_ago
        ).all()
        week_ride_ids = [r.id for r in week_rides]
        
        if week_ride_ids:
            unique_passengers = db.query(RideBooking.user_name).filter(
                RideBooking.ride_id.in_(week_ride_ids)
            ).distinct().count()
        else:
            unique_passengers = 0
        
        return {
            "total_rides_completed_today": total_rides_completed_today,
            "avg_earnings_per_ride": avg_earnings_per_ride,
            "total_passengers_this_week": unique_passengers
        }
    except Exception as e:
        logger.error(f"Error fetching public driver landing stats: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch driver statistics")
