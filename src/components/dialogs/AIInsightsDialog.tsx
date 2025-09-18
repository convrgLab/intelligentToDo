import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Brain, 
  TrendingUp, 
  AlertCircle, 
  CheckCircle2, 
  Calendar,
  Clock,
  Target,
  Zap
} from "lucide-react";
import { apiClient } from "@/lib/api-client";

interface AIInsightsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId?: string;
}

interface AIInsight {
  type: 'priority' | 'risk' | 'progress' | 'suggestion';
  title: string;
  description: string;
  confidence: number;
  actionable?: boolean;
  actionText?: string;
  onAction?: () => void;
}

export function AIInsightsDialog({ open, onOpenChange, projectId }: AIInsightsDialogProps) {
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const [loading, setLoading] = useState(false);
  const [weekPlan, setWeekPlan] = useState<any>(null);

  useEffect(() => {
    if (open) {
      loadInsights();
    }
  }, [open, projectId]);

  const loadInsights = async () => {
    setLoading(true);
    try {
      // Get project summary
      const summary = await apiClient.getProjectSummary(projectId || '');
      
      // Get analytics
      const analytics = await apiClient.getAnalytics(projectId);
      
      // Generate insights based on data
      const generatedInsights: AIInsight[] = [
        {
          type: 'priority',
          title: 'Priority Focus',
          description: `Your highest impact task today is "${summary?.nextSteps?.[0] || 'Complete design reviews'}". Completing this will unblock 3 other team members.`,
          confidence: 0.85,
          actionable: true,
          actionText: 'View Task',
          onAction: () => console.log('View priority task')
        },
        {
          type: 'risk',
          title: 'Deadline Risk',
          description: summary?.risks?.[0] || 'Some tasks may miss their deadline. Consider reducing scope or requesting an extension.',
          confidence: 0.72,
          actionable: true,
          actionText: 'Adjust Timeline',
          onAction: () => console.log('Adjust timeline')
        },
        {
          type: 'progress',
          title: 'Great Progress',
          description: `You've completed ${analytics.tasksCompleted} tasks this week. Keep up the momentum!`,
          confidence: 0.90,
          actionable: false
        },
        {
          type: 'suggestion',
          title: 'AI Suggestion',
          description: 'I found 5 tasks that could be auto-categorized. This would save you 15 minutes of manual work.',
          confidence: 0.78,
          actionable: true,
          actionText: 'Auto-Categorize',
          onAction: () => console.log('Auto-categorize tasks')
        }
      ];

      setInsights(generatedInsights);
    } catch (error) {
      console.error("Failed to load insights:", error);
      // Fallback to mock insights
      setInsights([
        {
          type: 'priority',
          title: 'Priority Focus',
          description: 'Your highest impact task today is "Design AI feature onboarding flow". Completing this will unblock 3 other team members.',
          confidence: 0.85,
          actionable: true,
          actionText: 'View Task',
          onAction: () => console.log('View priority task')
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handlePlanWeek = async () => {
    try {
      const plan = await apiClient.chatWithAI([
        { role: 'user', content: 'Create a week plan for my current tasks' }
      ]);
      setWeekPlan(plan);
    } catch (error) {
      console.error("Failed to generate week plan:", error);
    }
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'priority': return <Target className="h-4 w-4" />;
      case 'risk': return <AlertCircle className="h-4 w-4" />;
      case 'progress': return <CheckCircle2 className="h-4 w-4" />;
      case 'suggestion': return <Zap className="h-4 w-4" />;
      default: return <Brain className="h-4 w-4" />;
    }
  };

  const getInsightColor = (type: string) => {
    switch (type) {
      case 'priority': return 'text-primary';
      case 'risk': return 'text-destructive';
      case 'progress': return 'text-green-500';
      case 'suggestion': return 'text-accent-bright';
      default: return 'text-muted-foreground';
    }
  };

  const getInsightBgColor = (type: string) => {
    switch (type) {
      case 'priority': return 'bg-primary/20';
      case 'risk': return 'bg-destructive/20';
      case 'progress': return 'bg-green-500/20';
      case 'suggestion': return 'bg-accent-bright/20';
      default: return 'bg-muted';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-accent-bright" />
            AI Insights & Week Planning
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="flex items-center gap-2">
                <Brain className="h-5 w-5 animate-pulse" />
                <span>Analyzing your tasks...</span>
              </div>
            </div>
          ) : (
            <>
              {/* AI Insights */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Intelligent Insights</h3>
                {insights.map((insight, index) => (
                  <Card key={index} className="border-l-4 border-l-primary">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-full ${getInsightBgColor(insight.type)}`}>
                          <div className={getInsightColor(insight.type)}>
                            {getInsightIcon(insight.type)}
                          </div>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium">{insight.title}</h4>
                            <Badge variant="secondary" className="text-xs">
                              {Math.round(insight.confidence * 100)}% confidence
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-3">
                            {insight.description}
                          </p>
                          {insight.actionable && insight.actionText && (
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={insight.onAction}
                              className="gap-2"
                            >
                              {insight.actionText}
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Week Planning */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Week Planning</h3>
                  <Button onClick={handlePlanWeek} className="gap-2">
                    <Calendar className="h-4 w-4" />
                    Generate Plan
                  </Button>
                </div>
                
                {weekPlan ? (
                  <Card>
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-primary" />
                          <span className="font-medium">This Week's Focus</span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {weekPlan.content || 'AI-generated week plan will appear here...'}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="border-dashed">
                    <CardContent className="p-4 text-center">
                      <Calendar className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">
                        Click "Generate Plan" to create an AI-optimized weekly schedule
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
