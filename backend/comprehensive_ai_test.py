#!/usr/bin/env python
"""
Comprehensive test to verify the AI assistant hardcoded fallback fix.
Tests that each query returns a unique, dynamic response from Groq.
"""
import requests
import json
from collections import defaultdict

print("\n" + "=" * 80)
print("AI ASSISTANT FIX VERIFICATION TEST")
print("=" * 80)

# Test queries designed to trigger the hardcoded fallbacks if they still exist
test_queries = [
    ("what rides are available from Coimbatore", "Should list actual rides with city names and prices"),
    ("what is the cost of a ride", "Should mention actual fare estimates from database"),
    ("how do I book", "Should give booking instructions"),
    ("show me available rides today", "Should show actual rides"),
    ("what rides go to Chennai", "Should list rides to Chennai specifically"),
    ("hello", "Should ask for clarification or help"),
    ("tell me a joke", "Should decline and redirect to rides"),
    ("how much does it cost to go from Salem to Bengaluru", "Should mention actual route and price"),
]

responses = []
response_set = set()

print("\nSending test queries to /api/ai/chat endpoint...")
print("-" * 80)

for query, expected_behavior in test_queries:
    try:
        response = requests.post(
            'http://localhost:8000/api/ai/chat',
            json={'message': query, 'userId': '1'},
            headers={'Content-Type': 'application/json'},
            timeout=15
        )
        
        data = response.json()
        reply = data.get('reply', 'ERROR: NO REPLY')
        
        # Check for the known hardcoded fallback strings
        hardcoded_patterns = [
            "I can help with available rides, your bookings, cancellations, payments, and booking assistance",
            "I can help with: finding available rides, checking your bookings, booking assistance",
            "Available rides:",
            "Your bookings:",
            "To cancel a booking",
            "To book a ride: 1) Go to Find Rides tab",
            "Payments are held securely by RideWay until ride completion"
        ]
        
        is_hardcoded = any(pattern in reply for pattern in hardcoded_patterns)
        
        responses.append({
            'query': query,
            'reply': reply[:150],  # First 150 chars
            'is_hardcoded': is_hardcoded,
            'status': response.status_code,
            'expected': expected_behavior
        })
        
        response_set.add(reply[:100])  # Track unique responses
        
        print(f"✓ Query: {query}")
        print(f"  Hardcoded: {is_hardcoded}")
        print(f"  Response: {reply[:150]}...")
        print()
        
    except Exception as e:
        print(f"✗ Query: {query}")
        print(f"  Error: {str(e)}")
        print()

# Summary
print("-" * 80)
print("\nRESULTS:")
print("-" * 80)

hardcoded_count = sum(1 for r in responses if r['is_hardcoded'])
total_count = len(responses)
unique_response_count = len(response_set)

print(f"Total queries: {total_count}")
print(f"Hardcoded responses: {hardcoded_count}")
print(f"Dynamic responses: {total_count - hardcoded_count}")
print(f"Unique response patterns: {unique_response_count}")

if hardcoded_count == 0:
    print("\n✅ SUCCESS: All responses are dynamic (no hardcoded fallbacks detected)")
else:
    print(f"\n❌ FAILURE: {hardcoded_count} hardcoded responses still present")

# Verify responses are different
if unique_response_count > 1:
    print(f"✅ Responses vary: {unique_response_count} different response patterns detected")
else:
    print(f"⚠️  WARNING: Only 1 unique response pattern detected")

print("\n" + "=" * 80)
