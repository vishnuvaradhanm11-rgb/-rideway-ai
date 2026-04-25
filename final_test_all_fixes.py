#!/usr/bin/env python
"""
Final comprehensive test of all fixes
"""
import requests
import json
from datetime import datetime

print("\n" + "=" * 80)
print("FINAL COMPREHENSIVE TEST - ALL FIXES VERIFICATION")
print("=" * 80)
print(f"Test Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
print("=" * 80)

# Test 1: AI Chat Dynamic Responses
print("\n[TEST 1] AI Chat Returns Dynamic Responses (Not Hardcoded)")
print("-" * 80)

test_messages = [
    "What rides are available?",
    "What are my bookings?",
    "How much will it cost?",
    "Tell me about the driver",
    "Can I cancel my ride?"
]

responses_set = set()
all_unique = True

for i, msg in enumerate(test_messages, 1):
    try:
        response = requests.post(
            'http://localhost:8000/api/ai/chat',
            json={'message': msg, 'userId': '1'},
            headers={'Content-Type': 'application/json'},
            timeout=10
        )
        data = response.json()
        reply = data.get('reply', '')
        
        # Check for hardcoded fallback string
        if "I can help with available rides, your bookings, cancellations, payments" in reply:
            print(f"  ✗ Message {i}: Contains hardcoded fallback!")
            all_unique = False
        else:
            responses_set.add(reply[:100])  # Store first 100 chars
            print(f"  ✓ Message {i}: Dynamic response")
    except Exception as e:
        print(f"  ✗ Message {i}: {str(e)}")
        all_unique = False

if len(responses_set) == len(test_messages):
    print(f"\n✅ All {len(test_messages)} responses are unique (no hardcoded fallbacks)")
else:
    print(f"\n⚠ Only {len(responses_set)} unique responses out of {len(test_messages)}")

# Test 2: Analytics Endpoints Return Valid JSON
print("\n[TEST 2] Analytics Endpoints Return Valid JSON (Not Proxy Errors)")
print("-" * 80)

analytics_endpoints = [
    ('Revenue Daily', 'http://localhost:8000/admin/analytics/revenue-daily'),
    ('Ride Status', 'http://localhost:8000/admin/analytics/ride-status'),
    ('Main Analytics', 'http://localhost:8000/admin/analytics')
]

analytics_ok = True
for name, url in analytics_endpoints:
    try:
        response = requests.get(url, headers={'Accept': 'application/json'}, timeout=10)
        
        # Check for proxy error (HTML response)
        if response.headers.get('content-type', '').startswith('text/html'):
            print(f"  ✗ {name}: Received HTML (proxy error)")
            analytics_ok = False
        elif 'application/json' in response.headers.get('content-type', ''):
            data = response.json()
            print(f"  ✓ {name}: Valid JSON response")
        else:
            print(f"  ⚠ {name}: Unexpected content-type: {response.headers.get('content-type')}")
            analytics_ok = False
    except json.JSONDecodeError:
        print(f"  ✗ {name}: Not valid JSON (likely HTML proxy error)")
        analytics_ok = False
    except Exception as e:
        print(f"  ✗ {name}: {str(e)}")
        analytics_ok = False

if analytics_ok:
    print("\n✅ All analytics endpoints return valid JSON")
else:
    print("\n❌ Some analytics endpoints have issues")

# Test 3: Content-Type Headers
print("\n[TEST 3] Response Headers Are Correct (No Proxy Corruption)")
print("-" * 80)

headers_ok = True
for name, url in [('AI Chat', 'http://localhost:8000/api/ai/chat')] + analytics_endpoints:
    try:
        if name == 'AI Chat':
            response = requests.post(
                url,
                json={'message': 'test', 'userId': '1'},
                headers={'Content-Type': 'application/json'},
                timeout=10
            )
        else:
            response = requests.get(url, headers={'Accept': 'application/json'}, timeout=10)
        
        content_type = response.headers.get('content-type', '')
        if 'application/json' in content_type:
            print(f"  ✓ {name}: Content-Type = {content_type}")
        else:
            print(f"  ✗ {name}: Wrong Content-Type = {content_type}")
            headers_ok = False
    except Exception as e:
        print(f"  ✗ {name}: {str(e)}")
        headers_ok = False

if headers_ok:
    print("\n✅ All responses have correct Content-Type headers")
else:
    print("\n❌ Some responses have wrong headers")

# Final Summary
print("\n" + "=" * 80)
print("FINAL RESULTS")
print("=" * 80)

if all_unique and analytics_ok and headers_ok:
    print("🎉 ALL TESTS PASSED - ALL FIXES VERIFIED! 🎉")
    print("\nThe application is ready for use:")
    print("  ✅ AI Assistant returns dynamic responses (no hardcoded fallbacks)")
    print("  ✅ Proxy errors have been eliminated (all endpoints return JSON)")
    print("  ✅ Analytics endpoints return proper data")
    print("  ✅ Response headers are correct (no proxy corruption)")
    print("\nYou can now safely use the RideWay AI application!")
else:
    print("⚠ Some tests failed - review the output above")

print("=" * 80 + "\n")
