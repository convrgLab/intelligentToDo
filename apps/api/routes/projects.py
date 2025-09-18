"""
Project management endpoints.
"""
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..deps import get_db, verify_api_key
from ..models.project import Project
from ..models.column import Column
from ..models.task import Task
from ..schemas.project import (
    ProjectSchema, ProjectCreateRequest, ProjectUpdateRequest,
    ProjectSummarySchema, ProjectStatsSchema, ProjectColumnSchema
)
from ..schemas.common import ErrorResponse

router = APIRouter(dependencies=[Depends(verify_api_key)])


def calculate_project_stats(project: Project, db: Session) -> ProjectStatsSchema:
    """Calculate project statistics."""
    tasks = db.query(Task).filter(Task.project_id == project.id).all()
    
    total_tasks = len(tasks)
    completed_tasks = len([t for t in tasks if t.completed])
    overdue_tasks = len([t for t in tasks if t.due_date and not t.completed])  # Simplified
    
    progress_percent = int((completed_tasks / total_tasks * 100)) if total_tasks > 0 else 0
    
    # Health calculation
    if overdue_tasks == 0 and progress_percent >= 60:
        health = "healthy"
    elif overdue_tasks <= 2 and progress_percent >= 30:
        health = "warning"
    else:
        health = "critical"
    
    return ProjectStatsSchema(
        total_tasks=total_tasks,
        completed_tasks=completed_tasks,
        overdue_tasks=overdue_tasks,
        progress_percent=progress_percent,
        health=health
    )


@router.get("/", response_model=List[ProjectSummarySchema])
async def get_projects(db: Session = Depends(get_db)):
    """Get all projects with summary information."""
    projects = db.query(Project).all()
    
    result = []
    for project in projects:
        stats = calculate_project_stats(project, db)
        result.append(ProjectSummarySchema(
            id=project.id,
            name=project.name,
            description=project.description,
            color=project.color,
            stats=stats
        ))
    
    return result


@router.post("/", response_model=ProjectSchema)
async def create_project(
    project_data: ProjectCreateRequest,
    db: Session = Depends(get_db)
):
    """Create a new project with default columns."""
    # Create project
    project = Project(
        name=project_data.name,
        description=project_data.description,
        color=project_data.color
    )
    db.add(project)
    db.flush()  # Get project.id
    
    # Create default columns
    default_columns = [
        ("Backlog", 0),
        ("To Do", 1),
        ("In Progress", 2),
        ("Review", 3),
        ("Done", 4)
    ]
    
    columns = []
    for name, position in default_columns:
        column = Column(
            project_id=project.id,
            name=name,
            position=position
        )
        db.add(column)
        columns.append(column)
    
    db.commit()
    db.refresh(project)
    
    # Convert columns to schema
    column_schemas = [
        ProjectColumnSchema(
            id=col.id,
            name=col.name,
            position=col.position,
            wip_limit=col.wip_limit
        ) for col in columns
    ]
    
    return ProjectSchema(
        id=project.id,
        name=project.name,
        description=project.description,
        color=project.color,
        columns=column_schemas,
        created_at=project.created_at,
        updated_at=project.updated_at
    )


@router.get("/{project_id}", response_model=ProjectSchema)
async def get_project(project_id: str, db: Session = Depends(get_db)):
    """Get a specific project by ID."""
    project = db.query(Project).filter(Project.id == project_id).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get columns
    column_schemas = [
        ProjectColumnSchema(
            id=col.id,
            name=col.name,
            position=col.position,
            wip_limit=col.wip_limit
        ) for col in project.columns
    ]
    
    # Calculate stats
    stats = calculate_project_stats(project, db)
    
    return ProjectSchema(
        id=project.id,
        name=project.name,
        description=project.description,
        color=project.color,
        columns=column_schemas,
        stats=stats,
        created_at=project.created_at,
        updated_at=project.updated_at
    )


@router.patch("/{project_id}", response_model=ProjectSchema)
async def update_project(
    project_id: str,
    project_data: ProjectUpdateRequest,
    db: Session = Depends(get_db)
):
    """Update a project."""
    project = db.query(Project).filter(Project.id == project_id).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Update fields if provided
    if project_data.name is not None:
        project.name = project_data.name
    if project_data.description is not None:
        project.description = project_data.description
    if project_data.color is not None:
        project.color = project_data.color
    
    db.commit()
    db.refresh(project)
    
    # Get columns
    column_schemas = [
        ProjectColumnSchema(
            id=col.id,
            name=col.name,
            position=col.position,
            wip_limit=col.wip_limit
        ) for col in project.columns
    ]
    
    return ProjectSchema(
        id=project.id,
        name=project.name,
        description=project.description,
        color=project.color,
        columns=column_schemas,
        created_at=project.created_at,
        updated_at=project.updated_at
    )


@router.delete("/{project_id}")
async def delete_project(project_id: str, db: Session = Depends(get_db)):
    """Delete a project and all its related data."""
    project = db.query(Project).filter(Project.id == project_id).first()
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db.delete(project)
    db.commit()
    
    return {"message": "Project deleted successfully"}
