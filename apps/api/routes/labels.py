"""
Label management endpoints.
"""
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..deps import get_db, verify_api_key
from ..models.label import Label
from ..models.project import Project
from ..schemas.label import LabelSchema, LabelCreateRequest, LabelUpdateRequest

router = APIRouter(dependencies=[Depends(verify_api_key)])


@router.get("/projects/{project_id}/labels", response_model=List[LabelSchema])
async def get_project_labels(project_id: str, db: Session = Depends(get_db)):
    """Get all labels for a project."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    labels = db.query(Label).filter(Label.project_id == project_id).all()
    return labels


@router.post("/projects/{project_id}/labels", response_model=LabelSchema)
async def create_label(
    project_id: str,
    label_data: LabelCreateRequest,
    db: Session = Depends(get_db)
):
    """Create a new label."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check for duplicate label name
    existing = db.query(Label).filter(
        Label.project_id == project_id,
        Label.name == label_data.name
    ).first()
    
    if existing:
        raise HTTPException(
            status_code=409,
            detail="Label with this name already exists in project"
        )
    
    label = Label(
        project_id=project_id,
        name=label_data.name,
        color=label_data.color
    )
    
    db.add(label)
    db.commit()
    db.refresh(label)
    
    return label


@router.patch("/labels/{label_id}", response_model=LabelSchema)
async def update_label(
    label_id: str,
    label_data: LabelUpdateRequest,
    db: Session = Depends(get_db)
):
    """Update a label."""
    label = db.query(Label).filter(Label.id == label_id).first()
    
    if not label:
        raise HTTPException(status_code=404, detail="Label not found")
    
    # Update fields if provided
    if label_data.name is not None:
        # Check for duplicate name
        existing = db.query(Label).filter(
            Label.project_id == label.project_id,
            Label.name == label_data.name,
            Label.id != label_id
        ).first()
        
        if existing:
            raise HTTPException(
                status_code=409,
                detail="Label with this name already exists in project"
            )
        
        label.name = label_data.name
    
    if label_data.color is not None:
        label.color = label_data.color
    
    db.commit()
    db.refresh(label)
    
    return label


@router.delete("/labels/{label_id}")
async def delete_label(label_id: str, db: Session = Depends(get_db)):
    """Delete a label."""
    label = db.query(Label).filter(Label.id == label_id).first()
    
    if not label:
        raise HTTPException(status_code=404, detail="Label not found")
    
    db.delete(label)
    db.commit()
    
    return {"message": "Label deleted successfully"}
