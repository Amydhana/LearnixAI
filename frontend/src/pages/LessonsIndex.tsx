import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/layout/Layout";
import { LoadingState } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { 
  getLearningPath, 
  getMyCourses, 
  redirectCourse,
  type LearningPath, 
  type Module, 
  type Lesson,
  type UserCourseProgress 
} from "@/services/api";
import { ChevronRight, PlayCircle, CheckCircle2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function LessonsIndex() {
  const navigate = useNavigate();
  const [learningPath, setLearningPath] = useState<LearningPath | null>(null);
  const [externalCourses, setExternalCourses] = useState<UserCourseProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [path, courses] = await Promise.all([
          getLearningPath(),
          getMyCourses()
        ]);
        setLearningPath(path);
        setExternalCourses(courses);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load content");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const openExternalCourse = async (courseId: string) => {
    try {
      const res = await redirectCourse(courseId);
      window.open(res.url, "_blank");
      toast.success("Opening course on official platform");
    } catch {
      toast.error("Failed to open course");
    }
  };

  if (loading) {
    return (
      <Layout>
        <LoadingState message="Loading lessons..." />
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <ErrorState message={error} onRetry={() => window.location.reload()} />
      </Layout>
    );
  }

  if (!learningPath) {
    return (
      <Layout>
        <ErrorState message="No learning path found" onRetry={() => navigate("/onboarding")} />
      </Layout>
    );
  }

  const renderLesson = (lesson: Lesson) => (
    <Card 
      key={lesson.id} 
      variant="glass" 
      className="hover:border-primary/50 transition-all duration-200"
    >
      <CardContent className="p-4 flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant={lesson.completed ? "success" : "default"}>
              {lesson.completed ? "Completed" : "In Progress"}
            </Badge>
            <span className="text-sm text-muted-foreground">{lesson.duration}</span>
          </div>
          <h4 className="mt-2 font-semibold text-foreground">{lesson.title}</h4>
        </div>
        <Button 
          variant="glow" 
          onClick={() => navigate(`/lesson/${lesson.id}`)}
        >
          {lesson.completed ? (
            <>
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Review
            </>
          ) : (
            <>
              <PlayCircle className="w-4 h-4 mr-2" />
              Continue
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );

  const renderExternalCourse = (course: UserCourseProgress) => (
    <Card 
      key={course.course_id} 
      variant="glass" 
      className="hover:border-primary/50 transition-all duration-200"
    >
      <CardContent className="p-4 flex items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant={course.status === "completed" ? "success" : "secondary"}>
              {course.status}
            </Badge>
            <span className="text-sm text-muted-foreground">{course.progress_percentage}% Completed</span>
          </div>
          <h4 className="mt-2 font-semibold text-foreground">External Course</h4>
          <p className="text-xs text-muted-foreground">Last accessed: {new Date(course.last_updated).toLocaleDateString()}</p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => openExternalCourse(course.course_id)}
        >
          Open <ExternalLink className="w-4 h-4 ml-2" />
        </Button>
      </CardContent>
    </Card>
  );

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">My Learning</h1>
            <p className="text-muted-foreground">Browse your lessons and external courses</p>
          </div>
          <Button variant="outline" onClick={() => navigate("/learning-path")}>
            View Learning Path
            <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
        </div>

        <Tabs defaultValue="lessons" className="w-full">
          <TabsList>
            <TabsTrigger value="lessons">Path Lessons</TabsTrigger>
            <TabsTrigger value="external">External Courses ({externalCourses.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="lessons" className="space-y-6 mt-4">
            {learningPath.modules.map((module: Module) => (
              <div key={module.id} className="space-y-3">
                <Card variant="glass">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>{module.title}</span>
                      <Badge variant={module.status === "completed" ? "success" : module.status === "in_progress" ? "default" : "outline"}>
                        {module.status.replace("_", " ")}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                </Card>

                <div className="grid md:grid-cols-2 gap-4">
                  {module.lessons.map(renderLesson)}
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="external" className="mt-4">
            {externalCourses.length > 0 ? (
              <div className="grid md:grid-cols-2 gap-4">
                {externalCourses.map(renderExternalCourse)}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <p>No external courses started yet.</p>
                <Button variant="link" onClick={() => navigate("/courses")}>Browse Course Catalog</Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
