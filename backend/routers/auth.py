from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from passlib.context import CryptContext
from jose import JWTError, jwt
from datetime import datetime, timedelta
from typing import Optional, Literal
from pydantic import BaseModel, Field

from database import get_db
from models import User, Driver
import os

# ================= CONFIG =================
SECRET_KEY = os.getenv("SECRET_KEY", "rideway-ai-secret-key-change-in-production-2026")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 hours

# Use pbkdf2_sha256 for new hashes, while still supporting existing bcrypt hashes.
pwd_context = CryptContext(schemes=["pbkdf2_sha256", "bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

router = APIRouter(prefix="/auth", tags=["Authentication"])


# ================= SCHEMAS =================
class UserRegister(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., min_length=5)
    phone: Optional[str] = Field(None, min_length=8, max_length=20)
    password: str = Field(..., min_length=6)
    role: Literal["driver", "passenger", "admin"] = Field(...)

class UserLogin(BaseModel):
    email: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    name: str
    user_id: int

class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str
    is_approved: bool
    driver_verified: bool
    verification_status: str
    created_at: str

    class Config:
        from_attributes = True


# ================= PASSWORD =================
def get_password_hash(password: str) -> str:
    try:
        return pwd_context.hash(password)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Password must be shorter than 72 bytes") from exc

def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return pwd_context.verify(plain_password, hashed_password)
    except ValueError:
        return False


# ================= JWT =================
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    credentials_exception = HTTPException(
        status_code=401,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email = payload.get("sub")
        if not email:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise credentials_exception

    return user


# ================= ROUTES =================

@router.post("/register", response_model=UserOut, status_code=201)
def register(user_data: UserRegister, db: Session = Depends(get_db)):
    print(f"[AUTH ROUTE] /auth/register called for email={user_data.email} role={user_data.role}")

    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(400, "Email already registered")

    # Only one admin allowed
    if user_data.role == "admin":
        if db.query(User).filter(User.role == "admin").first():
            raise HTTPException(403, "Admin already exists")

    is_approved = user_data.role == "passenger"
    driver_verified = user_data.role != "driver"
    verification_status = "pending_verification" if user_data.role == "driver" else "verified"

    hashed_password = get_password_hash(user_data.password)

    db_user = User(
        name=user_data.name,
        email=user_data.email,
        phone=user_data.phone,
        hashed_password=hashed_password,
        role=user_data.role,
        is_active=True,
        is_approved=is_approved,
        driver_verified=driver_verified,
        verification_status=verification_status
    )

    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    # Create Driver record if registering as driver
    if user_data.role == "driver":
        driver_record = Driver(
            user_id=db_user.id,
            name=user_data.name,
            phone=user_data.phone or "0000000000",
            vehicle_type="Sedan",
            is_approved=False,
            driver_verified=False
        )
        db.add(driver_record)
        db.commit()

    return db_user


@router.post("/login", response_model=Token)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    print(f"[AUTH ROUTE] /auth/login called for email={credentials.email}")

    user = db.query(User).filter(User.email == credentials.email).first()
    if not user:
        raise HTTPException(401, "Invalid credentials")

    if not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(401, "Invalid credentials")

    if not user.is_active:
        raise HTTPException(403, "User disabled")

    if user.role == "driver" and not user.driver_verified:
        raise HTTPException(403, "Driver verification pending")
    if user.role == "driver" and not user.is_approved:
        raise HTTPException(403, "Driver not approved")

    access_token = create_access_token(
        data={"sub": user.email, "role": user.role, "user_id": user.id}
    )

    return Token(
        access_token=access_token,
        token_type="bearer",
        role=user.role,
        name=user.name,
        user_id=user.id
    )


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/logout")
def logout():
    return {"message": "Logged out successfully"}


@router.post("/refresh-token", response_model=Token)
def refresh_token(current_user: User = Depends(get_current_user)):

    access_token = create_access_token(
        data={"sub": current_user.email, "role": current_user.role, "user_id": current_user.id}
    )

    return Token(
        access_token=access_token,
        token_type="bearer",
        role=current_user.role,
        name=current_user.name,
        user_id=current_user.id
    )