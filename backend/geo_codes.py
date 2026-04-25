import os
from dotenv import load_dotenv
load_dotenv()

from database import SessionLocal
from models import Ride
from services.geocoding_service import geocode_ride_endpoints

db = SessionLocal()
rides = db.query(Ride).all()

for ride in rides:
    if ride.pickup_lat is None:
        print(f"Geocoding: {ride.pickup} -> {ride.dropoff}")

        coords = geocode_ride_endpoints(ride.pickup, ride.dropoff)

        if coords and coords["pickup_lat"]:
            ride.pickup_lat = coords["pickup_lat"]
            ride.pickup_lng = coords["pickup_lng"]
            ride.dropoff_lat = coords["dropoff_lat"]
            ride.dropoff_lng = coords["dropoff_lng"]

            print(f"  Got: {coords['pickup_lat']}, {coords['pickup_lng']}")
        else:
            print("  Failed to geocode")

db.commit()
db.close()

print("Done")