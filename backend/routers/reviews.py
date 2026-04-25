from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import func
import logging

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from models import RideBooking, Ride, Review, Driver
from routers.auth import get_current_user

router = APIRouter(prefix="/api", tags=["Reviews"])
logger = logging.getLogger(__name__)


class ReviewCreate(BaseModel):
    booking_id: int
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = None


@router.post("/reviews")
def create_review(review_data: ReviewCreate, db: Session = Depends(get_db)):
    booking = db.query(RideBooking).filter(RideBooking.id == review_data.booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    if booking.ride_status != "completed":
        raise HTTPException(status_code=400, detail="Ride must be completed before leaving a review")

    existing_review = db.query(Review).filter(Review.booking_id == booking.id).first()
    if existing_review:
        raise HTTPException(status_code=409, detail="A review for this booking already exists")

    ride = db.query(Ride).filter(Ride.id == booking.ride_id).first()
    if not ride:
        raise HTTPException(status_code=404, detail="Ride not found")

    driver = db.query(Driver).filter(Driver.name == ride.driver_name).first()
    driver_id = driver.id if driver else None

    review = Review(
        booking_id=booking.id,
        ride_id=ride.id,
        passenger_id=None,
        passenger_name=booking.user_name,
        driver_id=driver_id,
        rating=review_data.rating,
        comment=review_data.comment
    )

    db.add(review)
    db.commit()
    db.refresh(review)

    return {
        "id": review.id,
        "booking_id": review.booking_id,
        "ride_id": review.ride_id,
        "driver_id": review.driver_id,
        "rating": review.rating,
        "comment": review.comment,
        "created_at": review.created_at,
        "passenger_name": review.passenger_name
    }


@router.get("/drivers/{driver_id}/rating")
def get_driver_rating(driver_id: int, db: Session = Depends(get_db)):
    reviews = (
        db.query(Review, Ride)
        .join(Ride, Review.ride_id == Ride.id)
        .filter(Review.driver_id == driver_id)
        .order_by(Review.created_at.desc())
        .all()
    )

    if not reviews:
        return {
            "driver_id": driver_id,
            "average_rating": None,
            "total_reviews": 0,
            "rating_breakdown": {"5": 0, "4": 0, "3": 0, "2": 0, "1": 0},
            "reviews": []
        }

    rating_counts = {"5": 0, "4": 0, "3": 0, "2": 0, "1": 0}
    review_items = []
    total_rating = 0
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

    average_rating = round(total_rating / len(reviews), 1)

    return {
        "driver_id": driver_id,
        "average_rating": average_rating,
        "total_reviews": len(reviews),
        "rating_breakdown": rating_counts,
        "reviews": review_items
    }


@router.get("/driver/reviews")
def get_my_driver_reviews(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    if current_user.role != "driver":
        raise HTTPException(status_code=403, detail="Driver access required")

    driver = db.query(Driver).filter(Driver.user_id == current_user.id).first()
    if not driver:
        driver = db.query(Driver).filter(Driver.name == current_user.name).first()

    if not driver:
        raise HTTPException(status_code=404, detail="Driver record not found")

    reviews = (
        db.query(Review, Ride)
        .join(Ride, Review.ride_id == Ride.id)
        .filter(Review.driver_id == driver.id)
        .order_by(Review.created_at.desc())
        .all()
    )

    if not reviews:
        return {
            "driver_id": driver.id,
            "average_rating": None,
            "total_reviews": 0,
            "rating_breakdown": {"5": 0, "4": 0, "3": 0, "2": 0, "1": 0},
            "reviews": []
        }

    rating_counts = {"5": 0, "4": 0, "3": 0, "2": 0, "1": 0}
    review_items = []
    total_rating = 0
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

    average_rating = round(total_rating / len(reviews), 1)

    return {
        "driver_id": driver.id,
        "average_rating": average_rating,
        "total_reviews": len(reviews),
        "rating_breakdown": rating_counts,
        "reviews": review_items
    }
