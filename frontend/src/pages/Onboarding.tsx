import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Target, 
  GraduationCap, 
  Clock, 
  Palette,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  CheckCircle2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { submitOnboarding, type OnboardingData } from "@/services/api";
import { useApi } from "@/hooks/useApi";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { cn } from "@/lib/utils";

const steps = [
  { id: 1, title: "Learning Goal", icon: Target },
  { id: 2, title: "Skill Level", icon: GraduationCap },
  { id: 3, title: "Time Availability", icon: Clock },
  { id: 4, title: "Learning Format", icon: Palette },
];

const learningGoals = [
  { id: "web-dev", label: "Web Development", description: "Build modern web applications" },
  { id: "data-science", label: "Data Science", description: "Analyze and visualize data" },
  { id: "machine-learning", label: "Machine Learning", description: "Build AI/ML models" },
  { id: "mobile-dev", label: "Mobile Development", description: "Create mobile apps" },
  { id: "devops", label: "DevOps & Cloud", description: "Infrastructure and deployment" },
  { id: "cybersecurity", label: "Cybersecurity", description: "Protect systems and data" },
];

const skillLevels = [
  { id: "beginner", label: "Beginner", description: "I'm new to this field" },
  { id: "intermediate", label: "Intermediate", description: "I have some experience" },
  { id: "advanced", label: "Advanced", description: "I'm looking to specialize" },
];

const weeklyHoursOptions = [
  { id: 5, label: "5 hours", description: "Light learning pace" },
  { id: 10, label: "10 hours", description: "Moderate pace" },
  { id: 15, label: "15 hours", description: "Intensive learning" },
  { id: 20, label: "20+ hours", description: "Full commitment" },
];

const formatOptions = [
  { id: "video", label: "Video Lessons", description: "Watch and learn" },
  { id: "text", label: "Text & Articles", description: "Read at your pace" },
  { id: "interactive", label: "Interactive", description: "Hands-on exercises" },
  { id: "mixed", label: "Mixed Format", description: "Best of all worlds" },
];

export function Onboarding() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<Partial<OnboardingData>>({});
  const { loading, error, execute } = useApi(submitOnboarding);

  const progress = (currentStep / steps.length) * 100;

  const handleSelect = (field: keyof OnboardingData, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    const data: OnboardingData = {
      learningGoal: formData.learningGoal || "",
      skillLevel: (formData.skillLevel as OnboardingData["skillLevel"]) || "beginner",
      weeklyHours: formData.weeklyHours || 10,
      preferredFormat: (formData.preferredFormat as OnboardingData["preferredFormat"]) || "mixed",
    };

    const result = await execute(data);
    if (result) {
      navigate("/dashboard");
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1: return !!formData.learningGoal;
      case 2: return !!formData.skillLevel;
      case 3: return !!formData.weeklyHours;
      case 4: return !!formData.preferredFormat;
      default: return false;
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {learningGoals.map((goal) => (
              <Card
                key={goal.id}
                variant="interactive"
                className={cn(
                  formData.learningGoal === goal.id && "border-primary shadow-glow"
                )}
                onClick={() => handleSelect("learningGoal", goal.id)}
              >
                <CardContent className="p-4 flex items-center gap-4">
                  <div className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center transition-colors",
                    formData.learningGoal === goal.id 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-muted text-muted-foreground"
                  )}>
                    {formData.learningGoal === goal.id ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <Target className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{goal.label}</h3>
                    <p className="text-sm text-muted-foreground">{goal.description}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        );
      case 2:
        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {skillLevels.map((level) => (
              <Card
                key={level.id}
                variant="interactive"
                className={cn(
                  formData.skillLevel === level.id && "border-primary shadow-glow"
                )}
                onClick={() => handleSelect("skillLevel", level.id)}
              >
                <CardContent className="p-6 text-center">
                  <div className={cn(
                    "w-14 h-14 rounded-xl mx-auto mb-4 flex items-center justify-center transition-all",
                    formData.skillLevel === level.id 
                      ? "bg-primary text-primary-foreground shadow-glow" 
                      : "bg-muted text-muted-foreground"
                  )}>
                    {formData.skillLevel === level.id ? (
                      <CheckCircle2 className="w-7 h-7" />
                    ) : (
                      <GraduationCap className="w-7 h-7" />
                    )}
                  </div>
                  <h3 className="font-semibold text-foreground mb-1">{level.label}</h3>
                  <p className="text-sm text-muted-foreground">{level.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        );
      case 3:
        return (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {weeklyHoursOptions.map((option) => (
              <Card
                key={option.id}
                variant="interactive"
                className={cn(
                  formData.weeklyHours === option.id && "border-primary shadow-glow"
                )}
                onClick={() => handleSelect("weeklyHours", option.id)}
              >
                <CardContent className="p-6 text-center">
                  <div className={cn(
                    "text-3xl font-bold mb-2 transition-colors",
                    formData.weeklyHours === option.id ? "text-primary" : "text-foreground"
                  )}>
                    {option.id === 20 ? "20+" : option.id}
                  </div>
                  <p className="text-sm text-muted-foreground">hours/week</p>
                  <p className="text-xs text-muted-foreground mt-2">{option.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        );
      case 4:
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {formatOptions.map((format) => (
              <Card
                key={format.id}
                variant="interactive"
                className={cn(
                  formData.preferredFormat === format.id && "border-primary shadow-glow"
                )}
                onClick={() => handleSelect("preferredFormat", format.id)}
              >
                <CardContent className="p-4 flex items-center gap-4">
                  <div className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center transition-colors",
                    formData.preferredFormat === format.id 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-muted text-muted-foreground"
                  )}>
                    {formData.preferredFormat === format.id ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <Palette className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{format.label}</h3>
                    <p className="text-sm text-muted-foreground">{format.description}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="px-6 py-4 border-b border-border">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-glow">
            <Sparkles className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-foreground">LearnAI Setup</h1>
            <p className="text-sm text-muted-foreground">Let's personalize your journey</p>
          </div>
        </div>
      </header>

      {/* Progress */}
      <div className="px-6 py-4 bg-card/50 border-b border-border">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {steps.map((step, index) => {
                const StepIcon = step.icon;
                const isCompleted = currentStep > step.id;
                const isCurrent = currentStep === step.id;
                
                return (
                  <div key={step.id} className="flex items-center">
                    <div
                      className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300",
                        isCompleted && "bg-success text-success-foreground",
                        isCurrent && "bg-primary text-primary-foreground shadow-glow",
                        !isCompleted && !isCurrent && "bg-muted text-muted-foreground"
                      )}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <StepIcon className="w-4 h-4" />
                      )}
                    </div>
                    {index < steps.length - 1 && (
                      <div
                        className={cn(
                          "w-8 md:w-16 h-0.5 mx-1 transition-colors",
                          isCompleted ? "bg-success" : "bg-muted"
                        )}
                      />
                    )}
                  </div>
                );
              })}
            </div>
            <span className="text-sm text-muted-foreground">
              Step {currentStep} of {steps.length}
            </span>
          </div>
          <Progress value={progress} indicatorColor="gradient" indicatorGlow />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-6 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8 animate-fade-in">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
              {steps[currentStep - 1].title}
            </h2>
            <p className="text-muted-foreground">
              {currentStep === 1 && "What would you like to learn?"}
              {currentStep === 2 && "What's your current experience level?"}
              {currentStep === 3 && "How much time can you dedicate weekly?"}
              {currentStep === 4 && "How do you prefer to learn?"}
            </p>
          </div>

          <div className="animate-slide-up">
            {renderStepContent()}
          </div>

          {error && (
            <div className="mt-6 p-4 bg-destructive/10 border border-destructive/50 rounded-lg text-destructive text-sm">
              {error}
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="px-6 py-4 border-t border-border bg-card/50">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={handleBack}
            disabled={currentStep === 1}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>

          {currentStep < steps.length ? (
            <Button
              variant="glow"
              onClick={handleNext}
              disabled={!canProceed()}
            >
              Continue
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button
              variant="glow"
              onClick={handleSubmit}
              disabled={!canProceed() || loading}
            >
              {loading ? (
                <>
                  <LoadingSpinner size="sm" className="mr-2" />
                  Creating Path...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate My Learning Path
                </>
              )}
            </Button>
          )}
        </div>
      </footer>
    </div>
  );
}
