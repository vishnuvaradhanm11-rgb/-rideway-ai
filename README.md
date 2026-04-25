# RideWay — Smart Carpooling Platform

RideWay is a full-stack carpooling application connecting drivers and passengers across South India. Built with FastAPI, React, SQLite, and AI-powered recommendations using Groq API.

## 🚀 Overview

RideWay is a comprehensive ride-sharing platform featuring:
- **Smart Matching**: AI-powered ride recommendations
- **Real-time Tracking**: Live GPS tracking for active rides
- **Payment Integration**: Secure payment processing with wallet support
- **Multi-role System**: Driver, Passenger, and Admin portals
- **Voice Assistant**: AI chatbot for natural language queries
- **Analytics Dashboard**: Real-time metrics and analytics

## 🛠️ Tech Stack

| Component | Technology |
|-----------|-----------|
| **Backend** | FastAPI + Python 3.9+ |
| **Database** | SQLite + Alembic (migrations) |
| **Frontend** | React 18 + Axios |
| **AI/LLM** | Groq API with fallback logic |
| **SDK** | Auto-generated via OpenAPI Generator CLI |
| **Maps** | Leaflet.js + OpenStreetMap |

## 📋 Prerequisites

- **Python**: 3.9 or higher
- **Node.js**: 16 LTS or higher
- **npm**: 8.0+
- **sqlite3**: Command-line tool (optional, for manual database operations)

## ⚡ Quick Start

### 1. Clone & Setup

```bash
git clone https://github.com/vishnuvaradhanm11-rgb/-rideway-ai.git
cd rideway-ai
```

### 2. Automatic Setup (Recommended)

```bash
# Windows
setupdev.bat

# macOS/Linux
bash setup.sh  # or manually run commands below
```

### 3. Manual Setup

```bash
# Create virtual environment
python -m venv env

# Activate it
# Windows:
env\Scripts\activate
# macOS/Linux:
source env/bin/activate

# Install dependencies
pip install -r backend/requirements.txt
cd frontend && npm install && cd ..

# Run migrations
cd backend
python -m alembic upgrade head

# Seed sample data (optional)
sqlite3 rideway.db < seed_data.sql
cd ..
```

### 4. Start the Application

```bash
# Automatic (opens both servers)
runapplication.bat

# OR manually in separate terminals:

# Terminal 1 - Backend
cd backend
python main.py

# Terminal 2 - Frontend
cd frontend
npm start
```

## 📱 Access the Application

| Portal | URL | Default Credentials |
|--------|-----|-------------------|
| **Frontend (Passenger)** | http://localhost:3000 | `vishnu@gmail.com` / `pass123` |
| **Frontend (Driver)** | http://localhost:3000 | `dheeraj@gmail.com` / `pass123` |
| **Admin Dashboard** | http://localhost:3000 | `admin@rideway.ai` / `admin123` |
| **API Docs (Swagger)** | http://localhost:8000/docs | (auto-generated) |
| **ReDoc** | http://localhost:8000/redoc | (auto-generated) |

## 🧪 Running Tests

```bash
# Run all unit tests
cd backend
pytest tests/ -v

# Run specific test file
pytest tests/test_main.py -v

# Run with coverage
pytest tests/ --cov=.
```

## 📊 Project Structure

```
rideway-ai/
├── backend/
│   ├── main.py                    # FastAPI app entry point
│   ├── models.py                  # SQLAlchemy ORM models
│   ├── schemas.py                 # Pydantic request/response schemas
│   ├── database.py                # Database configuration
│   ├── requirements.txt
│   ├── alembic/                   # Database migrations
│   ├── routers/                   # API route handlers
│   │   ├── auth.py               # Authentication
│   │   ├── drivers.py            # Driver endpoints
│   │   ├── rides.py              # Ride management
│   │   ├── bookings.py           # Booking logic
│   │   ├── payments.py           # Payment processing
│   │   ├── ai_chat.py            # AI assistant
│   │   ├── tracking.py           # Live tracking
│   │   └── ...                   # Other routers
│   ├── services/                  # Business logic
│   │   ├── booking_service.py    # Booking operations
│   │   ├── ai_service.py         # AI/LLM integration
│   │   ├── payment_service.py    # Payment workflows
│   │   └── ...                   # Other services
│   ├── tests/                     # Unit tests
│   │   ├── conftest.py           # Pytest fixtures
│   │   ├── test_main.py          # Core functionality tests
│   │   └── ...                   # Other tests
│   ├── seed_data.sql             # Sample database data
│   └── alembic.ini               # Alembic configuration
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── components/
│   │   ├── pages/
│   │   └── ...
│   ├── package.json
│   └── README.md
├── ride_sdk/                      # Generated Python SDK
├── setupdev.bat                   # Setup script
├── runapplication.bat             # Launch script
└── README.md                      # This file
```

## 🔑 API Endpoints (Core)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| **POST** | `/auth/register` | User registration | ❌ |
| **POST** | `/auth/login` | User login | ❌ |
| **POST** | `/drivers/` | Register as driver | ✅ |
| **POST** | `/rides/` | Offer a new ride | ✅ |
| **GET** | `/rides/` | List available rides | ❌ |
| **POST** | `/rides/{id}/book` | Book a seat on a ride | ✅ |
| **POST** | `/rides/{id}/cancel/{booking_id}` | Cancel booking | ✅ |
| **GET** | `/rides/{id}/tracking` | Get live ride tracking | ✅ |
| **POST** | `/payments/create` | Initialize payment | ✅ |
| **POST** | `/assistant/chat` | AI chat endpoint | ✅ |
| **GET** | `/admin/analytics` | Admin analytics | ✅ Admin |

## 🤖 AI Features

### Smart Ride Matching
- Rule-based matching with Groq LLM fallback
- Considers distance, timing, and preferences
- Real-time recommendations

### Voice Assistant
- Natural language queries
- Ride search & booking
- Payment status inquiries
- Groq API with fallback logic

### Demand Forecasting
- Predicts ride demand by location/time
- Optimizes driver distribution

## 💳 Payment System

- **Wallet Integration**: Add/withdraw funds
- **Booking Payments**: Hold during booking, release on completion
- **Driver Settlements**: Automatic earnings calculation
- **Refund Processing**: Handle cancellations

## 🔐 Security

- JWT authentication with expiration
- Password hashing (bcrypt)
- CORS protection
- SQL injection prevention (SQLAlchemy ORM)
- Role-based access control (RBAC)

## 🚀 SDK Generation

Generate Python SDK from OpenAPI schema:

```bash
# Start backend (if not running)
cd backend && python main.py

# In another terminal, generate SDK
npm install -g @openapitools/openapi-generator-cli

openapi-generator-cli generate \
  -i http://localhost:8000/openapi.json \
  -g python \
  -o ride_sdk

# Test SDK
python ride_sdk/test_sdk.py
```

## 🔄 Database Migrations

```bash
cd backend

# Check migration status
python -m alembic current

# Create new migration
python -m alembic revision --autogenerate -m "add new column"

# Apply migrations
python -m alembic upgrade head

# Rollback last migration
python -m alembic downgrade -1
```

## 📝 Database Seeding

Load sample data:

```bash
cd backend
sqlite3 rideway.db < seed_data.sql
```

**Sample Data Includes:**
- 3 pre-registered drivers
- 3 sample rides
- 2 sample bookings
- Test accounts for all roles

## 🐛 Debugging

### View Logs
```bash
# Backend logs printed to console
# Check terminal where `python main.py` is running
```

### Database Inspection
```bash
# Open SQLite CLI
sqlite3 backend/rideway.db

# List tables
.tables

# View schema
.schema rides

# Query data
SELECT * FROM rides;
```

### API Testing with curl
```bash
# Get all rides
curl http://localhost:8000/rides/ | jq

# Create ride
curl -X POST http://localhost:8000/rides/ \
  -H "Content-Type: application/json" \
  -d '{"driver_name":"John","pickup":"Chennai","dropoff":"Madurai",...}'

# View Swagger docs in browser
# http://localhost:8000/docs
```

## 📚 Documentation

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Backend README**: [backend/README.md](./backend/README.md)
- **Frontend README**: [frontend/README.md](./frontend/README.md)

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/xyz`
3. Commit changes: `git commit -m "Add XYZ"`
4. Push: `git push origin feature/xyz`
5. Open Pull Request

## 📄 License

MIT License - See LICENSE file

## ✉️ Contact & Support

- **Email**: support@rideway.ai
- **Issues**: GitHub Issues
- **Discussions**: GitHub Discussions

---

**Built with ❤️ by the RideWay Team**

Last Updated: April 2026 | Version 1.0.0
