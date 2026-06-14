import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Lock, 
  CheckCircle2, 
  PlayCircle, 
  Clock, 
  Sparkles,
  ChevronRight,
  Trophy,
  Zap
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Layout } from "@/components/layout/Layout";
import { LoadingState } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { EmptyState } from "@/components/common/EmptyState";
import { getLearningPath, type LearningPath, type Module } from "@/services/api";
import { cn } from "@/lib/utils";

export function LearningPathPage() {
  const navigate = useNavigate();
  const [learningPath, setLearningPath] = useState<LearningPath | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredModule, setHoveredModule] = useState<string | null>(null);

  useEffect(() => {
    const fetchPath = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const path = await getLearningPath();
        setLearningPath(path);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load learning path");
      } finally {
        setLoading(false);
      }
    };

    fetchPath();
  }, []);

  const handleRefetch = () => {
    setLoading(true);
    setError(null);
    getLearningPath()
      .then(setLearningPath)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  const handleModuleClick = (module: Module) => {
    if (module.status === "locked") return;
    
    const firstIncompleteLesson = module.lessons.find(l => !l.completed);
    if (firstIncompleteLesson) {
      navigate(`/lesson/${firstIncompleteLesson.id}`);
    } else if (module.lessons.length > 0) {
      navigate(`/lesson/${module.lessons[0].id}`);
    }
  };

  const getModuleIcon = (status: Module["status"]) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="w-6 h-6 text-success" />;
      case "in_progress":
        return <PlayCircle className="w-6 h-6 text-primary" />;
      case "locked":
        return <Lock className="w-6 h-6 text-muted-foreground" />;
    }
  };

  const getModuleProgress = (module: Module) => {
    if (module.lessons.length === 0) return 0;
    const completed = module.lessons.filter(l => l.completed).length;
    return Math.round((completed / module.lessons.length) * 100);
  };

  if (loading) {
    return (
      <Layout>
        <LoadingState message="Loading your learning path..." />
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

  if (!learningPath) {
    return (
      <Layout>
        <EmptyState 
          icon={Sparkles}
          title="No Learning Path Yet" 
          description="Complete the onboarding to generate your personalized learning path"
          actionLabel="Start Onboarding"
          onAction={() => navigate("/onboarding")}
        />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">{learningPath.title}</h1>
            <p className="text-muted-foreground mt-1">{learningPath.description}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-2xl font-bold text-gradient">{learningPath.overallProgress}%</p>
              <p className="text-xs text-muted-foreground">Complete</p>
            </div>
            <div className="w-px h-10 bg-border" />
            <div className="text-right">
              <p className="text-lg font-semibold text-foreground">{learningPath.estimatedDuration}</p>
              <p className="text-xs text-muted-foreground">Estimated</p>
            </div>
            <Button variant="outline" onClick={() => navigate("/courses")}>
              Explore External Courses
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>

        {/* Progress Bar */}
        <Card variant="glass">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">Overall Progress</span>
              <span className="text-sm font-medium text-foreground">{learningPath.overallProgress}%</span>
            </div>
            <Progress value={learningPath.overallProgress} indicatorColor="gradient" indicatorGlow className="h-3" />
          </CardContent>
        </Card>

        {/* Timeline */}
        <div className="relative">
          {/* Timeline Line */}
          <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary via-secondary to-muted" />

          {/* Modules */}
          <div className="space-y-6">
            {learningPath.modules.map((module, index) => {
              const isHovered = hoveredModule === module.id;
              const progress = getModuleProgress(module);
              
              return (
                <div
                  key={module.id}
                  className="relative pl-20"
                  onMouseEnter={() => setHoveredModule(module.id)}
                  onMouseLeave={() => setHoveredModule(null)}
                >
                  {/* Timeline Node */}
                  <div
                    className={cn(
                      "absolute left-4 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300",
                      module.status === "completed" && "bg-success/20 shadow-[0_0_20px_hsl(var(--success)/0.3)]",
                      module.status === "in_progress" && "bg-primary/20 shadow-glow",
                      module.status === "locked" && "bg-muted"
                    )}
                  >
                    {getModuleIcon(module.status)}
                  </div>

                  {/* Module Card */}
                  <Card
                    variant={module.status === "locked" ? "default" : "interactive"}
                    className={cn(
                      "overflow-hidden transition-all duration-300",
                      module.status === "locked" && "opacity-60 cursor-not-allowed",
                      module.status === "in_progress" && "border-primary/50",
                      isHovered && module.status !== "locked" && "shadow-glow"
                    )}
                    onClick={() => handleModuleClick(module)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardDescription className="flex items-center gap-2">
                            <span>Module {index + 1}</span>
                            <Badge 
                              variant={
                                module.status === "completed" 
                                  ? "completed" 
                                  : module.status === "in_progress" 
                                  ? "in-progress" 
                                  : "locked"
                              }
                              className="capitalize"
                            >
                              {module.status.replace("_", " ")}
                            </Badge>
                          </CardDescription>
                          <CardTitle className="text-xl mt-1">{module.title}</CardTitle>
                        </div>
                        {module.status !== "locked" && (
                          <Button variant="ghost" size="icon">
                            <ChevronRight className="w-5 h-5" />
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm text-muted-foreground">{module.description}</p>

                      {/* Hover Details */}
                      <div
                        className={cn(
                          "grid grid-cols-2 gap-4 overflow-hidden transition-all duration-300",
                          isHovered && module.status !== "locked" 
                            ? "max-h-40 opacity-100" 
                            : "max-h-0 opacity-0"
                        )}
                      >
                        <div className="flex items-center gap-2 text-sm">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <span className="text-muted-foreground">{module.estimatedTime}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <Trophy className="w-4 h-4 text-muted-foreground" />
                          <span className="text-muted-foreground">{module.lessons.length} lessons</span>
                        </div>
                        <div className="col-span-2">
                          <p className="text-xs text-muted-foreground mb-2">Skills you'll gain:</p>
                          <div className="flex flex-wrap gap-2">
                            {module.skillsGained.slice(0, 4).map((skill, i) => (
                              <Badge key={i} variant="outline" className="text-xs">
                                {skill}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Progress */}
                      {module.status !== "locked" && (
                        <div>
                          <div className="flex items-center justify-between text-sm mb-2">
                            <span className="text-muted-foreground">
                              {module.lessons.filter(l => l.completed).length} of {module.lessons.length} lessons
                            </span>
                            <span className="font-medium text-foreground">{progress}%</span>
                          </div>
                          <Progress 
                            value={progress} 
                            indicatorColor={module.status === "completed" ? "success" : "default"}
                            className="h-2"
                          />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              );
            })}

            {/* Completion Node */}
            <div className="relative pl-20">
              <div
                className={cn(
                  "absolute left-4 w-8 h-8 rounded-full flex items-center justify-center transition-all",
                  learningPath.overallProgress === 100
                    ? "bg-gradient-to-br from-primary to-secondary shadow-glow"
                    : "bg-muted"
                )}
              >
                <Zap className={cn(
                  "w-5 h-5",
                  learningPath.overallProgress === 100 ? "text-primary-foreground" : "text-muted-foreground"
                )} />
              </div>
              <Card variant="glass" className={cn(
                learningPath.overallProgress === 100 && "border-primary/50 shadow-glow"
              )}>
                <CardContent className="p-6 text-center">
                  <h3 className="text-xl font-bold text-foreground">
                    {learningPath.overallProgress === 100 
                      ? "🎉 Congratulations! Path Completed!" 
                      : "Complete all modules to finish your path"}
                  </h3>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
