#!/usr/bin/env python
import requests
import json
import sys

# Test chat endpoint
try:
    response = requests.post(
        'http://localhost:8000/assistant/chat',
        json={'message': 'what rides are available', 'history': [], 'session_id': 'test'},
        headers={'Content-Type': 'application/json'},
        timeout=10
    )
    print('Status:', response.status_code)
    print('Response:')
    print(json.dumps(response.json(), indent=2))
except Exception as e:
    print('Error:', str(e))
    sys.exit(1)
