// Centralized API service layer for the Learning Path Generator
// All API calls go through this service - NO mock data

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

// Types for API responses
export interface LearnerProfile {
  id: string;
  learningGoal: string;
  skillLevel: 'beginner' | 'intermediate' | 'advanced';
  weeklyHours: number;
  preferredFormat: 'video' | 'text' | 'interactive' | 'mixed';
  createdAt: string;
  
  // Extended fields
  fullName?: string;
  email?: string;
  preferredDomain?: string;
  
  // Stats
  totalCoursesStarted?: number;
  coursesCompleted?: number;
  overallProgress?: number;
  lastActive?: string;
  
  // Personalization
  strengths?: string[];
  weaknesses?: string[];
  preferredPace?: string;
}

export interface ProfileUpdate {
  full_name?: string;
  learning_goal?: string;
  preferred_domain?: string;
  skill_level?: string;
  strengths?: string[];
  weaknesses?: string[];
  preferred_pace?: string;
}

export interface ExternalCourse {
  id: string;
  title: string;
  platform: string;
  url: string;
  skills: string[];
  difficulty: string;
  thumbnail?: string;
  recommendation_reason?: string;
}

export interface UserCourseProgress {
  course_id: string;
  status: string;
  started_at: string;
  completed_at?: string;
}

export interface LearningPath {
  id: string;
  title: string;
  description: string;
  estimatedDuration: string;
  modules: Module[];
  overallProgress: number;
}

export interface Module {
  id: string;
  title: string;
  description: string;
  status: 'locked' | 'in_progress' | 'completed';
  estimatedTime: string;
  skillsGained: string[];
  lessons: Lesson[];
  order: number;
}

export interface Lesson {
  id: string;
  title: string;
  type: 'video' | 'text' | 'interactive' | 'quiz';
  content: LessonContent;
  duration: string;
  completed: boolean;
  timeSpent?: number;
}

export interface LessonContent {
  type: 'video' | 'text' | 'interactive' | 'quiz';
  body?: string;
  videoUrl?: string;
  interactiveElements?: InteractiveElement[];
  questions?: QuizQuestion[];
}

export interface InteractiveElement {
  id: string;
  type: string;
  data: Record<string, unknown>;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface DashboardData {
  currentPath: LearningPath | null;
  overallProgress: number;
  nextLesson: Lesson | null;
  nextLessonModuleTitle: string;
  aiRecommendation: AIRecommendation;
  confidenceScore: number;
  streakDays: number;
  totalTimeSpent: number;
}

export interface AIRecommendation {
  lessonId: string;
  reason: string;
  adaptiveDifficulty: 'easy' | 'optimal' | 'challenging';
}

export interface ProgressData {
  skills: SkillProgress[];
  strengths: string[];
  weakAreas: string[];
  overallMastery: number;
  recentActivity: ActivityItem[];
}

export interface SkillProgress {
  name: string;
  mastery: number;
  trend: 'improving' | 'stable' | 'declining';
}

export interface ActivityItem {
  id: string;
  type: string;
  description: string;
  timestamp: string;
}

export interface OnboardingData {
  learningGoal: string;
  skillLevel: 'beginner' | 'intermediate' | 'advanced';
  weeklyHours: number;
  preferredFormat: 'video' | 'text' | 'interactive' | 'mixed';
}

export interface LessonCompletionData {
  lessonId: string;
  timeSpent: number;
  assessmentResults?: {
    score: number;
    answers: Record<string, number>;
  };
}

export interface SmartResumeData {
  lastLessonId: string;
  lastModuleId: string;
  lastPosition?: number;
  lastTimestamp: string;
}

// API Error handling
class APIError extends Error {
  constructor(public status: number, message: string, public data?: unknown) {
    super(message);
    this.name = 'APIError';
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `HTTP error ${response.status}`;
    let errorData: unknown = null;

    try {
      errorData = await response.json();
    } catch {
      const text = await response.text().catch(() => '');
      errorData = text ? { detail: text } : {};
    }

    if (errorData && typeof errorData === 'object') {
      const ed = errorData as Record<string, unknown>;
      const mm = ed['message'];
      const md = ed['detail'];
      if (typeof mm === 'string') {
        message = mm;
      } else if (typeof md === 'string') {
        message = md;
      }
    }

    if (response.status === 401 && !response.url.includes('/auth/')) {
      try {
        localStorage.removeItem('auth_token');
        window.location.href = '/login';
      } catch {
        void 0;
      }
    }

    throw new APIError(response.status, message, errorData);
  }

  return response.json();
}

// API request helper
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const defaultHeaders: HeadersInit = {
    'Content-Type': 'application/json',
  };

  // Add auth token if available
  const token = localStorage.getItem('auth_token');
  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  });

  return handleResponse<T>(response);
}

// ============ AUTH APIs ============

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface SignupData {
  email: string;
  password: string;
  full_name?: string;
}

export async function login(data: LoginData): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: data.email,
      password: data.password,
    }),
  });
}

export async function signup(data: SignupData): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/signup', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function logout() {
  localStorage.removeItem('auth_token');
  window.location.href = '/login';
}

export function isAuthenticated(): boolean {
  return !!localStorage.getItem('auth_token');
}

// ============ ONBOARDING APIs ============

export async function getProfile(): Promise<LearnerProfile> {
  return apiRequest<LearnerProfile>('/profile');
}

export async function updateProfile(data: ProfileUpdate): Promise<LearnerProfile> {
  return apiRequest<LearnerProfile>('/profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

// External Courses
export async function getCourses(filters?: { skill?: string; difficulty?: string }): Promise<ExternalCourse[]> {
  const params = new URLSearchParams();
  if (filters?.skill) params.append('skill', filters.skill);
  if (filters?.difficulty) params.append('difficulty', filters.difficulty);
  return apiRequest<ExternalCourse[]>(`/courses/external?${params.toString()}`);
}

export async function getCourseRecommendations(): Promise<ExternalCourse[]> {
  return apiRequest<ExternalCourse[]>('/courses/recommendations');
}

export async function getMyCourses(): Promise<UserCourseProgress[]> {
  return apiRequest<UserCourseProgress[]>('/my-courses');
}

export async function redirectCourse(courseId: string): Promise<{ url: string }> {
  return apiRequest<{ url: string }>(`/courses/external/${courseId}/open`);
}

export async function completeCourse(courseId: string): Promise<{ status: string }> {
  return apiRequest<{ status: string }>(`/courses/${courseId}/complete`, {
    method: 'POST',
  });
}

// Learning Path
export async function submitOnboarding(data: OnboardingData): Promise<LearnerProfile> {
  return apiRequest<LearnerProfile>('/onboarding', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getLearnerProfile(): Promise<LearnerProfile | null> {
  try {
    return await apiRequest<LearnerProfile>('/profile');
  } catch (error) {
    if (error instanceof APIError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

// ============ DASHBOARD APIs ============

export async function getDashboardData(): Promise<DashboardData> {
  return apiRequest<DashboardData>('/dashboard');
}

export async function getSmartResume(): Promise<SmartResumeData | null> {
  try {
    return await apiRequest<SmartResumeData>('/resume');
  } catch (error) {
    if (error instanceof APIError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

// ============ LEARNING PATH APIs ============

export async function getLearningPath(): Promise<LearningPath | null> {
  try {
    return await apiRequest<LearningPath>('/learning-path');
  } catch (error) {
    if (error instanceof APIError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export async function getModule(moduleId: string): Promise<Module> {
  return apiRequest<Module>(`/modules/${moduleId}`);
}

// ============ LESSON APIs ============

export async function getLesson(lessonId: string): Promise<Lesson> {
  return apiRequest<Lesson>(`/lessons/${lessonId}`);
}

export async function submitLessonCompletion(data: LessonCompletionData): Promise<void> {
  await apiRequest<void>('/lessons/complete', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateLessonProgress(lessonId: string, timeSpent: number): Promise<void> {
  await apiRequest<void>(`/lessons/${lessonId}/progress`, {
    method: 'PATCH',
    body: JSON.stringify({ timeSpent }),
  });
}

export interface SearchResult {
  id: string;
  title: string;
  type: 'external_course' | 'module' | 'lesson';
  source: string;
  difficulty?: string;
  url: string;
  skills: string[];
}

export async function searchCourses(query: string): Promise<SearchResult[]> {
  return apiRequest<SearchResult[]>(`/courses/search?q=${encodeURIComponent(query)}`);
}

// ============ PROGRESS APIs ============

export async function getProgressData(): Promise<ProgressData> {
  return apiRequest<ProgressData>('/progress');
}

// ============ AI APIs ============

export async function getAIExplanation(lessonId: string): Promise<{ explanation: string }> {
  return apiRequest<{ explanation: string }>(`/ai/explain/${lessonId}`);
}

export async function getAdaptiveDifficulty(lessonId: string): Promise<{ difficulty: 'easy' | 'optimal' | 'challenging' }> {
  return apiRequest<{ difficulty: 'easy' | 'optimal' | 'challenging' }>(`/ai/difficulty/${lessonId}`);
}

// Export error class for consumers
export { APIError };
