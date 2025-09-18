"""
Calendar view endpoints for task scheduling.
"""
from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..deps import get_db, verify_api_key
from ..models.task import Task
from ..models.project import Project

router = APIRouter(dependencies=[Depends(verify_api_key)])


class CalendarEvent:
    """Calendar event schema."""
    def __init__(self, task_id: str, title: str, start: date, end: Optional[date], status: str, column: str):
        self.task_id = task_id
        self.title = title
        self.start = start
        self.end = end or start
        self.status = status
        self.column = column


@router.get("/")
async def get_calendar_events(
    db: Session = Depends(get_db),
    project_id: Optional[str] = Query(None, description="Filter by project"),
    start_date: Optional[date] = Query(None, description="Start date range"),
    end_date: Optional[date] = Query(None, description="End date range")
):
    """Get calendar events (tasks with dates)."""
    # Build query for tasks with dates
    query = db.query(Task).filter(
        (Task.start_date.isnot(None)) | (Task.due_date.isnot(None))
    )
    
    if project_id:
        # Verify project exists
        project = db.query(Project).filter(Project.id == project_id).first()
        if not project:
            return {"error": "Project not found"}
        query = query.filter(Task.project_id == project_id)
    
    if start_date:
        query = query.filter(
            (Task.start_date >= start_date) | (Task.due_date >= start_date)
        )
    
    if end_date:
        query = query.filter(
            (Task.start_date <= end_date) | (Task.due_date <= end_date)
        )
    
    tasks = query.all()
    
    # Convert tasks to calendar events
    events = []
    for task in tasks:
        # Use start_date or due_date as event date
        event_date = task.start_date or task.due_date
        if event_date:
            events.append({
                "task_id": task.id,
                "title": task.title,
                "start": event_date.isoformat(),
                "end": (task.due_date or event_date).isoformat(),
                "status": task.status,
                "column": task.column.name if task.column else "Unknown"
            })
    
    return events
