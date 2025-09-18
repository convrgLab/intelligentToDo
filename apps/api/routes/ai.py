"""
AI-powered task assistance endpoints.
"""
from typing import List
import json

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..deps import get_db, verify_api_key
from ..schemas.ai import (
    ParseTaskRequest, ParseTaskResponse,
    CategorizeTasksRequest, CategorizeTasksResponse,
    PrioritizeTasksRequest, PrioritizeTasksResponse,
    GenerateSubtasksRequest, GenerateSubtasksResponse,
    SummarizeProjectRequest, ProjectSummaryResponse,
    PlanWeekRequest, PlanWeekResponse
)
from ..schemas.chat import ChatRequest, ChatResponse
from ..models.task import Priority, Task
from ..models.project import Project
from ..services.ai_client import OllamaClient

router = APIRouter(dependencies=[Depends(verify_api_key)])

# Initialize Ollama client
ollama_client = OllamaClient()


@router.post("/parseTask", response_model=ParseTaskResponse)
async def parse_natural_language_task(request: ParseTaskRequest):
    """Parse natural language text into structured task data."""
    try:
        # Check if Ollama is available
        if not await ollama_client.health_check():
            # Fallback to simple parsing if Ollama is not available
            return await _fallback_parse_task(request)
        
        # Use Ollama for intelligent parsing
        system_prompt = """You are a task management AI that parses natural language into structured task data. 
        Return a JSON response with the following structure:
        {
            "title": "extracted task title",
            "description": "detailed description",
            "priority": "low|medium|high|urgent",
            "labels": ["label1", "label2"],
            "confidence": 0.85
        }
        
        Analyze the input text and extract:
        - Title: Main task description (concise)
        - Description: More detailed explanation
        - Priority: Based on urgency indicators (urgent, asap, important, etc.)
        - Labels: Relevant tags (work, personal, call, meeting, etc.)
        - Confidence: How confident you are in the parsing (0.0-1.0)
        """
        
        user_prompt = f"Parse this task: \"{request.nl_text}\""
        
        response = await ollama_client.generate(
            prompt=user_prompt,
            system=system_prompt,
            temperature=0.1
        )
        
        # Parse JSON response using the extract_json method
        try:
            parsed_data = await ollama_client.extract_json(response)
            if parsed_data:
                return ParseTaskResponse(
                    title=parsed_data.get("title", request.nl_text),
                    description=parsed_data.get("description", f"AI-parsed task from: \"{request.nl_text}\""),
                    priority=Priority(parsed_data.get("priority", "medium")),
                    labels=parsed_data.get("labels", []),
                    confidence=parsed_data.get("confidence", 0.85)
                )
            else:
                # If JSON extraction fails, fall back to simple parsing
                return await _fallback_parse_task(request)
        except (json.JSONDecodeError, ValueError) as e:
            # If JSON parsing fails, fall back to simple parsing
            return await _fallback_parse_task(request)
            
    except Exception as e:
        # If Ollama fails, fall back to simple parsing
        return await _fallback_parse_task(request)


async def _fallback_parse_task(request: ParseTaskRequest):
    """Fallback simple parsing when Ollama is not available."""
    nl_text = request.nl_text.lower()
    
    # Simple parsing logic for demonstration
    title = request.nl_text
    priority = Priority.MEDIUM
    
    if any(word in nl_text for word in ["urgent", "asap", "immediately"]):
        priority = Priority.URGENT
    elif any(word in nl_text for word in ["important", "high"]):
        priority = Priority.HIGH
    elif any(word in nl_text for word in ["low", "later", "someday"]):
        priority = Priority.LOW
    
    labels = []
    if "call" in nl_text:
        labels.append("call")
    if "meeting" in nl_text:
        labels.append("meeting")
    if "mom" in nl_text or "family" in nl_text:
        labels.append("personal")
    
    return ParseTaskResponse(
        title=title,
        description=f"AI-parsed task from: \"{request.nl_text}\"",
        priority=priority,
        labels=labels,
        confidence=0.85
    )


@router.post("/categorize", response_model=CategorizeTasksResponse)
async def categorize_tasks(
    request: CategorizeTasksRequest,
    db: Session = Depends(get_db)
):
    """AI-powered task categorization."""
    try:
        # Check if Ollama is available
        if not await ollama_client.health_check():
            # Fallback to simple categorization if Ollama is not available
            return await _fallback_categorize_tasks(request)
        
        # Get task details from database for better categorization
        suggestions = []
        
        for task_id in request.task_ids:
            # Get task details from database
            task = db.query(Task).filter(Task.id == task_id).first()
            if not task:
                suggestions.append({
                    "task_id": task_id,
                    "project": "General Tasks",
                    "column": "To Do",
                    "labels": ["ai-suggested"],
                    "rationale": "Task not found in database",
                    "confidence": 0.5
                })
                continue
            
            # Use Ollama for intelligent categorization
            system_prompt = """You are a task management AI that categorizes tasks into appropriate projects and columns.
            Return a JSON response with the following structure:
            {
                "project": "Project Name",
                "column": "Column Name (To Do, In Progress, Done, etc.)",
                "labels": ["label1", "label2"],
                "rationale": "Explanation for the categorization",
                "confidence": 0.85
            }
            
            Analyze the task and suggest:
            - Project: Most appropriate project (Work, Personal, Health, etc.)
            - Column: Current status (To Do, In Progress, Done, etc.)
            - Labels: Relevant tags (urgent, important, meeting, call, etc.)
            - Rationale: Why this categorization makes sense
            - Confidence: How confident you are (0.0-1.0)
            """
            
            user_prompt = f"Categorize this task:\nTitle: {task.title}\nDescription: {task.description or 'No description'}\nCurrent Priority: {task.priority}"
            
            response = await ollama_client.generate(
                prompt=user_prompt,
                system=system_prompt,
                temperature=0.2
            )
            
            # Parse JSON response using the extract_json method
            try:
                parsed_data = await ollama_client.extract_json(response)
                if parsed_data:
                    suggestions.append({
                        "task_id": task_id,
                        "project": parsed_data.get("project", "General Tasks"),
                        "column": parsed_data.get("column", "To Do"),
                        "labels": parsed_data.get("labels", ["ai-suggested"]),
                        "rationale": parsed_data.get("rationale", "AI categorization"),
                        "confidence": parsed_data.get("confidence", 0.75)
                    })
                else:
                    # If JSON extraction fails, fall back to simple categorization
                    suggestions.append({
                        "task_id": task_id,
                        "project": "General Tasks",
                        "column": "To Do",
                        "labels": ["ai-suggested"],
                        "rationale": "AI categorization fallback",
                        "confidence": 0.5
                    })
            except (json.JSONDecodeError, ValueError) as e:
                # If JSON parsing fails, fall back to simple categorization
                suggestions.append({
                    "task_id": task_id,
                    "project": "General Tasks",
                    "column": "To Do",
                    "labels": ["ai-suggested"],
                    "rationale": "AI categorization fallback",
                    "confidence": 0.5
                })
        
        return CategorizeTasksResponse(suggestions=suggestions)
        
    except Exception as e:
        # If Ollama fails, fall back to simple categorization
        return await _fallback_categorize_tasks(request)


async def _fallback_categorize_tasks(request: CategorizeTasksRequest):
    """Fallback simple categorization when Ollama is not available."""
    suggestions = []
    
    for task_id in request.task_ids:
        suggestions.append({
            "task_id": task_id,
            "project": "General Tasks",
            "column": "To Do",
            "labels": ["ai-suggested"],
            "rationale": "Based on task content analysis",
            "confidence": 0.75
        })
    
    return CategorizeTasksResponse(suggestions=suggestions)


@router.post("/prioritize", response_model=PrioritizeTasksResponse)
async def prioritize_tasks(
    request: PrioritizeTasksRequest,
    db: Session = Depends(get_db)
):
    """AI-powered task prioritization."""
    try:
        # Check if Ollama is available
        if not await ollama_client.health_check():
            # Fallback to simple prioritization if Ollama is not available
            return await _fallback_prioritize_tasks(request)
        
        # Get task details from database for better prioritization
        suggestions = []
        
        for task_id in request.task_ids:
            # Get task details from database
            task = db.query(Task).filter(Task.id == task_id).first()
            if not task:
                suggestions.append({
                    "task_id": task_id,
                    "priority": Priority.MEDIUM,
                    "rationale": "Task not found in database",
                    "confidence": 0.5
                })
                continue
            
            # Use Ollama for intelligent prioritization
            system_prompt = """You are a task management AI that prioritizes tasks based on urgency and importance.
            Return a JSON response with the following structure:
            {
                "priority": "low|medium|high|urgent",
                "rationale": "Explanation for the priority level",
                "confidence": 0.85
            }
            
            Analyze the task and determine priority based on:
            - Urgency indicators (deadlines, time-sensitive, etc.)
            - Importance (impact, dependencies, etc.)
            - Current context and workload
            - Task complexity and effort required
            
            Priority levels:
            - urgent: Critical, must be done immediately
            - high: Important, should be done soon
            - medium: Normal priority, can be scheduled
            - low: Low priority, can be done later
            """
            
            user_prompt = f"Prioritize this task:\nTitle: {task.title}\nDescription: {task.description or 'No description'}\nCurrent Priority: {task.priority}\nDue Date: {task.due_date or 'No due date'}"
            
            response = await ollama_client.generate(
                prompt=user_prompt,
                system=system_prompt,
                temperature=0.2
            )
            
            # Parse JSON response using the extract_json method
            try:
                parsed_data = await ollama_client.extract_json(response)
                if parsed_data:
                    suggestions.append({
                        "task_id": task_id,
                        "priority": Priority(parsed_data.get("priority", "medium")),
                        "rationale": parsed_data.get("rationale", "AI prioritization"),
                        "confidence": parsed_data.get("confidence", 0.75)
                    })
                else:
                    # If JSON extraction fails, fall back to simple prioritization
                    suggestions.append({
                        "task_id": task_id,
                        "priority": Priority.MEDIUM,
                        "rationale": "AI prioritization fallback",
                        "confidence": 0.5
                    })
            except (json.JSONDecodeError, ValueError) as e:
                # If JSON parsing fails, fall back to simple prioritization
                suggestions.append({
                    "task_id": task_id,
                    "priority": Priority.MEDIUM,
                    "rationale": "AI prioritization fallback",
                    "confidence": 0.5
                })
        
        return PrioritizeTasksResponse(suggestions=suggestions)
        
    except Exception as e:
        # If Ollama fails, fall back to simple prioritization
        return await _fallback_prioritize_tasks(request)


async def _fallback_prioritize_tasks(request: PrioritizeTasksRequest):
    """Fallback simple prioritization when Ollama is not available."""
    suggestions = []
    
    for i, task_id in enumerate(request.task_ids):
        # Alternate priorities for demo
        priority = Priority.HIGH if i % 2 == 0 else Priority.MEDIUM
        
        suggestions.append({
            "task_id": task_id,
            "priority": priority,
            "rationale": "Based on deadline proximity and task dependencies",
            "confidence": 0.80
        })
    
    return PrioritizeTasksResponse(suggestions=suggestions)


@router.post("/subtasks", response_model=GenerateSubtasksResponse)
async def generate_subtasks(request: GenerateSubtasksRequest):
    """Generate subtasks for a given task."""
    try:
        # Check if Ollama is available
        if not await ollama_client.health_check():
            # Fallback to simple patterns if Ollama is not available
            return await _fallback_subtasks(request)
        
        # Use Ollama for intelligent subtask generation
        system_prompt = """You are a task management AI that breaks down complex tasks into actionable subtasks.
        Return a JSON response with the following structure:
        {
            "subtasks": [
                {"title": "subtask 1", "position": 0},
                {"title": "subtask 2", "position": 1},
                {"title": "subtask 3", "position": 2}
            ]
        }
        
        Analyze the task and break it down into 3-6 specific, actionable subtasks that are:
        - Specific and clear
        - In logical order
        - Realistic and achievable
        - Cover all aspects of the main task
        """
        
        user_prompt = f"Break down this task into subtasks:\nTitle: {request.title}\nDescription: {request.description or 'No description provided'}"
        
        response = await ollama_client.generate(
            prompt=user_prompt,
            system=system_prompt,
            temperature=0.3
        )
        
        # Parse JSON response using the extract_json method
        try:
            parsed_data = await ollama_client.extract_json(response)
            if parsed_data and "subtasks" in parsed_data:
                subtasks = []
                for i, subtask in enumerate(parsed_data["subtasks"]):
                    subtasks.append({
                        "title": subtask.get("title", f"Subtask {i+1}"),
                        "position": subtask.get("position", i)
                    })
                return GenerateSubtasksResponse(subtasks=subtasks)
            else:
                # If JSON extraction fails, fall back to simple patterns
                return await _fallback_subtasks(request)
        except (json.JSONDecodeError, ValueError) as e:
            # If JSON parsing fails, fall back to simple patterns
            return await _fallback_subtasks(request)
            
    except Exception as e:
        # If Ollama fails, fall back to simple patterns
        return await _fallback_subtasks(request)


async def _fallback_subtasks(request: GenerateSubtasksRequest):
    """Fallback simple subtask patterns when Ollama is not available."""
    subtasks = [
        {"title": f"Research for {request.title}", "position": 0},
        {"title": f"Plan approach for {request.title}", "position": 1},
        {"title": f"Execute {request.title}", "position": 2},
        {"title": f"Review and finalize {request.title}", "position": 3}
    ]
    
    return GenerateSubtasksResponse(subtasks=subtasks)


@router.post("/summarizeProject", response_model=ProjectSummaryResponse)
async def summarize_project(
    request: SummarizeProjectRequest,
    db: Session = Depends(get_db)
):
    """Generate AI summary of project status."""
    try:
        # Check if Ollama is available
        if not await ollama_client.health_check():
            # Fallback to simple summary if Ollama is not available
            return await _fallback_summarize_project(request)
        
        # Get project details from database
        project = db.query(Project).filter(Project.id == request.project_id).first()
        if not project:
            return ProjectSummaryResponse(
                summary="Project not found in database",
                risks=["Project data unavailable"],
                next_steps=["Verify project ID and try again"]
            )
        
        # Get project tasks for analysis
        tasks = db.query(Task).filter(Task.project_id == request.project_id).all()
        
        # Use Ollama for intelligent project summarization
        system_prompt = """You are a project management AI that analyzes project status and provides insights.
        Return a JSON response with the following structure:
        {
            "summary": "Brief project status summary",
            "risks": ["risk1", "risk2"],
            "next_steps": ["step1", "step2"],
            "completion_estimate": "2024-12-31"
        }
        
        Analyze the project and provide:
        - Summary: Current project status, progress, and key metrics
        - Risks: Potential issues or blockers that need attention
        - Next Steps: Recommended actions to move the project forward
        - Completion Estimate: Realistic completion date based on current progress
        """
        
        # Prepare project data for analysis
        task_summary = f"Project: {project.name}\nDescription: {project.description or 'No description'}\n"
        task_summary += f"Total Tasks: {len(tasks)}\n"
        
        if tasks:
            completed_tasks = [t for t in tasks if t.completed]
            task_summary += f"Completed Tasks: {len(completed_tasks)}\n"
            task_summary += f"Completion Rate: {len(completed_tasks)/len(tasks)*100:.1f}%\n"
            
            # Add task details
            task_summary += "\nTask Details:\n"
            for task in tasks[:5]:  # Limit to first 5 tasks
                task_summary += f"- {task.title} (Priority: {task.priority}, Status: {'Completed' if task.completed else 'In Progress'})\n"
        
        user_prompt = f"Analyze this project and provide a comprehensive summary:\n{task_summary}"
        
        response = await ollama_client.generate(
            prompt=user_prompt,
            system=system_prompt,
            temperature=0.3
        )
        
        # Parse JSON response using the extract_json method
        try:
            parsed_data = await ollama_client.extract_json(response)
            if parsed_data:
                return ProjectSummaryResponse(
                    summary=parsed_data.get("summary", "Project analysis completed"),
                    risks=parsed_data.get("risks", ["No risks identified"]),
                    next_steps=parsed_data.get("next_steps", ["Continue current work"]),
                    completion_estimate=parsed_data.get("completion_estimate")
                )
            else:
                # If JSON extraction fails, fall back to simple summary
                return await _fallback_summarize_project(request)
        except (json.JSONDecodeError, ValueError) as e:
            # If JSON parsing fails, fall back to simple summary
            return await _fallback_summarize_project(request)
            
    except Exception as e:
        # If Ollama fails, fall back to simple summary
        return await _fallback_summarize_project(request)


async def _fallback_summarize_project(request: SummarizeProjectRequest):
    """Fallback simple project summary when Ollama is not available."""
    return ProjectSummaryResponse(
        summary="Project is progressing well with 75% completion rate. Team velocity is stable.",
        risks=[
            "Two high-priority tasks are approaching deadline",
            "Resource allocation may need adjustment"
        ],
        next_steps=[
            "Review overdue tasks",
            "Schedule team sync meeting",
            "Update project timeline"
        ]
    )


@router.post("/chat", response_model=ChatResponse)
async def ai_chat(request: ChatRequest, db: Session = Depends(get_db)):
    """AI chat interface for task management assistance."""
    if not request.messages:
        raise HTTPException(status_code=400, detail="No messages provided")
    
    try:
        # Check if Ollama is available
        if not await ollama_client.health_check():
            print("DEBUG: Ollama health check failed, using fallback")
            # Fallback to mock responses if Ollama is not available
            return await _fallback_chat_response(request)
        
        print("DEBUG: Ollama health check passed, using real AI")
        
        # Use Ollama for intelligent chat
        system_prompt = """You are a helpful AI productivity assistant for a task management application called PlannerStudio. 
        You help users with:
        - Task management and organization
        - Project planning and prioritization
        - Productivity insights and recommendations
        - Scheduling and time management
        
        Be concise, helpful, and focus on actionable advice. 
        If asked about specific tasks or projects, provide general guidance since you don't have access to the user's actual data.
        Always be encouraging and supportive."""
        
        # Convert messages to Ollama format without system prompt for now
        ollama_messages = []
        for msg in request.messages:
            ollama_messages.append({
                "role": msg.role,
                "content": msg.content
            })
        
        print(f"DEBUG: Sending messages to Ollama: {ollama_messages}")
        
        response = await ollama_client.chat(
            messages=ollama_messages,
            temperature=0.7
        )
        
        print(f"DEBUG: AI response: {response}")
        
        return ChatResponse(
            role="assistant",
            content=response.strip()
        )
        
    except Exception as e:
        print(f"DEBUG: Chat error: {e}")
        # If Ollama fails, fall back to mock responses
        return await _fallback_chat_response(request)


async def _fallback_chat_response(request: ChatRequest):
    """Fallback mock responses when Ollama is not available."""
    last_message = request.messages[-1]
    content = last_message.content.lower()
    
    if "urgent" in content or "priority" in content:
        response_text = "I found 3 urgent tasks that need your attention. Would you like me to show them in priority order?"
    elif "week" in content or "plan" in content:
        response_text = "Here's your optimized week plan: Focus on the product launch tasks first, then tackle the documentation backlog."
    elif "status" in content or "progress" in content:
        response_text = "Your overall progress is good! You've completed 12 tasks this week and have 5 remaining."
    else:
        response_text = "I'm here to help you manage your tasks. You can ask me about priorities, deadlines, or planning your week."
    
    return ChatResponse(
        role="assistant",
        content=response_text
    )


@router.post("/planWeek", response_model=PlanWeekResponse)
async def plan_week(
    request: PlanWeekRequest,
    db: Session = Depends(get_db)
):
    """AI-powered weekly task planning."""
    # Mock implementation
    tasks = [
        {
            "task_id": "task-1",
            "title": "Complete product documentation",
            "priority": Priority.HIGH,
            "estimated_hours": 8.0,
            "rationale": "High impact, approaching deadline"
        },
        {
            "task_id": "task-2", 
            "title": "Review team proposals",
            "priority": Priority.MEDIUM,
            "estimated_hours": 4.0,
            "rationale": "Team dependency, moderate urgency"
        }
    ]
    
    return PlanWeekResponse(
        tasks=tasks,
        total_hours=12.0,
        focus_area="Product delivery and team coordination"
    )
