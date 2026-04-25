#!/usr/bin/env python
"""Test registration endpoint to verify fix"""
import requests
import json

# Test data matching the form from the image
test_data = {
    "name": "Ajith",
    "email": "ajith@gmail.com",
    "phone": "987689087",  # 9 digits - should now pass with min_length=8
    "password": "123456",
    "role": "driver"
}

print("\nTesting Registration Endpoint Fix...")
print("=" * 60)
print(f"Test Data: {json.dumps(test_data, indent=2)}")
print("-" * 60)

try:
    response = requests.post(
        "http://localhost:8000/auth/register",
        json=test_data,
        timeout=5
    )
    
    print(f"Status Code: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    
    if response.status_code == 201:
        print("\n✅ SUCCESS - Registration works!")
    elif response.status_code == 400:
        print("\n⚠️ Email already exists - but validation passed!")
    else:
        print(f"\n❌ FAILED - {response.status_code}")
        
except Exception as e:
    print(f"\n❌ Error: {str(e)}")
    print("Backend may not be running. Start it with: python main.py")

print("=" * 60)
