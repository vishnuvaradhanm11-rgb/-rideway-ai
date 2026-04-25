import requests
import time
import json

BASE_URL = 'http://localhost:8000'

print("="*60)
print("BACKEND API TEST")
print("="*60)

# Test 1: Health check
print("\n1. Health Check")
r = requests.get(f'{BASE_URL}')
print(f"   Status: {r.status_code}")
print(f"   Response: {r.json()}")

# Test 2: Invalid login
print("\n2. Login Test (Invalid Credentials)")
r = requests.post(f'{BASE_URL}/auth/login', json={
    'email': 'nonexistent@test.com',
    'password': 'wrongpass'
})
print(f"   Status: {r.status_code}")
print(f"   Response: {r.json()}")

# Test 3: Register new passenger
print("\n3. Register Test (Passenger)")
email = f'testuser_{int(time.time())}@test.com'
r = requests.post(f'{BASE_URL}/auth/register', json={
    'name': 'Test Passenger',
    'email': email,
    'phone': '9876543210',
    'password': 'password123',
    'role': 'passenger'
})
print(f"   Status: {r.status_code}")
if r.status_code == 201:
    print(f"   ✓ Registration successful")
    print(f"   Email: {email}")
    
    # Test 4: Login with newly created user
    print("\n4. Login Test (Newly Created User)")
    r2 = requests.post(f'{BASE_URL}/auth/login', json={
        'email': email,
        'password': 'password123'
    })
    print(f"   Status: {r2.status_code}")
    if r2.status_code == 200:
        token = r2.json().get('access_token')
        print(f"   ✓ Login successful")
        print(f"   Token (first 20 chars): {token[:20]}...")
    else:
        print(f"   ✗ Login failed: {r2.json()}")
else:
    print(f"   ✗ Registration failed: {r.json()}")

# Test 5: Register new driver
print("\n5. Register Test (Driver)")
driver_email = f'driver_{int(time.time())}@test.com'
r = requests.post(f'{BASE_URL}/auth/register', json={
    'name': 'Test Driver',
    'email': driver_email,
    'phone': '9876543210',
    'password': 'password123',
    'role': 'driver'
})
print(f"   Status: {r.status_code}")
if r.status_code == 201:
    data = r.json()
    print(f"   ✓ Registration successful")
    print(f"   Driver Verified: {data.get('driver_verified')}")
    print(f"   Verification Status: {data.get('verification_status')}")
else:
    print(f"   ✗ Registration failed: {r.json()}")

# Test 6: Login as driver (should fail - pending verification)
print("\n6. Login Test (Driver - Pending Verification)")
r = requests.post(f'{BASE_URL}/auth/login', json={
    'email': driver_email,
    'password': 'password123'
})
print(f"   Status: {r.status_code}")
print(f"   Response: {r.json()}")
if r.status_code == 403:
    print(f"   ✓ Expected: Driver blocked until verification")

print("\n" + "="*60)
print("TEST COMPLETE")
print("="*60)
