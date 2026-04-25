"""
Payment Service for RideWay AI
Handles payment escrow flow: pending → held (escrow) → released/refunded
Mirrors real-world payment apps like BlaBlaCar, Ola where drivers don't get money instantly.
"""

from sqlalchemy.orm import Session
from models import Payment, DriverEarning, RideBooking, Ride
from datetime import datetime
import uuid
import logging

logger = logging.getLogger(__name__)


def create_payment(
    booking_id: int,
    passenger_name: str,
    driver_name: str,
    amount: float,
    db: Session
) -> Payment:
    """
    Create a payment record when passenger books a ride.
    Payment starts in 'pending' state (promised but not charged).
    Also creates a corresponding driver earning record.
    
    Args:
        booking_id: Booking ID
        passenger_name: Passenger name
        driver_name: Driver name
        amount: Payment amount in rupees
        db: Database session
    
    Returns:
        Payment record created
    """
    try:
        transaction_id = str(uuid.uuid4())
        
        # Create payment record
        payment = Payment(
            booking_id=booking_id,
            passenger_name=passenger_name,
            driver_name=driver_name,
            amount=amount,
            status="pending",
            transaction_id=transaction_id
        )
        db.add(payment)
        
        # Get booking to find ride_id
        booking = db.query(RideBooking).filter(RideBooking.id == booking_id).first()
        if not booking:
            raise ValueError(f"Booking {booking_id} not found")
        
        # Create driver earning record
        earning = DriverEarning(
            driver_name=driver_name,
            ride_id=booking.ride_id,
            amount=amount,
            status="pending"
        )
        db.add(earning)
        db.commit()
        
        logger.info(f"Payment created: booking_id={booking_id}, amount={amount}, txn_id={transaction_id}")
        return payment
    
    except Exception as e:
        db.rollback()
        logger.error(f"Error creating payment for booking {booking_id}: {str(e)}")
        raise


def confirm_payment(booking_id: int, db: Session) -> dict:
    """
    Move payment from 'pending' to 'held' (escrow state).
    This happens when passenger confirms payment after booking.
    Money is now held securely but not transferred to driver yet.
    
    Args:
        booking_id: Booking ID
        db: Database session
    
    Returns:
        dict with status and message
    
    Raises:
        ValueError if payment already processed
    """
    try:
        logger.info(f"Confirm payment lookup for booking_id={booking_id}")
        payment = db.query(Payment).filter(Payment.booking_id == booking_id).first()
        if not payment:
            logger.warning(f"Payment not found for booking_id={booking_id}")
            raise ValueError(f"Payment not found for booking {booking_id}")
        
        if payment.status != "pending":
            raise ValueError(f"Payment already processed. Current status: {payment.status}")
        
        # Update payment status to held (escrow)
        payment.status = "held"
        
        # Update booking payment status
        booking = db.query(RideBooking).filter(RideBooking.id == booking_id).first()
        if booking:
            booking.payment_status = "paid"
        
        db.commit()
        
        logger.info(f"Payment held in escrow for booking {booking_id}. Amount: {payment.amount}")
        
        return {
            "status": "held",
            "message": "Payment held securely. Will be released to driver after ride completion.",
            "amount": payment.amount,
            "transaction_id": payment.transaction_id
        }
    
    except Exception as e:
        db.rollback()
        logger.error(f"Error confirming payment for booking {booking_id}: {str(e)}")
        raise


def release_payment(booking_id: int, db: Session) -> dict:
    """
    Release payment from escrow to driver after ride completion.
    This is typically done by admin or automatic after ride is completed.
    
    Args:
        booking_id: Booking ID
        db: Database session
    
    Returns:
        dict with status and message
    
    Raises:
        ValueError if payment not in held state
    """
    try:
        payment = db.query(Payment).filter(Payment.booking_id == booking_id).first()
        if not payment:
            raise ValueError(f"Payment not found for booking {booking_id}")
        
        if payment.status != "held":
            raise ValueError(f"Payment not in held state. Current status: {payment.status}")
        
        # Release payment
        payment.status = "released"
        payment.released_at = datetime.utcnow().isoformat()
        
        # Update booking
        booking = db.query(RideBooking).filter(RideBooking.id == booking_id).first()
        if booking:
            booking.payment_status = "completed"
        
        # Settle driver earning
        earning = db.query(DriverEarning).filter(
            DriverEarning.driver_name == payment.driver_name,
            DriverEarning.amount == payment.amount
        ).filter(DriverEarning.status == "pending").first()
        
        if earning:
            earning.status = "settled"
            earning.settled_at = datetime.utcnow().isoformat()
        
        db.commit()
        
        logger.info(f"Payment released to driver {payment.driver_name} for booking {booking_id}. Amount: {payment.amount}")
        
        return {
            "status": "released",
            "message": "Payment released to driver",
            "amount": payment.amount,
            "driver_name": payment.driver_name
        }
    
    except Exception as e:
        db.rollback()
        logger.error(f"Error releasing payment for booking {booking_id}: {str(e)}")
        raise


def refund_payment(booking_id: int, db: Session) -> dict:
    """
    Refund payment if booking is cancelled.
    Updates payment and earning records to refunded/cancelled state.
    
    Args:
        booking_id: Booking ID
        db: Database session
    
    Returns:
        dict with refund status and message
    """
    try:
        payment = db.query(Payment).filter(Payment.booking_id == booking_id).first()
        if not payment:
            raise ValueError(f"Payment not found for booking {booking_id}")
        
        # Refund payment
        payment.status = "refunded"
        
        # Update booking
        booking = db.query(RideBooking).filter(RideBooking.id == booking_id).first()
        if booking:
            booking.payment_status = "refunded"
        
        # Cancel driver earning
        earnings = db.query(DriverEarning).filter(
            DriverEarning.driver_name == payment.driver_name
        ).filter(DriverEarning.status.in_(["pending", "held"])).all()
        
        for earning in earnings:
            earning.status = "cancelled"
        
        db.commit()
        
        logger.info(f"Payment refunded for booking {booking_id}. Amount: {payment.amount}")
        
        return {
            "status": "refunded",
            "message": "Refund initiated. Amount will return in 3-5 business days.",
            "amount": payment.amount,
            "transaction_id": payment.transaction_id
        }
    
    except Exception as e:
        db.rollback()
        logger.error(f"Error refunding payment for booking {booking_id}: {str(e)}")
        raise


def get_driver_earnings(driver_name: str, db: Session) -> dict:
    """
    Get complete earnings summary for a driver.
    Includes total settled, pending amounts, and breakdown by status.
    
    Args:
        driver_name: Driver name
        db: Database session
    
    Returns:
        dict with earnings summary
    """
    try:
        earnings = db.query(DriverEarning).filter(
            DriverEarning.driver_name == driver_name
        ).all()
        
        if not earnings:
            return {
                "driver_name": driver_name,
                "total_earned": 0.0,
                "pending_amount": 0.0,
                "cancelled_amount": 0.0,
                "total_rides": 0,
                "breakdown": {
                    "settled": [],
                    "pending": [],
                    "cancelled": []
                }
            }
        
        # Calculate totals
        total_earned = sum(e.amount for e in earnings if e.status == "settled")
        pending_amount = sum(e.amount for e in earnings if e.status == "pending")
        cancelled_amount = sum(e.amount for e in earnings if e.status == "cancelled")
        
        # Breakdown by status
        settled = [
            {
                "ride_id": e.ride_id,
                "amount": e.amount,
                "settled_at": e.settled_at,
                "created_at": e.created_at
            }
            for e in earnings if e.status == "settled"
        ]
        
        pending = [
            {
                "ride_id": e.ride_id,
                "amount": e.amount,
                "created_at": e.created_at
            }
            for e in earnings if e.status == "pending"
        ]
        
        cancelled = [
            {
                "ride_id": e.ride_id,
                "amount": e.amount,
                "created_at": e.created_at
            }
            for e in earnings if e.status == "cancelled"
        ]
        
        return {
            "driver_name": driver_name,
            "total_earned": round(total_earned, 2),
            "pending_amount": round(pending_amount, 2),
            "cancelled_amount": round(cancelled_amount, 2),
            "total_rides": len(earnings),
            "breakdown": {
                "settled": settled,
                "pending": pending,
                "cancelled": cancelled
            }
        }
    
    except Exception as e:
        logger.error(f"Error getting earnings for driver {driver_name}: {str(e)}")
        raise


def get_payment_status(booking_id: int, db: Session) -> dict:
    """
    Get payment status for a specific booking.
    
    Args:
        booking_id: Booking ID
        db: Database session
    
    Returns:
        dict with payment details
    """
    try:
        logger.info(f"Get payment status for booking_id={booking_id}")
        payment = db.query(Payment).filter(Payment.booking_id == booking_id).first()
        if not payment:
            logger.warning(f"No payment record found for booking_id={booking_id}")
            return {"status": "not_found", "message": f"No payment found for booking {booking_id}"}
        
        return {
            "booking_id": payment.booking_id,
            "passenger_name": payment.passenger_name,
            "driver_name": payment.driver_name,
            "amount": payment.amount,
            "status": payment.status,
            "transaction_id": payment.transaction_id,
            "created_at": payment.created_at,
            "released_at": payment.released_at
        }
    
    except Exception as e:
        logger.error(f"Error getting payment status for booking {booking_id}: {str(e)}")
        raise
