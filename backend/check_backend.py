#!/usr/bin/env python
import requests

print("Checking backend health...")
try:
    # Test main docs endpoint
    r = requests.get('http://localhost:8000/docs', timeout=3)
    print(f"✓ Backend is running (status {r.status_code})")
    
    # Test the AI chat endpoint
    r2 = requests.post(
        'http://localhost:8000/api/ai/chat',
        json={'message': 'hello', 'userId': '1'},
        headers={'Content-Type': 'application/json', 'Accept': 'application/json'},
        timeout=10
    )
    print(f"✓ /api/ai/chat endpoint responding (status {r2.status_code})")
    
    data = r2.json()
    print(f"✓ Response is valid JSON")
    print(f"✓ Reply: {data.get('reply', 'NO REPLY')[:100]}...")
    
except Exception as e:
    print(f"✗ Backend error: {str(e)}")
    print("\nBackend may have crashed. Please restart with:")
    print("  cd backend")
    print("  python main.py")
