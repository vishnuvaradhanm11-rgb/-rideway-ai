from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from database import get_db
from models import Driver
from schemas import DriverCreate, DriverOut

router = APIRouter(prefix="/drivers", tags=["Drivers"])


@router.post("/", response_model=DriverOut, status_code=201)
def create_driver(driver_data: DriverCreate, db: Session = Depends(get_db)):
    """
    Create a new driver.
    Prevents duplicate phone numbers.
    """
    # Check if driver with same phone already exists
    existing_driver = db.query(Driver).filter(Driver.phone == driver_data.phone).first()
    if existing_driver:
        raise HTTPException(status_code=400, detail="Driver with this phone already exists")
    
    # Create new driver
    driver = Driver(**driver_data.model_dump())
    db.add(driver)
    db.commit()
    db.refresh(driver)
    
    return driver


@router.get("/", response_model=List[DriverOut])
def list_drivers(db: Session = Depends(get_db)):
    """
    List all drivers.
    """
    drivers = db.query(Driver).all()
    return drivers


@router.get("/{driver_id}", response_model=DriverOut)
def get_driver(driver_id: int, db: Session = Depends(get_db)):
    """
    Get a single driver by ID.
    """
    driver = db.query(Driver).filter(Driver.id == driver_id).first()
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    
    return driver
