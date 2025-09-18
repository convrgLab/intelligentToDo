"""
SubTask management endpoints.
"""
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..deps import get_db, verify_api_key
from ..models.subtask import SubTask
from ..models.task import Task
from ..schemas.task import SubTaskSchema, SubTaskCreateRequest, SubTaskUpdateRequest

router = APIRouter(dependencies=[Depends(verify_api_key)])


@router.get("/tasks/{task_id}/subtasks", response_model=List[SubTaskSchema])
async def get_task_subtasks(task_id: str, db: Session = Depends(get_db)):
    """Get all subtasks for a task."""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    subtasks = db.query(SubTask).filter(
        SubTask.task_id == task_id
    ).order_by(SubTask.position).all()
    
    return subtasks


@router.post("/tasks/{task_id}/subtasks", response_model=SubTaskSchema)
async def create_subtask(
    task_id: str,
    subtask_data: SubTaskCreateRequest,
    db: Session = Depends(get_db)
):
    """Create a new subtask."""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    subtask = SubTask(
        task_id=task_id,
        title=subtask_data.title,
        position=subtask_data.position
    )
    
    db.add(subtask)
    db.commit()
    db.refresh(subtask)
    
    return subtask


@router.patch("/subtasks/{subtask_id}", response_model=SubTaskSchema)
async def update_subtask(
    subtask_id: str,
    subtask_data: SubTaskUpdateRequest,
    db: Session = Depends(get_db)
):
    """Update a subtask."""
    subtask = db.query(SubTask).filter(SubTask.id == subtask_id).first()
    
    if not subtask:
        raise HTTPException(status_code=404, detail="SubTask not found")
    
    # Update fields if provided
    for field, value in subtask_data.model_dump(exclude_unset=True).items():
        setattr(subtask, field, value)
    
    db.commit()
    db.refresh(subtask)
    
    return subtask


@router.delete("/subtasks/{subtask_id}")
async def delete_subtask(subtask_id: str, db: Session = Depends(get_db)):
    """Delete a subtask."""
    subtask = db.query(SubTask).filter(SubTask.id == subtask_id).first()
    
    if not subtask:
        raise HTTPException(status_code=404, detail="SubTask not found")
    
    db.delete(subtask)
    db.commit()
    
    return {"message": "SubTask deleted successfully"}


@router.patch("/tasks/{task_id}/subtasks/reorder")
async def reorder_subtasks(
    task_id: str,
    subtask_ids: List[str],
    db: Session = Depends(get_db)
):
    """Reorder subtasks in a task."""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # Get all subtasks for the task
    subtasks = db.query(SubTask).filter(SubTask.task_id == task_id).all()
    subtask_dict = {st.id: st for st in subtasks}
    
    # Verify all subtask IDs exist
    for subtask_id in subtask_ids:
        if subtask_id not in subtask_dict:
            raise HTTPException(
                status_code=404,
                detail=f"SubTask {subtask_id} not found in task"
            )
    
    # Update positions
    for position, subtask_id in enumerate(subtask_ids):
        subtask_dict[subtask_id].position = position
    
    db.commit()
    
    return {"message": "SubTasks reordered successfully"}
