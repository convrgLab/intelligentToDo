"""
Column management endpoints for Kanban workflow.
"""
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..deps import get_db, verify_api_key
from ..models.column import Column
from ..models.project import Project
from ..schemas.column import (
    ColumnSchema, ColumnCreateRequest, ColumnUpdateRequest, ColumnReorderRequest
)

router = APIRouter(dependencies=[Depends(verify_api_key)])


@router.get("/projects/{project_id}/columns", response_model=List[ColumnSchema])
async def get_project_columns(project_id: str, db: Session = Depends(get_db)):
    """Get all columns for a project."""
    # Verify project exists
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    columns = db.query(Column).filter(
        Column.project_id == project_id
    ).order_by(Column.position).all()
    
    return columns


@router.post("/projects/{project_id}/columns", response_model=ColumnSchema)
async def create_column(
    project_id: str,
    column_data: ColumnCreateRequest,
    db: Session = Depends(get_db)
):
    """Create a new column in a project."""
    # Verify project exists
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check for duplicate column name
    existing = db.query(Column).filter(
        Column.project_id == project_id,
        Column.name == column_data.name
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=409, 
            detail="Column with this name already exists in project"
        )
    
    column = Column(
        project_id=project_id,
        name=column_data.name,
        position=column_data.position,
        wip_limit=column_data.wip_limit
    )
    
    db.add(column)
    db.commit()
    db.refresh(column)
    
    return column


@router.patch("/columns/{column_id}", response_model=ColumnSchema)
async def update_column(
    column_id: str,
    column_data: ColumnUpdateRequest,
    db: Session = Depends(get_db)
):
    """Update a column."""
    column = db.query(Column).filter(Column.id == column_id).first()
    
    if not column:
        raise HTTPException(status_code=404, detail="Column not found")
    
    # Update fields if provided
    if column_data.name is not None:
        # Check for duplicate name
        existing = db.query(Column).filter(
            Column.project_id == column.project_id,
            Column.name == column_data.name,
            Column.id != column_id
        ).first()
        
        if existing:
            raise HTTPException(
                status_code=409,
                detail="Column with this name already exists in project"
            )
        
        column.name = column_data.name
    
    if column_data.position is not None:
        column.position = column_data.position
    
    if column_data.wip_limit is not None:
        column.wip_limit = column_data.wip_limit
    
    db.commit()
    db.refresh(column)
    
    return column


@router.delete("/columns/{column_id}")
async def delete_column(column_id: str, db: Session = Depends(get_db)):
    """Delete a column."""
    column = db.query(Column).filter(Column.id == column_id).first()
    
    if not column:
        raise HTTPException(status_code=404, detail="Column not found")
    
    # Note: In production, you might want to check if there are tasks in this column
    # and either prevent deletion or move tasks to another column
    
    db.delete(column)
    db.commit()
    
    return {"message": "Column deleted successfully"}


@router.patch("/projects/{project_id}/columns/reorder")
async def reorder_columns(
    project_id: str,
    reorder_data: ColumnReorderRequest,
    db: Session = Depends(get_db)
):
    """Reorder columns in a project."""
    # Verify project exists
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get all columns for the project
    columns = db.query(Column).filter(Column.project_id == project_id).all()
    column_dict = {col.id: col for col in columns}
    
    # Verify all column IDs exist
    for column_id in reorder_data.column_ids:
        if column_id not in column_dict:
            raise HTTPException(
                status_code=404, 
                detail=f"Column {column_id} not found in project"
            )
    
    # Update positions
    for position, column_id in enumerate(reorder_data.column_ids):
        column_dict[column_id].position = position
    
    db.commit()
    
    return {"message": "Columns reordered successfully"}
