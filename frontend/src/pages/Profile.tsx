import { useEffect, useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { LoadingState } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { getProfile, updateProfile, type LearnerProfile } from "@/services/api";
import { toast } from "sonner";
import { User, Book, Target, Activity } from "lucide-react";

export function ProfilePage() {
  const [profile, setProfile] = useState<LearnerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    learningGoal: "",
    preferredDomain: "",
    skillLevel: "",
    strengths: "",
    weaknesses: "",
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const data = await getProfile();
      setProfile(data);
      setFormData({
        fullName: data.fullName || "",
        learningGoal: data.learningGoal || "",
        preferredDomain: data.preferredDomain || "",
        skillLevel: data.skillLevel || "",
        strengths: data.strengths?.join(", ") || "",
        weaknesses: data.weaknesses?.join(", ") || "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile({
        full_name: formData.fullName,
        learning_goal: formData.learningGoal,
        preferred_domain: formData.preferredDomain,
        skill_level: formData.skillLevel,
        strengths: formData.strengths.split(",").map(s => s.trim()).filter(Boolean),
        weaknesses: formData.weaknesses.split(",").map(s => s.trim()).filter(Boolean),
      });
      toast.success("Profile updated successfully");
      setIsEditing(false);
      fetchProfile();
    } catch (err) {
      toast.error("Failed to update profile");
    }
  };

  if (loading) return <Layout><LoadingState message="Loading profile..." /></Layout>;
  if (error) return <Layout><ErrorState message={error} onRetry={fetchProfile} /></Layout>;
  if (!profile) return null;

  return (
    <Layout>
      <div className="container max-w-4xl mx-auto py-8 space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">My Profile</h1>
            <p className="text-muted-foreground">Manage your learning journey and preferences</p>
          </div>
          <Button onClick={() => setIsEditing(!isEditing)} variant={isEditing ? "outline" : "default"}>
            {isEditing ? "Cancel" : "Edit Profile"}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Profile Info */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Personal Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isEditing ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input 
                      id="fullName" 
                      value={formData.fullName} 
                      onChange={(e) => setFormData({...formData, fullName: e.target.value})} 
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" value={profile.email || ""} disabled className="bg-muted" />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="domain">Preferred Domain</Label>
                    <Input 
                      id="domain" 
                      value={formData.preferredDomain} 
                      onChange={(e) => setFormData({...formData, preferredDomain: e.target.value})}
                      placeholder="e.g. AI, Web Dev, Data Science"
                    />
                  </div>
                  <Button type="submit">Save Changes</Button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-muted-foreground">Full Name</Label>
                      <p className="font-medium">{profile.fullName || "Not set"}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Email</Label>
                      <p className="font-medium">{profile.email}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Preferred Domain</Label>
                      <p className="font-medium">{profile.preferredDomain || "General"}</p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Member Since</Label>
                      <p className="font-medium">{new Date(profile.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Stats Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Learning Stats
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label className="text-muted-foreground">Courses Started</Label>
                <p className="text-2xl font-bold">{profile.totalCoursesStarted || 0}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Courses Completed</Label>
                <p className="text-2xl font-bold">{profile.coursesCompleted || 0}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Overall Progress</Label>
                <div className="flex items-center gap-2 mt-1">
                  <div className="h-2 flex-1 bg-secondary rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-primary" 
                      style={{ width: `${profile.overallProgress || 0}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium">{profile.overallProgress || 0}%</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Goals & Personalization */}
          <Card className="md:col-span-3">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Learning Preferences
              </CardTitle>
              <CardDescription>
                AI uses this data to personalize your recommendations
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isEditing ? (
                 <div className="space-y-4">
                   <div className="grid gap-2">
                     <Label>Learning Goal</Label>
                     <Input 
                       value={formData.learningGoal} 
                       onChange={(e) => setFormData({...formData, learningGoal: e.target.value})}
                     />
                   </div>
                   <div className="grid gap-2">
                     <Label>Strengths (comma separated)</Label>
                     <Input 
                       value={formData.strengths} 
                       onChange={(e) => setFormData({...formData, strengths: e.target.value})}
                     />
                   </div>
                   <div className="grid gap-2">
                     <Label>Weaknesses (comma separated)</Label>
                     <Input 
                       value={formData.weaknesses} 
                       onChange={(e) => setFormData({...formData, weaknesses: e.target.value})}
                     />
                   </div>
                 </div>
              ) : (
                <div className="grid md:grid-cols-3 gap-8">
                  <div>
                    <Label className="text-muted-foreground mb-2 block">Current Goal</Label>
                    <p className="bg-secondary/50 p-3 rounded-lg">{profile.learningGoal}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground mb-2 block">Strengths</Label>
                    <div className="flex flex-wrap gap-2">
                      {profile.strengths?.map(s => (
                        <span key={s} className="bg-green-100 text-green-700 px-2 py-1 rounded text-sm dark:bg-green-900/30 dark:text-green-400">
                          {s}
                        </span>
                      )) || <span className="text-muted-foreground text-sm">None listed</span>}
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground mb-2 block">Areas for Improvement</Label>
                    <div className="flex flex-wrap gap-2">
                      {profile.weaknesses?.map(w => (
                        <span key={w} className="bg-orange-100 text-orange-700 px-2 py-1 rounded text-sm dark:bg-orange-900/30 dark:text-orange-400">
                          {w}
                        </span>
                      )) || <span className="text-muted-foreground text-sm">None listed</span>}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
