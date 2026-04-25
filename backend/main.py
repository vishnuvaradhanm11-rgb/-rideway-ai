import logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

from database import engine, Base
from models import Driver, Ride, RideBooking, User, Payment, DriverEarning, Notification
from routers import drivers, rides, bookings, assistant, voice, auth, tracking, payments, admin, notifications, context, driver_portal, ai_chat, api_rides, reviews, public

logger = logging.getLogger(__name__)

# Configure logging
logging.basicConfig(level=logging.DEBUG)


# Create FastAPI app instance
app = FastAPI(
    title="RideWay AI",
    description="AI-Augmented Ride-Sharing Platform — Built with FastAPI, SQLite, and Groq LLM",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Add CORS middleware for frontend access
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create database tables on startup
Base.metadata.create_all(bind=engine)

# Include routers
app.include_router(auth.router)
app.include_router(public.router)
app.include_router(admin.router)
app.include_router(admin.router, prefix="/api")
app.include_router(payments.router)
app.include_router(notifications.router)
app.include_router(tracking.router)
app.include_router(drivers.router)
app.include_router(rides.router)
app.include_router(bookings.router)
app.include_router(assistant.router)
app.include_router(ai_chat.router)
app.include_router(voice.router)
app.include_router(context.router)
app.include_router(driver_portal.router)
app.include_router(api_rides.router)
app.include_router(reviews.router)


@app.get("/", tags=["Health"])
def root():
    """RideWay AI root endpoint."""
    return {
        "message": "RideWay AI is running",
        "docs": "/docs",
        "version": "1.0.0"
    }


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Global exception handler to log all errors"""
    import traceback
    logger.error(f"Exception: {exc}")
    logger.error(f"Traceback: {traceback.format_exc()}")
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc), "type": type(exc).__name__}
    )


@app.on_event("startup")
async def startup_event():
    logger.info("RideWay AI backend started. Visit http://127.0.0.1:8000/docs")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
