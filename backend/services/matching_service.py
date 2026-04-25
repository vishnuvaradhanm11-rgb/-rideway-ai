import numpy as np
import logging

logger = logging.getLogger(__name__)

# Don't load model at import time to avoid multiprocessing issues
MODEL_AVAILABLE = False
model = None


def cosine_similarity(vec1: np.ndarray, vec2: np.ndarray) -> float:
    """Compute cosine similarity between two vectors."""
    dot_product = np.dot(vec1, vec2)
    norm1 = np.linalg.norm(vec1)
    norm2 = np.linalg.norm(vec2)
    
    if norm1 == 0 or norm2 == 0:
        return 0.0
    
    return dot_product / (norm1 * norm2)


def is_route_match(user_input: str, ride_location: str) -> bool:
    """
    Check if user input matches ride location using strict matching.
    For location names, exact (case-insensitive) match is required.
    Semantic similarity is too permissive for locations (e.g., Mumbai vs Chennai).
    
    Args:
        user_input: User-provided location (e.g., "Coimbatore")
        ride_location: Ride location from database (e.g., "Coimbatore")
    
    Returns:
        True if exact match (case-insensitive), False otherwise
    """
    user_clean = user_input.lower().strip()
    location_clean = ride_location.lower().strip()
    
    # Exact match only (case-insensitive)
    # For location matching in ride-sharing, we should NOT use semantic similarity
    # as it can match different cities (e.g., Mumbai and Chennai with similarity >= 0.60)
    return user_clean == location_clean


def find_best_matching_rides(rides: list, user_pickup: str, user_dropoff: str) -> list:
    """
    Find rides matching user's pickup and dropoff locations, scored by route match quality.
    
    Args:
        rides: List of Ride objects from database
        user_pickup: User's desired pickup location
        user_dropoff: User's desired dropoff location
    
    Returns:
        List of dicts: [{"ride": ride_obj, "score": float, "pickup_match": bool, "dropoff_match": bool}, ...]
        Filtered by score > 0 and available_seats > 0, sorted by score descending
    """
    matched_rides = []
    
    for ride in rides:
        pickup_match = is_route_match(user_pickup, ride.pickup)
        dropoff_match = is_route_match(user_dropoff, ride.dropoff)
        
        score = (1.0 if pickup_match else 0.0) + (1.0 if dropoff_match else 0.0)
        
        # Only include rides with at least one match and available seats
        if score > 0 and ride.available_seats > 0:
            matched_rides.append({
                "ride": ride,
                "score": score,
                "pickup_match": pickup_match,
                "dropoff_match": dropoff_match
            })
    
    # Sort by score descending (best matches first)
    return sorted(matched_rides, key=lambda x: x["score"], reverse=True)
