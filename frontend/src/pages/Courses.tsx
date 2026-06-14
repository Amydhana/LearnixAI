import { useEffect, useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LoadingState } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { 
  getCourses, 
  getCourseRecommendations, 
  redirectCourse, 
  type ExternalCourse 
} from "@/services/api";
import { ExternalLink, BookOpen, Star, Filter } from "lucide-react";
import { toast } from "sonner";

export function CoursesPage() {
  const [courses, setCourses] = useState<ExternalCourse[]>([]);
  const [recommendations, setRecommendations] = useState<ExternalCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [allCourses, recommended] = await Promise.all([
        getCourses(),
        getCourseRecommendations().catch(() => []) // Fail gracefully for AI recs
      ]);
      setCourses(allCourses);
      setRecommendations(recommended);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load courses");
    } finally {
      setLoading(false);
    }
  };

  const handleStartCourse = async (courseId: string, url: string) => {
    try {
      // Log the redirect/start
      await redirectCourse(courseId);
      // Open in new tab
      window.open(url, '_blank');
      toast.success("Course started! Good luck!");
    } catch (err) {
      toast.error("Failed to start course");
    }
  };

  const CourseCard = ({ course, recommended = false }: { course: ExternalCourse, recommended?: boolean }) => (
    <Card className={`flex flex-col h-full ${recommended ? 'border-primary/50 shadow-lg' : ''}`}>
      <div className="aspect-video relative bg-muted overflow-hidden rounded-t-lg">
        {course.thumbnail ? (
          <img src={course.thumbnail} alt={course.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-secondary/30">
            <BookOpen className="w-12 h-12 text-muted-foreground/50" />
          </div>
        )}
        {recommended && (
          <Badge className="absolute top-2 right-2 bg-primary text-primary-foreground">
            <Star className="w-3 h-3 mr-1 fill-current" /> Recommended
          </Badge>
        )}
        <Badge variant="secondary" className="absolute bottom-2 right-2">
          {course.platform}
        </Badge>
      </div>
      <CardHeader>
        <div className="flex justify-between items-start gap-2">
          <CardTitle className="text-lg leading-tight line-clamp-2">{course.title}</CardTitle>
        </div>
        <CardDescription className="flex items-center gap-2 mt-2">
          <span className={`capitalize ${
            course.difficulty === 'Beginner' ? 'text-green-500' :
            course.difficulty === 'Intermediate' ? 'text-yellow-500' : 'text-red-500'
          }`}>
            {course.difficulty}
          </span>
          <span>•</span>
          <span>{course.skills.length} Skills</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="flex flex-wrap gap-1">
          {course.skills.slice(0, 3).map(skill => (
            <Badge key={skill} variant="outline" className="text-xs">
              {skill}
            </Badge>
          ))}
          {course.skills.length > 3 && (
            <Badge variant="outline" className="text-xs">+{course.skills.length - 3}</Badge>
          )}
        </div>
        {recommended && course.recommendation_reason && (
          <p className="mt-3 text-sm text-muted-foreground italic">
            "{course.recommendation_reason}"
          </p>
        )}
      </CardContent>
      <CardFooter>
        <Button className="w-full gap-2" onClick={() => handleStartCourse(course.id, course.url)}>
          Start Course <ExternalLink className="w-4 h-4" />
        </Button>
      </CardFooter>
    </Card>
  );

  if (loading) return <Layout><LoadingState message="Loading courses..." /></Layout>;
  if (error) return <Layout><ErrorState message={error} onRetry={fetchData} /></Layout>;

  return (
    <Layout>
      <div className="container py-8 space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Course Catalog</h1>
          <p className="text-muted-foreground">Explore curated external courses to enhance your skills</p>
        </div>

        <Tabs defaultValue={recommendations.length > 0 ? "recommended" : "all"}>
          <TabsList>
            <TabsTrigger value="recommended" disabled={recommendations.length === 0}>
              For You <Badge variant="secondary" className="ml-2">{recommendations.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="all">
              All Courses <Badge variant="secondary" className="ml-2">{courses.length}</Badge>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="recommended" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recommendations.map(course => (
                <CourseCard key={course.id} course={course} recommended={true} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="all" className="mt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.map(course => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
