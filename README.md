# InvenTrack — Inventory & Order Management System

A full-stack, containerized Inventory & Order Management System built with FastAPI, React, and PostgreSQL.

---

## Features

- **Products** — CRUD with unique SKU enforcement, category tagging, and price management
- **Customers** — CRUD with unique email validation
- **Orders** — Create orders with multi-item support; automatic stock reduction on placement; stock restoration on cancellation/deletion
- **Inventory** — Real-time stock tracking, low-stock alerts, manual stock adjustments
- **Dashboard** — KPI cards, order status charts, and stock alert panel

## Business Rules

- SKUs are unique — duplicate SKUs are rejected with a clear error
- Customer emails are unique — duplicate emails are rejected
- Orders validate stock availability before creation
- Insufficient stock blocks order placement with a descriptive error
- Stock is automatically reduced when an order is placed
- Cancelling or deleting an order restores stock quantities

---

## Tech Stack

| Layer     | Technology                         |
|-----------|------------------------------------|
| Backend   | Python 3.12, FastAPI, SQLAlchemy   |
| Frontend  | React 18, React Router, Recharts   |
| Database  | PostgreSQL 16                      |
| Container | Docker, Docker Compose             |
| Serving   | Uvicorn (API), Nginx (React SPA)   |

---

## Quick Start (Docker)

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/inventory-system.git
cd inventory-system

# 2. Copy and configure environment variables
cp .env.example .env
# Edit .env to set a secure POSTGRES_PASSWORD

# 3. Build and run all services
docker compose up --build

# 4. Access the application
# Frontend:  http://localhost:3000
# Backend API: http://localhost:8000
# API Docs:  http://localhost:8000/docs
```

The backend auto-seeds the database with sample products and customers on first run.

---

## Local Development (without Docker)

### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Set environment variable
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/inventory_db

# Run migrations & seed
python seed.py

# Start API server
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install

# Configure API URL
echo "REACT_APP_API_URL=http://localhost:8000" > .env.local

npm start
```

---

## API Reference

### Products
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/products/` | List all products (supports `?search=`, `?category=`) |
| POST | `/api/products/` | Create product (unique SKU required) |
| GET | `/api/products/{id}` | Get product by ID |
| PUT | `/api/products/{id}` | Update product |
| DELETE | `/api/products/{id}` | Delete product |
| GET | `/api/products/categories/list` | List unique categories |

### Customers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/customers/` | List all customers (supports `?search=`) |
| POST | `/api/customers/` | Create customer (unique email required) |
| GET | `/api/customers/{id}` | Get customer by ID |
| PUT | `/api/customers/{id}` | Update customer |
| DELETE | `/api/customers/{id}` | Delete customer |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/orders/` | List orders (supports `?status=`, `?customer_id=`) |
| POST | `/api/orders/` | Create order (validates & reduces stock) |
| GET | `/api/orders/{id}` | Get order with items |
| PATCH | `/api/orders/{id}/status` | Update order status |
| DELETE | `/api/orders/{id}` | Delete order (restores stock if not cancelled) |

### Inventory
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/inventory/` | Full inventory list with status |
| GET | `/api/inventory/low-stock` | Products at or below threshold |
| POST | `/api/inventory/adjust` | Manual stock adjustment |
| GET | `/api/inventory/summary` | Aggregate stats |

Full interactive docs at `http://localhost:8000/docs` (Swagger UI).

---

## Deployment

### Backend — Railway / Render

1. Push the `backend/` directory to GitHub
2. Create a new service on [Railway](https://railway.app) or [Render](https://render.com)
3. Set environment variable: `DATABASE_URL=postgresql://...`
4. Deploy — the service starts automatically

### Frontend — Vercel / Netlify

1. Push the `frontend/` directory (or the whole repo) to GitHub
2. Create a new site on [Vercel](https://vercel.com) or [Netlify](https://netlify.com)
3. Set build command: `npm run build`, output dir: `build`
4. Set environment variable: `REACT_APP_API_URL=https://your-backend-url.railway.app`
5. Deploy

### Docker Hub

```bash
# Build and push backend image
docker build -t YOUR_DOCKERHUB/inventory-backend:latest ./backend
docker push YOUR_DOCKERHUB/inventory-backend:latest

# Build and push frontend image
docker build --build-arg REACT_APP_API_URL=https://your-api.com \
  -t YOUR_DOCKERHUB/inventory-frontend:latest ./frontend
docker push YOUR_DOCKERHUB/inventory-frontend:latest
```

---

## Project Structure

```
inventory-system/
├── backend/
│   ├── app/
│   │   ├── core/         # Database config
│   │   ├── models/       # SQLAlchemy ORM models
│   │   ├── schemas/      # Pydantic request/response schemas
│   │   ├── routers/      # FastAPI route handlers
│   │   └── main.py       # App entry point
│   ├── seed.py           # Sample data seeder
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── pages/        # Dashboard, Products, Customers, Orders, Inventory
│   │   ├── services/     # Axios API client
│   │   └── App.js        # Router & layout
│   ├── nginx.conf
│   └── Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## License

MIT
