import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.app.database import engine, Base
from backend.app.routes import users, expenses, groups, ai, reports, goals

# Create tables in SQLite
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="FinPilot AI API",
    description="Intelligent financial tracking, analytics, and group expense splitting engine.",
    version="1.0.0"
)

# CORS configurations
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For production, configure the specific frontend Vercel domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure static directories exist and mount them
os.makedirs("static/profile_pics", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

# Mount sub-routers
app.include_router(users.router)
app.include_router(expenses.router)
app.include_router(groups.router)
app.include_router(ai.router)
app.include_router(reports.router)
app.include_router(goals.router)

@app.get("/")
def read_root():
    return {
        "status": "online",
        "message": "Welcome to FinPilot AI REST API Engine.",
        "docs": "/docs"
    }
