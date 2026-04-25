from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List
from enum import Enum


# ============ Enums ============
class VehicleType(str, Enum):
    SEDAN = "Sedan"
    SUV = "SUV"
    HATCHBACK = "Hatchback"
    AUTO = "Auto"
    BIKE = "Bike"


# ============ Driver Schemas ============
class DriverCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    phone: str = Field(..., min_length=10, max_length=15)
    vehicle_type: VehicleType


class DriverOut(BaseModel):
    id: int
    name: str
    phone: str
    vehicle_type: str
    created_at: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


# ============ Ride Schemas ============
class RideCreate(BaseModel):
    driver_name: str = Field(..., min_length=1, max_length=100)
    pickup: str = Field(..., min_length=1, max_length=200)
    dropoff: str = Field(..., min_length=1, max_length=200)
    pickup_lat: Optional[float] = None
    pickup_lng: Optional[float] = None
    dropoff_lat: Optional[float] = None
    dropoff_lng: Optional[float] = None
    total_seats: int = Field(..., ge=1, le=8)
    departure_time: str = Field(..., description="ISO format datetime string")
    fare_estimate: Optional[float] = Field(None, ge=0)
    vehicle_type: str = Field("Car", min_length=1, max_length=50)


class RideOut(BaseModel):
    id: int
    driver_name: str
    pickup: str
    dropoff: str
    pickup_lat: Optional[float] = None
    pickup_lng: Optional[float] = None
    dropoff_lat: Optional[float] = None
    dropoff_lng: Optional[float] = None
    total_seats: int
    available_seats: int
    departure_time: str
    fare_estimate: Optional[float] = None
    vehicle_type: Optional[str] = "Car"
    status: Optional[str] = "active"
    created_at: Optional[str] = None
    avg_rating: Optional[float] = None
    review_count: Optional[int] = 0

    model_config = ConfigDict(from_attributes=True)


# ============ Booking Schemas ============
class BookingCreate(BaseModel):
    user_name: str = Field(..., min_length=1, max_length=100)
    pickup: str = Field(..., min_length=1, max_length=200)
    dropoff: str = Field(..., min_length=1, max_length=200)


class BookingOut(BaseModel):
    id: int
    ride_id: int
    user_name: str
    pickup: Optional[str] = None
    dropoff: Optional[str] = None
    booked_at: Optional[str] = None
    payment_status: Optional[str] = None
    payment_amount: Optional[float] = None
    payment_id: Optional[int] = None
    ride_status: Optional[str] = "booked"
    ride_started_at: Optional[str] = None
    ride_completed_at: Optional[str] = None
    driver_name: Optional[str] = None
    review_exists: Optional[bool] = False
    review_rating: Optional[float] = None
    review_comment: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


# ============ Chat Schemas ============
class ChatMessage(BaseModel):
    role: str = Field(..., description="'user' or 'assistant'")
    content: str = Field(..., min_length=1)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    history: List[ChatMessage] = Field(default_factory=list)
    session_id: str = Field(default="default", max_length=100)
    system_prompt_prefix: Optional[str] = Field(default=None, max_length=6000)


class ChatResponse(BaseModel):
    reply: str
    intent: str
    action: Optional[str] = None
    data: Optional[dict] = None


# ============ Voice Schemas ============
class VoiceResponse(BaseModel):
    transcript: str
    reply: str
    audio_available: bool


# ============ Analytics Schemas ============
class AnalyticsSummary(BaseModel):
    total_rides: int
    total_bookings: int
    booking_success_rate: float = Field(..., ge=0, le=1)
    available_seats_remaining: int
    top_pickup_cities: List[dict]
    top_dropoff_cities: List[dict]


# ============ Error Schemas ============
class ErrorResponse(BaseModel):
    detail: str = Field(..., min_length=1)
