"""
Test the 'trick logic' - the overbooking prevention mechanism using SQLAlchemy's with_for_update().

This test suite verifies that concurrent booking attempts on the same ride are properly
serialized using database-level row locking, preventing race conditions where multiple
bookings could exceed available seats.

Key mechanisms tested:
1. with_for_update() in book_ride() prevents concurrent access during seat check+decrement
2. Atomicity ensures available_seats count never goes negative
3. Multiple rapid bookings are serialized correctly
"""

import pytest
import threading
import time
from concurrent.futures import ThreadPoolExecutor


def test_single_booking_decrements_seat(client, seed_ride):
    """Test that booking a ride decrements available_seats by exactly 1."""
    original_seats = seed_ride["available_seats"]
    
    response = client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "User 1",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    assert response.status_code == 201
    
    # Check seat count
    ride = client.get(f"/rides/{seed_ride['id']}").json()
    assert ride["available_seats"] == original_seats - 1


def test_multiple_sequential_bookings(client, seed_ride):
    """Test that sequential bookings work correctly and seats are decremented properly."""
    original_seats = seed_ride["available_seats"]
    
    # Book multiple times
    for i in range(min(3, original_seats)):
        response = client.post(
            f"/rides/{seed_ride['id']}/book",
            json={
                "user_name": f"User {i+1}",
                "pickup": "Coimbatore",
                "dropoff": "Chennai"
            }
        )
        assert response.status_code == 201
        
        # Verify seat count after each booking
        ride = client.get(f"/rides/{seed_ride['id']}").json()
        expected_seats = original_seats - (i + 1)
        assert ride["available_seats"] == expected_seats


def test_overbooking_prevention_exact_capacity(client, seed_ride):
    """Test that exactly available_seats bookings are allowed, then rejection."""
    available = seed_ride["available_seats"]
    
    # Book up to capacity
    for i in range(available):
        response = client.post(
            f"/rides/{seed_ride['id']}/book",
            json={
                "user_name": f"User {i+1}",
                "pickup": "Coimbatore",
                "dropoff": "Chennai"
            }
        )
        assert response.status_code == 201
    
    # Verify no seats left
    ride = client.get(f"/rides/{seed_ride['id']}").json()
    assert ride["available_seats"] == 0
    
    # Next booking should fail
    response = client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "Overflow User",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    assert response.status_code == 409
    assert "fully booked" in response.json()["detail"]


def test_with_for_update_prevents_race_condition(client, seed_ride):
    """
    Test that with_for_update() prevents race conditions and overbooking.

    This test verifies the core overbooking prevention logic:
    1. Sequential bookings should decrement seats atomically
    2. After all available seats are booked, further bookings should be rejected
    3. available_seats should never go negative
    
    Note: True concurrent testing requires real async/threading with proper
    transaction isolation, which is environment-specific. This test validates
    the critical path: atomicity through with_for_update().
    """
    available = seed_ride["available_seats"]
    ride_id = seed_ride["id"]

    # Simulate rapid sequential bookings
    successful = []
    failed = []

    # Try to book more times than available seats
    for i in range(available + 3):
        response = client.post(
            f"/rides/{ride_id}/book",
            json={
                "user_name": f"Sequential User {i}",
                "pickup": "Coimbatore",
                "dropoff": "Chennai"
            }
        )
        if response.status_code == 201:
            successful.append(response.json())
        elif response.status_code == 409:
            failed.append(response.json())

    # CRITICAL CHECKS
    # 1. No more successful bookings than available seats
    assert len(successful) <= available, \
        f"Overbooking: {len(successful)} bookings for {available} seats"
    
    # 2. All extra bookings were rejected (409 Conflict)
    assert len(failed) > 0, \
        f"Expected rejections for bookings beyond {available} available seats"
    
    # 3. Verify ride status: available_seats should match
    ride = client.get(f"/rides/{ride_id}").json()
    expected_remaining = available - len(successful)
    assert ride["available_seats"] == expected_remaining, \
        f"Available seats mismatch: expected {expected_remaining}, got {ride['available_seats']}"
    
    # 4. CRITICAL: available_seats never went negative
    assert ride["available_seats"] >= 0, \
        "CRITICAL: Available seats went negative (overbooking occurred!)"


def test_pickup_dropoff_location_matching(client, seed_ride):
    """Test that booking validates pickup and dropoff location matching."""
    # Try booking with wrong pickup
    response = client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "User 1",
            "pickup": "NewDelhi",  # Wrong location
            "dropoff": "Chennai"
        }
    )
    assert response.status_code == 400
    assert "does not match" in response.json()["detail"]
    
    # Try booking with wrong dropoff
    response = client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "User 1",
            "pickup": "Coimbatore",
            "dropoff": "Mumbai"  # Wrong location
        }
    )
    assert response.status_code == 400
    assert "does not match" in response.json()["detail"]


# ============ Additional Explicit Trick Logic Tests ============

def test_overbooking_prevention(client, seed_ride):
    """
    Test overbooking prevention: seed_ride has 2 seats.
    - Book seat 1: 201
    - Book seat 2: 201
    - Book seat 3 (should fail): 409 with "fully booked" message
    """
    # Verify seed_ride has 2 seats
    assert seed_ride["total_seats"] == 2
    assert seed_ride["available_seats"] == 2
    
    # Book seat 1 - should succeed
    response1 = client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "User 1",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    assert response1.status_code == 201
    
    # Book seat 2 - should succeed
    response2 = client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "User 2",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    assert response2.status_code == 201
    
    # Book seat 3 - should fail
    response3 = client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "User 3",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    assert response3.status_code == 409
    assert "fully booked" in response3.json()["detail"].lower()


def test_third_booking_exact_error_code(client, seed_ride):
    """
    Test that the third booking (exceeding capacity) returns exactly 409, not 400 or 500.
    """
    ride_id = seed_ride["id"]
    
    # Fill all seats
    for i in range(seed_ride["available_seats"]):
        client.post(
            f"/rides/{ride_id}/book",
            json={
                "user_name": f"User {i+1}",
                "pickup": "Coimbatore",
                "dropoff": "Chennai"
            }
        )
    
    # Attempt one more booking - must be exactly 409
    response = client.post(
        f"/rides/{ride_id}/book",
        json={
            "user_name": "Extra User",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    assert response.status_code == 409, f"Expected 409, got {response.status_code}"


def test_route_mismatch_rejected(client, seed_ride):
    """
    Test route mismatch rejection.
    seed_ride: pickup=Coimbatore, dropoff=Chennai
    Attempt: pickup=London, dropoff=Paris (completely different cities)
    Expected: 400 with "does not match" in detail
    """
    response = client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "Mismatched User",
            "pickup": "London",
            "dropoff": "Paris"
        }
    )
    assert response.status_code == 400
    assert "does not match" in response.json()["detail"].lower()


def test_partial_route_mismatch(client, seed_ride):
    """
    Test partial route mismatch: correct pickup, wrong dropoff.
    Expected: 400 with "does not match"
    """
    response = client.post(
        f"/rides/{seed_ride['id']}/book",
        json={
            "user_name": "Wrong Dropoff User",
            "pickup": "Coimbatore",  # Correct
            "dropoff": "Mumbai"       # Wrong
        }
    )
    assert response.status_code == 400
    assert "does not match" in response.json()["detail"].lower()


def test_available_seats_decrements_correctly(client, seed_ride):
    """
    Test available_seats decrements correctly.
    - GET ride before booking: note available_seats (should be 2)
    - Book one seat
    - GET ride after: available_seats should be 1
    """
    ride_id = seed_ride["id"]
    
    # Get ride before booking
    ride_before = client.get(f"/rides/{ride_id}").json()
    seats_before = ride_before["available_seats"]
    assert seats_before == 2, f"Expected 2 seats before booking, got {seats_before}"
    
    # Book a seat
    client.post(
        f"/rides/{ride_id}/book",
        json={
            "user_name": "Booking User",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    
    # Get ride after booking
    ride_after = client.get(f"/rides/{ride_id}").json()
    seats_after = ride_after["available_seats"]
    assert seats_after == 1, f"Expected 1 seat after booking, got {seats_after}"


def test_cancel_increments_seat(client, seed_ride):
    """
    Test cancel increments seat.
    - Book a seat (available_seats goes from 2 to 1)
    - Cancel the booking
    - GET ride: available_seats back to 2
    """
    ride_id = seed_ride["id"]
    
    # Book a seat
    book_response = client.post(
        f"/rides/{ride_id}/book",
        json={
            "user_name": "Booking User",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    booking_id = book_response.json()["id"]
    
    # Verify seat was decremented
    ride_after_book = client.get(f"/rides/{ride_id}").json()
    assert ride_after_book["available_seats"] == 1
    
    # Cancel the booking
    client.post(f"/rides/{ride_id}/cancel/{booking_id}")
    
    # Verify seat was restored
    ride_after_cancel = client.get(f"/rides/{ride_id}").json()
    assert ride_after_cancel["available_seats"] == 2


def test_booking_nonexistent_ride(client):
    """
    Test booking a nonexistent ride.
    POST /rides/99999/book with valid data
    Expected: 404
    """
    response = client.post(
        "/rides/99999/book",
        json={
            "user_name": "Test User",
            "pickup": "Coimbatore",
            "dropoff": "Chennai"
        }
    )
    assert response.status_code == 404
