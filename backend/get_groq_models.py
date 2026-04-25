#!/usr/bin/env python
import os
import sys
from dotenv import load_dotenv

# Load .env file
load_dotenv()

from groq import Groq

try:
    api_key = os.getenv('GROQ_API_KEY')
    if not api_key:
        print("GROQ_API_KEY not set")
        sys.exit(1)
    
    client = Groq(api_key=api_key)
    models = client.models.list()
    print("Available Groq models:")
    for model in models.data:
        print(f"  - {model.id}")
except Exception as e:
    print(f"Error: {e}")
    sys.exit(1)
