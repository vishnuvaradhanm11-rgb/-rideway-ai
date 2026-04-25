import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import Base, get_db
from main import app

# Test database configuration
TEST_DATABASE_URL = "sqlite:///./test_rideway.db"

# Create test engine
test_engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False}
)

# Create test session factory
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


@pytest.fixture(scope="session")
def engine():
    """Session-scoped test database engine."""
    # Create all tables
    Base.metadata.create_all(bind=test_engine)
    yield test_engine
    # Drop all tables after all tests
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture(autouse=True)
def db_session(engine):
    """Function-scoped test database session with rollback isolation."""
    connection = test_engine.connect()
    transaction = connection.begin()
    session = TestingSessionLocal(bind=connection)
    
    yield session
    
    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def client(db_session):
    """FastAPI test client with overridden get_db dependency."""
    def override_get_db():
        yield db_session
    
    app.dependency_overrides[get_db] = override_get_db
    
    yield TestClient(app)
    
    app.dependency_overrides.clear()


@pytest.fixture
def seed_driver(client):
    """Create a test driver."""
    response = client.post(
        "/drivers/",
        json={
            "name": "Test Driver",
            "phone": "1234567890",
            "vehicle_type": "Sedan"
        }
    )
    assert response.status_code == 201
    return response.json()


@pytest.fixture
def seed_ride(client, seed_driver):
    """Create a test ride."""
    response = client.post(
        "/rides/",
        json={
            "driver_name": seed_driver["name"],
            "pickup": "Coimbatore",
            "dropoff": "Chennai",
            "total_seats": 2,
            "departure_time": "2026-04-27T08:00:00",
            "fare_estimate": 450.0
        }
    )
    assert response.status_code == 201
    return response.json()
