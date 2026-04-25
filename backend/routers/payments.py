from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from services.payment_service import (
    create_payment,
    confirm_payment,
    release_payment,
    refund_payment,
    get_driver_earnings,
    get_payment_status
)
from models import Payment, RideBooking, Ride
from pydantic import BaseModel
from typing import Optional
import logging

router = APIRouter(prefix="/payments", tags=["Payments"])
logger = logging.getLogger(__name__)


# Pydantic schemas
class PaymentCreate(BaseModel):
    booking_id: int
    passenger_name: str
    driver_name: str
    amount: float


class PaymentConfirm(BaseModel):
    booking_id: int


class PaymentRefund(BaseModel):
    booking_id: int


class EarningsSummary(BaseModel):
    driver_name: str
    total_earned: float
    pending_amount: float
    cancelled_amount: float
    total_rides: int


# Endpoints

@router.post("/create")
async def create_payment_endpoint(
    payment_data: PaymentCreate,
    db: Session = Depends(get_db)
):
    """
    Create a new payment record when passenger books a ride.
    Payment starts in 'pending' state.
    """
    try:
        payment = create_payment(
            booking_id=payment_data.booking_id,
            passenger_name=payment_data.passenger_name,
            driver_name=payment_data.driver_name,
            amount=payment_data.amount,
            db=db
        )
        return {
            "status": "success",
            "message": "Payment created",
            "payment_id": payment.id,
            "status": payment.status,
            "transaction_id": payment.transaction_id,
            "amount": payment.amount
        }
    except Exception as e:
        logger.error(f"Error creating payment: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.post("/confirm/{booking_id}")
async def confirm_payment_endpoint(
    booking_id: int,
    db: Session = Depends(get_db)
):
    """
    Confirm payment and move to 'held' (escrow) state.
    This happens when passenger confirms payment after booking.
    """
    try:
        result = confirm_payment(booking_id, db)
        return result
    except ValueError as e:
        logger.error(f"Validation error confirming payment: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"Error confirming payment: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error confirming payment"
        )


@router.post("/passenger/confirm/{booking_id}")
async def confirm_passenger_payment_endpoint(
    booking_id: int,
    db: Session = Depends(get_db)
):
    """
    Passenger confirms payment and moves to escrow.
    """
    try:
        result = confirm_payment(booking_id, db)
        return {
            "status": result.get("status"),
            "message": result.get("message"),
            "amount": result.get("amount"),
            "transaction_id": result.get("transaction_id")
        }
    except ValueError as e:
        logger.error(f"Validation error confirming payment: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"Error confirming payment: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error confirming payment"
        )


@router.post("/release/{booking_id}")
async def release_payment_endpoint(
    booking_id: int,
    db: Session = Depends(get_db)
):
    """
    Release payment from escrow to driver after ride completion.
    In production, this would require admin approval or automatic trigger.
    """
    try:
        result = release_payment(booking_id, db)
        return result
    except ValueError as e:
        logger.error(f"Validation error releasing payment: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"Error releasing payment: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error releasing payment"
        )


@router.post("/release/bulk")
async def release_bulk_payments_endpoint(db: Session = Depends(get_db)):
    """
    Release all held payments for completed rides.
    """
    try:
        rows = (
            db.query(Payment, RideBooking, Ride)
            .join(RideBooking, Payment.booking_id == RideBooking.id)
            .join(Ride, RideBooking.ride_id == Ride.id)
            .filter(Payment.status == "held", Ride.status == "completed")
            .all()
        )

        booking_ids = [payment.booking_id for payment, _, _ in rows]
        if not booking_ids:
            return {
                "message": "No held payments eligible for release",
                "released_count": 0,
                "failed_count": 0,
                "released_booking_ids": [],
                "failures": []
            }

        released = []
        failures = []
        for booking_id in booking_ids:
            try:
                release_payment(booking_id, db)
                released.append(booking_id)
            except Exception as e:
                failures.append({
                    "booking_id": booking_id,
                    "error": str(e)
                })

        return {
            "message": "Bulk release completed",
            "released_count": len(released),
            "failed_count": len(failures),
            "released_booking_ids": released,
            "failures": failures
        }
    except Exception as e:
        logger.error(f"Error in bulk release: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Bulk release failed"
        )


@router.post("/refund/{booking_id}")
async def refund_payment_endpoint(
    booking_id: int,
    db: Session = Depends(get_db)
):
    """
    Refund payment if booking is cancelled.
    """
    try:
        result = refund_payment(booking_id, db)
        return result
    except ValueError as e:
        logger.error(f"Validation error refunding payment: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"Error refunding payment: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error refunding payment"
        )


@router.get("/driver/{driver_name}/earnings")
async def get_driver_earnings_endpoint(
    driver_name: str,
    db: Session = Depends(get_db)
):
    """
    Get complete earnings summary for a driver.
    Includes total settled, pending amounts, and breakdown by status.
    """
    try:
        earnings = get_driver_earnings(driver_name, db)
        return earnings
    except Exception as e:
        logger.error(f"Error getting earnings for driver {driver_name}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error retrieving driver earnings"
        )


@router.get("/booking/{booking_id}")
async def get_payment_status_endpoint(
    booking_id: int,
    db: Session = Depends(get_db)
):
    """
    Get payment status and details for a specific booking.
    """
    try:
        payment_status = get_payment_status(booking_id, db)
        return payment_status
    except Exception as e:
        logger.error(f"Error getting payment status for booking {booking_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error retrieving payment status"
        )


@router.get("/stats")
async def get_payment_stats(db: Session = Depends(get_db)):
    """
    Get overall payment statistics for the platform.
    """
    try:
        from models import Payment, DriverEarning
        
        total_payments = db.query(Payment).count()
        held_amount = sum(p.amount for p in db.query(Payment).filter(Payment.status == "held").all() or [])
        released_amount = sum(p.amount for p in db.query(Payment).filter(Payment.status == "released").all() or [])
        refunded_amount = sum(p.amount for p in db.query(Payment).filter(Payment.status == "refunded").all() or [])
        
        total_driver_earnings = sum(e.amount for e in db.query(DriverEarning).filter(DriverEarning.status == "settled").all() or [])
        pending_payouts = sum(e.amount for e in db.query(DriverEarning).filter(DriverEarning.status == "pending").all() or [])
        
        return {
            "total_payments": total_payments,
            "payment_breakdown": {
                "held_in_escrow": round(held_amount, 2),
                "released_to_drivers": round(released_amount, 2),
                "refunded_to_passengers": round(refunded_amount, 2)
            },
            "driver_earnings": {
                "total_settled": round(total_driver_earnings, 2),
                "pending_payouts": round(pending_payouts, 2)
            }
        }
    except Exception as e:
        logger.error(f"Error getting payment stats: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Error retrieving payment statistics"
        )


@router.get("/all")
async def get_all_payments(db: Session = Depends(get_db)):
    """
    Get all payments with booking and ride details for admin views.
    """
    try:
        rows = (
            db.query(Payment, RideBooking, Ride)
            .join(RideBooking, Payment.booking_id == RideBooking.id)
            .join(Ride, RideBooking.ride_id == Ride.id)
            .all()
        )

        results = []
        for payment, booking, ride in rows:
            results.append({
                "id": payment.id,
                "booking_id": payment.booking_id,
                "ride_id": ride.id,
                "passenger_name": payment.passenger_name,
                "driver_name": payment.driver_name,
                "route": f"{ride.pickup}->{ride.dropoff}",
                "amount": payment.amount,
                "status": payment.status,
                "created_at": payment.created_at,
                "released_at": payment.released_at,
                "ride_status": ride.status
            })

        return results
    except Exception as e:
        logger.error(f"Error fetching all payments: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch payments"
        )
