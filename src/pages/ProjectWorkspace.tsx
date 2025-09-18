import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  MoreHorizontal,
  Users,
  Settings,
  Share2,
  BarChart3,
  Calendar,
  List,
  Kanban,
  GanttChart
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { Project, Task } from "@/lib/mock-data";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Calendar as BigCalendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const localizer = momentLocalizer(moment);

// Sortable Task Component
function SortableTask({ task, onClick }: { task: Task; onClick: (task: Task) => void }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={`p-3 cursor-grab hover:shadow-md transition-all duration-200 mb-2 ${
        isDragging ? 'opacity-50 shadow-lg scale-105' : 'hover:scale-[1.02]'
      }`}
      onClick={() => onClick(task)}
      {...attributes}
      {...listeners}
    >
      <div className="space-y-2">
        <h4 className="text-sm font-medium line-clamp-2">
          {task.title}
        </h4>
        {task.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {task.description}
          </p>
        )}
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {task.labels.slice(0, 2).map((label) => (
              <Badge key={label} variant="outline" className="text-xs">
                {label}
              </Badge>
            ))}
          </div>
          <Badge 
            variant={task.priority === 'urgent' ? 'destructive' : 'secondary'}
            className="text-xs"
          >
            {task.priority}
          </Badge>
        </div>
      </div>
    </Card>
  );
}

// Droppable Column Component
function DroppableColumn({ 
  column, 
  tasks, 
  onAddTask, 
  onTaskClick 
}: { 
  column: any; 
  tasks: Task[]; 
  onAddTask: (columnId: string) => void;
  onTaskClick: (task: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
  });

  return (
    <Card 
      ref={setNodeRef}
      className={`min-h-[400px] transition-all duration-200 ${
        isOver ? 'bg-blue-50 border-blue-300 shadow-lg' : 'hover:shadow-md'
      }`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium">
            {column.name}
          </CardTitle>
          <Badge variant="secondary" className="text-xs">
            {tasks.length}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="min-h-[200px]">
          <SortableContext
            items={tasks.map(task => task.id)}
            strategy={verticalListSortingStrategy}
          >
            {tasks.map((task) => (
              <SortableTask
                key={task.id}
                task={task}
                onClick={onTaskClick}
              />
            ))}
          </SortableContext>
          {tasks.length === 0 && isOver && (
            <div className="flex items-center justify-center h-32 border-2 border-dashed border-blue-300 rounded-lg bg-blue-50/50">
              <span className="text-sm text-blue-600 font-medium">Drop task here</span>
            </div>
          )}
        </div>
        <Button 
          variant="ghost" 
          className="w-full justify-start text-muted-foreground hover:bg-muted"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onAddTask(column.id);
          }}
        >
          + Add task
        </Button>
      </CardContent>
    </Card>
  );
}

export default function ProjectWorkspace() {
  const { id } = useParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState("board");
  const [project, setProject] = useState<Project | null>(null);
  const [projectTasks, setProjectTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  useEffect(() => {
    if (id) {
      loadProjectData();
    }
  }, [id]);

  // Add focus event listener to refresh data when user returns to tab
  useEffect(() => {
    const handleFocus = () => {
      if (id) {
        loadProjectData();
      }
    };
    
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [id]);

  // Add custom event listener to refresh data when tasks are created
  useEffect(() => {
    const handleTaskCreated = (event: CustomEvent) => {
      if (id && event.detail?.projectId === id) {
        console.log("Task created for this project, refreshing data...");
        loadProjectData();
      }
    };
    
    window.addEventListener('taskCreated', handleTaskCreated as EventListener);
    return () => window.removeEventListener('taskCreated', handleTaskCreated as EventListener);
  }, [id]);

  // Add periodic refresh to ensure data stays up-to-date
  useEffect(() => {
    const interval = setInterval(() => {
      if (id) {
        console.log("Periodic refresh of project data...");
        loadProjectData();
      }
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, [id]);

  const loadProjectData = async () => {
    if (!id) return;
    
    setLoading(true);
    setError(null);
    
    try {
      console.log("Loading project data for ID:", id);
      const [projectData, tasksData] = await Promise.all([
        apiClient.getProject(id),
        apiClient.getProjectTasks(id)
      ]);
      
      console.log("Project data:", projectData);
      console.log("Tasks data:", tasksData);
      
      if (!projectData) {
        setError("Project not found");
        return;
      }
      
      setProject(projectData);
      setProjectTasks(tasksData);
    } catch (err) {
      console.error("Failed to load project data:", err);
      setError("Failed to load project data");
    } finally {
      setLoading(false);
    }
  };

  const handleAddTask = async (columnId: string) => {
    console.log("handleAddTask called with columnId:", columnId);
    if (!id) {
      console.log("No project ID available");
      return;
    }
    
    const title = prompt("Enter task title:");
    if (!title?.trim()) {
      console.log("No title provided");
      return;
    }
    
    console.log("Creating task with:", {
      title: title.trim(),
      projectId: id,
      columnId: columnId
    });
    
    try {
      const newTask = await apiClient.createTask({
        title: title.trim(),
        description: "",
        projectId: id,
        listId: columnId,
        priority: "medium",
        status: "todo",
        columnId: columnId
      });
      
      console.log("Task created successfully:", newTask);
      setProjectTasks(prev => [...prev, newTask]);
      
      // Dispatch custom event to notify other pages
      const taskCreatedEvent = new CustomEvent('taskCreated', {
        detail: { projectId: id }
      });
      window.dispatchEvent(taskCreatedEvent);
      
      // Refresh project data to update stats
      loadProjectData();
    } catch (err) {
      console.error("Failed to create task:", err);
      alert(`Failed to create task: ${err instanceof Error ? err.message : 'Please try again.'}`);
    }
  };

  const handleTaskClick = (task: Task) => {
    // For now, just show task details in an alert
    // TODO: Implement proper task editing dialog
    const details = [
      `Title: ${task.title}`,
      `Description: ${task.description || 'No description'}`,
      `Priority: ${task.priority}`,
      `Status: ${task.status}`,
      `Due Date: ${task.dueDate || 'No due date'}`,
      `Assignee: ${task.assignee || 'Unassigned'}`
    ].join('\n');
    
    alert(`Task Details:\n\n${details}`);
  };

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const task = projectTasks.find(t => t.id === active.id);
    setActiveTask(task || null);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    
    console.log("Drag end:", { activeId: active.id, overId: over?.id, activeTask: activeTask?.title });
    
    if (!over || !activeTask) {
      setActiveTask(null);
      return;
    }

    const taskId = active.id as string;
    const newColumnId = over.id as string;

    // Find the task and check if it's moving to a different column
    const task = projectTasks.find(t => t.id === taskId);
    if (!task || task.listId === newColumnId) {
      console.log("No move needed:", { taskId, currentColumn: task?.listId, newColumnId });
      setActiveTask(null);
      return;
    }

    console.log("Moving task:", { taskId, from: task.listId, to: newColumnId });

    try {
      // Update the task's column
      await apiClient.updateTask(taskId, { listId: newColumnId });
      
      console.log("Task moved successfully");
      
      // Update local state immediately for better UX
      setProjectTasks(prev => 
        prev.map(t => 
          t.id === taskId ? { ...t, listId: newColumnId } : t
        )
      );
      
      // Refresh project data to update stats
      loadProjectData();
    } catch (err) {
      console.error("Failed to move task:", err);
      alert(`Failed to move task: ${err instanceof Error ? err.message : 'Please try again.'}`);
    } finally {
      setActiveTask(null);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-4 h-4 rounded-full bg-muted animate-pulse" />
            <div className="space-y-2">
              <div className="h-8 bg-muted rounded w-64 animate-pulse" />
              <div className="h-4 bg-muted rounded w-96 animate-pulse" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="h-8 bg-muted rounded animate-pulse" />
                  <div className="h-4 bg-muted rounded w-24 mt-2 animate-pulse" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <h3 className="text-lg font-semibold mb-2">
              {error || "Project not found"}
            </h3>
            <p className="text-muted-foreground">
              {error || "The project you're looking for doesn't exist or has been deleted."}
            </p>
            <Button 
              className="mt-4" 
              onClick={loadProjectData}
              disabled={loading}
            >
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Project Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-4 h-4 rounded-full bg-${project.color}-500`} />
          <div>
            <h1 className="text-3xl font-bold">{project.name}</h1>
            <p className="text-muted-foreground">{project.description}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={loadProjectData}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh"}
          </Button>
          <Button variant="outline" size="sm" className="gap-2">
            <Users className="h-4 w-4" />
            {project.members.length}
          </Button>
          <Button variant="outline" size="sm" className="gap-2">
            <Share2 className="h-4 w-4" />
            Share
          </Button>
          <Button variant="outline" size="sm">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Project Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{projectTasks.length}</div>
            <p className="text-sm text-muted-foreground">Total Tasks</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-success">
              {projectTasks.filter(t => t.completed).length}
            </div>
            <p className="text-sm text-muted-foreground">Completed</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-warning">
              {projectTasks.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < new Date()).length}
            </div>
            <p className="text-sm text-muted-foreground">Overdue</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{project.members.length}</div>
            <p className="text-sm text-muted-foreground">Team Members</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-6 lg:w-auto lg:grid-cols-6">
          <TabsTrigger value="board" className="gap-2">
            <Kanban className="h-4 w-4" />
            Board
          </TabsTrigger>
          <TabsTrigger value="list" className="gap-2">
            <List className="h-4 w-4" />
            List
          </TabsTrigger>
          <TabsTrigger value="calendar" className="gap-2">
            <Calendar className="h-4 w-4" />
            Calendar
          </TabsTrigger>
          <TabsTrigger value="timeline" className="gap-2">
            <GanttChart className="h-4 w-4" />
            Timeline
          </TabsTrigger>
          <TabsTrigger value="analytics" className="gap-2">
            <BarChart3 className="h-4 w-4" />
            Analytics
          </TabsTrigger>
          <TabsTrigger value="settings" className="gap-2">
            <Settings className="h-4 w-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="board">
          <DndContext
            sensors={sensors}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {project.columns.map((column) => {
                const columnTasks = projectTasks.filter(task => task.listId === column.id);
                
                return (
                  <DroppableColumn
                    key={column.id}
                    column={column}
                    tasks={columnTasks}
                    onAddTask={handleAddTask}
                    onTaskClick={handleTaskClick}
                  />
                );
              })}
            </div>
            <DragOverlay>
              {activeTask ? (
                <Card className="p-3 cursor-pointer hover:shadow-md transition-shadow mb-2 opacity-90">
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium line-clamp-2">
                      {activeTask.title}
                    </h4>
                    {activeTask.description && (
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {activeTask.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between">
                      <div className="flex gap-1">
                        {activeTask.labels.slice(0, 2).map((label) => (
                          <Badge key={label} variant="outline" className="text-xs">
                            {label}
                          </Badge>
                        ))}
                      </div>
                      <Badge 
                        variant={activeTask.priority === 'urgent' ? 'destructive' : 'secondary'}
                        className="text-xs"
                      >
                        {activeTask.priority}
                      </Badge>
                    </div>
                  </div>
                </Card>
              ) : null}
            </DragOverlay>
          </DndContext>
        </TabsContent>

        <TabsContent value="list">
          <Card>
            <CardHeader>
              <CardTitle>Task List</CardTitle>
              <CardDescription>
                All project tasks in a sortable table view
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {projectTasks.map((task) => (
                  <div key={task.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <div className={`w-2 h-2 rounded-full bg-priority-${task.priority}`} />
                        <h4 className="font-medium">{task.title}</h4>
                        <div className="flex gap-1">
                          {task.labels.slice(0, 3).map((label) => (
                            <Badge key={label} variant="outline" className="text-xs">
                              {label}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      {task.description && (
                        <p className="text-sm text-muted-foreground mt-1 ml-5">
                          {task.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{project.columns.find(c => c.id === task.listId)?.name}</span>
                      {task.dueDate && (
                        <span>{new Date(task.dueDate).toLocaleDateString()}</span>
                      )}
                      <Button variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calendar">
          <Card>
            <CardHeader>
              <CardTitle>Calendar View</CardTitle>
              <CardDescription>
                View and schedule tasks on a calendar
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[600px]">
                <BigCalendar
                  localizer={localizer}
                  events={projectTasks
                    .filter(task => task.dueDate)
                    .map(task => ({
                      id: task.id,
                      title: task.title,
                      start: new Date(task.dueDate!),
                      end: new Date(task.dueDate!),
                      resource: task
                    }))}
                  startAccessor="start"
                  endAccessor="end"
                  style={{ height: '100%' }}
                  onSelectEvent={(event) => {
                    const task = event.resource as Task;
                    handleTaskClick(task);
                  }}
                  views={['month', 'week', 'day']}
                  defaultView="month"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeline">
          <Card>
            <CardHeader>
              <CardTitle>Timeline View</CardTitle>
              <CardDescription>
                Gantt-style timeline for project planning
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {projectTasks
                  .filter(task => task.dueDate || task.startDate)
                  .map((task) => {
                    const startDate = task.startDate ? new Date(task.startDate) : new Date();
                    const endDate = task.dueDate ? new Date(task.dueDate) : new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000);
                    const duration = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
                    
                    return (
                      <div key={task.id} className="flex items-center gap-4 p-3 border rounded-lg">
                        <div className="w-48">
                          <h4 className="font-medium">{task.title}</h4>
                          <p className="text-sm text-muted-foreground">{task.description}</p>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <div className="w-32 text-sm text-muted-foreground">
                              {startDate.toLocaleDateString()}
                            </div>
                            <div className="flex-1 bg-muted rounded-full h-2 relative">
                              <div 
                                className="bg-primary h-2 rounded-full"
                                style={{ width: `${Math.min(100, duration * 10)}%` }}
                              />
                            </div>
                            <div className="w-32 text-sm text-muted-foreground text-right">
                              {endDate.toLocaleDateString()}
                            </div>
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">
                            {duration} day{duration !== 1 ? 's' : ''}
                          </div>
                        </div>
                        <Badge variant={task.completed ? 'default' : 'secondary'}>
                          {task.completed ? 'Completed' : 'In Progress'}
                        </Badge>
                      </div>
                    );
                  })}
                {projectTasks.filter(task => task.dueDate || task.startDate).length === 0 && (
                  <div className="text-center py-12">
                    <GanttChart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Timeline Data</h3>
                    <p className="text-muted-foreground">
                      Add due dates to tasks to see them in the timeline view.
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics">
          <div className="space-y-6">
            {/* Key Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold">{projectTasks.length}</div>
                  <p className="text-sm text-muted-foreground">Total Tasks</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-green-600">
                    {projectTasks.filter(t => t.completed).length}
                  </div>
                  <p className="text-sm text-muted-foreground">Completed</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-orange-600">
                    {projectTasks.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < new Date()).length}
                  </div>
                  <p className="text-sm text-muted-foreground">Overdue</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="text-2xl font-bold text-blue-600">
                    {Math.round((projectTasks.filter(t => t.completed).length / Math.max(1, projectTasks.length)) * 100)}%
                  </div>
                  <p className="text-sm text-muted-foreground">Completion Rate</p>
                </CardContent>
              </Card>
            </div>

            {/* Priority Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Task Priority Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {['urgent', 'high', 'medium', 'low'].map((priority) => {
                    const count = projectTasks.filter(t => t.priority === priority).length;
                    const percentage = projectTasks.length > 0 ? (count / projectTasks.length) * 100 : 0;
                    
                    return (
                      <div key={priority} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="capitalize">{priority}</span>
                          <span>{count} tasks ({percentage.toFixed(1)}%)</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${
                              priority === 'urgent' ? 'bg-red-500' :
                              priority === 'high' ? 'bg-orange-500' :
                              priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                            }`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Column Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Tasks by Column</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {project.columns.map((column) => {
                    const count = projectTasks.filter(t => t.listId === column.id).length;
                    const percentage = projectTasks.length > 0 ? (count / projectTasks.length) * 100 : 0;
                    
                    return (
                      <div key={column.id} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>{column.name}</span>
                          <span>{count} tasks ({percentage.toFixed(1)}%)</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div 
                            className="bg-primary h-2 rounded-full"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {projectTasks
                    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
                    .slice(0, 5)
                    .map((task) => (
                      <div key={task.id} className="flex items-center gap-3 p-2 border rounded">
                        <div className={`w-2 h-2 rounded-full ${
                          task.completed ? 'bg-green-500' : 'bg-blue-500'
                        }`} />
                        <div className="flex-1">
                          <p className="text-sm font-medium">{task.title}</p>
                          <p className="text-xs text-muted-foreground">
                            Updated {new Date(task.updatedAt).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge variant={task.completed ? 'default' : 'secondary'}>
                          {task.completed ? 'Completed' : 'Active'}
                        </Badge>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>Project Settings</CardTitle>
              <CardDescription>
                Configure project details and permissions
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Project Information</h4>
                  <div className="space-y-2">
                    <div>
                      <span className="text-sm text-muted-foreground">Name:</span>
                      <p className="font-medium">{project.name}</p>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">Description:</span>
                      <p>{project.description}</p>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h4 className="font-medium mb-2">Team Members</h4>
                  <p className="text-sm text-muted-foreground">
                    {project.members.length} member{project.members.length > 1 ? 's' : ''}
                  </p>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Columns</h4>
                  <div className="space-y-1">
                    {project.columns.map((column) => (
                      <div key={column.id} className="text-sm">
                        {column.name}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}