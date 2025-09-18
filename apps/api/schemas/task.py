"""
Task schemas for API requests and responses.
"""
from datetime import date
from typing import List, Optional
from pydantic import BaseModel, Field

from .common import BaseSchema, TimestampedSchema
from ..models.task import Priority


class SubTaskSchema(TimestampedSchema):
    """SubTask schema."""
    id: str
    task_id: str
    title: str
    done: bool
    position: int


class SubTaskCreateRequest(BaseModel):
    """Request schema for creating a subtask."""
    title: str = Field(..., min_length=1, max_length=300)
    position: int = Field(default=0, ge=0)


class SubTaskUpdateRequest(BaseModel):
    """Request schema for updating a subtask."""
    title: Optional[str] = Field(None, min_length=1, max_length=300)
    done: Optional[bool] = None
    position: Optional[int] = Field(None, ge=0)


class TaskSchema(TimestampedSchema):
    """Full task schema with relationships."""
    id: str
    project_id: str
    column_id: str
    title: str
    description: Optional[str] = None
    priority: Priority
    status: str
    assignee: Optional[str] = None
    estimate_hours: Optional[float] = None
    start_date: Optional[date] = None
    due_date: Optional[date] = None
    tags: Optional[str] = None
    subtasks: List[SubTaskSchema] = []
    completed: bool = False
    
    @property
    def tag_list(self) -> List[str]:
        """Convert comma-separated tags to list."""
        if not self.tags:
            return []
        return [tag.strip() for tag in self.tags.split(",") if tag.strip()]


class TaskCreateRequest(BaseModel):
    """Request schema for creating a task."""
    title: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = Field(None, max_length=2000)
    priority: Priority = Priority.MEDIUM
    assignee: Optional[str] = Field(None, max_length=200)
    estimate_hours: Optional[float] = Field(None, gt=0, le=1000)
    start_date: Optional[date] = None
    due_date: Optional[date] = None
    tags: Optional[str] = Field(None, max_length=500)
    column_id: Optional[str] = Field(None, description="Column ID to place the task in")


class TaskUpdateRequest(BaseModel):
    """Request schema for updating a task."""
    title: Optional[str] = Field(None, min_length=1, max_length=500)
    description: Optional[str] = Field(None, max_length=2000)
    priority: Optional[Priority] = None
    status: Optional[str] = Field(None, max_length=50)
    assignee: Optional[str] = Field(None, max_length=200)
    estimate_hours: Optional[float] = Field(None, gt=0, le=1000)
    start_date: Optional[date] = None
    due_date: Optional[date] = None
    tags: Optional[str] = Field(None, max_length=500)
    column_id: Optional[str] = Field(None, description="Column ID to move the task to")


class TaskMoveRequest(BaseModel):
    """Request schema for moving a task."""
    column_id: str
    position: Optional[int] = Field(None, ge=0)


class TaskBulkCreateRequest(BaseModel):
    """Request schema for bulk task creation."""
    tasks: List[TaskCreateRequest] = Field(..., min_length=1, max_length=100)


class TaskSummarySchema(BaseSchema):
    """Task summary for listings."""
    id: str
    title: str
    priority: Priority
    status: str
    due_date: Optional[date] = None
    completed: bool
    subtask_count: int = 0
    column_id: str
