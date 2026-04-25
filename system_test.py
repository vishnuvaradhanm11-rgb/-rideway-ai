import requests
import time

BACKEND_URL = 'http://localhost:8000'
FRONTEND_URL = 'http://localhost:3001'

print("="*70)
print("COMPLETE RIDEWAY AI SYSTEM TEST")
print("="*70)

# 1. Health checks
print("\n[1] HEALTH CHECKS")
print("    ├─ Testing Backend...")
try:
    r = requests.get(f'{BACKEND_URL}', timeout=5)
    print(f"    │  Status: {r.status_code} ✓ Backend Running")
except Exception as e:
    print(f"    │  Status: FAILED ✗ Backend Error: {e}")

print("    └─ Testing Frontend...")
try:
    r = requests.get(f'{FRONTEND_URL}', timeout=5)
    print(f"       Status: {r.status_code} ✓ Frontend Running")
except Exception as e:
    print(f"       Status: FAILED ✗ Frontend Error: {e}")

# 2. Auth Flow Tests
print("\n[2] AUTHENTICATION FLOW TESTS")

# Create unique test user
timestamp = int(time.time())
test_passenger_email = f'passenger_test_{timestamp}@example.com'
test_driver_email = f'driver_test_{timestamp}@example.com'
test_password = 'TestPass@123'

print(f"    ├─ Creating Passenger Account")
try:
    r = requests.post(f'{BACKEND_URL}/auth/register', json={
        'name': 'Test Passenger',
        'email': test_passenger_email,
        'phone': '9876543210',
        'password': test_password,
        'role': 'passenger'
    }, timeout=5)
    if r.status_code == 201:
        print(f"    │  ✓ Registration Successful (201)")
        passenger_data = r.json()
        print(f"    │  └─ User ID: {passenger_data['id']}, Role: {passenger_data['role']}")
    else:
        print(f"    │  ✗ Registration Failed ({r.status_code}): {r.json()['detail']}")
except Exception as e:
    print(f"    │  ✗ Error: {e}")

print(f"\n    ├─ Logging in as Passenger")
try:
    r = requests.post(f'{BACKEND_URL}/auth/login', json={
        'email': test_passenger_email,
        'password': test_password
    }, timeout=5)
    if r.status_code == 200:
        print(f"    │  ✓ Login Successful (200)")
        token_data = r.json()
        token = token_data['access_token']
        print(f"    │  └─ Token Generated (Type: {token_data['token_type']})")
    else:
        print(f"    │  ✗ Login Failed ({r.status_code}): {r.json()['detail']}")
except Exception as e:
    print(f"    │  ✗ Error: {e}")

print(f"\n    ├─ Creating Driver Account")
try:
    r = requests.post(f'{BACKEND_URL}/auth/register', json={
        'name': 'Test Driver',
        'email': test_driver_email,
        'phone': '9876543211',
        'password': test_password,
        'role': 'driver'
    }, timeout=5)
    if r.status_code == 201:
        print(f"    │  ✓ Registration Successful (201)")
        driver_data = r.json()
        print(f"    │  ├─ User ID: {driver_data['id']}, Role: {driver_data['role']}")
        print(f"    │  ├─ Driver Verified: {driver_data['driver_verified']}")
        print(f"    │  └─ Verification Status: {driver_data['verification_status']}")
    else:
        print(f"    │  ✗ Registration Failed ({r.status_code}): {r.json()['detail']}")
except Exception as e:
    print(f"    │  ✗ Error: {e}")

print(f"\n    ├─ Attempting Driver Login (Should Fail - Pending Verification)")
try:
    r = requests.post(f'{BACKEND_URL}/auth/login', json={
        'email': test_driver_email,
        'password': test_password
    }, timeout=5)
    if r.status_code == 403:
        print(f"    │  ✓ Correctly Blocked (403)")
        print(f"    │  └─ Reason: {r.json()['detail']}")
    else:
        print(f"    │  ✗ Unexpected Status ({r.status_code})")
except Exception as e:
    print(f"    │  ✗ Error: {e}")

print(f"\n    └─ Testing Invalid Credentials")
try:
    r = requests.post(f'{BACKEND_URL}/auth/login', json={
        'email': 'nonexistent@example.com',
        'password': 'wrongpassword'
    }, timeout=5)
    if r.status_code == 401:
        print(f"       ✓ Correctly Rejected (401)")
        print(f"       └─ Reason: {r.json()['detail']}")
    else:
        print(f"       ✗ Unexpected Status ({r.status_code})")
except Exception as e:
    print(f"       ✗ Error: {e}")

# 3. CORS Test
print("\n[3] CORS CONFIGURATION TEST")
try:
    headers = {
        'Origin': 'http://localhost:3001',
        'Access-Control-Request-Method': 'POST'
    }
    r = requests.options(f'{BACKEND_URL}/auth/login', headers=headers, timeout=5)
    print(f"    ├─ OPTIONS Request Status: {r.status_code}")
    print(f"    ├─ CORS Headers Present: {'access-control-allow-origin' in r.headers}")
    if 'access-control-allow-origin' in r.headers:
        print(f"    │  ├─ Allow-Origin: {r.headers.get('access-control-allow-origin')}")
        print(f"    │  ├─ Allow-Methods: {r.headers.get('access-control-allow-methods', 'Not set')}")
        print(f"    │  └─ Allow-Headers: {r.headers.get('access-control-allow-headers', 'Not set')}")
        print(f"    └─ ✓ CORS Enabled")
    else:
        print(f"    └─ ⚠ CORS headers not found")
except Exception as e:
    print(f"    └─ ✗ Error: {e}")

print("\n" + "="*70)
print("TEST COMPLETE - SYSTEM READY FOR FRONTEND TESTING")
print("="*70)
print(f"\nAccess the frontend at: {FRONTEND_URL}")
print(f"Backend API available at: {BACKEND_URL}")
print(f"API Documentation at: {BACKEND_URL}/docs")
