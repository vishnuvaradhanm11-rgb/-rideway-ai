#!/usr/bin/env python
import requests
import json

print('Testing Admin Analytics Endpoints:')
print('=' * 60)

# Test revenue-daily endpoint
r1 = requests.get('http://localhost:8000/admin/analytics/revenue-daily')
print('1. /admin/analytics/revenue-daily')
print(f'   Status: {r1.status_code}')
print(f'   Data: {json.dumps(r1.json(), indent=2)[:300]}')

# Test ride-status endpoint  
r2 = requests.get('http://localhost:8000/admin/analytics/ride-status')
print('\n2. /admin/analytics/ride-status')
print(f'   Status: {r2.status_code}')
print(f'   Data: {json.dumps(r2.json(), indent=2)[:300]}')

# Test main analytics endpoint
r3 = requests.get('http://localhost:8000/admin/analytics')
print('\n3. /admin/analytics')
print(f'   Status: {r3.status_code}')
data = r3.json()
print(f'   Keys: {list(data.keys())}')
print(f'   Sample data present: bookingsByDay={len(data.get("bookingsByDay", []))} items, topRoutes={len(data.get("topRoutes", []))} items')
