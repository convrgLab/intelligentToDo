import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  Clock, 
  AlertCircle, 
  Calendar, 
  CheckCircle2, 
  TrendingUp,
  Zap,
  Plus,
  FileDown,
  Brain
} from "lucide-react";
import { TaskCreateDialog } from "@/components/dialogs/TaskCreateDialog";
import { ImportDialog } from "@/components/dialogs/ImportDialog";
import { AIInsightsDialog } from "@/components/dialogs/AIInsightsDialog";
import { useAppContext } from "@/contexts/AppContext";
import { apiClient } from "@/lib/api-client";
import { Task, Project } from "@/lib/mock-data";

export default function Dashboard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const { 
    showTaskDialog, 
    setShowTaskDialog, 
    showImportDialog, 
    setShowImportDialog, 
    showAIInsights, 
    setShowAIInsights 
  } = useAppContext();

  const today = new Date();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [tasksData, projectsData] = await Promise.all([
        apiClient.getTasks(),
        apiClient.getProjects()
      ]);
      setTasks(tasksData);
      setProjects(projectsData);
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const tasksToday = tasks.filter(task => {
    if (!task.dueDate) return false;
    const dueDate = new Date(task.dueDate);
    return dueDate.toDateString() === today.toDateString();
  });

  const overdueTasks = tasks.filter(task => {
    if (!task.dueDate) return false;
    const dueDate = new Date(task.dueDate);
    return dueDate < today && !task.completed;
  });

  const completedThisWeek = tasks.filter(task => {
    if (!task.completed) return false;
    const updatedDate = new Date(task.updatedAt);
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    return updatedDate >= weekAgo;
  });

  const upcomingTasks = tasks.filter(task => {
    if (!task.dueDate || task.completed) return false;
    const dueDate = new Date(task.dueDate);
    const threeDaysFromNow = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000);
    return dueDate > today && dueDate <= threeDaysFromNow;
  });

  const handleTaskCreated = (newTask: Task) => {
    setTasks(prev => [...prev, newTask]);
  };

  const handleImportComplete = (result: { imported: number; errors: number }) => {
    if (result.imported > 0) {
      loadDashboardData(); // Reload data after import
    }
  };

  const handleAICategorize = async () => {
    try {
      const uncategorizedTasks = tasks.filter(task => 
        task.labels.includes('ai-parsed') || !task.projectId
      );
      if (uncategorizedTasks.length > 0) {
        await apiClient.categorizeTasks(uncategorizedTasks);
        loadDashboardData(); // Reload after categorization
      }
    } catch (error) {
      console.error("Failed to categorize tasks:", error);
    }
  };

  const handleScheduleFocusTime = () => {
    // This would integrate with calendar API
    alert("Focus time scheduling feature coming soon!");
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-primary bg-clip-text text-transparent">
            Good morning, John
          </h1>
          <p className="text-muted-foreground mt-1">
            Here's what's happening with your tasks today
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            className="gap-2"
            onClick={() => setShowImportDialog(true)}
          >
            <FileDown className="h-4 w-4" />
            Import Tasks
          </Button>
          <Button 
            className="gap-2"
            onClick={() => setShowAIInsights(true)}
          >
            <Brain className="h-4 w-4" />
            AI Plan My Week
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Due Today</CardTitle>
            <Clock className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{tasksToday.length}</div>
            <p className="text-xs text-muted-foreground">
              {tasksToday.length > 0 ? "Focus on these first" : "All caught up!"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-destructive">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{overdueTasks.length}</div>
            <p className="text-xs text-muted-foreground">
              {overdueTasks.length > 0 ? "Needs attention" : "None overdue"}
            </p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-warning">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
            <Calendar className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{upcomingTasks.length}</div>
            <p className="text-xs text-muted-foreground">Next 3 days</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-success">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedThisWeek.length}</div>
            <p className="text-xs text-muted-foreground">This week</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* AI Insights */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-accent-bright" />
              AI Insights
            </CardTitle>
            <CardDescription>
              Intelligent suggestions to optimize your productivity
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-sm text-muted-foreground">Loading AI insights...</div>
              </div>
            ) : (
              <>
                {/* Priority Focus */}
                {tasksToday.length > 0 && (
                  <div className="p-4 rounded-lg border bg-primary-muted">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-full bg-primary/20">
                        <TrendingUp className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium">Priority Focus</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          You have {tasksToday.length} task{tasksToday.length > 1 ? 's' : ''} due today. 
                          Focus on "{tasksToday[0]?.title || 'your most important task'}" first.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Overdue Warning */}
                {overdueTasks.length > 0 && (
                  <div className="p-4 rounded-lg border bg-warning-muted">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-full bg-warning/20">
                        <AlertCircle className="h-4 w-4 text-warning" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium">Overdue Tasks</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          You have {overdueTasks.length} overdue task{overdueTasks.length > 1 ? 's' : ''}. 
                          Consider updating deadlines or prioritizing these items.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Progress Update */}
                {completedThisWeek.length > 0 && (
                  <div className="p-4 rounded-lg border bg-success-muted">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-full bg-success/20">
                        <CheckCircle2 className="h-4 w-4 text-success" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium">Great Progress</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          You've completed {completedThisWeek.length} task{completedThisWeek.length > 1 ? 's' : ''} this week. 
                          Keep up the momentum!
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* No insights state */}
                {tasksToday.length === 0 && overdueTasks.length === 0 && completedThisWeek.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Brain className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>No tasks found. Create your first task to get AI insights!</p>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks and shortcuts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              className="w-full justify-start gap-2" 
              variant="outline"
              onClick={() => setShowTaskDialog(true)}
            >
              <Plus className="h-4 w-4" />
              Create Task
            </Button>
            <Button 
              className="w-full justify-start gap-2" 
              variant="outline"
              onClick={handleAICategorize}
            >
              <Brain className="h-4 w-4" />  
              AI Categorize Inbox
            </Button>
            <Button 
              className="w-full justify-start gap-2" 
              variant="outline"
              onClick={handleScheduleFocusTime}
            >
              <Calendar className="h-4 w-4" />
              Schedule Focus Time
            </Button>
            <Button 
              className="w-full justify-start gap-2" 
              variant="outline"
              onClick={() => setShowImportDialog(true)}
            >
              <FileDown className="h-4 w-4" />
              Import from CSV
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Project Progress */}
      <Card>
        <CardHeader>
          <CardTitle>Project Progress</CardTitle>
          <CardDescription>Current status of your active projects</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-sm text-muted-foreground">Loading projects...</div>
              </div>
            ) : projects.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No projects found. Create your first project to get started.
              </div>
            ) : (
              projects.map((project) => {
                const projectTasks = tasks.filter(task => task.projectId === project.id);
                const completedTasks = projectTasks.filter(task => task.completed);
                const progressPercent = projectTasks.length > 0 
                  ? Math.round((completedTasks.length / projectTasks.length) * 100)
                  : 0;

                return (
                  <div key={project.id} className="flex items-center gap-4 p-4 rounded-lg border">
                    <div className={`w-3 h-3 rounded-full bg-${project.color}-500`} />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{project.name}</h4>
                        <Badge variant="secondary">{progressPercent}%</Badge>
                      </div>
                      <Progress value={progressPercent} className="h-2" />
                      <p className="text-sm text-muted-foreground mt-1">
                        {completedTasks.length} of {projectTasks.length} tasks completed
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Dialogs */}
      <TaskCreateDialog
        open={showTaskDialog}
        onOpenChange={setShowTaskDialog}
        onTaskCreated={handleTaskCreated}
      />
      
      <ImportDialog
        open={showImportDialog}
        onOpenChange={setShowImportDialog}
        onImportComplete={handleImportComplete}
      />
      
      <AIInsightsDialog
        open={showAIInsights}
        onOpenChange={setShowAIInsights}
        projectId={projects[0]?.id}
      />
    </div>
  );
}