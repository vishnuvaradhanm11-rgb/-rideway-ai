import requests
import os
import logging
import functools
from typing import Optional
from math import radians, cos, sin, asin, sqrt

logger = logging.getLogger(__name__)

OPENCAGE_API_KEY = os.getenv("OPENCAGE_API_KEY")
BASE_URL = "https://api.opencagedata.com/geocode/v1/json"

# Hardcoded coordinates for Tamil Nadu towns/cities (exact-match only)
TAMIL_NADU_CITIES = {
    "chennai": [13.0827, 80.2707],
    "coimbatore": [11.0168, 76.9558],
    "madurai": [9.9252, 78.1198],
    "salem": [11.6643, 78.1460],
    "trichy": [10.7905, 78.7047],
    "tiruchirappalli": [10.7905, 78.7047],
    "tiruppur": [11.1085, 77.3411],
    "erode": [11.3410, 77.7172],
    "namakkal": [11.2189, 78.1674],
    "komarapalaym": [11.4394, 77.6986],
    "komarapalayam": [11.4394, 77.6986],
    "bhavani": [11.4478, 77.6832],
    "rasipuram": [11.4616, 78.1860],
    "thiruchengode": [11.3781, 77.8942],
    "perambur": [13.1185, 80.2347],
    "ambattur": [13.0983, 80.1647],
    "dindigul": [10.3624, 77.9695],
    "thanjavur": [10.7870, 79.1378],
    "tirunelveli": [8.7139, 77.7567],
    "nagercoil": [8.1833, 77.4119],
    "kanyakumari": [8.0883, 77.5385],
    "villupuram": [11.9396, 79.4909],
    "hosur": [12.7409, 77.8253],
    "ooty": [11.4102, 76.6950],
    "vellore": [12.9165, 79.1325],
    "pondicherry": [11.9139, 79.8145],
    "puducherry": [11.9139, 79.8145],
    "pondy": [11.9139, 79.8145],
    # Case-insensitive variants
    "chennai, tamil nadu": [13.0827, 80.2707],
    "coimbatore, tamil nadu": [11.0168, 76.9558],
    "madurai, tamil nadu": [9.9252, 78.1198],
    "salem, tamil nadu": [11.6643, 78.1460],
    "tiruchirappalli, tamil nadu": [10.7905, 78.7047],
    "tiruppur, tamil nadu": [11.1085, 77.3411],
    "erode, tamil nadu": [11.3410, 77.7172],
    "namakkal, tamil nadu": [11.2189, 78.1674],
    "komarapalaym, tamil nadu": [11.4459, 77.6927],
    "komarapalayam, tamil nadu": [11.4459, 77.6927],
    "rasipuram, tamil nadu": [11.4616, 78.1860],
    "thiruchengode, tamil nadu": [11.3781, 77.8942],
    "perambur, tamil nadu": [13.1185, 80.2347],
    "ambattur, tamil nadu": [13.0983, 80.1647],
    "dindigul, tamil nadu": [10.3624, 77.9695],
    "thanjavur, tamil nadu": [10.7870, 79.1378],
    "tirunelveli, tamil nadu": [8.7139, 77.7567],
    "nagercoil, tamil nadu": [8.1833, 77.4119],
    "kanyakumari, tamil nadu": [8.0883, 77.5385],
    "villupuram, tamil nadu": [11.9396, 79.4909],
    "hosur, tamil nadu": [12.7409, 77.8253],
    "ooty, tamil nadu": [11.4102, 76.6950],
    "vellore, tamil nadu": [12.9165, 79.1325],
    "pondicherry, tamil nadu": [11.9139, 79.8145],
    "puducherry, tamil nadu": [11.9139, 79.8145],
}


def get_hardcoded_coordinates(location_name: str) -> Optional[tuple]:
    """
    Get hardcoded coordinates for Tamil Nadu cities.
    
    Args:
        location_name: Name of the location (case-insensitive)
    
    Returns:
        tuple of (lat, lng) or None if not found
    """
    location_lower = location_name.lower().strip()
    if location_lower in TAMIL_NADU_CITIES:
        lat, lng = TAMIL_NADU_CITIES[location_lower]
        return lat, lng
    
    # Try to match city name without state suffix
    for city_key, coords in TAMIL_NADU_CITIES.items():
        if city_key.endswith(", tamil nadu"):
            city_name = city_key.replace(", tamil nadu", "")
            if location_lower == city_name or location_lower.startswith(city_name + " "):
                return coords[0], coords[1]
    
    return None


# Cache decorator for geocoding results
@functools.lru_cache(maxsize=200)
def _cached_geocode(location_name: str) -> Optional[dict]:
    """Cached geocoding to avoid repeated API calls."""
    # First try hardcoded coordinates for Tamil Nadu cities
    hardcoded_coords = get_hardcoded_coordinates(location_name)
    if hardcoded_coords:
        lat, lng = hardcoded_coords
        return {
            "lat": lat,
            "lng": lng,
            "formatted": f"{location_name.title()}, Tamil Nadu, India",
            "city": location_name
        }
    
    logger.warning(
        "Location not in hardcoded table; skipping geocoding to avoid fuzzy matches: %s",
        location_name
    )
    return None


def geocode_location(location_name: str) -> Optional[dict]:
    """
    Geocode a location name to latitude and longitude.
    Results are cached to avoid repeated API calls.
    
    Args:
        location_name: Name of the location (e.g., "Coimbatore", "Chennai")
    
    Returns:
        dict with keys: lat, lng, formatted, city
        or None if geocoding fails
    """
    return _cached_geocode(location_name)


def geocode_ride_endpoints(pickup: str, dropoff: str) -> dict:
    """
    Geocode both pickup and dropoff locations for a ride.
    
    Args:
        pickup: Pickup location name
        dropoff: Dropoff location name
    
    Returns:
        dict with keys: pickup_lat, pickup_lng, dropoff_lat, dropoff_lng
        All values are float or None if geocoding fails
    """
    pickup_data = geocode_location(pickup)
    dropoff_data = geocode_location(dropoff)

    return {
        "pickup_lat": pickup_data.get("lat") if pickup_data else None,
        "pickup_lng": pickup_data.get("lng") if pickup_data else None,
        "dropoff_lat": dropoff_data.get("lat") if dropoff_data else None,
        "dropoff_lng": dropoff_data.get("lng") if dropoff_data else None
    }


def get_distance_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """
    Calculate distance between two coordinates using Haversine formula.
    
    Args:
        lat1, lng1: First coordinate (latitude, longitude in degrees)
        lat2, lng2: Second coordinate (latitude, longitude in degrees)
    
    Returns:
        Distance in kilometers (rounded to 1 decimal place)
    """
    # Convert decimal degrees to radians
    lat1, lng1, lat2, lng2 = map(radians, [lat1, lng1, lat2, lng2])

    # Haversine formula
    dlat = lat2 - lat1
    dlng = lng2 - lng1
    a = sin(dlat / 2) ** 2 + cos(lat1) * cos(lat2) * sin(dlng / 2) ** 2
    c = 2 * asin(sqrt(a))
    r = 6371  # Radius of Earth in kilometers
    distance = c * r

    return round(distance, 1)


def estimate_fare(
    pickup: str,
    dropoff: str,
    base_fare: float = 50.0,
    per_km_rate: float = 8.0
) -> Optional[float]:
    """
    Estimate fare between two locations.
    
    Formula: base_fare + (distance_km * per_km_rate)
    
    Args:
        pickup: Pickup location name
        dropoff: Dropoff location name
        base_fare: Base fare in rupees (default: 50.0)
        per_km_rate: Rate per kilometer in rupees (default: 8.0)
    
    Returns:
        Estimated fare in rupees (rounded to 2 decimal places)
        or None if geocoding fails
    """
    endpoints = geocode_ride_endpoints(pickup, dropoff)

    # Check if all coordinates are available
    if not all([endpoints["pickup_lat"], endpoints["pickup_lng"],
                endpoints["dropoff_lat"], endpoints["dropoff_lng"]]):
        logger.warning(f"Could not geocode endpoints for fare estimation: {pickup} -> {dropoff}")
        return None

    try:
        distance = get_distance_km(
            endpoints["pickup_lat"],
            endpoints["pickup_lng"],
            endpoints["dropoff_lat"],
            endpoints["dropoff_lng"]
        )

        fare = base_fare + (distance * per_km_rate)
        return round(fare, 2)

    except Exception as e:
        logger.error(f"Error calculating fare for {pickup} -> {dropoff}: {str(e)}")
        return None


def reverse_geocode(lat: float, lng: float) -> Optional[str]:
    """
    Convert latitude and longitude to a human-readable address.
    
    Args:
        lat: Latitude
        lng: Longitude
    
    Returns:
        Formatted address string or None if reverse geocoding fails
    """
    if not OPENCAGE_API_KEY:
        logger.warning("OPENCAGE_API_KEY not set. Reverse geocoding disabled.")
        return None

    try:
        params = {
            "q": f"{lat}+{lng}",
            "key": OPENCAGE_API_KEY,
            "limit": 1,
            "no_annotations": 1
        }
        response = requests.get(BASE_URL, params=params, timeout=5)
        response.raise_for_status()

        data = response.json()
        if data.get("results") and len(data["results"]) > 0:
            return data["results"][0].get("formatted", None)
        else:
            logger.warning(f"No reverse geocoding results for {lat}, {lng}")
            return None

    except requests.exceptions.RequestException as e:
        logger.error(f"Reverse geocoding API error for ({lat}, {lng}): {str(e)}")
        return None
    except (KeyError, ValueError) as e:
        logger.error(f"Error parsing reverse geocoding response: {str(e)}")
        return None
