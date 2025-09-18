"""
Share schemas for API requests and responses.
"""
from typing import Optional
from pydantic import BaseModel

from .common import TimestampedSchema
from .project import ProjectSummarySchema


class ShareSchema(TimestampedSchema):
    """Full share schema."""
    id: str
    project_id: str
    slug: str
    enabled: bool


class ShareCreateResponse(BaseModel):
    """Response schema for creating a share."""
    url: str
    slug: str
    enabled: bool


class ShareToggleRequest(BaseModel):
    """Request schema for toggling share status."""
    enabled: bool


class PublicProjectSchema(BaseModel):
    """Public project view schema (read-only)."""
    name: str
    description: Optional[str] = None
    color: str
    # Note: No sensitive data like internal IDs or user info
