"""
Project sharing endpoints for public access.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..deps import get_db, verify_api_key
from ..models.project import Project
from ..models.share import Share
from ..schemas.share import (
    ShareSchema, ShareCreateResponse, ShareToggleRequest, PublicProjectSchema
)

router = APIRouter()


@router.post("/projects/{project_id}/share", response_model=ShareCreateResponse, dependencies=[Depends(verify_api_key)])
async def create_project_share(
    project_id: str,
    db: Session = Depends(get_db)
):
    """Create a shareable link for a project."""
    # Verify project exists
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check if share already exists
    existing_share = db.query(Share).filter(Share.project_id == project_id).first()
    
    if existing_share:
        # Return existing share
        share = existing_share
    else:
        # Create new share
        share = Share(project_id=project_id, enabled=True)
        db.add(share)
        db.commit()
        db.refresh(share)
    
    return ShareCreateResponse(
        url=f"/share/{share.slug}/board",
        slug=share.slug,
        enabled=share.enabled
    )


@router.patch("/shares/{slug}/toggle", dependencies=[Depends(verify_api_key)])
async def toggle_share(
    slug: str,
    toggle_data: ShareToggleRequest,
    db: Session = Depends(get_db)
):
    """Enable or disable a project share."""
    share = db.query(Share).filter(Share.slug == slug).first()
    
    if not share:
        raise HTTPException(status_code=404, detail="Share not found")
    
    share.enabled = toggle_data.enabled
    db.commit()
    
    return {"message": f"Share {'enabled' if toggle_data.enabled else 'disabled'} successfully"}


@router.get("/share/{slug}/board", response_model=PublicProjectSchema)
async def get_shared_project(slug: str, db: Session = Depends(get_db)):
    """Get public read-only project view."""
    share = db.query(Share).filter(Share.slug == slug, Share.enabled == True).first()
    
    if not share:
        raise HTTPException(status_code=404, detail="Shared project not found or disabled")
    
    project = share.project
    
    return PublicProjectSchema(
        name=project.name,
        description=project.description,
        color=project.color
    )
