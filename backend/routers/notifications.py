from datetime import datetime, timedelta
from typing import Optional
import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import Driver, Ride, RideBooking, Payment
from routers.auth import get_current_user

router = APIRouter(prefix="/notifications", tags=["Notifications"])
logger = logging.getLogger(__name__)


@router.get("/driver/{driver_name}")
async def get_driver_notifications(driver_name: str, db: Session = Depends(get_db)):
    """
    Get notifications for a driver by name.
    """
    try:
        rides = db.query(Ride).filter(Ride.driver_name == driver_name).all()
        if not rides:
            return []

        ride_by_id = {ride.id: ride for ride in rides}
        ride_ids = list(ride_by_id.keys())

        bookings = db.query(RideBooking).filter(RideBooking.ride_id.in_(ride_ids)).all()
        if not bookings:
            return []

        booking_ids = [booking.id for booking in bookings]
        payments = db.query(Payment).filter(Payment.booking_id.in_(booking_ids)).all()

        payments_by_booking = {}
        for payment in payments:
            existing = payments_by_booking.get(payment.booking_id)
            if not existing:
                payments_by_booking[payment.booking_id] = payment
                continue
            existing_time = existing.released_at or existing.created_at
            payment_time = payment.released_at or payment.created_at
            if payment_time and existing_time and payment_time > existing_time:
                payments_by_booking[payment.booking_id] = payment

        def parse_datetime(value: Optional[str]) -> Optional[datetime]:
            if not value:
                return None
            try:
                return datetime.fromisoformat(value)
            except ValueError:
                try:
                    return datetime.fromisoformat(value.replace(" ", "T"))
                except ValueError:
                    return None

        now = datetime.utcnow()
        notification_items = []

        for booking in bookings:
            ride = ride_by_id.get(booking.ride_id)
            payment = payments_by_booking.get(booking.id)
            departure_time = parse_datetime(ride.departure_time if ride else None)

            notification_type = "new_booking"
            created_at = booking.booked_at
            message = f"{booking.user_name} booked your {ride.pickup}->{ride.dropoff} ride" if ride else "New booking received"

            if payment and payment.status == "released":
                notification_type = "payment_received"
                amount = payment.amount or 0
                message = f"₹{amount} payment confirmed for your ride"
                created_at = payment.released_at or payment.created_at or created_at
            elif payment and payment.status == "refunded":
                notification_type = "booking_cancelled"
                message = f"{booking.user_name} cancelled their booking"
            elif booking.ride_status == "cancelled":
                notification_type = "booking_cancelled"
                message = f"{booking.user_name} cancelled their booking"
            elif departure_time and ride and ride.status in {"scheduled", "active"}:
                if now <= departure_time <= now + timedelta(hours=2):
                    notification_type = "ride_reminder"
                    message = f"Your {ride.pickup}->{ride.dropoff} ride departs in 2 hours"
                    created_at = ride.departure_time

            notification_items.append({
                "id": f"{booking.id}-{notification_type}",
                "type": notification_type,
                "message": message,
                "created_at": created_at,
                "read": False
            })

        notification_items.sort(
            key=lambda item: parse_datetime(item.get("created_at")) or datetime.min,
            reverse=True
        )

        return notification_items
    except Exception as e:
        logger.error(f"Error fetching notifications for {driver_name}: {str(e)}")
        return []


@router.get("/driver/me")
async def get_driver_notifications_me(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    if current_user.role != "driver":
        raise HTTPException(status_code=403, detail="Driver access required")

    driver = db.query(Driver).filter(Driver.user_id == current_user.id).first()
    if not driver:
        driver = db.query(Driver).filter(Driver.name == current_user.name).first()

    if not driver:
        raise HTTPException(status_code=404, detail="Driver record not found")

    return await get_driver_notifications(driver.name, db)
