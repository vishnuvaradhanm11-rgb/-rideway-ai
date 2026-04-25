#!/usr/bin/env python
"""
Test script for complete ride lifecycle:
1. Book a ride
2. Confirm payment (passenger)
3. Start ride (passenger)
4. End ride (driver - auto-releases payment)
5. Verify payment released
"""

import requests
import json

BASE_URL = "http://localhost:8000"

def test_lifecycle():
    print("\n" + "="*60)
    print("TESTING COMPLETE RIDE LIFECYCLE")
    print("="*60)
    
    # Step 1: Get available rides
    print("\n1. Fetching available rides...")
    response = requests.get(f"{BASE_URL}/rides/")
    if response.status_code != 200:
        print(f"❌ Failed to fetch rides: {response.status_code}")
        return
    
    rides = response.json()
    if not rides:
        print("❌ No rides available")
        return
    
    ride = rides[0]
    ride_id = ride['id']
    print(f"✅ Found ride: {ride_id} - {ride['pickup']} → {ride['dropoff']}")
    print(f"   Fare: ₹{ride['fare_estimate']}, Driver: {ride['driver_name']}")
    
    # Step 2: Book the ride
    print(f"\n2. Booking ride {ride_id}...")
    booking_data = {
        "user_name": "Passenger_Test",
        "pickup": ride['pickup'],
        "dropoff": ride['dropoff']
    }
    response = requests.post(f"{BASE_URL}/rides/{ride_id}/book", json=booking_data)
    if response.status_code != 201:
        print(f"❌ Failed to book ride: {response.status_code} - {response.text}")
        return
    
    booking = response.json()
    booking_id = booking['id']
    print(f"✅ Booking created: {booking_id}")
    print(f"   Payment Status: {booking['payment_status']}")
    print(f"   Payment Amount: ₹{booking['payment_amount']}")
    
    # Step 3: Confirm payment (passenger)
    print(f"\n3. Confirming payment for booking {booking_id}...")
    response = requests.post(f"{BASE_URL}/payments/confirm/{booking_id}")
    if response.status_code != 200:
        print(f"❌ Failed to confirm payment: {response.status_code} - {response.text}")
        return
    
    result = response.json()
    print(f"✅ Payment confirmed")
    print(f"   Status: {result['status']}")
    print(f"   Message: {result['message']}")
    
    # Step 4: Start ride (passenger)
    print(f"\n4. Starting ride for booking {booking_id}...")
    response = requests.post(f"{BASE_URL}/rides/bookings/passenger/start/{booking_id}")
    if response.status_code != 200:
        print(f"❌ Failed to start ride: {response.status_code} - {response.text}")
        return
    
    result = response.json()
    print(f"✅ Ride started")
    print(f"   Message: {result['message']}")
    print(f"   Started at: {result['started_at']}")
    
    # Step 5: End ride (driver) - should auto-release payment
    print(f"\n5. Ending ride for booking {booking_id}...")
    response = requests.post(f"{BASE_URL}/rides/bookings/driver/end/{booking_id}")
    if response.status_code != 200:
        print(f"❌ Failed to end ride: {response.status_code} - {response.text}")
        return
    
    result = response.json()
    print(f"✅ Ride ended")
    print(f"   Message: {result['message']}")
    print(f"   Completed at: {result['completed_at']}")
    
    # Step 6: Check payment status
    print(f"\n6. Checking payment status...")
    response = requests.get(f"{BASE_URL}/payments/all")
    if response.status_code != 200:
        print(f"❌ Failed to get payments: {response.status_code}")
        return
    
    payments = response.json()
    payment = next((p for p in payments if p['booking_id'] == booking_id), None)
    if payment:
        print(f"✅ Payment record found")
        print(f"   Status: {payment['status']}")
        print(f"   Amount: ₹{payment['amount']}")
        print(f"   Driver: {payment['driver_name']}")
        
        if payment['status'] == 'released':
            print(f"\n🎉 SUCCESS! Complete ride lifecycle worked!")
            print(f"   Booking: {booking_id}")
            print(f"   Ride: {ride_id}")
            print(f"   Payment Released: ₹{payment['amount']} to {payment['driver_name']}")
        else:
            print(f"\n⚠️ Payment not released. Status is '{payment['status']}' (expected 'released')")
    else:
        print(f"❌ Payment record not found for booking {booking_id}")
    
    print("\n" + "="*60)

if __name__ == "__main__":
    test_lifecycle()
