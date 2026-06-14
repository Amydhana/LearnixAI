import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Brain, Sparkles, ArrowRight, CheckCircle2, Zap, Target, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getLearnerProfile } from "@/services/api";
import { cn } from "@/lib/utils";

export function Landing() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkProfile = async () => {
      try {
        const profile = await getLearnerProfile();
        if (profile) {
          navigate("/dashboard");
        }
      } catch {
        // No profile found, stay on landing
      } finally {
        setChecking(false);
      }
    };

    checkProfile();
  }, [navigate]);

  if (checking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-muted border-t-primary animate-spin" />
      </div>
    );
  }

  const features = [
    {
      icon: Brain,
      title: "AI-Powered Paths",
      description: "Personalized learning journeys crafted by AI based on your goals and skill level"
    },
    {
      icon: Target,
      title: "Adaptive Learning",
      description: "Content difficulty adjusts in real-time based on your performance"
    },
    {
      icon: Zap,
      title: "Smart Resume",
      description: "Pick up exactly where you left off with intelligent session tracking"
    },
    {
      icon: BookOpen,
      title: "Multiple Formats",
      description: "Learn through video, text, interactive exercises, and quizzes"
    }
  ];

  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Gradient Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-primary/20 rounded-full blur-[128px] animate-pulse" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-secondary/20 rounded-full blur-[128px] animate-pulse" style={{ animationDelay: '1s' }} />
      </div>

      {/* Header */}
      <header className="relative z-10 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-glow">
              <Brain className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="font-bold text-xl text-foreground">LearnAI</span>
          </div>
          <Button variant="outline" onClick={() => navigate("/onboarding")}>
            Get Started
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative z-10 px-6 py-20 md:py-32">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted/50 border border-border mb-8 animate-fade-in">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm text-muted-foreground">AI-Powered Learning Platform</span>
          </div>
          
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-foreground leading-tight animate-slide-up">
            Learn Smarter with{" "}
            <span className="text-gradient">Personalized AI</span>
          </h1>
          
          <p className="text-lg md:text-xl text-muted-foreground mt-6 max-w-2xl mx-auto animate-slide-up" style={{ animationDelay: '0.1s' }}>
            Get a custom learning path tailored to your goals, skill level, and schedule. 
            Our AI adapts to your progress for maximum efficiency.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <Button variant="glow" size="xl" onClick={() => navigate("/signup")}>
              Start Your Journey
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
            <Button variant="glass" size="lg">
              Watch Demo
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 mt-16 max-w-lg mx-auto animate-fade-in" style={{ animationDelay: '0.3s' }}>
            {[
              { value: "50K+", label: "Learners" },
              { value: "95%", label: "Completion" },
              { value: "4.9", label: "Rating" }
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl font-bold text-gradient">{stat.value}</div>
                <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="relative z-10 px-6 py-20 bg-muted/30">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground">
              Why Choose LearnAI?
            </h2>
            <p className="text-muted-foreground mt-4 max-w-2xl mx-auto">
              Our platform uses cutting-edge AI to create the most effective learning experience
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <Card 
                key={feature.title} 
                variant="glass" 
                className="group hover:border-primary/50 transition-all duration-300 animate-fade-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <CardContent className="p-6">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 group-hover:shadow-glow transition-all duration-300">
                    <feature.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="relative z-10 px-6 py-20">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground">
              How It Works
            </h2>
          </div>

          <div className="space-y-8">
            {[
              { step: 1, title: "Tell Us Your Goals", description: "Share what you want to learn, your current level, and available time" },
              { step: 2, title: "Get Your Custom Path", description: "Our AI creates a personalized curriculum just for you" },
              { step: 3, title: "Learn & Adapt", description: "Study at your pace while the AI adjusts difficulty in real-time" },
              { step: 4, title: "Track Mastery", description: "See your progress, strengths, and areas for improvement" }
            ].map((item, index) => (
              <div 
                key={item.step}
                className="flex items-start gap-6 animate-fade-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center flex-shrink-0 shadow-glow">
                  <span className="text-lg font-bold text-primary-foreground">{item.step}</span>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-foreground">{item.title}</h3>
                  <p className="text-muted-foreground mt-1">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 px-6 py-20">
        <div className="max-w-4xl mx-auto">
          <Card variant="glow" className="overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-secondary/10" />
            <CardContent className="relative p-8 md:p-12 text-center">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
                Ready to Transform Your Learning?
              </h2>
              <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
                Join thousands of learners who have accelerated their skills with AI-powered personalized education.
              </p>
              <Button variant="glow" size="xl" onClick={() => navigate("/signup")}>
                Get Started Free
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 px-6 py-8 border-t border-border">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            <span className="font-semibold text-foreground">LearnAI</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2024 LearnAI. Powered by AI.
          </p>
        </div>
      </footer>
    </div>
  );
}
