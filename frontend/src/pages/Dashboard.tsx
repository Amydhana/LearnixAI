import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Play, 
  Brain, 
  Flame, 
  Clock, 
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Zap,
  Target,
  ArrowRight,
  Search,
  ExternalLink
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Layout } from "@/components/layout/Layout";
import { LoadingState } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { 
  getDashboardData, 
  getSmartResume, 
  getCourseRecommendations, 
  redirectCourse, 
  searchCourses,
  type DashboardData, 
  type SmartResumeData,
  type ExternalCourse,
  type SearchResult
} from "@/services/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function Dashboard() {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [resumeData, setResumeData] = useState<SmartResumeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAIExplanation, setShowAIExplanation] = useState(false);
  const [courseRecs, setCourseRecs] = useState<ExternalCourse[]>([]);
  const [courseRecError, setCourseRecError] = useState<string | null>(null);
  
  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const [dashboard, resume] = await Promise.all([
          getDashboardData(),
          getSmartResume()
        ]);
        
        setDashboardData(dashboard);
        setResumeData(resume);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    
    // External course recommendations
    getCourseRecommendations()
      .then((recs) => setCourseRecs(recs.slice(0, 3)))
      .catch((err) => setCourseRecError(err instanceof Error ? err.message : "Failed to load recommendations"));
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const results = await searchCourses(searchQuery);
      setSearchResults(results);
    } catch (err) {
      toast.error("Search failed");
    } finally {
      setIsSearching(false);
    }
  };

  const handleRefetch = () => {
    setLoading(true);
    setError(null);
    getDashboardData()
      .then(setDashboardData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  const handleSmartResume = () => {
    if (resumeData) {
      navigate(`/lesson/${resumeData.lastLessonId}`);
    }
  };

  const handleStartNextLesson = () => {
    if (dashboardData?.nextLesson) {
      navigate(`/lesson/${dashboardData.nextLesson.id}`);
    }
  };
  
  const handleStartCourse = async (courseId: string, url?: string) => {
    try {
      const res = await redirectCourse(courseId);
      const target = url || res.url;
      if (target) {
        window.open(target, "_blank");
        toast.success("Opening official course page");
      } else {
        toast.error("Course URL is unavailable");
      }
    } catch {
      toast.error("Failed to open course");
    }
  };

  if (loading) {
    return (
      <Layout>
        <LoadingState message="Loading your dashboard..." />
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

  if (!dashboardData) {
    return (
      <Layout>
        <ErrorState 
          title="No Data Available" 
          message="Complete onboarding to get started" 
          onRetry={() => navigate("/onboarding")} 
        />
      </Layout>
    );
  }

  const { 
    currentPath, 
    overallProgress, 
    nextLesson, 
    nextLessonModuleTitle,
    aiRecommendation, 
    confidenceScore, 
    streakDays,
    totalTimeSpent 
  } = dashboardData;

  const difficultyVariant = (aiRecommendation?.adaptiveDifficulty === 'easy') 
    ? 'easy' 
    : (aiRecommendation?.adaptiveDifficulty === 'challenging') 
    ? 'challenging' 
    : 'optimal';

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              Welcome back! <span className="text-gradient">Keep learning</span>
            </h1>
            <p className="text-muted-foreground mt-1">
              {currentPath?.title || "Your personalized learning journey"}
            </p>
          </div>
          
          {/* Smart Resume Button */}
          {resumeData && (
            <Button variant="glow" size="lg" onClick={handleSmartResume}>
              <Zap className="w-5 h-5 mr-2" />
              Smart Resume
            </Button>
          )}
        </div>

        {/* Search Bar */}
        <div className="relative z-10">
          <form onSubmit={handleSearch} className="flex gap-2 max-w-2xl">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search courses, lessons, skills..."
                className="pl-9 bg-card/50 backdrop-blur-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={isSearching}>
              {isSearching ? <LoadingState className="w-4 h-4" /> : "Search"}
            </Button>
          </form>

          {/* Search Results Dropdown */}
          {searchResults.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-popover border rounded-md shadow-xl z-50 p-2 max-h-96 overflow-y-auto max-w-2xl">
              <div className="flex justify-between items-center px-2 py-1 mb-2 border-b">
                <span className="text-sm font-medium">Results ({searchResults.length})</span>
                <Button variant="ghost" size="sm" onClick={() => setSearchResults([])} className="h-6 w-6 p-0">
                  &times;
                </Button>
              </div>
              <div className="space-y-1">
                {searchResults.map((result) => (
                  <button
                    key={`${result.type}-${result.id}`}
                    className="w-full text-left p-2 hover:bg-muted/50 rounded-md flex items-center justify-between group transition-colors"
                    onClick={() => {
                      if (result.type === 'external_course') {
                        handleStartCourse(result.id, result.url);
                      } else {
                        navigate(result.url);
                      }
                      setSearchResults([]);
                    }}
                  >
                    <div>
                      <div className="font-medium flex items-center gap-2">
                        {result.title}
                        <Badge variant="outline" className="text-[10px] h-4">
                          {result.type.replace('_', ' ')}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground flex gap-2">
                        <span>{result.source}</span>
                        {result.difficulty && <span>• {result.difficulty}</span>}
                      </div>
                    </div>
                    {result.type === 'external_course' ? (
                      <ExternalLink className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    ) : (
                      <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card variant="glass">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{overallProgress}%</p>
                  <p className="text-xs text-muted-foreground">Overall Progress</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card variant="glass">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                  <Flame className="w-5 h-5 text-warning" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{streakDays}</p>
                  <p className="text-xs text-muted-foreground">Day Streak</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card variant="glass">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-success/10 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{Math.round(totalTimeSpent / 60)}h</p>
                  <p className="text-xs text-muted-foreground">Time Invested</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card variant="glass">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-secondary/10 flex items-center justify-center">
                  <Brain className="w-5 h-5 text-secondary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{confidenceScore}%</p>
                  <p className="text-xs text-muted-foreground">AI Confidence</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Next Lesson Card */}
          <div className="lg:col-span-2">
            <Card variant="glow" className="overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-secondary/5" />
              <CardHeader className="relative">
                <div className="flex items-start justify-between">
                  <div>
                    <CardDescription className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary" />
                      AI Recommended • {nextLessonModuleTitle}
                    </CardDescription>
                    <CardTitle className="text-2xl mt-2">
                      {nextLesson?.title || "No lessons available"}
                    </CardTitle>
                  </div>
                  {aiRecommendation && (
                    <Badge variant={difficultyVariant} className="capitalize">
                      {aiRecommendation.adaptiveDifficulty}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="relative space-y-4">
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {nextLesson?.duration || "15 min"}
                  </span>
                  <span className="capitalize">{nextLesson?.type || "video"}</span>
                </div>

                {/* AI Explanation Expandable */}
                <div className="border border-border rounded-lg overflow-hidden">
                  <button
                    className="w-full px-4 py-3 flex items-center justify-between text-sm hover:bg-muted/50 transition-colors"
                    onClick={() => setShowAIExplanation(!showAIExplanation)}
                  >
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Brain className="w-4 h-4 text-secondary" />
                      Why this recommendation?
                    </span>
                    {showAIExplanation ? (
                      <ChevronUp className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    )}
                  </button>
                  <div
                    className={cn(
                      "overflow-hidden transition-all duration-300",
                      showAIExplanation ? "max-h-40 opacity-100" : "max-h-0 opacity-0"
                    )}
                  >
                    <p className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed">
                      {aiRecommendation.reason}
                    </p>
                  </div>
                </div>

                <Button 
                  variant="glow" 
                  size="lg" 
                  className="w-full"
                  onClick={handleStartNextLesson}
                  disabled={!nextLesson}
                >
                  <Play className="w-5 h-5 mr-2" />
                  Start Lesson
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* AI Confidence Meter */}
          <div className="space-y-6">
            <Card variant="glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Brain className="w-5 h-5 text-secondary ai-pulse" />
                  AI Confidence Meter
                </CardTitle>
                <CardDescription>
                  Based on your learning progress
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="relative">
                  <div className="w-32 h-32 mx-auto relative">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        fill="none"
                        stroke="hsl(var(--muted))"
                        strokeWidth="12"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        fill="none"
                        stroke="url(#gradient)"
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeDasharray={`${(confidenceScore / 100) * 352} 352`}
                        className="transition-all duration-1000 ease-out"
                      />
                      <defs>
                        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="hsl(var(--primary))" />
                          <stop offset="100%" stopColor="hsl(var(--secondary))" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-3xl font-bold text-foreground">{confidenceScore}%</span>
                    </div>
                  </div>
                  <p className="text-center text-sm text-muted-foreground mt-4">
                    You're making excellent progress!
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card variant="glass">
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button 
                  variant="glass" 
                  className="w-full justify-start"
                  onClick={() => navigate("/learning-path")}
                >
                  <Target className="w-4 h-4 mr-2" />
                  View Learning Path
                  <ArrowRight className="w-4 h-4 ml-auto" />
                </Button>
                <Button 
                  variant="glass" 
                  className="w-full justify-start"
                  onClick={() => navigate("/progress")}
                >
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Check Progress
                  <ArrowRight className="w-4 h-4 ml-auto" />
                </Button>
                <Button 
                  variant="glass" 
                  className="w-full justify-start"
                  onClick={() => navigate("/courses")}
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Explore External Courses
                  <ArrowRight className="w-4 h-4 ml-auto" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Recommended External Courses */}
        <Card variant="glass">
          <CardHeader>
            <CardTitle className="text-lg">Recommended External Courses</CardTitle>
            <CardDescription>AI-selected references based on your profile</CardDescription>
          </CardHeader>
          <CardContent>
            {courseRecError && (
              <p className="text-sm text-destructive">{courseRecError}</p>
            )}
            <div className="grid md:grid-cols-3 gap-4">
              {courseRecs.map((course) => (
                <Card key={course.id}>
                  <CardHeader>
                    <CardTitle className="text-base">{course.title}</CardTitle>
                    <CardDescription className="flex items-center gap-2">
                      <Badge variant="secondary">{course.platform}</Badge>
                      <span className={cn(
                        "capitalize",
                        course.difficulty === "Beginner" ? "text-green-500" :
                        course.difficulty === "Intermediate" ? "text-yellow-500" : "text-red-500"
                      )}>
                        {course.difficulty}
                      </span>
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-1">
                      {course.skills.slice(0,3).map((s) => (
                        <Badge key={s} variant="outline" className="text-xs">{s}</Badge>
                      ))}
                    </div>
                  </CardContent>
                  <div className="p-4 pt-0">
                    <Button 
                      className="w-full gap-2"
                      onClick={() => handleStartCourse(course.id, course.official_url || course.url)}
                    >
                      Open Course <ExternalLink className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Overall Progress */}
        <Card variant="glass">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Learning Path Progress</CardTitle>
              <span className="text-2xl font-bold text-gradient">{overallProgress}%</span>
            </div>
          </CardHeader>
          <CardContent>
            <Progress 
              value={overallProgress} 
              indicatorColor="gradient" 
              indicatorGlow 
              className="h-4"
            />
            <p className="text-sm text-muted-foreground mt-3">
              {currentPath?.description || "Keep going! You're doing great."}
            </p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
