"""
FastAPI application main entry point.
"""
import os
from contextlib import asynccontextmanager
from datetime import datetime

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import ORJSONResponse

from .db import create_tables, check_db_connection
from .routes import health, projects, columns, tasks, labels, subtasks, calendar, timeline, import_export, ai, shares


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager."""
    # Startup
    print("🚀 Starting PlannerStudio API...")
    
    # Create database tables
    create_tables()
    print("✅ Database tables created")
    
    # Check database connection
    if check_db_connection():
        print("✅ Database connection verified")
    else:
        print("❌ Database connection failed")
    
    # Check Ollama connection
    try:
        import httpx
        ollama_url = os.getenv("OLLAMA_URL", "http://localhost:11434")
        with httpx.Client() as client:
            response = client.get(f"{ollama_url}/api/tags", timeout=5.0)
            if response.status_code == 200:
                print("✅ Ollama connection verified")
            else:
                print("❌ Ollama connection failed")
    except Exception as e:
        print(f"⚠️  Ollama not reachable: {e}")
    
    print("🎉 PlannerStudio API is ready!")
    
    yield
    
    # Shutdown
    print("👋 Shutting down PlannerStudio API...")


# Create FastAPI application
app = FastAPI(
    title=os.getenv("APP_NAME", "PlannerStudio"),
    description="Intelligent Todo with AI copilot - Backend API",
    version="1.0.0",
    lifespan=lifespan,
    default_response_class=ORJSONResponse,  # Use orjson for better performance
)

# CORS configuration
# Include common Vite dev ports by default
CORS_ORIGINS = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:3000,http://localhost:8080,http://127.0.0.1:3000,http://127.0.0.1:8080"
).split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(health.router, tags=["Health"])
app.include_router(projects.router, prefix="/projects", tags=["Projects"])
app.include_router(columns.router, tags=["Columns"])
app.include_router(tasks.router, tags=["Tasks"])
app.include_router(labels.router, tags=["Labels"])
app.include_router(subtasks.router, tags=["Subtasks"])
app.include_router(calendar.router, prefix="/calendar", tags=["Calendar"])
app.include_router(timeline.router, prefix="/timeline", tags=["Timeline"])
app.include_router(import_export.router, tags=["Import/Export"])
app.include_router(ai.router, prefix="/ai", tags=["AI"])
app.include_router(shares.router, tags=["Shares"])


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": "PlannerStudio API",
        "version": "1.0.0",
        "docs": "/docs",
        "timestamp": datetime.utcnow().isoformat()
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "apps.api.main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )
