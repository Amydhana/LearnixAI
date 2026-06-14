from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any

def to_camel(string: str) -> str:
    words = string.split('_')
    return words[0] + ''.join(word.capitalize() for word in words[1:])

class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)

class OnboardingData(CamelModel):
    learning_goal: str
    skill_level: str
    weekly_hours: int
    preferred_format: str
    preferred_domain: Optional[str] = None
    full_name: Optional[str] = None

class LearnerProfile(OnboardingData):
    id: str
    created_at: str
    email: Optional[str] = None
    
    # Stats
    total_courses_started: int = 0
    courses_completed: int = 0
    overall_progress: float = 0.0
    last_active: Optional[str] = None
    
    # Personalization
    strengths: List[str] = []
    weaknesses: List[str] = []
    preferred_pace: Optional[str] = None

class ExternalCourse(CamelModel):
    id: str
    title: str
    platform: str
    official_url: str
    skills: List[str]
    difficulty: str
    thumbnail: Optional[str] = None
    url: Optional[str] = None # For backwards compatibility/frontend

class UserCourseProgress(CamelModel):
    user_id: str
    course_id: str
    progress_percentage: int = 0
    status: str
    started_at: Optional[str] = None
    completed_at: Optional[str] = None
    last_updated: str

class ProfileUpdate(CamelModel):
    full_name: Optional[str] = None
    learning_goal: Optional[str] = None
    preferred_domain: Optional[str] = None
    skill_level: Optional[str] = None
    strengths: Optional[List[str]] = None
    weaknesses: Optional[List[str]] = None
    preferred_pace: Optional[str] = None

class QuizQuestion(CamelModel):
    id: str
    question: str
    options: List[str]
    correct_index: int

class InteractiveElement(CamelModel):
    id: str
    type: str
    data: Dict[str, Any]

class LessonContent(CamelModel):
    type: str
    body: Optional[str] = None
    video_url: Optional[str] = None
    interactive_elements: Optional[List[InteractiveElement]] = None
    questions: Optional[List[QuizQuestion]] = None

class Lesson(CamelModel):
    id: str
    title: str
    type: str
    content: LessonContent
    duration: str
    completed: bool
    time_spent: Optional[int] = 0

class Module(CamelModel):
    id: str
    title: str
    description: str
    status: str
    estimated_time: str
    skills_gained: List[str]
    lessons: List[Lesson]
    order: int

class LearningPath(CamelModel):
    id: str
    title: str
    description: str
    estimated_duration: str
    modules: List[Module]
    overall_progress: int

class AIRecommendation(CamelModel):
    lesson_id: str
    reason: str
    adaptive_difficulty: str

class DashboardData(CamelModel):
    current_path: Optional[LearningPath]
    overall_progress: int
    next_lesson: Optional[Lesson]
    next_lesson_module_title: str
    ai_recommendation: Optional[AIRecommendation]
    confidence_score: float
    streak_days: int
    total_time_spent: int

class SkillProgress(CamelModel):
    name: str
    mastery: int
    trend: str

class ActivityItem(CamelModel):
    id: str
    type: str
    description: str
    timestamp: str

class ProgressData(CamelModel):
    skills: List[SkillProgress]
    strengths: List[str]
    weak_areas: List[str]
    overall_mastery: int
    recent_activity: List[ActivityItem]

class LessonCompletionData(CamelModel):
    lesson_id: str
    time_spent: int
    assessment_results: Optional[Dict[str, Any]] = None

class SmartResumeData(CamelModel):
    last_lesson_id: str
    last_module_id: str
    last_position: Optional[int] = None
    last_timestamp: str
