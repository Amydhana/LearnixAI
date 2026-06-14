import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, 
  ArrowRight, 
  CheckCircle2, 
  Clock, 
  Maximize2,
  Minimize2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Brain
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { LoadingState } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { 
  getLesson, 
  submitLessonCompletion, 
  updateLessonProgress,
  getAdaptiveDifficulty,
  type Lesson 
} from "@/services/api";
import { cn } from "@/lib/utils";

export function LessonPlayer() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();
  
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [focusMode, setFocusMode] = useState(false);
  const [adaptiveDifficulty, setAdaptiveDifficulty] = useState<'easy' | 'optimal' | 'challenging'>('optimal');
  const [timeSpent, setTimeSpent] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!lessonId) return;

    const fetchLesson = async () => {
      setLoading(true);
      setError(null);
      
      try {
        const [lessonData, difficultyData] = await Promise.all([
          getLesson(lessonId),
          getAdaptiveDifficulty(lessonId)
        ]);
        
        setLesson(lessonData);
        setAdaptiveDifficulty(difficultyData.difficulty);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load lesson");
      } finally {
        setLoading(false);
      }
    };

    fetchLesson();
  }, [lessonId]);

  // Time tracking
  useEffect(() => {
    if (!lesson || lesson.completed) return;

    timerRef.current = setInterval(() => {
      setTimeSpent(prev => prev + 1);
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [lesson]);

  // Save progress periodically
  useEffect(() => {
    if (!lessonId || timeSpent === 0 || timeSpent % 30 !== 0) return;
    
    updateLessonProgress(lessonId, timeSpent).catch(console.error);
  }, [lessonId, timeSpent]);

  const handleComplete = useCallback(async () => {
    if (!lessonId || !lesson) return;

    setSubmitting(true);
    
    try {
      let assessmentResults = undefined;
      
      if (lesson.content.type === 'quiz' && lesson.content.questions) {
        const score = lesson.content.questions.reduce((acc, q, idx) => {
          return acc + (quizAnswers[q.id] === q.correctIndex ? 1 : 0);
        }, 0);
        
        assessmentResults = {
          score: Math.round((score / lesson.content.questions.length) * 100),
          answers: quizAnswers
        };
      }

      await submitLessonCompletion({
        lessonId,
        timeSpent,
        assessmentResults
      });

      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to complete lesson");
    } finally {
      setSubmitting(false);
    }
  }, [lessonId, lesson, timeSpent, quizAnswers, navigate]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingState message="Loading lesson..." />
      </div>
    );
  }

  if (error || !lesson) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <ErrorState 
          message={error || "Lesson not found"} 
          onRetry={() => navigate("/learning-path")} 
        />
      </div>
    );
  }

  const difficultyVariant = adaptiveDifficulty === 'easy' 
    ? 'easy' 
    : adaptiveDifficulty === 'challenging' 
    ? 'challenging' 
    : 'optimal';

  return (
    <div className={cn(
      "min-h-screen bg-background transition-all duration-500",
      focusMode && "bg-[hsl(222_47%_4%)]"
    )}>
      {/* Header */}
      <header className={cn(
        "sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border transition-all duration-300",
        focusMode && "bg-transparent border-transparent"
      )}>
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {!focusMode && (
              <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
            )}
            <div className={cn(focusMode && "hidden md:block")}>
              <h1 className="font-semibold text-foreground truncate max-w-[200px] md:max-w-none">
                {lesson.title}
              </h1>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>{formatTime(timeSpent)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Adaptive Difficulty Badge */}
            <Badge variant={difficultyVariant} className="hidden sm:flex items-center gap-1">
              <Brain className="w-3 h-3" />
              {adaptiveDifficulty}
            </Badge>

            {/* Focus Mode Toggle */}
            <Button
              variant="glass"
              size="icon"
              onClick={() => setFocusMode(!focusMode)}
              title={focusMode ? "Exit focus mode" : "Enter focus mode"}
            >
              {focusMode ? (
                <Minimize2 className="w-5 h-5" />
              ) : (
                <Maximize2 className="w-5 h-5" />
              )}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className={cn(
        "max-w-6xl mx-auto px-4 py-8 transition-all duration-300",
        focusMode && "max-w-4xl"
      )}>
        <div className="space-y-6 animate-fade-in">
          {/* Content Area */}
          <Card variant={focusMode ? "glass" : "default"} className="overflow-hidden">
            <CardContent className="p-0">
              {/* Video Content */}
              {lesson.content.type === 'video' && (
                <div className="relative aspect-video bg-muted">
                  <div className="absolute inset-0 flex items-center justify-center">
                    {lesson.content.videoUrl ? (
                      <iframe
                        src={lesson.content.videoUrl}
                        className="w-full h-full"
                        allowFullScreen
                        allow="autoplay; encrypted-media"
                      />
                    ) : (
                      <div className="text-center">
                        <Play className="w-16 h-16 text-primary mx-auto mb-4" />
                        <p className="text-muted-foreground">Video content will load here</p>
                      </div>
                    )}
                  </div>
                  
                  {/* Video Controls */}
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background/90 to-transparent">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" onClick={() => setIsPlaying(!isPlaying)}>
                          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setIsMuted(!isMuted)}>
                          {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                        </Button>
                      </div>
                      <span className="text-sm text-foreground">{formatTime(timeSpent)}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Text Content */}
              {lesson.content.type === 'text' && (
                <div className={cn(
                  "prose prose-invert max-w-none p-6 md:p-8",
                  focusMode && "prose-lg"
                )}>
                  <div 
                    dangerouslySetInnerHTML={{ __html: lesson.content.body || '' }}
                    className="text-foreground leading-relaxed"
                  />
                </div>
              )}

              {/* Interactive Content */}
              {lesson.content.type === 'interactive' && (
                <div className="p-6 md:p-8 space-y-6">
                  <div className="text-center py-12">
                    <Brain className="w-16 h-16 text-primary mx-auto mb-4 ai-pulse" />
                    <h2 className="text-xl font-semibold text-foreground mb-2">
                      Interactive Exercise
                    </h2>
                    <p className="text-muted-foreground">
                      Interactive content will load from the API
                    </p>
                  </div>
                </div>
              )}

              {/* Quiz Content */}
              {lesson.content.type === 'quiz' && lesson.content.questions && (
                <div className="p-6 md:p-8 space-y-6">
                  <div className="text-center mb-8">
                    <h2 className="text-2xl font-bold text-foreground">Knowledge Check</h2>
                    <p className="text-muted-foreground mt-2">
                      Answer the following questions to complete this lesson
                    </p>
                  </div>
                  
                  {lesson.content.questions.map((question, qIndex) => (
                    <Card key={question.id} variant="glass" className="overflow-hidden">
                      <CardHeader>
                        <CardTitle className="text-lg">
                          {qIndex + 1}. {question.question}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {question.options.map((option, oIndex) => (
                          <button
                            key={oIndex}
                            className={cn(
                              "w-full p-4 rounded-lg border text-left transition-all duration-200",
                              quizAnswers[question.id] === oIndex
                                ? "border-primary bg-primary/10 text-foreground"
                                : "border-border hover:border-primary/50 hover:bg-muted/50 text-muted-foreground"
                            )}
                            onClick={() => setQuizAnswers(prev => ({ ...prev, [question.id]: oIndex }))}
                          >
                            {option}
                          </button>
                        ))}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex items-center justify-between gap-4">
            <Button variant="outline" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            
            <Button 
              variant="glow" 
              size="lg"
              onClick={handleComplete}
              disabled={submitting}
            >
              {submitting ? (
                "Completing..."
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5 mr-2" />
                  Complete Lesson
                </>
              )}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
