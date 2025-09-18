"""
Column schemas for API requests and responses.
"""
from typing import List, Optional
from pydantic import BaseModel, Field

from .common import BaseSchema, TimestampedSchema


class ColumnSchema(TimestampedSchema):
    """Full column schema."""
    id: str
    project_id: str
    name: str
    position: int
    wip_limit: Optional[int] = None


class ColumnCreateRequest(BaseModel):
    """Request schema for creating a column."""
    name: str = Field(..., min_length=1, max_length=100)
    position: int = Field(default=0, ge=0)
    wip_limit: Optional[int] = Field(None, gt=0)


class ColumnUpdateRequest(BaseModel):
    """Request schema for updating a column."""
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    position: Optional[int] = Field(None, ge=0)
    wip_limit: Optional[int] = Field(None, gt=0)


class ColumnReorderRequest(BaseModel):
    """Request schema for reordering columns."""
    column_ids: List[str] = Field(..., min_length=1)
