import json
import logging
import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

logger = logging.getLogger(__name__)

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
MODEL = "llama3-8b-8192"


def get_client():
    if not GROQ_API_KEY:
        return None
    try:
        return Groq(api_key=GROQ_API_KEY)
    except Exception as e:
        logger.error(f"Failed to initialize Groq client: {e}")
        return None


def build_context_prompt(context_data: dict | None, system_prompt_prefix: str | None = None) -> str:
    if system_prompt_prefix:
        return system_prompt_prefix
    if not context_data:
        return ""
    try:
        context_json = json.dumps(context_data, ensure_ascii=True)
        return (
            "You are RideWay AI. Here is real-time data for this user: "
            f"{context_json}. Answer only based on this data. Do not guess or invent information."
        )
    except Exception:
        return ""

def classify_intent(message: str, *args, **kwargs) -> str:
    client = get_client()
    if not client:
        return 'UNCLEAR'

    try:
        resp = client.chat.completions.create(
            model='llama3-8b-8192',
            messages=[
                {'role': 'system', 'content': 'Classify the user message for a ride-sharing app. Return ONLY one word: LIST_RIDES, BOOK_RIDE, MY_BOOKINGS, CANCEL_RIDE, PROVIDE_INFO, or UNCLEAR. Return UNCLEAR for anything not related to rides or travel.'},
                {'role': 'user', 'content': message}
            ],
            max_tokens=10,
            temperature=0
        )
        return resp.choices[0].message.content.strip().upper()
    except Exception as e:
        logger.error(f'classify_intent error: {e}')
        return 'UNCLEAR'


def extract_entities(message: str, *args, **kwargs) -> dict:
    client = get_client()
    if not client:
        return {}

    try:
        resp = client.chat.completions.create(
            model='llama3-8b-8192',
            messages=[
                {'role': 'system', 'content': 'Extract travel details from the message. Return ONLY valid JSON with keys: pickup (city name or null), dropoff (city name or null), user_name (person name or null). No markdown, no explanation.'},
                {'role': 'user', 'content': message}
            ],
            max_tokens=100,
            temperature=0
        )
        raw = resp.choices[0].message.content.strip()
        return json.loads(raw)
    except Exception as e:
        logger.error(f'extract_entities error: {e}')
        return {}


def generate_response(intent: str, entities: dict, rides_data: list, message: str) -> str:
    client = get_client()
    if not client:
        return 'AI service unavailable. Please check your Groq API key in the .env file.'

    if not rides_data:
        rides_text = 'No rides currently available in the system.'
    else:
        rides_text = '\n'.join([
            f"Ride #{r.get('id')}: {r.get('pickup', '?')} to {r.get('dropoff', '?')}, "
            f"{r.get('available_seats', 0)} seats available, "
            f"fare ₹{r.get('fare_estimate', 'N/A')}, "
            f"departs {r.get('departure_time', 'TBD')}, "
            f"driver {r.get('driver_name', 'Unknown')}"
            for r in rides_data
        ])

    system_prompt = f"""You are RideWay AI, a helpful assistant for a South India carpooling platform.

CURRENT RIDES IN THE SYSTEM:
{rides_text}

YOUR RULES:
1. Answer ONLY questions about rides, bookings, travel, payments, and the RideWay platform.
2. For off-topic questions like "who is Kumar" or general knowledge, say exactly: "I only help with ride bookings and travel on RideWay."
3. When asked about available rides, list the actual rides above with their real details.
4. When asked about bookings, explain the passenger must check the My Bookings tab.
5. When asked about payments, explain the escrow system: passenger pays, money held, released to driver after ride completes.
6. Keep all answers under 3 sentences.
7. Never make up rides or prices not listed above.
8. If no rides match what the user wants, say so clearly."""

    try:
        resp = client.chat.completions.create(
            model='llama3-8b-8192',
            messages=[
                {'role': 'system', 'content': system_prompt},
                {'role': 'user', 'content': message}
            ],
            max_tokens=200,
            temperature=0.1
        )
        return resp.choices[0].message.content.strip()
    except Exception as e:
        logger.error(f'generate_response error: {e}')
        return 'I am having trouble right now. Please try again in a moment.'


def generate_voice_response(
    intent: str,
    entities: dict,
    context: list = None,
    rides_data: list = None,
    action_result: str = None,
    context_data: dict | None = None,
    original_message: str | None = None,
    system_prompt_prefix: str | None = None
) -> str:
    """
    Generate a voice-friendly response from the AI assistant.
    
    Args:
        intent: Classified intent
        entities: Extracted entities dict
        context: Previous messages for context
        rides_data: List of available rides to mention
        action_result: Result of any booking/cancellation action
    
    Returns:
        Voice-friendly response text (short sentences, no markdown)
    """
    if context is None:
        context = []
    if rides_data is None:
        rides_data = []
    
    client = get_client()
    if client is None:
        logger.warning("GROQ_API_KEY not set, returning default response")
        return "I'm having trouble right now. Please try again."

    if intent == "UNCLEAR":
        return "I can help with rides, bookings, payments, cancellations, and travel questions. What can I help you with?"

    if intent == "LIST_RIDES" and not rides_data:
        return "No rides available right now. Drivers post new rides daily."

    context_rides = context_data.get("availableRides") if context_data else None
    if isinstance(context_rides, list) and context_rides:
        rides_data = context_rides

    pickup = (entities or {}).get("pickup")
    dropoff = (entities or {}).get("dropoff")
    if intent == "BOOK_RIDE" and pickup and dropoff:
        matching_rides = [
            ride for ride in rides_data
            if str(pickup).lower() in str(ride.get("pickup", "")).lower()
            and str(dropoff).lower() in str(ride.get("dropoff", "")).lower()
        ]
        if not matching_rides:
            return (
                f"I don't see a direct {pickup} to {dropoff} ride available right now. "
                "Would you like me to show all available rides?"
            )
    
    context_prompt = build_context_prompt(context_data, system_prompt_prefix)
    base_system_prompt = (
        "You are RideWay AI, a helpful assistant for a carpooling platform. "
        "Help users with: finding rides, booking seats, checking their bookings, payment status, cancellations, "
        "how the platform works, and general travel queries. For questions completely unrelated to travel or RideWay, "
        "politely redirect. Use the user data provided to give specific, accurate answers. "
        "Rules: "
        "1. If intent is LIST_RIDES and rides_data is provided: mention specific routes from the data "
        "2. If rides_data is empty: say 'No rides available right now. Drivers post new rides daily.' "
        "3. Keep responses under 2 sentences "
        "4. Never make up ride information not in rides_data"
    )
    system_prompt = f"{context_prompt}\n\n{base_system_prompt}" if context_prompt else base_system_prompt
    
    # Build rides summary from first 3 rides
    rides_summary = ""
    if rides_data:
        rides_summary = "Available rides: "
        for ride in rides_data[:3]:
            # Use driver_name (correct field in new schema)
            driver_name = ride.get('driver_name', 'Driver')
            pickup = ride.get('pickup', '?')
            dropoff = ride.get('dropoff', '?')
            seats = ride.get('available_seats', '?')
            departure = ride.get('departure_time', '?')
            fare = ride.get('fare_estimate', 'N/A')
            
            rides_summary += f"{driver_name}: {pickup}→{dropoff}, {seats} seats, "
            rides_summary += f"departs {departure}, fare ₹{fare}. "
    
    user_content = (
        f"Intent: {intent}\n"
        f"Entities: {json.dumps(entities)}\n"
        f"Available rides: {rides_summary if rides_summary else 'None'}\n"
        f"User said: {original_message or ''}\n"
        f"Action result: {action_result if action_result else 'none'}"
    )
    
    try:
        response = client.chat.completions.create(
            model=MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_content}
            ],
            max_tokens=150,
            temperature=0.7
        )
        
        reply = response.choices[0].message.content.strip()
        logger.info(f"Generated response: {reply}")
        return reply
    except Exception as e:
        logger.error(f"Error in generate_voice_response: {str(e)}")
        return "I'm having trouble right now. Please try again."


def process_booking_intent(
    message: str,
    history: list = None,
    available_rides: list = None,
    session_id: str = 'default',
    context_data: dict | None = None,
    system_prompt_prefix: str | None = None
) -> dict:
    if history is None:
        history = []
    if available_rides is None:
        available_rides = []

    try:
        intent = classify_intent(message)
        entities = extract_entities(message)
        reply = generate_response(intent, entities, available_rides, message)
        return {'intent': intent, 'entities': entities, 'reply': reply, 'session_id': session_id}
    except Exception as e:
        logger.error(f'process_booking_intent error: {e}')
        return {'intent': 'UNCLEAR', 'entities': {}, 'reply': 'I am having trouble. Please try again.', 'session_id': session_id}
