from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, ForeignKey, Boolean, Text
from sqlalchemy.orm import relationship
from database import Base


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    phone = Column(String, nullable=True)
    hashed_password = Column(String, nullable=False)
    role = Column(String, nullable=False)  # "driver", "passenger", "admin"
    is_active = Column(Boolean, default=True)
    is_approved = Column(Boolean, default=False)  # admin approves drivers
    driver_verified = Column(Boolean, default=False)
    verification_status = Column(String, default="verified")
    created_at = Column(String, default=lambda: datetime.utcnow().isoformat())


class Driver(Base):
    __tablename__ = "drivers"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    name = Column(String, index=True, nullable=False)
    phone = Column(String, unique=True, nullable=False)
    vehicle_type = Column(String, nullable=False)
    vehicle_number = Column(String, nullable=True)
    is_approved = Column(Boolean, default=False)
    driver_verified = Column(Boolean, default=False)
    current_lat = Column(Float, nullable=True)
    current_lng = Column(Float, nullable=True)
    last_location_update = Column(String, nullable=True)
    created_at = Column(String, default=lambda: datetime.utcnow().isoformat())


class Ride(Base):
    __tablename__ = "rides"
    id = Column(Integer, primary_key=True, index=True)
    driver_name = Column(String, index=True, nullable=False)
    pickup = Column(String, nullable=False)
    dropoff = Column(String, nullable=False)
    pickup_lat = Column(Float, nullable=True)
    pickup_lng = Column(Float, nullable=True)
    dropoff_lat = Column(Float, nullable=True)
    dropoff_lng = Column(Float, nullable=True)
    total_seats = Column(Integer, nullable=False)
    available_seats = Column(Integer, nullable=False)
    departure_time = Column(String, nullable=False)
    fare_estimate = Column(Float, nullable=True)
    vehicle_type = Column(String, nullable=False, default="Car")
    status = Column(String, default="scheduled")  # scheduled, active, completed, cancelled
    actual_start_time = Column(String, nullable=True)
    actual_end_time = Column(String, nullable=True)
    created_at = Column(String, default=lambda: datetime.utcnow().isoformat())
    bookings = relationship("RideBooking", back_populates="ride")
    reviews = relationship("Review", back_populates="ride")


class RideLocation(Base):
    __tablename__ = "ride_locations"
    id = Column(Integer, primary_key=True, index=True)
    ride_id = Column(Integer, ForeignKey("rides.id"), nullable=False)
    lat = Column(Float, nullable=False)
    lng = Column(Float, nullable=False)
    timestamp = Column(String, default=lambda: datetime.utcnow().isoformat())
    created_at = Column(String, default=lambda: datetime.utcnow().isoformat())


class RideBooking(Base):
    __tablename__ = "ride_bookings"
    id = Column(Integer, primary_key=True, index=True)
    ride_id = Column(Integer, ForeignKey("rides.id"), nullable=False)
    user_name = Column(String, nullable=False)
    user_email = Column(String, nullable=True)
    pickup = Column(String, nullable=True)
    dropoff = Column(String, nullable=True)
    booked_at = Column(String, default=lambda: datetime.utcnow().isoformat())
    payment_status = Column(String, default="pending")  # pending, paid, refunded
    payment_amount = Column(Float, nullable=True)
    ride_status = Column(String, default="booked")  # booked, started, completed
    ride_started_at = Column(String, nullable=True)
    ride_completed_at = Column(String, nullable=True)
    created_at = Column(String, default=lambda: datetime.utcnow().isoformat())
    ride = relationship("Ride", back_populates="bookings")
    review = relationship("Review", back_populates="booking", uselist=False)


class Payment(Base):
    __tablename__ = "payments"
    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("ride_bookings.id"), nullable=False)
    passenger_name = Column(String, nullable=False)
    driver_name = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    status = Column(String, default="held")  # pending, held, released, refunded
    payment_method = Column(String, default="wallet")
    transaction_id = Column(String, nullable=True)
    created_at = Column(String, default=lambda: datetime.utcnow().isoformat())
    released_at = Column(String, nullable=True)


class DriverEarning(Base):
    __tablename__ = "driver_earnings"
    id = Column(Integer, primary_key=True, index=True)
    driver_name = Column(String, nullable=False)
    ride_id = Column(Integer, ForeignKey("rides.id"), nullable=False)
    amount = Column(Float, nullable=False)
    status = Column(String, default="pending")  # pending, settled
    created_at = Column(String, default=lambda: datetime.utcnow().isoformat())
    settled_at = Column(String, nullable=True)


class Review(Base):
    __tablename__ = "ride_reviews"
    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("ride_bookings.id"), nullable=False, unique=True)
    ride_id = Column(Integer, ForeignKey("rides.id"), nullable=False)
    passenger_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    passenger_name = Column(String, nullable=False)
    driver_id = Column(Integer, ForeignKey("drivers.id"), nullable=True)
    rating = Column(Integer, nullable=False)
    comment = Column(Text, nullable=True)
    created_at = Column(String, default=lambda: datetime.utcnow().isoformat())

    ride = relationship("Ride", back_populates="reviews")
    booking = relationship("RideBooking", back_populates="review")


class Notification(Base):
    __tablename__ = "notifications"
    id = Column(Integer, primary_key=True, index=True)
    user_name = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(String, default=lambda: datetime.utcnow().isoformat())