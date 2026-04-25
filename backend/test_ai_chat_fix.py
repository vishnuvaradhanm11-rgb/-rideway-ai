#!/usr/bin/env python
import requests
import json

print("Testing AI Chat Endpoint with Real Groq Response")
print("=" * 70)

# Test the /api/ai/chat endpoint that the frontend uses
test_queries = [
    "what rides are available from Coimbatore",
    "what is the price of rides",
    "how do I book a ride",
    "tell me a joke"
]

for query in test_queries:
    print(f"\nQuery: '{query}'")
    print("-" * 70)
    
    try:
        response = requests.post(
            'http://localhost:8000/api/ai/chat',
            json={'message': query, 'userId': '1'},
            headers={'Content-Type': 'application/json'},
            timeout=15
        )
        
        print(f"Status: {response.status_code}")
        data = response.json()
        reply = data.get('reply', 'NO REPLY RECEIVED')
        
        # Check if it's the hardcoded fallback message
        is_hardcoded = (
            "I can help with available rides" in reply or
            "I can help with:" in reply or
            "Available rides:" in reply
        )
        
        print(f"Is hardcoded fallback: {is_hardcoded}")
        print(f"Response: {reply[:200]}...")
        
    except Exception as e:
        print(f"Error: {str(e)}")

print("\n" + "=" * 70)
print("If all responses are different and not the same canned message, the fix worked!")
