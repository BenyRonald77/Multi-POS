import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_db
from app.services.cache import close_redis

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(name)-20s | %(levelname)-7s | %(message)s",
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logging.info("🚀 Starting POS Multi-Outlet API...")
    await init_db()
    logging.info("✅ Database tables created")
    yield
    # Shutdown
    await close_redis()
    logging.info("👋 POS API shut down")


app = FastAPI(
    title="POS Multi-Outlet API",
    description="Point of Sale system dengan RBAC, Redis caching, dan multi-outlet support",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
from app.routers import auth, products, stocks, transactions, reports, users, outlets

app.include_router(auth.router)
app.include_router(products.router)
app.include_router(stocks.router)
app.include_router(transactions.router)
app.include_router(reports.router)
app.include_router(users.router)
app.include_router(outlets.router)


@app.get("/", tags=["Health"])
async def root():
    return {"status": "ok", "message": "POS Multi-Outlet API is running"}
