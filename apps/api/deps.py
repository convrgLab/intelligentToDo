"""
FastAPI dependencies for request handling and authentication.
"""
import os
from typing import Optional

from fastapi import HTTPException, Header, Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from .db import get_db

# Simple API key authentication (single-user mode)
API_KEY = os.getenv("API_KEY")
security = HTTPBearer(auto_error=False)


def get_api_key(authorization: Optional[HTTPAuthorizationCredentials] = Security(security)) -> Optional[str]:
    """
    Extract API key from Authorization header.
    
    Args:
        authorization: Authorization header credentials
        
    Returns:
        API key if present, None otherwise
    """
    if authorization and authorization.scheme.lower() == "bearer":
        return authorization.credentials
    return None


def get_api_key_header(x_api_key: Optional[str] = Header(None)) -> Optional[str]:
    """
    Extract API key from X-API-Key header.
    
    Args:
        x_api_key: X-API-Key header value
        
    Returns:
        API key if present, None otherwise
    """
    return x_api_key


def verify_api_key(
    bearer_key: Optional[str] = Security(get_api_key),
    header_key: Optional[str] = Security(get_api_key_header)
) -> None:
    """
    Verify API key if authentication is enabled.
    
    Args:
        bearer_key: API key from Authorization header
        header_key: API key from X-API-Key header
        
    Raises:
        HTTPException: If API key is required but invalid
    """
    # Skip authentication if no API key is configured
    if not API_KEY:
        return
    
    # Check both authorization methods
    provided_key = bearer_key or header_key
    
    if not provided_key:
        raise HTTPException(
            status_code=401,
            detail="API key required. Provide via Authorization: Bearer <key> or X-API-Key header"
        )
    
    if provided_key != API_KEY:
        raise HTTPException(
            status_code=401,
            detail="Invalid API key"
        )


def get_db_session() -> Session:
    """
    Get database session dependency.
    
    Returns:
        Database session
    """
    return next(get_db())


# Common dependencies
CommonDeps = {
    "db": get_db_session,
    "auth": verify_api_key
}
