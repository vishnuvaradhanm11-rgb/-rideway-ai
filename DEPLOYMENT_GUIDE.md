# RideWay Deployment Guide

**Project:** RideWay AI Smart Carpooling Platform  
**Backend:** FastAPI 0.95+  
**Database:** SQLite (Dev) / PostgreSQL (Production)  
**Framework:** Python 3.11+  

---

## Table of Contents
1. [Local Development Setup](#local-development-setup)
2. [Production Deployment](#production-deployment)
3. [Database Setup](#database-setup)
4. [API Server Configuration](#api-server-configuration)
5. [Monitoring & Logging](#monitoring--logging)
6. [Troubleshooting](#troubleshooting)

---

## Local Development Setup

### 1. Prerequisites
```bash
# Check Python version (3.11+)
python --version

# Check Git installed
git --version

# Check Node.js for frontend (14+)
node --version
npm --version
```

### 2. Clone Repository
```bash
git clone https://github.com/vishnuvaradhanm11-rgb/-rideway-ai.git
cd rideway-ai
```

### 3. Quick Setup (Windows)
```bash
# Run setup script
.\setupdev.bat

# This will:
# - Create Python virtual environment
# - Install backend dependencies
# - Run database migrations
# - Seed sample data
# - Install frontend dependencies
```

### 4. Manual Setup (If setupdev.bat fails)

**Backend:**
```bash
# Create virtual environment
python -m venv env

# Activate (Windows)
env\Scripts\activate

# Install dependencies
cd backend
pip install -r requirements.txt

# Run migrations
python -m alembic upgrade head

# Seed database
sqlite3 rideway.db < seed_data.sql

# Start server
python main.py
# Server runs on http://localhost:8000
```

**Frontend:**
```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm start
# Frontend runs on http://localhost:3000
```

### 5. Access the Application

| Component | URL | Purpose |
|-----------|-----|---------|
| **Frontend** | http://localhost:3000 | User interface |
| **API** | http://localhost:8000 | REST API endpoint |
| **Swagger Docs** | http://localhost:8000/docs | Interactive API docs |
| **ReDoc** | http://localhost:8000/redoc | Clean API documentation |

---

## Production Deployment

### Architecture Recommendation
```
┌─────────────────────────────────────────────────────┐
│                  Client Browser                      │
└────────────────────┬────────────────────────────────┘
                     │ HTTPS
┌────────────────────▼────────────────────────────────┐
│             Nginx Reverse Proxy                      │
│  (Port 443, SSL/TLS, Load Balancing)                │
└────────────────────┬────────────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
┌───────▼────────┐        ┌───────▼────────┐
│  Gunicorn      │        │  Gunicorn      │
│  Backend #1    │        │  Backend #2    │
│  (Port 8001)   │        │  (Port 8002)   │
└───────┬────────┘        └───────┬────────┘
        │                         │
        └────────────┬────────────┘
                     │
        ┌────────────▼────────────┐
        │   PostgreSQL Database   │
        │  (Managed Service)      │
        └─────────────────────────┘
```

### Option 1: AWS Deployment

#### EC2 Instance Setup
```bash
# Launch Ubuntu 22.04 LTS instance
# Security group: Open ports 22 (SSH), 80 (HTTP), 443 (HTTPS)

# Connect to instance
ssh -i key.pem ubuntu@<instance-ip>

# Update system
sudo apt update && sudo apt upgrade -y

# Install dependencies
sudo apt install -y python3.11 python3.11-venv python3-pip
sudo apt install -y postgresql postgresql-contrib
sudo apt install -y nginx
sudo apt install -y nodejs npm
```

#### Deploy Backend
```bash
# Clone repository
git clone https://github.com/vishnuvaradhanm11-rgb/-rideway-ai.git
cd rideway-ai/backend

# Create virtual environment
python3.11 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
pip install gunicorn

# Create .env file with production configs
cat > .env << EOF
DATABASE_URL=postgresql://user:password@db-endpoint:5432/rideway
JWT_SECRET=your-secret-key-here
JWT_ALGORITHM=HS256
EOF

# Run migrations
python -m alembic upgrade head

# Seed initial data (optional)
python seed_admin.py
```

#### Configure Gunicorn
```bash
# Create systemd service
sudo tee /etc/systemd/system/rideway.service > /dev/null << EOF
[Unit]
Description=RideWay FastAPI Backend
After=network.target

[Service]
Type=notify
User=ubuntu
WorkingDirectory=/home/ubuntu/rideway-ai/backend
Environment="PATH=/home/ubuntu/rideway-ai/backend/venv/bin"
EnvironmentFile=/home/ubuntu/rideway-ai/backend/.env
ExecStart=/home/ubuntu/rideway-ai/backend/venv/bin/gunicorn main:app \
          --workers 4 \
          --worker-class uvicorn.workers.UvicornWorker \
          --bind 127.0.0.1:8000 \
          --timeout 60 \
          --access-logfile /var/log/rideway/access.log \
          --error-logfile /var/log/rideway/error.log

Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# Create log directory
sudo mkdir -p /var/log/rideway
sudo chown ubuntu:ubuntu /var/log/rideway

# Enable and start service
sudo systemctl daemon-reload
sudo systemctl enable rideway
sudo systemctl start rideway
```

#### Configure Nginx
```bash
# Create nginx config
sudo tee /etc/nginx/sites-available/rideway > /dev/null << 'EOF'
upstream rideway_backend {
    server 127.0.0.1:8000;
}

server {
    listen 80;
    server_name your-domain.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;
    
    # SSL certificates (use Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    
    # Security headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    
    # API proxy
    location /api {
        proxy_pass http://rideway_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
        proxy_connect_timeout 60s;
    }
    
    # Static files for frontend
    location / {
        root /home/ubuntu/rideway-ai/frontend/build;
        try_files $uri /index.html;
    }
}
EOF

# Enable site
sudo ln -s /etc/nginx/sites-available/rideway /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Test and reload
sudo nginx -t
sudo systemctl restart nginx
```

#### Setup SSL with Let's Encrypt
```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get certificate
sudo certbot certonly --standalone -d your-domain.com

# Auto-renewal
sudo systemctl enable certbot.timer
```

#### Setup RDS Database
```bash
# Create RDS instance in AWS Console
# Or use AWS CLI:
aws rds create-db-instance \
    --db-instance-identifier rideway-prod \
    --db-instance-class db.t3.small \
    --engine postgres \
    --allocated-storage 20 \
    --master-username admin \
    --master-user-password your-secure-password \
    --publicly-accessible false
```

---

### Option 2: Docker Deployment

#### Dockerfile
```dockerfile
# Backend
FROM python:3.11-slim

WORKDIR /app

# System dependencies
RUN apt-get update && apt-get install -y \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements
COPY backend/requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt gunicorn

# Copy application
COPY backend/ .

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD python -c "import requests; requests.get('http://localhost:8000/health')"

# Run application
CMD ["gunicorn", "main:app", "--workers", "4", "--worker-class", "uvicorn.workers.UvicornWorker", "--bind", "0.0.0.0:8000"]
```

#### docker-compose.yml
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: rideway
      POSTGRES_USER: rideway_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U rideway_user"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgresql://rideway_user:${DB_PASSWORD}@postgres:5432/rideway
      JWT_SECRET: ${JWT_SECRET}
    ports:
      - "8000:8000"
    depends_on:
      postgres:
        condition: service_healthy
    volumes:
      - ./backend:/app
    command: >
      sh -c "python -m alembic upgrade head &&
             gunicorn main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000"

  frontend:
    image: node:18-alpine
    working_dir: /app
    volumes:
      - ./frontend:/app
    ports:
      - "3000:3000"
    command: npm start

volumes:
  postgres_data:
```

#### Deploy with Docker
```bash
# Build and run
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop
docker-compose down
```

---

### Option 3: Google Cloud Run

```bash
# Build container
docker build -t rideway-backend:latest .

# Tag for GCR
docker tag rideway-backend:latest gcr.io/YOUR_PROJECT/rideway-backend:latest

# Push to GCR
docker push gcr.io/YOUR_PROJECT/rideway-backend:latest

# Deploy
gcloud run deploy rideway-backend \
  --image gcr.io/YOUR_PROJECT/rideway-backend:latest \
  --platform managed \
  --region us-central1 \
  --memory 512Mi \
  --cpu 1 \
  --set-env-vars "DATABASE_URL=postgresql://..." \
  --allow-unauthenticated
```

---

## Database Setup

### Development (SQLite)
```bash
# Initialize
python -m alembic upgrade head

# Seed data
sqlite3 rideway.db < seed_data.sql

# Backup
cp rideway.db rideway_backup.db
```

### Production (PostgreSQL)

#### Connection String
```
postgresql://user:password@host:5432/rideway
```

#### Create Database
```sql
CREATE DATABASE rideway;
CREATE USER rideway_user WITH PASSWORD 'secure_password';
ALTER ROLE rideway_user SET client_encoding TO 'utf8';
ALTER ROLE rideway_user SET default_transaction_isolation TO 'read committed';
ALTER ROLE rideway_user SET default_transaction_deferrable TO on;
ALTER ROLE rideway_user SET default_transaction_read_only TO off;
GRANT ALL PRIVILEGES ON DATABASE rideway TO rideway_user;
```

#### Run Migrations
```bash
export DATABASE_URL=postgresql://rideway_user:password@localhost:5432/rideway
python -m alembic upgrade head
```

#### Backup & Restore
```bash
# Backup
pg_dump -U rideway_user rideway > rideway_backup.sql

# Restore
psql -U rideway_user rideway < rideway_backup.sql
```

---

## API Server Configuration

### Environment Variables
```bash
# Database
DATABASE_URL=postgresql://user:password@host:5432/rideway

# JWT
JWT_SECRET=your-very-secure-secret-key-change-this
JWT_ALGORITHM=HS256
JWT_EXPIRATION=900  # 15 minutes

# API
API_HOST=0.0.0.0
API_PORT=8000
API_TITLE=RideWay AI

# CORS
ALLOWED_ORIGINS=https://your-domain.com

# Groq LLM
GROQ_API_KEY=your-groq-api-key

# Logging
LOG_LEVEL=INFO
```

### Worker Configuration
```
# Development
workers = 1

# Production (Small)
workers = 2 * CPU_COUNT + 1
# For 2-core server: workers = 5

# Production (Large)
workers = 4 * CPU_COUNT
# For 8-core server: workers = 32
```

---

## Monitoring & Logging

### Health Check Endpoint
```bash
# Test
curl http://localhost:8000/health

# Response
{"status": "healthy", "timestamp": "2026-04-26T10:30:00Z"}
```

### Application Logging
```python
# View logs
tail -f /var/log/rideway/access.log
tail -f /var/log/rideway/error.log
```

### Prometheus Metrics (Optional)
```python
# Add to main.py
from prometheus_fastapi_instrumentator import Instrumentator

app = FastAPI()
Instrumentator().instrument(app).expose(app)

# Access metrics
curl http://localhost:8000/metrics
```

### Monitoring Setup
```bash
# Install monitoring tools
pip install prometheus-client
pip install python-json-logger

# Configure dashboards (Grafana, DataDog, etc.)
```

---

## Troubleshooting

### Issue: "Address already in use" on port 8000
```bash
# Find process using port
lsof -i :8000

# Kill process
kill -9 <PID>
```

### Issue: Database connection error
```bash
# Test connection
psql postgresql://user:password@host:5432/rideway

# Check environment variable
echo $DATABASE_URL
```

### Issue: Migrations fail
```bash
# View migration history
alembic history

# Downgrade if needed
alembic downgrade -1

# Recreate
alembic upgrade head
```

### Issue: Gunicorn won't start
```bash
# Test startup
gunicorn main:app --check-config

# Verify Python path
which python

# Check logs
journalctl -u rideway -n 50
```

### Issue: SSL certificate issues
```bash
# Verify certificate
openssl x509 -in /etc/letsencrypt/live/domain.com/fullchain.pem -text

# Renew if expired
sudo certbot renew --force-renewal
```

---

## Performance Tuning

### Database
```sql
-- Add indexes for common queries
CREATE INDEX idx_rides_driver_id ON rides(driver_id);
CREATE INDEX idx_rides_status ON rides(status);
CREATE INDEX idx_bookings_ride_id ON bookings(ride_id);
CREATE INDEX idx_bookings_user_id ON bookings(user_id);
```

### API
- Implement caching (Redis)
- Use database connection pooling
- Add rate limiting
- Compress responses (gzip)

### Infrastructure
- Use CDN for static files
- Horizontal scaling with load balancer
- Regular backups (daily)
- Database replication for HA

---

## Scaling Strategy

### Horizontal Scaling
```
Load Balancer (Nginx / AWS ALB)
    ├─ Backend Server #1 (Gunicorn 4-8 workers)
    ├─ Backend Server #2 (Gunicorn 4-8 workers)
    └─ Backend Server #N
         ↓
    Shared Database (PostgreSQL with replication)
    Shared Cache (Redis)
    Shared Storage (S3)
```

### Auto-scaling
```bash
# AWS Auto Scaling Group
aws autoscaling create-auto-scaling-group \
  --auto-scaling-group-name rideway-asg \
  --launch-template LaunchTemplateName=rideway-template \
  --min-size 2 \
  --max-size 10 \
  --desired-capacity 3
```

---

## Maintenance

### Regular Tasks
- ✅ Daily: Monitor logs and alerts
- ✅ Weekly: Database backups verification
- ✅ Monthly: Security updates
- ✅ Quarterly: Performance tuning review

### Security Updates
```bash
# Update dependencies
pip install --upgrade -r requirements.txt

# Check for vulnerabilities
pip install safety
safety check

# Update system packages
sudo apt update && sudo apt upgrade
```

---

## Support & Documentation

- **API Documentation:** `http://your-domain.com/docs`
- **GitHub:** https://github.com/vishnuvaradhanm11-rgb/-rideway-ai
- **Issue Tracker:** GitHub Issues
- **Documentation:** See README.md

---

**Deployment Status: ✅ READY FOR PRODUCTION**

