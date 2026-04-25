from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import and_
from database import get_db
from models import Driver, User, Ride, RideBooking, Payment, Notification
from datetime import datetime, timedelta
from pydantic import BaseModel
from typing import Optional
import logging

router = APIRouter(prefix="/admin", tags=["Admin"])
logger = logging.getLogger(__name__)


class RejectDriverRequest(BaseModel):
    reason: Optional[str] = None


class CancelRideRequest(BaseModel):
    reason: Optional[str] = None


@router.get("/drivers/pending")
async def get_pending_drivers(db: Session = Depends(get_db)):
    """
    Get all drivers pending approval.
    
    Returns: List of drivers where is_approved=False
    """
    try:
        pending_drivers = db.query(Driver).filter(Driver.driver_verified == False).all()
        response = []
        for driver in pending_drivers:
            user = db.query(User).filter(User.id == driver.user_id).first() if driver.user_id else None
            response.append({
                "id": driver.id,
                "name": driver.name,
                "email": user.email if user else None,
                "phone": driver.phone if hasattr(driver, 'phone') else None,
                "vehicle_type": driver.vehicle_type,
                "vehicle_number": driver.vehicle_number,
                "created_at": (user.created_at if user else driver.created_at) or datetime.utcnow().isoformat(),
            })
        return response
    except Exception as e:
        logger.error(f"Error fetching pending drivers: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch pending drivers")


@router.post("/drivers/{driver_id}/approve")
async def approve_driver(driver_id: int, db: Session = Depends(get_db)):
    """
    Approve a driver account.
    
    Sets is_approved=True for the driver and corresponding user if exists.
    """
    try:
        driver = db.query(Driver).filter(Driver.id == driver_id).first()
        if not driver:
            raise HTTPException(status_code=404, detail="Driver not found")

        driver.is_approved = True
        driver.driver_verified = True

        user = None
        if driver.user_id is not None:
            user = db.query(User).filter(User.id == driver.user_id).first()
        else:
            user = db.query(User).filter(User.name == driver.name, User.role == "driver").first()

        if user:
            user.is_approved = True
            user.driver_verified = True
            user.verification_status = "verified"

        db.commit()

        logger.info(f"Driver {driver.name} (ID: {driver_id}) approved")

        return {
            "message": f"Driver {driver.name} approved. They can now login and offer rides.",
            "driver_id": driver_id,
        }
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error approving driver {driver_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to approve driver")


@router.post("/drivers/{driver_id}/reject")
async def reject_driver(driver_id: int, payload: Optional[RejectDriverRequest] = None, db: Session = Depends(get_db)):
    """
    Reject a driver account.
    
    Sets is_active=False for the driver (soft delete).
    """
    try:
        driver = db.query(Driver).filter(Driver.id == driver_id).first()
        if not driver:
            raise HTTPException(status_code=404, detail="Driver not found")

        driver_name = driver.name

        driver.is_approved = False
        driver.driver_verified = False

        # Also deactivate corresponding user if exists
        user = db.query(User).filter(User.name == driver_name, User.role == "driver").first()
        if user:
            user.is_approved = False
            user.driver_verified = False
            user.verification_status = "rejected"

        db.commit()

        logger.info(f"Driver {driver_name} (ID: {driver_id}) rejected")

        reason = payload.reason if payload else None
        return {
            "status": "success",
            "message": f"Driver {driver_name} rejected",
            "driver_id": driver_id,
            "reason": reason
        }
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error rejecting driver {driver_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to reject driver")


@router.get("/stats")
async def get_admin_stats(db: Session = Depends(get_db)):
    """
    Get comprehensive platform statistics.
    
    Returns: Summary stats for admin dashboard
    """
    try:
        total_drivers = db.query(Driver).count()
        approved_drivers = db.query(Driver).filter(Driver.driver_verified == True).count()
        pending_drivers = db.query(Driver).filter(Driver.driver_verified == False).count()

        total_rides = db.query(Ride).count()
        active_rides = db.query(Ride).filter(Ride.status == "active").count()

        total_bookings = db.query(RideBooking).count()

        rides = db.query(Ride).all()
        bookings = db.query(RideBooking).all()
        bookings_by_ride = {}
        for booking in bookings:
            bookings_by_ride[booking.ride_id] = bookings_by_ride.get(booking.ride_id, 0) + 1

        total_revenue = 0.0
        for ride in rides:
            booked_seats = bookings_by_ride.get(ride.id, 0)
            total_revenue += (ride.fare_estimate or 0) * booked_seats

        held_payments = sum(p.amount for p in db.query(Payment).filter(Payment.status == "held").all())
        settled_payments = sum(p.amount for p in db.query(Payment).filter(Payment.status == "released").all())

        return {
            "total_drivers": total_drivers,
            "approved_drivers": approved_drivers,
            "pending_drivers": pending_drivers,
            "total_rides": total_rides,
            "active_rides": active_rides,
            "total_bookings": total_bookings,
            "total_revenue": round(total_revenue, 2),
            "held_payments": round(held_payments, 2),
            "settled_payments": round(settled_payments, 2)
        }
    except Exception as e:
        logger.error(f"Error fetching admin stats: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch statistics")


@router.get("/fraud-alerts")
async def get_fraud_alerts(db: Session = Depends(get_db)):
    """
    Detect potential fraud by finding users who booked multiple rides in a short timeframe.
    
    Returns: List of flagged users with booking frequency > 5 in last hour
    """
    try:
        one_hour_ago = datetime.utcnow() - timedelta(hours=1)

        # Group bookings by user and count those with > 5 bookings in last hour
        bookings = (
            db.query(RideBooking)
            .filter(RideBooking.booked_at >= one_hour_ago.isoformat())
            .all()
        )

        user_booking_count = {}
        for booking in bookings:
            user_name = booking.user_name
            user_booking_count[user_name] = user_booking_count.get(user_name, 0) + 1

        # Find suspicious users (> 5 bookings)
        flagged_users = {
            user_name: count
            for user_name, count in user_booking_count.items()
            if count > 5
        }

        return {
            "flagged_users": flagged_users,
            "total_flagged": len(flagged_users),
            "message": "Users with more than 5 bookings in the last hour",
        }
    except Exception as e:
        logger.error(f"Error fetching fraud alerts: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch fraud alerts")


@router.post("/rides/{ride_id}/cancel")
@router.patch("/rides/{ride_id}/cancel")
async def admin_cancel_ride(ride_id: int, payload: Optional[CancelRideRequest] = None, db: Session = Depends(get_db)):
    """
    Admin can cancel any ride.
    
    Cancels the ride and initiates refunds for all bookings on that ride.
    """
    try:
        ride = db.query(Ride).filter(Ride.id == ride_id).first()
        if not ride:
            raise HTTPException(status_code=404, detail="Ride not found")

        if ride.status in {"completed", "cancelled"}:
            raise HTTPException(status_code=400, detail="Ride cannot be cancelled")

        bookings = db.query(RideBooking).filter(RideBooking.ride_id == ride_id).all()

        # Cancel ride
        ride.status = "cancelled"

        # Refund all payments and mark bookings cancelled
        for booking in bookings:
            payment = db.query(Payment).filter(Payment.booking_id == booking.id).first()
            if payment and payment.status != "refunded":
                payment.status = "refunded"
            booking.ride_status = "cancelled"
            booking.payment_status = "refunded"

        reason = payload.reason if payload else None
        message = f"Your ride #{ride_id} was cancelled by admin."
        if reason:
            message = f"{message} Reason: {reason}"
        db.add(Notification(user_name=ride.driver_name, message=message))

        db.commit()

        logger.info(f"Admin cancelled ride {ride_id} with {len(bookings)} bookings")

        return {
            "status": "success",
            "message": f"Ride cancelled. {len(bookings)} booking(s) refunded.",
            "ride_id": ride_id,
            "bookings_refunded": len(bookings),
        }
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error cancelling ride {ride_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to cancel ride")


@router.post("/payments/{payment_id}/release")
async def admin_release_payment(payment_id: int, db: Session = Depends(get_db)):
    """
    Admin can manually release a held payment to the driver.
    """
    try:
        payment = db.query(Payment).filter(Payment.id == payment_id).first()
        if not payment:
            raise HTTPException(status_code=404, detail="Payment not found")

        if payment.status != "held":
            raise HTTPException(status_code=400, detail=f"Payment status is '{payment.status}', not 'held'")

        payment.status = "released"
        payment.released_at = datetime.utcnow().isoformat()
        db.commit()

        logger.info(f"Admin released payment {payment_id} for booking {payment.booking_id}")

        return {
            "status": "success",
            "message": f"Payment released to {payment.driver_name}",
            "payment_id": payment_id,
            "amount": payment.amount
        }
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error releasing payment {payment_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to release payment")


@router.post("/payments/{payment_id}/refund")
async def admin_refund_payment(payment_id: int, db: Session = Depends(get_db)):
    """
    Admin can manually refund a payment to the passenger.
    """
    try:
        payment = db.query(Payment).filter(Payment.id == payment_id).first()
        if not payment:
            raise HTTPException(status_code=404, detail="Payment not found")

        if payment.status not in ["pending", "held"]:
            raise HTTPException(status_code=400, detail=f"Payment status is '{payment.status}', cannot refund")

        # Use the existing refund_payment function with booking_id
        from services.payment_service import refund_payment
        result = refund_payment(payment.booking_id, db)

        logger.info(f"Admin refunded payment {payment_id} for booking {payment.booking_id}")

        return {
            "status": "success",
            "message": f"Payment refunded to {payment.passenger_name}",
            "payment_id": payment_id,
            "amount": payment.amount
        }
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error refunding payment {payment_id}: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to refund payment")
        return [
            {
                "id": p.id,
                "booking_id": p.booking_id,
                "passenger_name": p.passenger_name,
                "driver_name": p.driver_name,
                "amount": p.amount,
                "status": p.status,
                "transaction_id": p.transaction_id,
                "created_at": p.created_at,
                "released_at": p.released_at,
            }
            for p in payments
        ]


@router.get("/analytics")
async def get_admin_analytics(db: Session = Depends(get_db)):
    """
    Get comprehensive analytics data for admin dashboard.
    
    Returns: Analytics data including bookings by day, revenue by day, 
    rides by status, top routes, and driver activity.
    """
    try:
        # Get date range for last 14 days
        end_date = datetime.utcnow()
        start_date = end_date - timedelta(days=14)
        
        # Bookings by day (last 14 days)
        bookings = db.query(RideBooking).filter(
            RideBooking.booked_at >= start_date.isoformat()
        ).all()
        
        bookings_by_day = {}
        for i in range(14):
            date = (start_date + timedelta(days=i)).strftime("%Y-%m-%d")
            bookings_by_day[date] = 0
        
        for booking in bookings:
            date = booking.booked_at[:10]  # Extract YYYY-MM-DD
            if date in bookings_by_day:
                bookings_by_day[date] += 1
        
        bookings_by_day_list = [
            {"date": date, "count": count} 
            for date, count in bookings_by_day.items()
        ]
        
        # Revenue by day (last 14 days) - sorted by date
        revenue_by_day = {}
        # Initialize all 14 days with 0
        for i in range(14):
            date = (start_date + timedelta(days=i)).strftime("%Y-%m-%d")
            revenue_by_day[date] = 0
        
        # Calculate revenue from completed rides with payments
        payments = db.query(Payment).filter(
            Payment.created_at >= start_date.isoformat(),
            Payment.status.in_(["released", "held"])
        ).all()
        
        for payment in payments:
            date = payment.created_at[:10]
            if date in revenue_by_day:
                revenue_by_day[date] += payment.amount
        
        # Create sorted list by date (ascending)
        revenue_by_day_list = [
            {"date": date, "amount": amount} 
            for date, amount in sorted(revenue_by_day.items())
        ]
        
        # Rides by status
        rides = db.query(Ride).all()
        rides_by_status = {
            "scheduled": 0,
            "active": 0,
            "completed": 0,
            "cancelled": 0
        }
        
        for ride in rides:
            status = ride.status
            if status in rides_by_status:
                rides_by_status[status] += 1
        
        # Top routes (top 5)
        route_counts = {}
        for booking in bookings:
            route = f"{booking.pickup}→{booking.dropoff}"
            route_counts[route] = route_counts.get(route, 0) + 1
        
        top_routes = sorted(route_counts.items(), key=lambda x: x[1], reverse=True)[:5]
        top_routes_list = [
            {"route": route, "count": count} 
            for route, count in top_routes
        ]
        
        # Driver activity (top drivers by rides and earnings)
        driver_activity = {}
        for payment in payments:
            driver_name = payment.driver_name
            if driver_name not in driver_activity:
                driver_activity[driver_name] = {"rides": 0, "earnings": 0}
            driver_activity[driver_name]["rides"] += 1
            driver_activity[driver_name]["earnings"] += payment.amount
        
        driver_activity_list = [
            {"name": name, "rides": data["rides"], "earnings": data["earnings"]}
            for name, data in sorted(driver_activity.items(), key=lambda x: x[1]["earnings"], reverse=True)[:10]
        ]
        
        return {
            "bookingsByDay": bookings_by_day_list,
            "revenueByDay": revenue_by_day_list,
            "ridesByStatus": rides_by_status,
            "topRoutes": top_routes_list,
            "driverActivity": driver_activity_list
        }
        
    except Exception as e:
        logger.error(f"Error fetching analytics: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch analytics data")
    except Exception as e:
        logger.error(f"Error fetching all payments: {str(e)}")
        raise HTTPException(status_code=500, detail="Failed to fetch payments")


@router.get("/analytics/revenue-daily")
async def revenue_daily(db: Session = Depends(get_db)):
    """
    Get daily revenue for the last 14 days from ride bookings.
    Returns list of {date, revenue, bookings} for each day.
    """
    try:
        from sqlalchemy import text
        result = db.execute(text("""
            SELECT 
                substr(rb.booked_at, 1, 10) as day,
                COALESCE(SUM(r.fare_estimate), 0) as revenue,
                COUNT(rb.id) as bookings
            FROM ride_bookings rb
            JOIN rides r ON rb.ride_id = r.id
            WHERE rb.booked_at IS NOT NULL
            GROUP BY substr(rb.booked_at, 1, 10)
            ORDER BY day ASC
            LIMIT 14
        """)).fetchall()
        
        return [
            {"date": row[0], "revenue": float(row[1]), "bookings": int(row[2])} 
            for row in result
        ]
    except Exception as e:
        logger.error(f"Error fetching revenue daily: {str(e)}")
        return []


@router.get("/analytics/ride-status")
async def ride_status_breakdown(db: Session = Depends(get_db)):
    """
    Get ride status breakdown.
    Returns list of {status, count} for each status type.
    """
    try:
        from sqlalchemy import text
        result = db.execute(text("""
            SELECT status, COUNT(*) as count
            FROM rides
            GROUP BY status
        """)).fetchall()
        
        return [
            {"status": row[0] or "active", "count": int(row[1])} 
            for row in result
        ]
    except Exception as e:
        logger.error(f"Error fetching ride status: {str(e)}")
        return []
