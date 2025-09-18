"""
Label schemas for API requests and responses.
"""
from typing import Optional
from pydantic import BaseModel, Field

from .common import TimestampedSchema


class LabelSchema(TimestampedSchema):
    """Full label schema."""
    id: str
    project_id: str
    name: str
    color: str


class LabelCreateRequest(BaseModel):
    """Request schema for creating a label."""
    name: str = Field(..., min_length=1, max_length=100)
    color: str = Field(default="gray", pattern="^[a-z]+$")


class LabelUpdateRequest(BaseModel):
    """Request schema for updating a label."""
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    color: Optional[str] = Field(None, pattern="^[a-z]+$")
