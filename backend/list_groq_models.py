#!/usr/bin/env python
from groq import Groq
import os

try:
    client = Groq(api_key=os.getenv('GROQ_API_KEY'))
    models = client.models.list()
    print("Available Groq models:")
    for model in models.data:
        print(f"  - {model.id}")
except Exception as e:
    print(f"Error listing models: {e}")
