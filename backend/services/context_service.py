from sqlalchemy.orm import Session
from models import Ride, RideBooking, User


def get_passenger_context(db: Session, user: User) -> dict:
    booking_rows = (
        db.query(RideBooking, Ride)
        .join(Ride, Ride.id == RideBooking.ride_id)
        .filter(RideBooking.user_name == user.name)
        .all()
    )

    available_rides = (
        db.query(Ride)
        .filter(Ride.available_seats > 0)
        .limit(20)
        .all()
    )

    bookings = []
    for booking, ride in booking_rows:
        pickup = booking.pickup or ride.pickup
        dropoff = booking.dropoff or ride.dropoff
        bookings.append({
            "booking_id": booking.id,
            "route": f"{pickup}->{dropoff}",
            "departure_time": ride.departure_time,
            "driver_name": ride.driver_name,
            "seats_booked": 1,
            "payment_status": booking.payment_status,
            "booking_status": booking.ride_status
        })

    return {
        "user": {
            "name": user.name,
            "email": user.email
        },
        "bookings": bookings,
        "availableRides": [
            {
                "id": r.id,
                "pickup": r.pickup,
                "dropoff": r.dropoff,
                "available_seats": r.available_seats,
                "total_seats": r.total_seats,
                "fare_estimate": r.fare_estimate,
                "departure_time": r.departure_time,
                "driver_name": r.driver_name
            }
            for r in available_rides
        ]
    }
