import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  Trophy, 
  Target, 
  AlertTriangle,
  CheckCircle2,
  Brain,
  Sparkles,
  Activity
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Layout } from "@/components/layout/Layout";
import { LoadingState } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { EmptyState } from "@/components/common/EmptyState";
import { getProgressData, getMyCourses, type ProgressData, type SkillProgress, type UserCourseProgress, redirectCourse } from "@/services/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CardFooter } from "@/components/ui/card";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";

export function ProgressPage() {
  const navigate = useNavigate();
  const [progressData, setProgressData] = useState<ProgressData | null>(null);
  const [courseProgress, setCourseProgress] = useState<UserCourseProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProgress = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const data = await getProgressData();
        setProgressData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load progress");
      } finally {
        setLoading(false);
      }
    };

    fetchProgress();
    
    // External course progress
    getMyCourses()
      .then((data) => {
        // Only show courses with some progress or recently updated
        setCourseProgress(data.filter(c => c.progress_percentage > 0 || c.status === 'started'));
      })
      .catch(() => void 0);
  }, []);

  const handleRefetch = () => {
    setLoading(true);
    setError(null);
    getProgressData()
      .then(setProgressData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  const getTrendIcon = (trend: SkillProgress["trend"]) => {
    switch (trend) {
      case "improving":
        return <TrendingUp className="w-4 h-4 text-success" />;
      case "declining":
        return <TrendingDown className="w-4 h-4 text-destructive" />;
      case "stable":
        return <Minus className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getMasteryColor = (mastery: number) => {
    if (mastery >= 80) return "success";
    if (mastery >= 50) return "default";
    if (mastery >= 30) return "warning";
    return "secondary";
  };
  
  const openCourse = async (courseId: string) => {
    try {
      const res = await redirectCourse(courseId);
      window.open(res.url, "_blank");
      toast.success("Opening course on the official platform");
    } catch {
      toast.error("Failed to open course");
    }
  };

  if (loading) {
    return (
      <Layout>
        <LoadingState message="Loading your progress..." />
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <ErrorState message={error} onRetry={handleRefetch} />
      </Layout>
    );
  }

  if (!progressData) {
    return (
      <Layout>
        <EmptyState 
          icon={Activity}
          title="No Progress Data" 
          description="Complete some lessons to start tracking your progress"
          actionLabel="Go to Learning Path"
          onAction={() => navigate("/learning-path")}
        />
      </Layout>
    );
  }

  const { skills, strengths, weakAreas, overallMastery, recentActivity } = progressData;

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Progress & Mastery</h1>
            <p className="text-muted-foreground mt-1">Track your learning journey</p>
          </div>
        </div>

        {/* Overall Mastery Card */}
        <Card variant="glow" className="overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-secondary/5" />
          <CardContent className="relative p-6 md:p-8">
            <div className="grid md:grid-cols-2 gap-8 items-center">
              <div>
                <h2 className="text-lg text-muted-foreground mb-2">Overall Mastery</h2>
                <div className="flex items-baseline gap-2">
                  <span className="text-6xl font-bold text-gradient">{overallMastery}%</span>
                </div>
                <p className="text-muted-foreground mt-4">
                  {overallMastery >= 80 
                    ? "Excellent! You're mastering the material."
                    : overallMastery >= 50
                    ? "Good progress! Keep pushing forward."
                    : "Keep learning! Every step counts."}
                </p>
              </div>
              
              <div className="relative">
                <div className="w-48 h-48 mx-auto relative">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="96"
                      cy="96"
                      r="84"
                      fill="none"
                      stroke="hsl(var(--muted))"
                      strokeWidth="16"
                    />
                    <circle
                      cx="96"
                      cy="96"
                      r="84"
                      fill="none"
                      stroke="url(#mastery-gradient)"
                      strokeWidth="16"
                      strokeLinecap="round"
                      strokeDasharray={`${(overallMastery / 100) * 528} 528`}
                      className="transition-all duration-1000 ease-out"
                    />
                    <defs>
                      <linearGradient id="mastery-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="hsl(var(--primary))" />
                        <stop offset="100%" stopColor="hsl(var(--secondary))" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Brain className="w-16 h-16 text-primary/50" />
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Skills Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {skills.map((skill) => (
            <Card key={skill.name} variant="interactive" className="group">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                      {skill.name}
                    </h3>
                    <div className="flex items-center gap-1 mt-1">
                      {getTrendIcon(skill.trend)}
                      <span className="text-xs text-muted-foreground capitalize">{skill.trend}</span>
                    </div>
                  </div>
                  <span className="text-2xl font-bold text-foreground">{skill.mastery}%</span>
                </div>
                <Progress 
                  value={skill.mastery} 
                  indicatorColor={getMasteryColor(skill.mastery) as any}
                  className="h-2"
                />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Strengths & Weak Areas */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Strengths */}
          <Card variant="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Trophy className="w-5 h-5 text-warning" />
                Your Strengths
              </CardTitle>
              <CardDescription>Areas where you excel</CardDescription>
            </CardHeader>
            <CardContent>
              {strengths.length > 0 ? (
                <div className="space-y-3">
                  {strengths.map((strength, index) => (
                    <div 
                      key={index}
                      className="flex items-center gap-3 p-3 rounded-lg bg-success/5 border border-success/20"
                    >
                      <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
                      <span className="text-foreground">{strength}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">
                  Complete more lessons to identify your strengths
                </p>
              )}
            </CardContent>
          </Card>

          {/* Weak Areas */}
          <Card variant="glass">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Target className="w-5 h-5 text-primary" />
                Areas to Improve
              </CardTitle>
              <CardDescription>Focus areas for growth</CardDescription>
            </CardHeader>
            <CardContent>
              {weakAreas.length > 0 ? (
                <div className="space-y-3">
                  {weakAreas.map((area, index) => (
                    <div 
                      key={index}
                      className="flex items-center gap-3 p-3 rounded-lg bg-warning/5 border border-warning/20"
                    >
                      <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0" />
                      <span className="text-foreground">{area}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">
                  Great job! No weak areas identified yet
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card variant="glass">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentActivity.length > 0 ? (
              <div className="space-y-4">
                {recentActivity.map((activity) => (
                  <div 
                    key={activity.id}
                    className="flex items-start gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Sparkles className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-foreground">{activity.description}</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {new Date(activity.timestamp).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                    <Badge variant="outline" className="flex-shrink-0 capitalize">
                      {activity.type}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">
                No recent activity. Start learning to see your activity here!
              </p>
            )}
          </CardContent>
        </Card>
        
        {/* External Course Progress */}
        <Card variant="glass">
          <CardHeader>
            <CardTitle className="text-lg">External Course Progress</CardTitle>
            <CardDescription>Progress on external learning platforms</CardDescription>
          </CardHeader>
          <CardContent>
            {courseProgress.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {courseProgress.map((cp) => (
                  <Card key={`${cp.course_id}`} className="bg-muted/30 border-none">
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start gap-2">
                        <CardTitle className="text-base font-medium line-clamp-2">
                          {/* We might need to fetch course title, but for now showing ID or generic text if not populated in backend join */}
                          {/* The backend join in progress endpoint handles title for recent activity but getMyCourses returns raw progress */}
                          {/* We'll assume the user wants to see their progress percentage mostly */}
                          Course Progress
                        </CardTitle>
                        <Badge variant={cp.status === 'completed' ? 'success' : 'secondary'}>
                          {cp.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm text-muted-foreground">
                          <span>Progress</span>
                          <span>{cp.progress_percentage}%</span>
                        </div>
                        <Progress value={cp.progress_percentage} className="h-2" />
                        <div className="flex justify-end mt-4">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="text-xs"
                            onClick={() => openCourse(cp.course_id)}
                          >
                            Continue <ExternalLink className="w-3 h-3 ml-2" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
               <p className="text-muted-foreground text-center py-8">
                 No external courses started yet. Browse the catalog!
               </p>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
