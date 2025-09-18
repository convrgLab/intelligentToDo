import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Brain,
  Send,
  Wand2,
  Calendar,
  Tags,
  Lightbulb,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  Clock,
  Loader2
} from "lucide-react";
import { apiClient } from "@/lib/api-client";

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ParsedTask {
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  labels: string[];
  confidence: number;
}

interface QuickAction {
  icon: any;
  title: string;
  description: string;
  action: () => void;
}

export default function Assistant() {
  const [naturalLanguageInput, setNaturalLanguageInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: "Hi! I'm your AI productivity assistant. I can help you create tasks from natural language, categorize your work, generate subtasks, and answer questions about your schedule. How can I help you today?",
      timestamp: new Date(Date.now() - 5 * 60 * 1000)
    }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [parsedTask, setParsedTask] = useState<ParsedTask | null>(null);
  const [showParsedTask, setShowParsedTask] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [selectedColumnId, setSelectedColumnId] = useState<string>("");
  const [projects, setProjects] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);

  // Load data on component mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoadingProjects(true);
        const [projectsData, tasksData] = await Promise.all([
          apiClient.getProjects(),
          apiClient.getTasks()
        ]);
        
        // Load full project details to get columns
        const projectsWithColumns = await Promise.all(
          projectsData.map(async (project) => {
            try {
              const fullProject = await apiClient.getProject(project.id);
              return fullProject;
            } catch (error) {
              console.error(`Failed to load project ${project.id}:`, error);
              return project; // fallback to summary data
            }
          })
        );
        
        setProjects(projectsWithColumns);
        setTasks(tasksData);
        
        // Debug: Log project structure
        console.log("Projects with columns:", projectsWithColumns);
        
        // Set default project and column
        if (projectsWithColumns.length > 0) {
          setSelectedProjectId(projectsWithColumns[0].id);
          if (projectsWithColumns[0].columns && projectsWithColumns[0].columns.length > 0) {
            setSelectedColumnId(projectsWithColumns[0].columns[0].id);
            console.log("Default column set to:", projectsWithColumns[0].columns[0].name);
          } else {
            console.log("No columns found for project:", projectsWithColumns[0].name);
          }
        }
      } catch (error) {
        console.error("Failed to load data:", error);
      } finally {
        setIsLoadingProjects(false);
      }
    };
    loadData();
  }, []);

  const handleNaturalLanguageSubmit = async () => {
    if (!naturalLanguageInput.trim()) return;
    
    setIsProcessing(true);
    try {
      const result = await apiClient.parseNaturalLanguageTask(naturalLanguageInput);
      setParsedTask(result);
      setShowParsedTask(true);
      setNaturalLanguageInput("");
    } catch (error) {
      console.error("Failed to parse task:", error);
      alert("Failed to parse task. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleChatSubmit = async () => {
    if (!chatInput.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: chatInput,
      timestamp: new Date()
    };

    setChatMessages(prev => [...prev, userMessage]);
    setChatInput("");
    setIsProcessing(true);

    try {
      const messages = [...chatMessages, userMessage].map(msg => ({
        role: msg.role,
        content: msg.content
      }));
      
      const aiResponse = await apiClient.chatWithAI(messages);
      
      const aiMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: aiResponse.content,
        timestamp: new Date()
      };
      
      setChatMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error("Failed to get AI response:", error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "I'm sorry, I'm having trouble connecting to the AI service. Please try again later.",
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGenerateSubtasks = async () => {
    const taskTitle = prompt("Enter a task title to generate subtasks for:");
    if (!taskTitle?.trim()) return;
    
    setIsProcessing(true);
    try {
      const result = await apiClient.generateSubtasks(taskTitle);
      const subtasks = result.subtasks.map((subtask: any) => `• ${subtask.title}`).join('\n');
      const message = `Here are the suggested subtasks for "${taskTitle}":\n\n${subtasks}`;
      
      const aiMessage: ChatMessage = {
        id: Date.now().toString(),
        role: 'assistant',
        content: message,
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error("Failed to generate subtasks:", error);
      alert("Failed to generate subtasks. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCategorizeTasks = async () => {
    if (tasks.length === 0) {
      alert("No tasks available to categorize.");
      return;
    }
    
    setIsProcessing(true);
    try {
      const result = await apiClient.categorizeTasks(tasks);
      const suggestions = result.suggestions.map((s: any) => 
        `• Task ${s.task_id}: ${s.project} → ${s.column} (${s.confidence * 100}% confidence)`
      ).join('\n');
      
      const message = `Here are the categorization suggestions:\n\n${suggestions}`;
      
      const aiMessage: ChatMessage = {
        id: Date.now().toString(),
        role: 'assistant',
        content: message,
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error("Failed to categorize tasks:", error);
      alert("Failed to categorize tasks. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePlanWeek = async () => {
    setIsProcessing(true);
    try {
      const result = await apiClient.planWeek();
      const weekPlan = result.tasks.map((task: any) => 
        `• ${task.title} (${task.priority} priority, ${task.estimated_hours}h)`
      ).join('\n');
      
      const message = `Here's your AI-optimized week plan (${result.total_hours}h total):\n\nFocus: ${result.focus_area}\n\n${weekPlan}`;
      
      const aiMessage: ChatMessage = {
        id: Date.now().toString(),
        role: 'assistant',
        content: message,
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error("Failed to plan week:", error);
      alert("Failed to plan week. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const quickActions: QuickAction[] = [
    {
      icon: Wand2,
      title: "Generate Subtasks",
      description: "Break down complex tasks automatically",
      action: handleGenerateSubtasks
    },
    {
      icon: Tags,
      title: "Categorize Inbox",
      description: "Auto-organize uncategorized tasks",
      action: handleCategorizeTasks
    },
    {
      icon: Calendar,
      title: "Plan My Week",
      description: "Create an optimized schedule",
      action: handlePlanWeek
    }
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Brain className="h-8 w-8 text-accent-bright" />
            AI Assistant
          </h1>
          <p className="text-muted-foreground mt-1">
            Your intelligent productivity copilot
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Natural Language Task Entry */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wand2 className="h-5 w-5 text-primary" />
              Natural Language Task Entry
            </CardTitle>
            <CardDescription>
              Describe your task in plain English and I'll structure it for you
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              placeholder="e.g., 'Remind me to call mom after work tomorrow' or 'I need to prepare the quarterly report by Friday'"
              value={naturalLanguageInput}
              onChange={(e) => setNaturalLanguageInput(e.target.value)}
              className="min-h-[100px]"
            />
            
            <Button 
              onClick={handleNaturalLanguageSubmit}
              disabled={!naturalLanguageInput.trim() || isProcessing}
              className="w-full gap-2"
            >
              {isProcessing ? (
                <>
                  <Brain className="h-4 w-4 animate-pulse" />
                  Processing...
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" />
                  Parse Task
                </>
              )}
            </Button>

            {/* Parsed Task Preview */}
            {showParsedTask && parsedTask && (
              <Card className="mt-4 border-primary/20 bg-primary/5">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Parsed Task Preview</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <h4 className="font-medium">{parsedTask.title}</h4>
                    <p className="text-sm text-muted-foreground">{parsedTask.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={parsedTask.priority === 'urgent' ? 'destructive' : 'secondary'}>
                      {parsedTask.priority}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {Math.round(parsedTask.confidence * 100)}% confidence
                    </span>
                  </div>
                  {parsedTask.labels.length > 0 && (
                    <div className="flex gap-1 flex-wrap">
                      {parsedTask.labels.map((label, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {label}
                        </Badge>
                      ))}
                    </div>
                  )}
                  
                  {/* Project and Column Selection */}
                  <div className="space-y-3 pt-3 border-t">
                    <div>
                      <label className="text-sm font-medium">Project</label>
                      <select
                        value={selectedProjectId}
                        onChange={(e) => {
                          setSelectedProjectId(e.target.value);
                          const project = projects.find(p => p.id === e.target.value);
                          if (project?.columns && project.columns.length > 0) {
                            setSelectedColumnId(project.columns[0].id);
                          }
                        }}
                        className="w-full mt-1 p-2 border rounded-md text-sm"
                        disabled={isLoadingProjects}
                      >
                        {projects.map((project) => (
                          <option key={project.id} value={project.id}>
                            {project.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <label className="text-sm font-medium">Column</label>
                      <select
                        value={selectedColumnId}
                        onChange={(e) => setSelectedColumnId(e.target.value)}
                        className="w-full mt-1 p-2 border rounded-md text-sm"
                        disabled={isLoadingProjects}
                      >
                        {(() => {
                          if (isLoadingProjects) {
                            return (
                              <option value="" disabled>
                                Loading columns...
                              </option>
                            );
                          }
                          
                          const selectedProject = projects.find(p => p.id === selectedProjectId);
                          const columns = selectedProject?.columns || [];
                          
                          if (columns.length === 0) {
                            return (
                              <option value="" disabled>
                                No columns available
                              </option>
                            );
                          }
                          
                          return columns.map((column: any) => (
                            <option key={column.id} value={column.id}>
                              {column.name}
                            </option>
                          ));
                        })()}
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Button 
                      size="sm" 
                      onClick={async () => {
                        if (!parsedTask) return;
                        
                        try {
                          setIsProcessing(true);
                          
                          if (!selectedProjectId || !selectedColumnId) {
                            alert("Please select a project and column.");
                            return;
                          }
                          
                          // Create the task
                          const newTask = await apiClient.createTask({
                            title: parsedTask.title,
                            description: parsedTask.description,
                            projectId: selectedProjectId,
                            listId: selectedColumnId,
                            priority: parsedTask.priority,
                            status: "todo",
                            columnId: selectedColumnId,
                            labels: parsedTask.labels
                          });
                          
                          // Show success message
                          alert(`Task "${parsedTask.title}" created successfully!`);
                          
                          // Reset the form
                          setShowParsedTask(false);
                          setParsedTask(null);
                          
                          // Refresh data
                          const [projectsData, tasksData] = await Promise.all([
                            apiClient.getProjects(),
                            apiClient.getTasks()
                          ]);
                          setProjects(projectsData);
                          setTasks(tasksData);
                          
                          // Dispatch custom event to notify other pages
                          const taskCreatedEvent = new CustomEvent('taskCreated', {
                            detail: { projectId: selectedProjectId }
                          });
                          window.dispatchEvent(taskCreatedEvent);
                          
                        } catch (error) {
                          console.error("Failed to create task:", error);
                          alert(`Failed to create task: ${error instanceof Error ? error.message : 'Please try again.'}`);
                        } finally {
                          setIsProcessing(false);
                        }
                      }}
                      disabled={isProcessing}
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Creating...
                        </>
                      ) : (
                        "Create Task"
                      )}
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => setShowParsedTask(false)}
                      disabled={isProcessing}
                    >
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-accent-bright" />
              Quick Actions
            </CardTitle>
            <CardDescription>
              One-click AI-powered productivity tools
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {quickActions.map((action, index) => (
              <Button 
                key={index}
                variant="outline" 
                className="w-full justify-start gap-3 h-auto p-4"
                onClick={action.action}
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <Loader2 className="h-5 w-5 animate-spin text-accent-bright" />
                ) : (
                  <action.icon className="h-5 w-5 text-accent-bright" />
                )}
                <div className="text-left">
                  <div className="font-medium">{action.title}</div>
                  <div className="text-sm text-muted-foreground">{action.description}</div>
                </div>
              </Button>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* AI Chat */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            Chat with AI
          </CardTitle>
          <CardDescription>
            Ask questions about your tasks, schedule, and productivity
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Chat Messages */}
          <div className="space-y-4 max-h-96 overflow-y-auto mb-4">
            {chatMessages.map((message) => (
              <div 
                key={message.id}
                className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] rounded-lg p-3 ${
                  message.role === 'user' 
                    ? 'bg-primary text-primary-foreground ml-12' 
                    : 'bg-muted mr-12'
                }`}>
                  <div className="whitespace-pre-wrap text-sm">{message.content}</div>
                  <div className="text-xs opacity-70 mt-2">
                    {message.timestamp.toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}
            
            {isProcessing && (
              <div className="flex gap-3 justify-start">
                <div className="bg-muted rounded-lg p-3 mr-12">
                  <div className="flex items-center gap-2 text-sm">
                    <Brain className="h-4 w-4 animate-pulse" />
                    AI is thinking...
                  </div>
                </div>
              </div>
            )}
          </div>

          <Separator className="my-4" />

          {/* Chat Input */}
          <div className="flex gap-2">
            <Input
              placeholder="Ask about your tasks, deadlines, or productivity..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleChatSubmit()}
              className="flex-1"
            />
            <Button 
              onClick={handleChatSubmit}
              disabled={!chatInput.trim() || isProcessing}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>

          {/* Quick Prompts */}
          <div className="flex flex-wrap gap-2 mt-3">
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => setChatInput("What's urgent this week?")}
            >
              What's urgent this week?
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              onClick={() => setChatInput("Any overdue blockers?")}
            >
              Any overdue blockers?
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              onClick={() => setChatInput("Plan my week in 5 tasks")}
            >
              Plan my week in 5 tasks
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* AI Disclaimer */}
      <Card className="border-warning/20 bg-warning-muted">
        <CardContent className="py-4">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="h-4 w-4 text-warning" />
            <span className="font-medium">AI Suggestions Only:</span>
            <span className="text-muted-foreground">
              All AI responses are suggestions. Please review and verify before taking action.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}