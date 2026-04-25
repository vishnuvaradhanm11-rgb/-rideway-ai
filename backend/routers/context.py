from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
from models import User
from routers.auth import get_current_user
from services.context_service import get_passenger_context

router = APIRouter(prefix="/api/context", tags=["Context"])
passenger_router = APIRouter(prefix="/api/passenger", tags=["Context"])


@router.get("/passenger")
def get_passenger_context_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_passenger_context(db, current_user)


@passenger_router.get("/context")
def get_passenger_context_alias(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return get_passenger_context(db, current_user)
