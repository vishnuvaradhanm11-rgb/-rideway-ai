#!/usr/bin/env python
import requests
import json

# Test admin analytics endpoints
endpoints = [
    '/admin/analytics',
    '/admin/analytics/revenue-daily',
    '/admin/analytics/ride-status'
]

for endpoint in endpoints:
    try:
        response = requests.get(f'http://localhost:8000{endpoint}', timeout=10)
        print(f"\n{endpoint}")
        print(f"Status: {response.status_code}")
        data = response.json()
        if isinstance(data, list):
            print(f"Returned {len(data)} items")
            if data:
                print(f"First item: {json.dumps(data[0], indent=2)}")
        else:
            print(f"Response: {json.dumps(data, indent=2)[:500]}...")
    except Exception as e:
        print(f"\n{endpoint}")
        print(f"Error: {str(e)}")
