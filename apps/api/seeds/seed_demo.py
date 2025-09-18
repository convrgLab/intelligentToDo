"""
Seed database with demo data for development and testing.
"""
import sys
import os
from datetime import date, timedelta
from pathlib import Path

# Add project root to path
sys.path.append(str(Path(__file__).parent.parent.parent.parent))

from apps.api.db import SessionLocal, create_tables
from apps.api.models.project import Project
from apps.api.models.column import Column
from apps.api.models.label import Label
from apps.api.models.task import Task, Priority
from apps.api.models.subtask import SubTask
from apps.api.models.share import Share


def seed_demo_data():
    """Seed database with demo projects, tasks, and related data."""
    print("🌱 Seeding demo data...")
    
    # Ensure tables exist
    create_tables()
    
    db = SessionLocal()
    
    try:
        # Clear existing data (for demo purposes)
        db.query(SubTask).delete()
        db.query(Task).delete()
        db.query(Label).delete()
        db.query(Column).delete()
        db.query(Share).delete()
        db.query(Project).delete()
        db.commit()
        
        # Create demo projects
        projects_data = [
            {
                "name": "Product Launch Q4",
                "description": "Comprehensive launch strategy for our new AI features",
                "color": "blue"
            },
            {
                "name": "Website Redesign",
                "description": "Modern, responsive website with improved UX",
                "color": "green"
            },
            {
                "name": "Personal Tasks",
                "description": "Personal todos and life management",
                "color": "purple"
            }
        ]
        
        projects = []
        for project_data in projects_data:
            project = Project(**project_data)
            db.add(project)
            projects.append(project)
        
        db.flush()  # Get project IDs
        
        # Create columns for each project
        default_columns = [
            ("Backlog", 0),
            ("To Do", 1),
            ("In Progress", 2),
            ("Review", 3),
            ("Done", 4)
        ]
        
        columns_by_project = {}
        for project in projects:
            columns = []
            for name, position in default_columns:
                column = Column(
                    project_id=project.id,
                    name=name,
                    position=position
                )
                db.add(column)
                columns.append(column)
            columns_by_project[project.id] = columns
        
        db.flush()  # Get column IDs
        
        # Create labels
        labels_data = [
            # Product Launch labels
            (projects[0].id, "feature", "blue"),
            (projects[0].id, "bug", "red"),
            (projects[0].id, "documentation", "yellow"),
            (projects[0].id, "testing", "green"),
            (projects[0].id, "urgent", "red"),
            
            # Website labels  
            (projects[1].id, "design", "purple"),
            (projects[1].id, "frontend", "blue"),
            (projects[1].id, "backend", "orange"),
            (projects[1].id, "content", "teal"),
            
            # Personal labels
            (projects[2].id, "personal", "gray"),
            (projects[2].id, "health", "green"),
            (projects[2].id, "finance", "blue"),
            (projects[2].id, "family", "pink")
        ]
        
        for project_id, name, color in labels_data:
            label = Label(project_id=project_id, name=name, color=color)
            db.add(label)
        
        db.flush()
        
        # Create tasks
        today = date.today()
        
        tasks_data = [
            # Product Launch tasks
            {
                "project_id": projects[0].id,
                "column_id": columns_by_project[projects[0].id][1].id,  # To Do
                "title": "Implement AI task parsing feature",
                "description": "Build natural language processing for task creation",
                "priority": Priority.HIGH,
                "tags": "feature,ai,nlp",
                "due_date": today + timedelta(days=7),
                "estimate_hours": 16.0
            },
            {
                "project_id": projects[0].id,
                "column_id": columns_by_project[projects[0].id][2].id,  # In Progress
                "title": "Design user interface mockups",
                "description": "Create wireframes and high-fidelity mockups",
                "priority": Priority.MEDIUM,
                "tags": "design,ui",
                "due_date": today + timedelta(days=3),
                "estimate_hours": 8.0
            },
            {
                "project_id": projects[0].id,
                "column_id": columns_by_project[projects[0].id][4].id,  # Done
                "title": "Set up development environment",
                "description": "Configure local development setup",
                "priority": Priority.MEDIUM,
                "tags": "setup,dev",
                "estimate_hours": 4.0
            },
            
            # Website tasks
            {
                "project_id": projects[1].id,
                "column_id": columns_by_project[projects[1].id][1].id,  # To Do
                "title": "Create responsive navigation component",
                "description": "Mobile-first navigation with hamburger menu",
                "priority": Priority.HIGH,
                "tags": "frontend,mobile",
                "due_date": today + timedelta(days=5),
                "estimate_hours": 6.0
            },
            {
                "project_id": projects[1].id,
                "column_id": columns_by_project[projects[1].id][0].id,  # Backlog
                "title": "Write SEO-optimized content",
                "description": "Landing page copy and blog posts",
                "priority": Priority.LOW,
                "tags": "content,seo",
                "estimate_hours": 12.0
            },
            
            # Personal tasks
            {
                "project_id": projects[2].id,
                "column_id": columns_by_project[projects[2].id][1].id,  # To Do
                "title": "Schedule annual health checkup",
                "description": "Book appointment with primary care doctor",
                "priority": Priority.MEDIUM,
                "tags": "health,personal",
                "due_date": today + timedelta(days=14)
            },
            {
                "project_id": projects[2].id,
                "column_id": columns_by_project[projects[2].id][2].id,  # In Progress
                "title": "Plan weekend family trip",
                "description": "Research destinations and book accommodations",
                "priority": Priority.LOW,
                "tags": "family,travel",
                "due_date": today + timedelta(days=21)
            }
        ]
        
        tasks = []
        for task_data in tasks_data:
            # Set status based on column
            column = db.query(Column).filter(Column.id == task_data["column_id"]).first()
            task_data["status"] = column.name.lower().replace(" ", "-")
            
            task = Task(**task_data)
            db.add(task)
            tasks.append(task)
        
        db.flush()  # Get task IDs
        
        # Create subtasks
        subtasks_data = [
            (tasks[0].id, "Research existing NLP libraries", 0, False),
            (tasks[0].id, "Design API endpoints", 1, False),
            (tasks[0].id, "Implement parsing logic", 2, False),
            (tasks[0].id, "Write unit tests", 3, False),
            
            (tasks[1].id, "Create wireframes", 0, True),
            (tasks[1].id, "Design high-fidelity mockups", 1, False),
            (tasks[1].id, "Get stakeholder approval", 2, False),
            
            (tasks[3].id, "Design mobile navigation", 0, False),
            (tasks[3].id, "Implement responsive breakpoints", 1, False),
            (tasks[3].id, "Add accessibility features", 2, False),
        ]
        
        for task_id, title, position, done in subtasks_data:
            subtask = SubTask(
                task_id=task_id,
                title=title,
                position=position,
                done=done
            )
            db.add(subtask)
        
        # Create a share for the first project
        share = Share(project_id=projects[0].id, enabled=True)
        db.add(share)
        
        db.commit()
        
        print("✅ Demo data seeded successfully!")
        print(f"   - Created {len(projects)} projects")
        print(f"   - Created {len(columns_by_project) * 5} columns")
        print(f"   - Created {len(labels_data)} labels")
        print(f"   - Created {len(tasks)} tasks")
        print(f"   - Created {len(subtasks_data)} subtasks")
        print(f"   - Created 1 project share")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error seeding data: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_demo_data()
