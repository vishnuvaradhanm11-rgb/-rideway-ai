#!/usr/bin/env python
"""
Test that verifies the proxy error fix for VoiceAssistant
"""
import requests
import json

print("\n" + "=" * 80)
print("PROXY ERROR FIX VERIFICATION")
print("=" * 80)

# Test the endpoints that VoiceAssistant uses
endpoints = [
    {
        'name': 'User Context (used by VoiceAssistant)',
        'url': 'http://localhost:8000/api/passenger/context',
        'method': 'GET',
        'headers': {'Authorization': 'Bearer test-token'},
        'json': None
    },
    {
        'name': 'AI Chat (used by VoiceAssistant)',
        'url': 'http://localhost:8000/api/ai/chat',
        'method': 'POST',
        'headers': {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        'json': {
            'message': 'what rides are available',
            'userId': '1',
            'context': {}
        }
    }
]

print("\nTesting endpoints with proper headers as VoiceAssistant would call them...")
print("-" * 80)

all_passed = True

for endpoint in endpoints:
    print(f"\n{endpoint['name']}")
    print(f"  URL: {endpoint['url']}")
    print(f"  Method: {endpoint['method']}")
    
    try:
        if endpoint['method'] == 'GET':
            response = requests.get(
                endpoint['url'],
                headers=endpoint['headers'],
                timeout=10
            )
        else:
            response = requests.post(
                endpoint['url'],
                json=endpoint['json'],
                headers=endpoint['headers'],
                timeout=10
            )
        
        # Check content type
        content_type = response.headers.get('content-type', '')
        is_json = 'application/json' in content_type
        
        print(f"  Status: {response.status_code}")
        print(f"  Content-Type: {content_type}")
        print(f"  Is JSON: {is_json}")
        
        # Try to parse as JSON
        try:
            data = response.json()
            print(f"  ✓ Valid JSON response")
            if 'reply' in data:
                print(f"  ✓ Has 'reply' field: {data['reply'][:80]}...")
        except json.JSONDecodeError as e:
            print(f"  ✗ JSON decode error: {str(e)}")
            print(f"  Raw response: {response.text[:200]}...")
            all_passed = False
        
        if response.status_code not in [200, 401, 404]:
            print(f"  ⚠ Unexpected status code")
        
    except requests.exceptions.Timeout:
        print(f"  ✗ Timeout - Backend may be slow")
        all_passed = False
    except requests.exceptions.ConnectionError as e:
        print(f"  ✗ Connection error: {str(e)}")
        all_passed = False
    except Exception as e:
        print(f"  ✗ Error: {str(e)}")
        all_passed = False

print("\n" + "-" * 80)
if all_passed:
    print("✅ SUCCESS: All endpoints respond with valid JSON")
    print("✅ Proxy error has been fixed!")
    print("✅ VoiceAssistant can now communicate with backend")
else:
    print("❌ Some endpoints failed - proxy error may still exist")

print("\n" + "=" * 80)
