"""
Task management endpoints.
"""
from typing import List, Optional
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..deps import get_db, verify_api_key
from ..models.task import Task, Priority
from ..models.project import Project
from ..models.column import Column
from ..schemas.task import (
    TaskSchema, TaskCreateRequest, TaskUpdateRequest, 
    TaskMoveRequest, TaskBulkCreateRequest, TaskSummarySchema, SubTaskSchema
)
from ..schemas.common import PaginatedResponse

router = APIRouter(dependencies=[Depends(verify_api_key)])


@router.get("/projects/{project_id}/tasks", response_model=PaginatedResponse[TaskSummarySchema])
async def get_project_tasks(
    project_id: str,
    db: Session = Depends(get_db),
    q: Optional[str] = Query(None, description="Search query"),
    label: Optional[str] = Query(None, description="Filter by label"),
    priority: Optional[Priority] = Query(None, description="Filter by priority"),
    column_id: Optional[str] = Query(None, description="Filter by column"),
    page: int = Query(1, ge=1),
    size: int = Query(50, ge=1, le=100)
):
    """Get tasks for a project with filtering and pagination."""
    # Verify project exists
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Build query
    query = db.query(Task).filter(Task.project_id == project_id)
    
    # Apply filters
    if q:
        query = query.filter(Task.title.contains(q))
    if label:
        query = query.filter(Task.tags.contains(label))
    if priority:
        query = query.filter(Task.priority == priority)
    if column_id:
        query = query.filter(Task.column_id == column_id)
    
    # Get total count
    total = query.count()
    
    # Apply pagination
    offset = (page - 1) * size
    tasks = query.offset(offset).limit(size).all()
    
    # Convert to summary schema
    task_summaries = [
        TaskSummarySchema(
            id=task.id,
            title=task.title,
            priority=task.priority,
            status=task.status,
            due_date=task.due_date,
            completed=task.completed,
            subtask_count=len(task.subtasks),
            column_id=task.column_id
        ) for task in tasks
    ]
    
    return PaginatedResponse.create(task_summaries, total, page, size)


@router.post("/projects/{project_id}/tasks", response_model=TaskSchema)
async def create_task(
    project_id: str,
    task_data: TaskCreateRequest,
    db: Session = Depends(get_db)
):
    """Create a new task."""
    # Verify project exists
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Determine which column to use
    if task_data.column_id:
        # Use provided column_id if valid
        column = db.query(Column).filter(
            Column.id == task_data.column_id,
            Column.project_id == project_id
        ).first()
        if not column:
            raise HTTPException(status_code=400, detail="Invalid column_id for this project")
    else:
        # Use default column (first column)
        column = db.query(Column).filter(
            Column.project_id == project_id
        ).order_by(Column.position).first()
        if not column:
            raise HTTPException(status_code=400, detail="Project has no columns")
    
    task = Task(
        project_id=project_id,
        column_id=column.id,
        title=task_data.title,
        description=task_data.description,
        priority=task_data.priority,
        status=column.name.lower().replace(" ", "-"),
        assignee=task_data.assignee,
        estimate_hours=task_data.estimate_hours,
        start_date=task_data.start_date,
        due_date=task_data.due_date,
        tags=task_data.tags
    )
    
    db.add(task)
    db.commit()
    db.refresh(task)
    
    return task


@router.get("/tasks/{task_id}", response_model=TaskSchema)
async def get_task(task_id: str, db: Session = Depends(get_db)):
    """Get a specific task by ID."""
    task = db.query(Task).filter(Task.id == task_id).first()
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    return task


@router.patch("/tasks/{task_id}", response_model=TaskSchema)
async def update_task(
    task_id: str,
    task_data: TaskUpdateRequest,
    db: Session = Depends(get_db)
):
    """Update a task."""
    task = db.query(Task).filter(Task.id == task_id).first()
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Update fields if provided
    update_data = task_data.model_dump(exclude_unset=True)
    
    # Handle column_id specially - also update status based on column
    if 'column_id' in update_data:
        column_id = update_data.pop('column_id')
        
        # Verify target column exists and belongs to same project
        target_column = db.query(Column).filter(
            Column.id == column_id,
            Column.project_id == task.project_id
        ).first()
        
        if not target_column:
            raise HTTPException(status_code=404, detail="Target column not found")
        
        # Update column and status
        task.column_id = column_id
        task.status = target_column.name.lower().replace(" ", "-")
    
    # Update other fields
    for field, value in update_data.items():
        setattr(task, field, value)
    
    db.commit()
    db.refresh(task)
    
    return task


@router.delete("/tasks/{task_id}")
async def delete_task(task_id: str, db: Session = Depends(get_db)):
    """Delete a task."""
    task = db.query(Task).filter(Task.id == task_id).first()
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    db.delete(task)
    db.commit()
    
    return {"message": "Task deleted successfully"}


@router.patch("/tasks/{task_id}/move")
async def move_task(
    task_id: str,
    move_data: TaskMoveRequest,
    db: Session = Depends(get_db)
):
    """Move a task to a different column."""
    task = db.query(Task).filter(Task.id == task_id).first()
    
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Verify target column exists and belongs to same project
    target_column = db.query(Column).filter(
        Column.id == move_data.column_id,
        Column.project_id == task.project_id
    ).first()
    
    if not target_column:
        raise HTTPException(status_code=404, detail="Target column not found")
    
    # Update task
    task.column_id = move_data.column_id
    task.status = target_column.name.lower().replace(" ", "-")
    
    db.commit()
    
    return {"message": "Task moved successfully"}


@router.post("/tasks/{task_id}/duplicate", response_model=TaskSchema)
async def duplicate_task(task_id: str, db: Session = Depends(get_db)):
    """Duplicate a task."""
    original_task = db.query(Task).filter(Task.id == task_id).first()
    
    if not original_task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Create new task with copied data
    new_task = Task(
        project_id=original_task.project_id,
        column_id=original_task.column_id,
        title=f"{original_task.title} (Copy)",
        description=original_task.description,
        priority=original_task.priority,
        status=original_task.status,
        assignee=original_task.assignee,
        estimate_hours=original_task.estimate_hours,
        tags=original_task.tags
        # Note: Not copying dates to avoid confusion
    )
    
    db.add(new_task)
    db.commit()
    db.refresh(new_task)
    
    return new_task


@router.post("/tasks/bulk", response_model=List[TaskSchema])
async def create_tasks_bulk(
    bulk_data: TaskBulkCreateRequest,
    db: Session = Depends(get_db)
):
    """Create multiple tasks in bulk."""
    created_tasks = []
    
    for task_data in bulk_data.tasks:
        # This is a simplified implementation
        # In production, you'd want better error handling and validation
        task = Task(
            title=task_data.title,
            description=task_data.description,
            priority=task_data.priority,
            assignee=task_data.assignee,
            estimate_hours=task_data.estimate_hours,
            start_date=task_data.start_date,
            due_date=task_data.due_date,
            tags=task_data.tags
        )
        db.add(task)
        created_tasks.append(task)
    
    db.commit()
    
    return created_tasks
