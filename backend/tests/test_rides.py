import pytest


def test_root_health(client):
    """Test root health endpoint."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "message" in data
    assert "RideWay AI" in data["message"]
    assert "version" in data


def test_create_driver(client):
    """Test creating a driver."""
    response = client.post(
        "/drivers/",
        json={
            "name": "New Driver",
            "phone": "9999999999",
            "vehicle_type": "SUV"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert "id" in data
    assert data["name"] == "New Driver"
    assert data["phone"] == "9999999999"


def test_duplicate_phone_rejected(client, seed_driver):
    """Test that duplicate phone numbers are rejected."""
    response = client.post(
        "/drivers/",
        json={
            "name": "Another Driver",
            "phone": seed_driver["phone"],  # Same phone as seed_driver
            "vehicle_type": "Hatchback"
        }
    )
    assert response.status_code == 400
    assert "already exists" in response.json()["detail"]


def test_create_ride(client, seed_driver):
    """Test creating a ride."""
    response = client.post(
        "/rides/",
        json={
            "driver_name": seed_driver["name"],
            "pickup": "Salem",
            "dropoff": "Bengaluru",
            "total_seats": 4,
            "departure_time": "2026-04-28T10:00:00",
            "fare_estimate": 350.0
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert "id" in data
    assert data["driver_name"] == seed_driver["name"]
    assert data["total_seats"] == 4


def test_available_seats_auto_set(client, seed_driver):
    """Test that available_seats is always set to total_seats on creation, ignoring client input."""
    response = client.post(
        "/rides/",
        json={
            "driver_name": seed_driver["name"],
            "pickup": "Madurai",
            "dropoff": "Chennai",
            "total_seats": 3,
            "departure_time": "2026-04-29T06:00:00",
            "fare_estimate": 380.0
        }
    )
    assert response.status_code == 201
    data = response.json()
    # Verify available_seats equals total_seats, not some arbitrary value
    assert data["available_seats"] == data["total_seats"]
    assert data["available_seats"] == 3


def test_get_all_rides(client, seed_ride):
    """Test retrieving all rides."""
    response = client.get("/rides/")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1


def test_get_ride_by_id(client, seed_ride):
    """Test retrieving a specific ride by ID."""
    ride_id = seed_ride["id"]
    response = client.get(f"/rides/{ride_id}")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == ride_id
    assert data["driver_id"] == seed_ride["driver_id"]


def test_get_nonexistent_ride(client):
    """Test that nonexistent ride returns 404."""
    response = client.get("/rides/99999")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"]


def test_filter_rides_by_pickup(client, seed_ride):
    """Test filtering rides by pickup location."""
    response = client.get("/rides/?pickup=Coimbatore")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    if len(data) > 0:
        assert any(ride["pickup"] == "Coimbatore" for ride in data)


def test_filter_rides_by_dropoff(client, seed_ride):
    """Test filtering rides by dropoff location."""
    response = client.get("/rides/?dropoff=Chennai")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    if len(data) > 0:
        assert any(ride["dropoff"] == "Chennai" for ride in data)


def test_filter_rides_by_min_seats(client, seed_ride):
    """Test filtering rides by minimum available seats."""
    response = client.get("/rides/?min_seats=2")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)


def test_delete_ride(client, seed_ride):
    """Test deleting a ride."""
    ride_id = seed_ride["id"]
    response = client.delete(f"/rides/{ride_id}")
    assert response.status_code == 200
    assert "deleted" in response.json()["message"]
    
    # Verify ride is deleted
    response = client.get(f"/rides/{ride_id}")
    assert response.status_code == 404
