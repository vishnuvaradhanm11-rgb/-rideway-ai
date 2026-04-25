import requests
import time

BASE_URL = 'http://localhost:8000'

print("="*60)
print("BACKEND API TEST - ERROR HANDLING")
print("="*60)

# Test 2: Invalid login - capture full error
print("\n1. Login Test (Invalid Credentials)")
try:
    r = requests.post(f'{BASE_URL}/auth/login', json={
        'email': 'nonexistent@test.com',
        'password': 'wrongpass'
    })
    print(f"   Status: {r.status_code}")
    print(f"   Response Text: {r.text}")
    print(f"   Headers: {dict(r.headers)}")
except Exception as e:
    print(f"   ERROR: {e}")

