import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { 
  Brain,
  MoreHorizontal,
  Check,
  X,
  FolderPlus,
  Calendar,
  AlertCircle
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { Task, Project } from "@/lib/mock-data";

export default function Inbox() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedTasks, setSelectedTasks] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [categorizing, setCategorizing] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<Record<string, any>>({});

  // Filter uncategorized tasks (tasks without proper project assignment or with ai-parsed label)
  const uncategorizedTasks = tasks.filter(task => 
    task.labels.includes('ai-parsed') || !task.projectId || task.projectId === 'inbox'
  );

  useEffect(() => {
    loadInboxData();
  }, []);

  const loadInboxData = async () => {
    setLoading(true);
    try {
      const [tasksData, projectsData] = await Promise.all([
        apiClient.getTasks(),
        apiClient.getProjects()
      ]);
      setTasks(tasksData);
      setProjects(projectsData);
      
      // Get AI suggestions for uncategorized tasks
      const uncategorizedTasks = tasksData.filter(task => 
        task.labels.includes('ai-parsed') || !task.projectId || task.projectId === 'inbox'
      );
      
      if (uncategorizedTasks.length > 0) {
        await loadAISuggestions(uncategorizedTasks);
      }
    } catch (error) {
      console.error("Failed to load inbox data:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadAISuggestions = async (tasks: Task[]) => {
    try {
      const taskIds = tasks.map(task => task.id);
      const suggestions = await apiClient.categorizeTasks(taskIds);
      
      // Store suggestions by task ID
      const suggestionsMap: Record<string, any> = {};
      suggestions.suggestions.forEach((suggestion: any) => {
        suggestionsMap[suggestion.task_id] = suggestion;
      });
      setAiSuggestions(suggestionsMap);
    } catch (error) {
      console.error("Failed to load AI suggestions:", error);
    }
  };

  const toggleTaskSelection = (taskId: string) => {
    setSelectedTasks(prev => 
      prev.includes(taskId) 
        ? prev.filter(id => id !== taskId)
        : [...prev, taskId]
    );
  };

  const selectAllTasks = () => {
    setSelectedTasks(uncategorizedTasks.map(task => task.id));
  };

  const clearSelection = () => {
    setSelectedTasks([]);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-priority-urgent';
      case 'high': return 'bg-priority-high';
      case 'medium': return 'bg-priority-medium';
      case 'low': return 'bg-priority-low';
      default: return 'bg-muted';
    }
  };

  const handleBulkAssignProject = () => {
    // This would open a project assignment dialog
    alert("Bulk project assignment feature coming soon!");
  };

  const handleAICategorizeAll = async () => {
    if (uncategorizedTasks.length === 0) return;
    
    setCategorizing(true);
    try {
      await apiClient.categorizeTasks(uncategorizedTasks);
      // Reload data after categorization
      await loadInboxData();
      clearSelection();
    } catch (error) {
      console.error("Failed to categorize tasks:", error);
      alert("Failed to categorize tasks. Please try again.");
    } finally {
      setCategorizing(false);
    }
  };

  const handleAcceptAllSuggestions = async () => {
    if (selectedTasks.length === 0) return;
    
    try {
      // This would accept all AI suggestions for selected tasks
      const selectedTasksData = tasks.filter(task => selectedTasks.includes(task.id));
      await apiClient.categorizeTasks(selectedTasksData);
      await loadInboxData();
      clearSelection();
    } catch (error) {
      console.error("Failed to accept suggestions:", error);
      alert("Failed to accept suggestions. Please try again.");
    }
  };

  const handleReCategorize = async () => {
    if (selectedTasks.length === 0) return;
    
    try {
      const selectedTasksData = tasks.filter(task => selectedTasks.includes(task.id));
      await apiClient.categorizeTasks(selectedTasksData);
      await loadInboxData();
      clearSelection();
    } catch (error) {
      console.error("Failed to re-categorize tasks:", error);
      alert("Failed to re-categorize tasks. Please try again.");
    }
  };

  const handleAcceptSuggestion = async (taskId: string) => {
    try {
      const suggestion = aiSuggestions[taskId];
      if (suggestion) {
        // Apply the AI suggestion to the task
        await apiClient.updateTask(taskId, {
          projectId: projects.find(p => p.name === suggestion.project)?.id || taskId,
          labels: suggestion.labels || [],
        });
        await loadInboxData();
      } else {
        // Fallback to regular categorization
        const task = tasks.find(t => t.id === taskId);
        if (task) {
          await apiClient.categorizeTasks([task]);
          await loadInboxData();
        }
      }
    } catch (error) {
      console.error("Failed to accept suggestion:", error);
      alert("Failed to accept suggestion. Please try again.");
    }
  };

  const handleRejectSuggestion = (taskId: string) => {
    // Remove from selected tasks if it was selected
    setSelectedTasks(prev => prev.filter(id => id !== taskId));
    // In a real app, this might mark the suggestion as rejected
    console.log("Rejected suggestion for task:", taskId);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Inbox</h1>
          <p className="text-muted-foreground mt-1">
            {uncategorizedTasks.length} uncategorized tasks waiting for review
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            className="gap-2"
            onClick={handleBulkAssignProject}
            disabled={uncategorizedTasks.length === 0}
          >
            <FolderPlus className="h-4 w-4" />
            Bulk Assign Project
          </Button>
          <Button 
            className="gap-2"
            onClick={handleAICategorizeAll}
            disabled={uncategorizedTasks.length === 0 || categorizing}
          >
            <Brain className="h-4 w-4" />
            {categorizing ? "Categorizing..." : "AI Categorize All"}
          </Button>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedTasks.length > 0 && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium">
                  {selectedTasks.length} task{selectedTasks.length > 1 ? 's' : ''} selected
                </span>
                <Button size="sm" variant="outline" onClick={clearSelection}>
                  Clear
                </Button>
              </div>
              <div className="flex gap-2">
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="gap-2"
                  onClick={handleAcceptAllSuggestions}
                >
                  <Check className="h-3 w-3" />
                  Accept All Suggestions  
                </Button>
                <Button 
                  size="sm" 
                  className="gap-2"
                  onClick={handleReCategorize}
                >
                  <Brain className="h-3 w-3" />
                  Re-categorize
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Task List */}
      <div className="space-y-4">
        {loading ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4"></div>
              <p className="text-muted-foreground">Loading inbox tasks...</p>
            </CardContent>
          </Card>
        ) : uncategorizedTasks.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Check className="h-12 w-12 text-success mb-4" />
              <h3 className="text-lg font-semibold mb-2">Inbox is empty!</h3>
              <p className="text-muted-foreground text-center max-w-md">
                All your tasks have been categorized and organized. 
                New tasks will appear here for review.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Select All */}
            <div className="flex items-center gap-3 py-2">
              <Checkbox 
                checked={selectedTasks.length === uncategorizedTasks.length}
                onCheckedChange={(checked) => {
                  if (checked) selectAllTasks();
                  else clearSelection();
                }}
              />
              <span className="text-sm text-muted-foreground">
                Select all tasks
              </span>
            </div>

            {/* Tasks */}
            {uncategorizedTasks.map((task) => (
              <Card key={task.id} className="transition-all hover:shadow-md">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <Checkbox 
                      checked={selectedTasks.includes(task.id)}
                      onCheckedChange={() => toggleTaskSelection(task.id)}
                    />
                    
                    <div className="flex-1 space-y-3">
                      {/* Task Header */}
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <div className={`w-1 h-4 rounded-full ${getPriorityColor(task.priority)}`} />
                            <h3 className="font-medium">{task.title}</h3>
                            <Badge variant="secondary" className="text-xs">
                              {task.priority}
                            </Badge>
                          </div>
                          {task.description && (
                            <p className="text-sm text-muted-foreground">
                              {task.description}
                            </p>
                          )}
                        </div>
                        
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>Edit Task</DropdownMenuItem>
                            <DropdownMenuItem>Duplicate</DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive">
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      {/* AI Suggestions */}
                      <div className="p-3 rounded-lg bg-accent/10 border border-accent/20">
                        <div className="flex items-center gap-2 mb-2">
                          <Brain className="h-4 w-4 text-accent-bright" />
                          <span className="text-sm font-medium">AI Suggestions</span>
                          {aiSuggestions[task.id] && (
                            <Badge variant="outline" className="text-xs">
                              {Math.round((aiSuggestions[task.id].confidence || 0.75) * 100)}% confidence
                            </Badge>
                          )}
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                          <div>
                            <span className="text-muted-foreground">Project:</span>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="w-2 h-2 rounded-full bg-blue-500" />
                              <span>
                                {aiSuggestions[task.id]?.project || 
                                 (projects.find(p => p.id === task.projectId)?.name) || 
                                 'No project assigned'}
                              </span>
                            </div>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Labels:</span>
                            <div className="flex gap-1 mt-1">
                              {(aiSuggestions[task.id]?.labels || task.labels || []).slice(0, 2).map((label: string, idx: number) => (
                                <Badge key={idx} variant="secondary" className="text-xs">
                                  {label}
                                </Badge>
                              ))}
                              {(!aiSuggestions[task.id]?.labels && task.labels.length === 0) && (
                                <>
                                  <Badge variant="secondary" className="text-xs">ai-suggested</Badge>
                                  <Badge variant="secondary" className="text-xs">categorized</Badge>
                                </>
                              )}
                            </div>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Due:</span>
                            <div className="flex items-center gap-1 mt-1">
                              <Calendar className="h-3 w-3" />
                              <span>
                                {task.dueDate 
                                  ? new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                                  : 'No due date'
                                }
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex gap-2 mt-3">
                          <Button 
                            size="sm" 
                            className="gap-2"
                            onClick={() => handleAcceptSuggestion(task.id)}
                          >
                            <Check className="h-3 w-3" />
                            Accept
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="gap-2"
                            onClick={() => handleRejectSuggestion(task.id)}
                          >
                            <X className="h-3 w-3" />
                            Reject
                          </Button>
                        </div>
                      </div>
                      
                      {/* Task Labels */}
                      {task.labels.length > 0 && (
                        <div className="flex gap-1">
                          {task.labels.map((label) => (
                            <Badge key={label} variant="outline" className="text-xs">
                              {label}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </>
        )}
      </div>
    </div>
  );
}