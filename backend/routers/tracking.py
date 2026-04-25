from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from models import Driver, Ride, User
from datetime import datetime
import json
import logging
import asyncio
from jose import JWTError, jwt

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from services.geocoding_service import geocode_ride_endpoints
from routers.auth import SECRET_KEY, ALGORITHM

router = APIRouter(prefix="/tracking", tags=["GPS Tracking"])
logger = logging.getLogger(__name__)


class ConnectionManager:
    """Manage WebSocket connections for real-time GPS tracking."""
    
    def __init__(self):
        self.driver_connections: dict = {}  # driver_name -> WebSocket
        self.ride_watchers: dict = {}  # ride_id -> list of WebSockets

    async def connect_driver(self, driver_name: str, websocket: WebSocket):
        """Register a driver for GPS tracking."""
        await websocket.accept()
        self.driver_connections[driver_name] = websocket
        logger.info(f"Driver {driver_name} connected for GPS tracking")

    def disconnect_driver(self, driver_name: str):
        """Unregister a driver."""
        self.driver_connections.pop(driver_name, None)
        logger.info(f"Driver {driver_name} disconnected from GPS tracking")

    async def connect_watcher(self, ride_id: int, websocket: WebSocket):
        """Register a passenger to watch a specific ride."""
        await websocket.accept()
        if ride_id not in self.ride_watchers:
            self.ride_watchers[ride_id] = []
        self.ride_watchers[ride_id].append(websocket)
        logger.info(
            "Passenger connected to ride %s. Total watchers: %s",
            ride_id,
            len(self.ride_watchers[ride_id])
        )

    def disconnect_watcher(self, ride_id: int, websocket: WebSocket):
        """Unregister a passenger watcher from a ride."""
        if ride_id in self.ride_watchers:
            self.ride_watchers[ride_id] = [
                ws for ws in self.ride_watchers[ride_id] if ws != websocket
            ]

    async def broadcast_to_ride(self, ride_id: int, data: dict):
        """Broadcast location update to all watching passengers for a ride."""
        if ride_id not in self.ride_watchers:
            return
        dead = []
        for ws in self.ride_watchers[ride_id]:
            try:
                await ws.send_json(data)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect_watcher(ride_id, ws)

    def get_all_driver_locations(self) -> list:
        """Get list of all connected driver names."""
        return list(self.driver_connections.keys())


# Global connection manager
manager = ConnectionManager()


# WebSocket Endpoints

async def _driver_tracking_loop(driver_name: str, websocket: WebSocket, db: Session):
    await manager.connect_driver(driver_name, websocket)

    try:
        while True:
            # Receive location data from driver
            data = await websocket.receive_text()
            location_data = json.loads(data)

            lat = location_data.get("lat")
            lng = location_data.get("lng")

            if lat is None or lng is None:
                await websocket.send_json({"error": "Missing lat or lng"})
                continue

            # Update driver record in database
            try:
                driver = db.query(Driver).filter(Driver.name == driver_name).first()
                if driver:
                    driver.current_lat = lat
                    driver.current_lng = lng
                    driver.last_location_update = datetime.utcnow().isoformat()
                    db.commit()
                    logger.debug(f"Updated location for driver {driver_name}: ({lat}, {lng})")
            except Exception as e:
                logger.error(f"Error updating driver location: {str(e)}")
                db.rollback()

            ride = db.query(Ride).filter(
                Ride.driver_name == driver_name,
                Ride.status.in_(["active", "in_progress"])
            ).first()
            if ride:
                await manager.broadcast_to_ride(
                    ride.id,
                    {
                        "type": "driver_location",
                        "lat": lat,
                        "lng": lng,
                        "driver_name": driver_name,
                        "timestamp": datetime.utcnow().isoformat()
                    }
                )

            # Send acknowledgment to driver
            await websocket.send_json({"status": "location_recorded"})

    except WebSocketDisconnect:
        manager.disconnect_driver(driver_name)
    except Exception as e:
        logger.error(f"Driver tracking error for {driver_name}: {str(e)}")
        manager.disconnect_driver(driver_name)

@router.websocket("/driver/{driver_name}")
async def driver_tracking(driver_name: str, websocket: WebSocket, db: Session = Depends(get_db)):
    """
    WebSocket endpoint for drivers to stream GPS location.
    
    Expected messages: {"lat": float, "lng": float}
    """
    await _driver_tracking_loop(driver_name, websocket, db)


@router.websocket("/driver/token/{token}")
async def driver_tracking_with_token(token: str, websocket: WebSocket, db: Session = Depends(get_db)):
    """
    WebSocket endpoint for drivers to stream GPS location using JWT in path.
    """
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email = payload.get("sub")
        if not email:
            await websocket.close(code=1008)
            return
    except JWTError:
        await websocket.close(code=1008)
        return

    user = db.query(User).filter(User.email == email).first()
    if not user or user.role != "driver":
        await websocket.close(code=1008)
        return

    driver = db.query(Driver).filter(Driver.user_id == user.id).first()
    if not driver:
        driver = db.query(Driver).filter(Driver.name == user.name).first()

    if not driver:
        await websocket.close(code=1008)
        return

    await _driver_tracking_loop(driver.name, websocket, db)


@router.websocket("/watch")
async def watch_drivers(websocket: WebSocket, db: Session = Depends(get_db)):
    """
    WebSocket endpoint for passengers to watch all driver locations.
    Keeps backward compatibility for older clients.
    """
    await manager.connect_watcher(0, websocket)

    try:
        drivers = db.query(Driver).filter(
            Driver.current_lat.isnot(None),
            Driver.current_lng.isnot(None)
        ).all()

        snapshot = [
            {
                "type": "location_snapshot",
                "driver_name": d.name,
                "lat": d.current_lat,
                "lng": d.current_lng,
                "vehicle_type": d.vehicle_type,
                "last_update": d.last_location_update
            }
            for d in drivers
        ]
        await websocket.send_json({
            "type": "initial_snapshot",
            "drivers": snapshot,
            "count": len(snapshot)
        })

        while True:
            try:
                message = await asyncio.wait_for(websocket.receive_text(), timeout=300.0)
                data = json.loads(message)
                logger.debug(f"Received from watcher: {data}")
            except asyncio.TimeoutError:
                continue

    except WebSocketDisconnect:
        manager.disconnect_watcher(0, websocket)
    except Exception as e:
        logger.error(f"Watch tracking error: {str(e)}")
        manager.disconnect_watcher(0, websocket)


@router.websocket("/watch/{ride_id}")
async def watch_ride(websocket: WebSocket, ride_id: int, db: Session = Depends(get_db)):
    await manager.connect_watcher(ride_id, websocket)
    ride = db.query(Ride).filter(Ride.id == ride_id).first()
    if ride:
        driver = db.query(Driver).filter(Driver.name == ride.driver_name).first()
        if driver and driver.current_lat is not None and driver.current_lng is not None:
            await websocket.send_json({
                "type": "initial_location",
                "lat": driver.current_lat,
                "lng": driver.current_lng,
                "driver_name": ride.driver_name,
                "ride_status": ride.status
            })
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect_watcher(ride_id, websocket)


# REST Endpoints (Fallback)

@router.get("/locations")
async def get_all_locations(db: Session = Depends(get_db)):
    """
    REST endpoint to get current locations of all drivers.
    Fallback for clients that don't support WebSockets.
    
    Returns list of drivers with their current coordinates.
    """
    drivers = db.query(Driver).filter(
        Driver.current_lat.isnot(None),
        Driver.current_lng.isnot(None)
    ).all()
    
    driver_locations = [
        {
            "driver_name": d.name,
            "lat": d.current_lat,
            "lng": d.current_lng,
            "vehicle_type": d.vehicle_type,
            "last_update": d.last_location_update
        }
        for d in drivers
    ]
    
    return {
        "drivers": driver_locations,
        "count": len(driver_locations),
        "timestamp": datetime.utcnow().isoformat()
    }


@router.get("/rides/map")
async def get_rides_for_map(db: Session = Depends(get_db)):
    """
    REST endpoint to get all available rides with their map coordinates.
    Powers the map view showing available rides.
    
    For rides where pickup_lat is None, attempts geocoding on-the-fly and saves coordinates.
    Returns all rides including those without coordinates (with null lat/lng).
    """
    rides = db.query(Ride).filter(Ride.available_seats > 0).all()
    
    ride_map_data = []
    for r in rides:
        # Attempt geocoding on-the-fly if coordinates are missing
        if r.pickup_lat is None:
            try:
                coords = geocode_ride_endpoints(r.pickup, r.dropoff)
                if coords is not None and coords.get("pickup_lat") is not None:
                    r.pickup_lat = coords.get("pickup_lat")
                    r.pickup_lng = coords.get("pickup_lng")
                    r.dropoff_lat = coords.get("dropoff_lat")
                    r.dropoff_lng = coords.get("dropoff_lng")
                    db.commit()
                    logger.info(f"Geocoded ride {r.id} on-the-fly: {r.pickup} -> {r.dropoff}")
            except Exception as e:
                logger.warning(f"Failed to geocode ride {r.id} on-the-fly: {str(e)}")
        
        ride_map_data.append({
            "id": r.id,
            "driver_name": r.driver_name,
            "pickup": r.pickup,
            "dropoff": r.dropoff,
            "pickup_lat": r.pickup_lat,
            "pickup_lng": r.pickup_lng,
            "dropoff_lat": r.dropoff_lat,
            "dropoff_lng": r.dropoff_lng,
            "available_seats": r.available_seats,
            "total_seats": r.total_seats,
            "fare_estimate": r.fare_estimate,
            "departure_time": r.departure_time,
            "status": r.status
        })
    
    return {
        "rides": ride_map_data,
        "count": len(ride_map_data),
        "timestamp": datetime.utcnow().isoformat()
    }


@router.get("/active-drivers")
async def get_active_drivers(db: Session = Depends(get_db)):
    """
    REST endpoint to get list of currently active drivers.
    Includes drivers with open/active rides.
    """
    # Get drivers with active rides
    active_drivers = db.query(Driver).join(
        Ride,
        Ride.driver_name == Driver.name
    ).filter(
        Ride.status == "active"
    ).all()
    
    drivers_list = [
        {
            "id": d.id,
            "name": d.name,
            "vehicle_type": d.vehicle_type,
            "vehicle_number": d.vehicle_number,
            "lat": d.current_lat,
            "lng": d.current_lng,
            "is_online": d.current_lat is not None
        }
        for d in active_drivers
    ]
    
    return {
        "active_drivers": drivers_list,
        "count": len(drivers_list),
        "timestamp": datetime.utcnow().isoformat()
    }
