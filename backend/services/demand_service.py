import logging
from datetime import datetime
from collections import defaultdict
from sqlalchemy.orm import Session
from sqlalchemy import func

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from models import Ride, RideBooking

logger = logging.getLogger(__name__)


def get_demand_by_hour(db: Session) -> list:
    """
    Get booking demand distribution by hour (0-23).
    
    Returns:
        List of 24 dicts: [{"hour": 0, "bookings": 2}, {"hour": 1, "bookings": 0}, ...]
    """
    try:
        bookings = db.query(RideBooking).all()
        
        # Initialize all 24 hours with 0 bookings
        hourly_demand = defaultdict(int)
        for hour in range(24):
            hourly_demand[hour] = 0
        
        # Count bookings per hour
        for booking in bookings:
            try:
                # Parse booked_at format: "YYYY-MM-DD HH:MM"
                booked_time = datetime.fromisoformat(booking.booked_at.replace(" ", "T"))
                hour = booked_time.hour
                hourly_demand[hour] += 1
            except Exception as e:
                logger.warning(f"Error parsing booking timestamp {booking.booked_at}: {e}")
                continue
        
        # Convert to list of dicts, sorted by hour
        result = [{"hour": hour, "bookings": hourly_demand[hour]} for hour in range(24)]
        logger.info(f"Computed demand by hour: {result}")
        return result
    except Exception as e:
        logger.error(f"Error in get_demand_by_hour: {e}")
        return [{"hour": h, "bookings": 0} for h in range(24)]


def get_analytics_summary(db: Session) -> dict:
    """
    Get comprehensive analytics summary of the ride-sharing system.
    
    Returns:
        Dict with keys:
        - total_rides: int
        - total_bookings: int
        - booking_success_rate: float (0-1, rounded to 2 decimals)
        - available_seats_remaining: int
        - top_pickup_cities: List[{"city": str, "count": int}]
        - top_dropoff_cities: List[{"city": str, "count": int}]
    """
    try:
        # Count total rides and bookings
        total_rides = db.query(func.count(Ride.id)).scalar() or 0
        total_bookings = db.query(func.count(RideBooking.id)).scalar() or 0
        
        # Calculate booking success rate
        booking_success_rate = round(total_bookings / total_rides, 2) if total_rides > 0 else 0.0
        
        # Sum available seats
        available_seats_remaining = db.query(func.sum(Ride.available_seats)).scalar() or 0
        
        # Top pickup cities
        top_pickups = db.query(
            Ride.pickup.label("city"),
            func.count(Ride.id).label("count")
        ).group_by(Ride.pickup).order_by(func.count(Ride.id).desc()).limit(5).all()
        
        top_pickup_cities = [{"city": city, "count": count} for city, count in top_pickups]
        
        # Top dropoff cities
        top_dropoffs = db.query(
            Ride.dropoff.label("city"),
            func.count(Ride.id).label("count")
        ).group_by(Ride.dropoff).order_by(func.count(Ride.id).desc()).limit(5).all()
        
        top_dropoff_cities = [{"city": city, "count": count} for city, count in top_dropoffs]
        
        summary = {
            "total_rides": total_rides,
            "total_bookings": total_bookings,
            "booking_success_rate": booking_success_rate,
            "available_seats_remaining": available_seats_remaining,
            "top_pickup_cities": top_pickup_cities,
            "top_dropoff_cities": top_dropoff_cities
        }
        
        logger.info(f"Generated analytics summary: {summary}")
        return summary
    except Exception as e:
        logger.error(f"Error in get_analytics_summary: {e}")
        return {
            "total_rides": 0,
            "total_bookings": 0,
            "booking_success_rate": 0.0,
            "available_seats_remaining": 0,
            "top_pickup_cities": [],
            "top_dropoff_cities": []
        }


def get_peak_hours(db: Session) -> list:
    """
    Get the top 3 peak booking hours with human-readable labels.
    
    Returns:
        List of top 3 hours sorted by booking count descending:
        [{"hour": 8, "bookings": 5, "label": "8 AM"}, ...]
    """
    try:
        demand = get_demand_by_hour(db)
        
        # Sort by bookings descending and take top 3
        sorted_demand = sorted(demand, key=lambda x: x["bookings"], reverse=True)[:3]
        
        # Add human-readable labels
        for item in sorted_demand:
            hour = item["hour"]
            if hour == 0:
                label = "12 AM"
            elif hour < 12:
                label = f"{hour} AM"
            elif hour == 12:
                label = "12 PM"
            else:
                label = f"{hour - 12} PM"
            
            item["label"] = label
        
        logger.info(f"Peak hours: {sorted_demand}")
        return sorted_demand
    except Exception as e:
        logger.error(f"Error in get_peak_hours: {e}")
        return []
