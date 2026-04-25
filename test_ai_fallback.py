import requests
import json

BASE_URL = 'http://localhost:8000'

def test_ai_chat(message, user_id=None):
    payload = {
        'message': message,
        'userId': user_id
    }

    try:
        response = requests.post(f'{BASE_URL}/api/ai/chat', json=payload, timeout=10)
        print(f"Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"Reply: {data.get('reply', 'No reply')}")
        else:
            print(f"Error: {response.text}")
    except Exception as e:
        print(f"Request failed: {e}")

print("="*60)
print("TESTING RULE-BASED AI FALLBACK")
print("="*60)

# Test 1: Available rides query
print("\n1. Testing 'available rides' query:")
test_ai_chat("What rides are available today?")

# Test 2: Booking query (no user)
print("\n2. Testing 'my bookings' query (no user):")
test_ai_chat("Show my bookings")

# Test 3: Cancellation help
print("\n3. Testing 'cancel booking' query:")
test_ai_chat("How do I cancel a booking?")

# Test 4: Payment help
print("\n4. Testing 'payment' query:")
test_ai_chat("How does payment work?")

# Test 5: General help
print("\n5. Testing 'help' query:")
test_ai_chat("What can you help me with?")

# Test 6: Unknown query
print("\n6. Testing unknown query:")
test_ai_chat("Tell me about the weather")

print("\n" + "="*60)
print("TEST COMPLETE")
print("="*60)