from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from models import Ride, RideBooking, Payment

router = APIRouter(prefix="/api/rides", tags=["Rides"])


class RideStatusRequest(BaseModel):
    status: str


@router.patch("/{ride_id}/status")
def update_ride_status(
    ride_id: int,
    payload: RideStatusRequest,
    db: Session = Depends(get_db)
):
    ride = db.query(Ride).filter(Ride.id == ride_id).first()
    if not ride:
        raise HTTPException(status_code=404, detail="Ride not found")

    new_status = payload.status
    if new_status not in {"scheduled", "active", "completed", "cancelled"}:
        raise HTTPException(status_code=400, detail="Invalid ride status")

    if ride.status in {"completed", "cancelled"}:
        raise HTTPException(status_code=400, detail="Ride already finished")

    ride.status = new_status
    if new_status == "active":
        ride.actual_start_time = ride.actual_start_time or datetime.utcnow().isoformat()
    if new_status == "completed":
        ride.actual_end_time = datetime.utcnow().isoformat()
    if new_status == "cancelled":
        ride.actual_end_time = ride.actual_end_time or datetime.utcnow().isoformat()

    bookings = db.query(RideBooking).filter(RideBooking.ride_id == ride_id).all()

    if new_status == "completed":
        for booking in bookings:
            booking.ride_status = "completed"
            booking.payment_status = "released"
            payment = db.query(Payment).filter(Payment.booking_id == booking.id).first()
            if payment and payment.status != "released":
                payment.status = "released"
                payment.released_at = datetime.utcnow().isoformat()

    if new_status == "cancelled":
        for booking in bookings:
            booking.ride_status = "cancelled"
            booking.payment_status = "refunded"
            payment = db.query(Payment).filter(Payment.booking_id == booking.id).first()
            if payment and payment.status != "refunded":
                payment.status = "refunded"

    db.commit()
    db.refresh(ride)

    return {
        "ride_id": ride.id,
        "status": ride.status,
        "updated_at": datetime.utcnow().isoformat()
    }
