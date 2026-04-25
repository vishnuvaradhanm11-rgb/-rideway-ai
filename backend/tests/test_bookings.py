import pytest


def test_successful_booking(client, seed_ride):
    """Test successfully booking a ride."""
    response = client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "Test User",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert "id" in data


def test_booking_returns_correct_fields(client, seed_ride):
    """Test that booking response has all required fields."""
    response = client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "Test User",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    assert response.status_code == 201
    data = response.json()
    assert data["ride_id"] == seed_ride["id"]
    assert data["user_name"] == "Test User"
    assert data["pickup"] == "Coimbatore"
    assert data["dropoff"] == "Chennai"
    assert "booked_at" in data


def test_get_all_bookings(client, seed_ride):
    """Test retrieving all bookings."""
    # Create a booking first
    client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "Test User",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    
    # Get all bookings
    response = client.get("/rides/bookings/all")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1


def test_cancel_booking(client, seed_ride):
    """Test cancelling a booking."""
    # Create booking
    book_response = client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "Test User",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    booking_id = book_response.json()["id"]
    
    # Cancel booking
    response = client.post(f"/rides/{seed_ride['id']}/cancel/{booking_id}")
    assert response.status_code == 200
    assert "cancelled" in response.json()["message"]


def test_cancel_restores_seat_count(client, seed_ride):
    """Test that cancelling a booking restores available seats."""
    original_seats = seed_ride["available_seats"]
    
    # Create booking (should decrement seats)
    book_response = client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "Test User",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    booking_id = book_response.json()["id"]
    
    # Check seats were decremented
    ride_response = client.get(f"/rides/{seed_ride['id']}")
    seats_after_booking = ride_response.json()["available_seats"]
    assert seats_after_booking == original_seats - 1
    
    # Cancel booking (should restore seats)
    client.post(f"/rides/{seed_ride['id']}/cancel/{booking_id}")
    
    # Check seats were restored
    ride_response = client.get(f"/rides/{seed_ride['id']}")
    seats_after_cancel = ride_response.json()["available_seats"]
    assert seats_after_cancel == original_seats


def test_book_nonexistent_ride(client):
    """Test booking a nonexistent ride returns 404."""
    response = client.post(
        "/rides/99999/book",
        json={
            "user_name": "Test User",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    assert response.status_code == 404


def test_book_fully_booked_ride(client, seed_ride):
    """Test booking a fully booked ride returns 409."""
    # Fill all seats (seed_ride has 2 seats)
    for i in range(seed_ride["total_seats"]):
        client.post(
            f"/rides/{seed_ride['id']}/book",
            json={
                "user_name": f"User {i}",
                "pickup": "Coimbatore",
                "dropoff": "Chennai"
            }
        )
    
    # Try to book one more
    response = client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "Extra User",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    assert response.status_code == 409
    assert "fully booked" in response.json()["detail"]
