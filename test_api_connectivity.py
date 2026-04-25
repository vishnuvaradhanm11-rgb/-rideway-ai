#!/usr/bin/env python
"""Test backend API connectivity with real data"""
import requests
import json
import time

BASE_URL = "http://localhost:8000"
endpoints_to_test = [
    "/rides/",
    "/drivers/",
    "/bookings/bookings/all",
]

print("=" * 60)
print("BACKEND API CONNECTIVITY TEST")
print("=" * 60)

for endpoint in endpoints_to_test:
    url = BASE_URL + endpoint
    print(f"\nTesting: {endpoint}")
    print(f"URL: {url}")
    try:
        response = requests.get(url, timeout=5)
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                print(f"✅ SUCCESS - Returned {len(data)} items")
                if data:
                    print(f"First item keys: {list(data[0].keys())}")
                    print(f"Sample: {json.dumps(data[0], indent=2)[:300]}...")
            else:
                print(f"✅ SUCCESS - Response type: {type(data).__name__}")
                print(f"Response: {json.dumps(data, indent=2)[:300]}...")
        else:
            print(f"❌ FAILED - Status {response.status_code}")
            print(f"Response: {response.text[:200]}")
    except requests.exceptions.ConnectionError:
        print(f"❌ FAILED - Cannot connect to {BASE_URL}")
        print("Make sure backend is running: python -m uvicorn backend.main:app --reload")
        break
    except Exception as e:
        print(f"❌ FAILED - {type(e).__name__}: {str(e)}")

print("\n" + "=" * 60)
print("Test Complete")
print("=" * 60)
