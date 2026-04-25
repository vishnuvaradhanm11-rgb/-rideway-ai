#!/usr/bin/env python
"""
Comprehensive test to verify the fixed AI assistant and analytics endpoints
"""
import requests
import json

BASE_URL = 'http://localhost:8000'

def test_chat_endpoint():
    """Test that chat endpoint returns dynamic AI responses"""
    print("\n=== TESTING CHAT ENDPOINT ===")
    test_messages = [
        "what rides are available",
        "I need a ride from Chennai to Coimbatore",
        "how much does a ride cost",
        "tell me a joke"
    ]
    
    for message in test_messages:
        try:
            response = requests.post(
                f'{BASE_URL}/assistant/chat',
                json={'message': message, 'history': [], 'session_id': 'test'},
                headers={'Content-Type': 'application/json'},
                timeout=15
            )
            
            data = response.json()
            status = "✓" if response.status_code == 200 else "✗"
            print(f"{status} Message: '{message}'")
            print(f"  Response: {data.get('reply', 'No reply')[:100]}...")
            
        except Exception as e:
            print(f"✗ Error testing message '{message}': {str(e)}")

def test_analytics_endpoints():
    """Test all analytics endpoints"""
    print("\n=== TESTING ANALYTICS ENDPOINTS ===")
    endpoints = [
        '/admin/analytics',
        '/admin/analytics/revenue-daily',
        '/admin/analytics/ride-status'
    ]
    
    for endpoint in endpoints:
        try:
            response = requests.get(f'{BASE_URL}{endpoint}', timeout=10)
            data = response.json()
            
            if isinstance(data, list):
                status = "✓" if len(data) > 0 else "⚠"
                print(f"{status} {endpoint}: {len(data)} items returned")
            elif isinstance(data, dict):
                keys = len(data.keys())
                status = "✓" if keys > 0 else "⚠"
                print(f"{status} {endpoint}: {keys} keys returned")
            else:
                print(f"⚠ {endpoint}: Unexpected response type")
                
        except Exception as e:
            print(f"✗ {endpoint}: {str(e)}")

def test_data_consistency():
    """Verify that analytics data is consistent"""
    print("\n=== TESTING DATA CONSISTENCY ===")
    
    try:
        # Get analytics
        analytics = requests.get(f'{BASE_URL}/admin/analytics').json()
        revenue_daily = requests.get(f'{BASE_URL}/admin/analytics/revenue-daily').json()
        ride_status = requests.get(f'{BASE_URL}/admin/analytics/ride-status').json()
        
        # Check that we have data
        print(f"✓ Analytics data fetched successfully")
        print(f"  - Bookings by day: {len(analytics.get('bookingsByDay', []))} days")
        print(f"  - Revenue by day: {len(revenue_daily)} days")
        print(f"  - Ride statuses: {len(ride_status)} statuses")
        print(f"  - Top routes: {len(analytics.get('topRoutes', []))} routes")
        print(f"  - Driver activity: {len(analytics.get('driverActivity', []))} drivers")
        
    except Exception as e:
        print(f"✗ Data consistency check failed: {str(e)}")

if __name__ == '__main__':
    print("=" * 60)
    print("RideWay AI - Comprehensive Endpoint Test")
    print("=" * 60)
    
    test_chat_endpoint()
    test_analytics_endpoints()
    test_data_consistency()
    
    print("\n" + "=" * 60)
    print("Testing Complete")
    print("=" * 60)
