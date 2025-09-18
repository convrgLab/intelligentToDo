import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { 
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Users,
  Calendar,
  TrendingUp,
  AlertTriangle,
  CheckCircle2
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { Project, Task } from "@/lib/mock-data";
import { useNavigate } from "react-router-dom";
import ProjectCreateDialog from "@/components/dialogs/ProjectCreateDialog";

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadProjectsData();
  }, []);

  const loadProjectsData = async () => {
    setLoading(true);
    try {
      const [projectsData, tasksData] = await Promise.all([
        apiClient.getProjects(),
        apiClient.getTasks()
      ]);
      setProjects(projectsData);
      setTasks(tasksData);
    } catch (error) {
      console.error("Failed to load projects data:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredProjects = projects.filter(project =>
    project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (project.description && project.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const getProjectStats = (projectId: string) => {
    const projectTasks = tasks.filter(task => task.projectId === projectId);
    const completedTasks = projectTasks.filter(task => task.completed);
    const overdueTasks = projectTasks.filter(task => {
      if (!task.dueDate || task.completed) return false;
      return new Date(task.dueDate) < new Date();
    });
    
    const progressPercent = projectTasks.length > 0 
      ? Math.round((completedTasks.length / projectTasks.length) * 100)
      : 0;

    let health: "healthy" | "warning" | "critical" = "healthy";
    if (overdueTasks.length > 2) health = "critical";
    else if (overdueTasks.length > 0 || progressPercent < 30) health = "warning";

    return {
      totalTasks: projectTasks.length,
      completedTasks: completedTasks.length,
      overdueTasks: overdueTasks.length,
      progressPercent,
      health
    };
  };

  const getHealthColor = (health: string) => {
    switch (health) {
      case "healthy": return "text-success";
      case "warning": return "text-warning";
      case "critical": return "text-destructive";
      default: return "text-muted-foreground";
    }
  };

  const getHealthIcon = (health: string) => {
    switch (health) {
      case "healthy": return CheckCircle2;
      case "warning": return AlertTriangle;
      case "critical": return AlertTriangle;
      default: return CheckCircle2;
    }
  };

  const handleCreateProject = () => {
    setShowCreateDialog(true);
  };

  const handleEditProject = async (projectId: string) => {
    // This would open an edit dialog
    alert(`Edit project ${projectId} - Feature coming soon!`);
  };

  const handleDuplicateProject = async (projectId: string) => {
    try {
      const project = projects.find(p => p.id === projectId);
      if (project) {
        const duplicatedProject = {
          ...project,
          name: `${project.name} (Copy)`,
          id: undefined // Let the API generate a new ID
        };
        await apiClient.createProject(duplicatedProject);
        await loadProjectsData();
        
        // Dispatch custom event to notify other components
        const projectCreatedEvent = new CustomEvent('projectCreated');
        window.dispatchEvent(projectCreatedEvent);
      }
    } catch (error) {
      console.error("Failed to duplicate project:", error);
      alert("Failed to duplicate project. Please try again.");
    }
  };

  const handleExportProject = async (projectId: string) => {
    try {
      const project = projects.find(p => p.id === projectId);
      if (project) {
        const projectTasks = tasks.filter(task => task.projectId === projectId);
        const exportData = {
          project,
          tasks: projectTasks,
          exportedAt: new Date().toISOString()
        };
        
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${project.name.replace(/\s+/g, '_')}_export.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error("Failed to export project:", error);
      alert("Failed to export project. Please try again.");
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    if (window.confirm("Are you sure you want to delete this project? This action cannot be undone.")) {
      try {
        await apiClient.deleteProject(projectId);
        await loadProjectsData();
      } catch (error) {
        console.error("Failed to delete project:", error);
        alert("Failed to delete project. Please try again.");
      }
    }
  };

  const handleFilters = () => {
    // This would open a filters dialog
    alert("Advanced filters feature coming soon!");
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Projects</h1>
          <p className="text-muted-foreground mt-1">
            Manage and track your project progress
          </p>
        </div>
        <Button className="gap-2" onClick={handleCreateProject}>
          <Plus className="h-4 w-4" />
          New Project
        </Button>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search projects..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button variant="outline" className="gap-2" onClick={handleFilters}>
          <Filter className="h-4 w-4" />
          Filters
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">View</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => setViewMode("grid")}>
              Grid View
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setViewMode("list")}>
              List View
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-muted" />
                    <div className="space-y-2">
                      <div className="h-4 bg-muted rounded w-32" />
                      <div className="h-3 bg-muted rounded w-48" />
                    </div>
                  </div>
                  <div className="h-8 w-8 bg-muted rounded" />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="h-2 bg-muted rounded" />
                  <div className="h-2 bg-muted rounded w-3/4" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="h-4 bg-muted rounded" />
                  <div className="h-4 bg-muted rounded" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className={viewMode === "grid" 
          ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" 
          : "space-y-4"
        }>
          {filteredProjects.map((project) => {
            const stats = getProjectStats(project.id);
            const HealthIcon = getHealthIcon(stats.health);

            return (
              <Card 
                key={project.id} 
                className="transition-all hover:shadow-lg cursor-pointer group"
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-3 rounded-full bg-${project.color}-500`} />
                      <div>
                        <CardTitle className="text-lg group-hover:text-primary transition-colors">
                          {project.name}
                        </CardTitle>
                        <CardDescription className="mt-1">
                          {project.description}
                        </CardDescription>
                      </div>
                    </div>
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleEditProject(project.id)}>
                          Edit Project
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDuplicateProject(project.id)}>
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleExportProject(project.id)}>
                          Export
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="text-destructive"
                          onClick={() => handleDeleteProject(project.id)}
                        >
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Progress */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium">{stats.progressPercent}%</span>
                    </div>
                    <Progress value={stats.progressPercent} className="h-2" />
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-success" />
                      <span>{stats.completedTasks}/{stats.totalTasks} tasks</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span>{project.members.length} members</span>
                    </div>
                  </div>

                  {/* Health & Due Date */}
                  <div className="flex items-center justify-between pt-2 border-t">
                    <div className="flex items-center gap-2">
                      <HealthIcon className={`h-4 w-4 ${getHealthColor(stats.health)}`} />
                      <span className={`text-sm capitalize ${getHealthColor(stats.health)}`}>
                        {stats.health}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span>Updated {new Date(project.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Overdue Warning */}
                  {stats.overdueTasks > 0 && (
                    <div className="p-2 rounded-lg bg-warning-muted border border-warning/20">
                      <div className="flex items-center gap-2 text-sm">
                        <AlertTriangle className="h-4 w-4 text-warning" />
                        <span>{stats.overdueTasks} overdue task{stats.overdueTasks > 1 ? 's' : ''}</span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {!loading && filteredProjects.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="p-4 rounded-full bg-muted mb-4">
              <Plus className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">
              {searchTerm ? "No projects found" : "No projects yet"}
            </h3>
            <p className="text-muted-foreground text-center max-w-md mb-4">
              {searchTerm 
                ? `No projects match "${searchTerm}". Try a different search term.`
                : "Create your first project to organize and track your tasks."
              }
            </p>
            {!searchTerm && (
              <Button className="gap-2" onClick={handleCreateProject}>
                <Plus className="h-4 w-4" />
                Create Project
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Project Create Dialog */}
      <ProjectCreateDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onProjectCreated={loadProjectsData}
      />
    </div>
  );
}