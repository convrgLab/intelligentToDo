"""
AI service schemas for natural language processing and task assistance.
"""
from datetime import date
from typing import List, Optional
from pydantic import BaseModel, Field

from ..models.task import Priority


class ParseTaskRequest(BaseModel):
    """Request schema for parsing natural language into task."""
    nl_text: str = Field(..., min_length=1, max_length=1000)


class ParseTaskResponse(BaseModel):
    """Response schema for parsed task."""
    title: str
    description: Optional[str] = None
    priority: Priority
    due_date: Optional[date] = None
    labels: List[str] = []
    project_guess: Optional[str] = None
    column_guess: Optional[str] = None
    confidence: float = Field(..., ge=0.0, le=1.0)


class CategorizeTasksRequest(BaseModel):
    """Request schema for task categorization."""
    task_ids: List[str] = Field(..., min_length=1, max_length=50)


class TaskCategorySuggestion(BaseModel):
    """Task categorization suggestion."""
    task_id: str
    project: Optional[str] = None
    column: Optional[str] = None
    labels: List[str] = []
    rationale: str
    confidence: float = Field(..., ge=0.0, le=1.0)


class CategorizeTasksResponse(BaseModel):
    """Response schema for task categorization."""
    suggestions: List[TaskCategorySuggestion]


class PrioritizeTasksRequest(BaseModel):
    """Request schema for task prioritization."""
    task_ids: List[str] = Field(..., min_length=1, max_length=50)


class TaskPrioritySuggestion(BaseModel):
    """Task priority suggestion."""
    task_id: str
    priority: Priority
    rationale: str
    confidence: float = Field(..., ge=0.0, le=1.0)


class PrioritizeTasksResponse(BaseModel):
    """Response schema for task prioritization."""
    suggestions: List[TaskPrioritySuggestion]


class GenerateSubtasksRequest(BaseModel):
    """Request schema for subtask generation."""
    title: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = Field(None, max_length=2000)


class SubtaskSuggestion(BaseModel):
    """Subtask suggestion."""
    title: str
    position: int


class GenerateSubtasksResponse(BaseModel):
    """Response schema for subtask generation."""
    subtasks: List[SubtaskSuggestion]


class SummarizeProjectRequest(BaseModel):
    """Request schema for project summarization."""
    project_id: str


class ProjectSummaryResponse(BaseModel):
    """Response schema for project summary."""
    summary: str
    risks: List[str]
    next_steps: List[str]
    completion_estimate: Optional[date] = None


class PlanWeekRequest(BaseModel):
    """Request schema for week planning."""
    project_id: Optional[str] = None


class WeekPlanTask(BaseModel):
    """Week plan task item."""
    task_id: str
    title: str
    priority: Priority
    estimated_hours: Optional[float] = None
    rationale: str


class PlanWeekResponse(BaseModel):
    """Response schema for week planning."""
    tasks: List[WeekPlanTask] = Field(..., max_length=5)
    total_hours: Optional[float] = None
    focus_area: str
