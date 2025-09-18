"""
Health check endpoint for monitoring system status.
"""
import os
from datetime import datetime

from fastapi import APIRouter
import httpx

from ..db import check_db_connection
from ..schemas.common import HealthResponse

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """
    System health check endpoint.
    
    Returns:
        HealthResponse: System status including database and AI service
    """
    # Check database connection
    db_healthy = check_db_connection()
    
    # Check Ollama service
    ollama_healthy = False
    try:
        ollama_url = os.getenv("OLLAMA_URL", "http://localhost:11434")
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{ollama_url}/api/tags", timeout=5.0)
            ollama_healthy = response.status_code == 200
    except Exception:
        ollama_healthy = False
    
    # Determine overall status
    status = "ok" if db_healthy else "degraded"
    if not db_healthy:
        status = "error"
    
    return HealthResponse(
        status=status,
        db=db_healthy,
        ollama=ollama_healthy,
        timestamp=datetime.utcnow()
    )
