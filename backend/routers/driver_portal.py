from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
import logging
from datetime import datetime, timedelta

from database import get_db
from models import Driver, Ride, RideBooking, Payment, Review
from routers.auth import get_current_user

router = APIRouter(prefix="/api/driver", tags=["Driver Portal"])
logger = logging.getLogger(__name__)


def _resolve_driver(db: Session, current_user):
    if current_user.role != "driver":
        raise HTTPException(status_code=403, detail="Driver access required")

    driver = db.query(Driver).filter(Driver.user_id == current_user.id).first()
    if not driver:
        driver = db.query(Driver).filter(Driver.name == current_user.name).first()

    if not driver:
        raise HTTPException(status_code=404, detail="Driver record not found")

    return driver


def _rides_query_for_driver(db: Session, driver: Driver):
    if hasattr(Ride, "driver_id"):
        return db.query(Ride).filter(Ride.driver_id == driver.id)

    return db.query(Ride).filter(Ride.driver_name == driver.name)


@router.get("/rides")
def get_driver_rides(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    driver = _resolve_driver(db, current_user)
    query = _rides_query_for_driver(db, driver)
    rides = query.order_by(Ride.departure_time.desc()).all()
    filter_column = "driver_id" if hasattr(Ride, "driver_id") else "driver_name"

    logger.info(
        "Driver rides query: filter=%s driver_id=%s user_id=%s driver_name=%s rows=%s",
        filter_column,
        driver.id,
        driver.user_id,
        driver.name,
        len(rides)
    )

    return rides


@router.get("/bookings")
def get_driver_bookings(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    driver = _resolve_driver(db, current_user)

    ride_query = _rides_query_for_driver(db, driver)
    ride_ids = [r.id for r in ride_query.all()]
    filter_column = "driver_id" if hasattr(Ride, "driver_id") else "driver_name"

    if not ride_ids:
        logger.info(
            "Driver bookings query: filter=%s driver_id=%s user_id=%s driver_name=%s rows=0",
            filter_column,
            driver.id,
            driver.user_id,
            driver.name
        )
        return []

    bookings = (
        db.query(RideBooking)
        .filter(RideBooking.ride_id.in_(ride_ids))
        .order_by(RideBooking.booked_at.desc())
        .all()
    )

    booking_ids = [b.id for b in bookings]
    payments = (
        db.query(Payment)
        .filter(Payment.booking_id.in_(booking_ids))
        .all()
    )
    payments_by_booking = {p.booking_id: p for p in payments}

    logger.info(
        "Driver bookings query: filter=%s driver_id=%s user_id=%s driver_name=%s rows=%s",
        filter_column,
        driver.id,
        driver.user_id,
        driver.name,
        len(bookings)
    )

    response = []
    for booking in bookings:
        payment = payments_by_booking.get(booking.id)
        response.append({
            "id": booking.id,
            "ride_id": booking.ride_id,
            "user_name": booking.user_name,
            "pickup": booking.pickup,
            "dropoff": booking.dropoff,
            "booked_at": booking.booked_at,
            "payment_status": booking.payment_status,
            "payment_amount": booking.payment_amount,
            "ride_status": booking.ride_status,
            "paymentStatus": payment.status if payment else "Not Paid",
        })

    return response


@router.get("/earnings")
def get_driver_earnings(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    driver = _resolve_driver(db, current_user)

    ride_query = _rides_query_for_driver(db, driver)
    ride_ids = [r.id for r in ride_query.all()]
    filter_column = "driver_id" if hasattr(Ride, "driver_id") else "driver_name"

    if not ride_ids:
        logger.info(
            "Driver earnings query: filter=%s driver_id=%s user_id=%s driver_name=%s rows=0",
            filter_column,
            driver.id,
            driver.user_id,
            driver.name
        )
        return {
            "payments": [],
            "total_earned": 0,
            "pending_amount": 0,
            "cancelled_amount": 0
        }

    payments = (
        db.query(Payment, RideBooking, Ride)
        .join(RideBooking, Payment.booking_id == RideBooking.id)
        .join(Ride, RideBooking.ride_id == Ride.id)
        .filter(Ride.id.in_(ride_ids))
        .all()
    )

    payment_rows = []
    for payment, booking, ride in payments:
        payment_rows.append({
            "id": payment.id,
            "booking_id": payment.booking_id,
            "ride_id": ride.id,
            "driver_name": payment.driver_name,
            "amount": payment.amount,
            "status": payment.status,
            "transaction_id": payment.transaction_id,
            "created_at": payment.created_at,
            "released_at": payment.released_at,
            "pickup": booking.pickup or ride.pickup,
            "dropoff": booking.dropoff or ride.dropoff,
            "route": f"{booking.pickup or ride.pickup} → {booking.dropoff or ride.dropoff}",
        })

    total_earned = sum(
        p["amount"] for p in payment_rows if p["status"] in ["held", "released"]
    )
    pending_amount = sum(p["amount"] for p in payment_rows if p["status"] == "pending")
    cancelled_amount = sum(p["amount"] for p in payment_rows if p["status"] == "refunded")

    logger.info(
        "Driver earnings query: filter=%s driver_id=%s user_id=%s driver_name=%s rows=%s",
        filter_column,
        driver.id,
        driver.user_id,
        driver.name,
        len(payment_rows)
    )

    return {
        "payments": payment_rows,
        "total_earned": total_earned,
        "pending_amount": pending_amount,
        "cancelled_amount": cancelled_amount
    }


@router.get("/summary")
def get_driver_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    driver = _resolve_driver(db, current_user)
    ride_query = _rides_query_for_driver(db, driver)
    ride_ids = [r.id for r in ride_query.all()]
    filter_column = "driver_id" if hasattr(Ride, "driver_id") else "driver_name"

    rides_count = len(ride_ids)
    if ride_ids:
        bookings_count = db.query(RideBooking).filter(RideBooking.ride_id.in_(ride_ids)).count()
        payments_count = (
            db.query(Payment)
            .join(RideBooking, Payment.booking_id == RideBooking.id)
            .filter(RideBooking.ride_id.in_(ride_ids))
            .count()
        )
    else:
        bookings_count = 0
        payments_count = 0

    logger.info(
        "Driver summary: filter=%s driver_id=%s user_id=%s driver_name=%s rides=%s bookings=%s payments=%s",
        filter_column,
        driver.id,
        driver.user_id,
        driver.name,
        rides_count,
        bookings_count,
        payments_count
    )

    return {
        "driver_id": driver.id,
        "user_id": driver.user_id,
        "driver_name": driver.name,
        "filter": filter_column,
        "counts": {
            "rides": rides_count,
            "bookings": bookings_count,
            "payments": payments_count
        }
    }


@router.get("/summary")
def get_driver_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    driver = _resolve_driver(db, current_user)

    ride_query = _rides_query_for_driver(db, driver)
    ride_ids = [r.id for r in ride_query.all()]
    filter_column = "driver_id" if hasattr(Ride, "driver_id") else "driver_name"

    bookings_count = 0
    payments_count = 0
    if ride_ids:
        bookings_count = (
            db.query(RideBooking)
            .filter(RideBooking.ride_id.in_(ride_ids))
            .count()
        )
        payments_count = (
            db.query(Payment)
            .join(RideBooking, Payment.booking_id == RideBooking.id)
            .filter(RideBooking.ride_id.in_(ride_ids))
            .count()
        )

    rides_count = len(ride_ids)

    logger.info(
        "Driver summary query: filter=%s driver_id=%s user_id=%s driver_name=%s rides=%s bookings=%s payments=%s",
        filter_column,
        driver.id,
        driver.user_id,
        driver.name,
        rides_count,
        bookings_count,
        payments_count
    )

    return {
        "driver_id": driver.id,
        "user_id": driver.user_id,
        "driver_name": driver.name,
        "filter": filter_column,
        "counts": {
            "rides": rides_count,
            "bookings": bookings_count,
            "payments": payments_count
        }
    }


@router.get("/reviews")
def get_driver_reviews(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    driver = _resolve_driver(db, current_user)
    ride_query = _rides_query_for_driver(db, driver)
    ride_ids = [r.id for r in ride_query.all()]

    if not ride_ids:
        return {
            "driver_id": driver.id,
            "average_rating": None,
            "total_reviews": 0,
            "rating_breakdown": {"5": 0, "4": 0, "3": 0, "2": 0, "1": 0},
            "reviews": []
        }

    reviews = (
        db.query(Review, Ride)
        .join(Ride, Review.ride_id == Ride.id)
        .filter(Review.ride_id.in_(ride_ids))
        .order_by(Review.created_at.desc())
        .all()
    )

    rating_counts = {"5": 0, "4": 0, "3": 0, "2": 0, "1": 0}
    total_rating = 0
    review_items = []

    for review, ride in reviews:
        total_rating += review.rating
        rating_counts[str(review.rating)] = rating_counts.get(str(review.rating), 0) + 1
        review_items.append({
            "id": review.id,
            "booking_id": review.booking_id,
            "ride_id": review.ride_id,
            "passenger_name": review.passenger_name,
            "route": f"{ride.pickup} → {ride.dropoff}",
            "rating": review.rating,
            "comment": review.comment,
            "created_at": review.created_at
        })

    average_rating = round(total_rating / len(reviews), 1) if reviews else None

    return {
        "driver_id": driver.id,
        "average_rating": average_rating,
        "total_reviews": len(reviews),
        "rating_breakdown": rating_counts,
        "reviews": review_items
    }


@router.get("/earnings/chart")
def get_driver_earnings_chart(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    """
    Get earnings chart data for driver dashboard.
    
    Returns: Weekly earnings, earnings by route, and passenger count by month.
    """
    driver = _resolve_driver(db, current_user)
    
    # Get all payments for this driver
    payments = (
        db.query(Payment, RideBooking, Ride)
        .join(RideBooking, Payment.booking_id == RideBooking.id)
        .join(Ride, RideBooking.ride_id == Ride.id)
        .filter(Payment.driver_name == driver.name)
        .filter(Payment.status.in_(["held", "released"]))
        .all()
    )
    
    # Weekly earnings (last 6 weeks)
    end_date = datetime.utcnow()
    weekly_earnings = []
    
    for i in range(6):
        week_start = end_date - timedelta(days=(i+1)*7)
        week_end = end_date - timedelta(days=i*7)
        
        week_amount = sum(
            payment.amount for payment, booking, ride in payments
            if week_start <= datetime.fromisoformat(payment.created_at.replace('Z', '+00:00')) < week_end
        )
        
        week_label = f"{week_start.strftime('%b %d')}–{week_end.strftime('%b %d')}"
        weekly_earnings.append({"week": week_label, "amount": week_amount})
    
    weekly_earnings.reverse()  # Most recent first
    
    # Earnings by route
    route_earnings = {}
    for payment, booking, ride in payments:
        route = f"{booking.pickup or ride.pickup}→{booking.dropoff or ride.dropoff}"
        route_earnings[route] = route_earnings.get(route, 0) + payment.amount
    
    earnings_by_route = [
        {"route": route, "total": amount}
        for route, amount in sorted(route_earnings.items(), key=lambda x: x[1], reverse=True)[:5]
    ]
    
    # Passenger count by month (last 6 months)
    end_date = datetime.utcnow()
    passenger_count = []
    
    for i in range(6):
        month_start = end_date.replace(day=1) - timedelta(days=i*30)
        month_end = (month_start + timedelta(days=32)).replace(day=1)
        
        month_count = sum(
            1 for payment, booking, ride in payments
            if month_start <= datetime.fromisoformat(payment.created_at.replace('Z', '+00:00')) < month_end
        )
        
        month_label = month_start.strftime("%b")
        passenger_count.append({"month": month_label, "count": month_count})
    
    passenger_count.reverse()  # Most recent first
    
    return {
        "weeklyEarnings": weekly_earnings,
        "earningsByRoute": earnings_by_route,
        "passengerCount": passenger_count
    }
