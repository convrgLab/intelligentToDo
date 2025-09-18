"""
Project schemas for API requests and responses.
"""
from typing import List, Optional
from pydantic import BaseModel, Field

from .common import BaseSchema, TimestampedSchema


class ProjectColumnSchema(BaseSchema):
    """Project column schema."""
    id: str
    name: str
    position: int
    wip_limit: Optional[int] = None


class ProjectStatsSchema(BaseSchema):
    """Project statistics schema."""
    total_tasks: int
    completed_tasks: int
    overdue_tasks: int
    progress_percent: int
    health: str  # healthy, warning, critical


class ProjectSchema(TimestampedSchema):
    """Full project schema with relationships."""
    id: str
    name: str
    description: Optional[str] = None
    color: str
    columns: List[ProjectColumnSchema] = []
    stats: Optional[ProjectStatsSchema] = None


class ProjectCreateRequest(BaseModel):
    """Request schema for creating a project."""
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    color: str = Field(default="blue", pattern="^[a-z]+$")


class ProjectUpdateRequest(BaseModel):
    """Request schema for updating a project."""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    color: Optional[str] = Field(None, pattern="^[a-z]+$")


class ProjectSummarySchema(BaseSchema):
    """Project summary for listings."""
    id: str
    name: str
    description: Optional[str] = None
    color: str
    stats: ProjectStatsSchema
