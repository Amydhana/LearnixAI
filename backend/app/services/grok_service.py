import httpx
import json
import uuid
from app.config import settings
from app.schemas.learning import OnboardingData, LearningPath
import logging

logger = logging.getLogger(__name__)

async def generate_learning_path(data: OnboardingData) -> dict:
    prompt = f"""
    Create a detailed, personalized learning path for a student with the following profile:
    - Goal: {data.learning_goal}
    - Skill Level: {data.skill_level}
    - Weekly Hours: {data.weekly_hours}
    - Preferred Format: {data.preferred_format}
    - Preferred Domain: {data.preferred_domain or 'General'}

    The learning path should be structured as a JSON object strictly following this schema:
    {{
      "title": "string",
      "description": "string",
      "estimatedDuration": "string (e.g., '8 weeks')",
      "modules": [
        {{
          "title": "string",
          "description": "string",
          "estimatedTime": "string",
          "skillsGained": ["string"],
          "lessons": [
             {{
                "title": "string",
                "type": "video" | "text" | "interactive" | "quiz",
                "content": {{
                    "type": "same as lesson type",
                    "body": "content body if text",
                    "videoUrl": "url if video (use placeholder)",
                    "questions": []
                }},
                "duration": "string"
             }}
          ]
        }}
      ]
    }}

    Generate at least 3 modules with 2-3 lessons each.
    Ensure the content matches the skill level and goal.
    Return ONLY valid JSON.
    """

    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                "https://api.x.ai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.GROK_API_KEY}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "grok-beta",
                    "messages": [
                        {"role": "system", "content": "You are an expert curriculum designer. Output ONLY valid JSON."},
                        {"role": "user", "content": prompt}
                    ],
                    "temperature": 0.7
                },
                timeout=60.0
            )
            response.raise_for_status()
            result = response.json()
            content = result['choices'][0]['message']['content']
            
            # Clean up content if it contains markdown code blocks
            if "```json" in content:
                content = content.split("```json")[1].split("```")[0]
            elif "```" in content:
                content = content.split("```")[1]
                
            path_data = json.loads(content)
            
            # Enrich with IDs and default status
            path_id = str(uuid.uuid4())
            modules = []
            for idx, m in enumerate(path_data.get('modules', [])):
                mod_id = str(uuid.uuid4())
                lessons = []
                for l in m.get('lessons', []):
                    less_id = str(uuid.uuid4())
                    lessons.append({
                        **l,
                        "id": less_id,
                        "completed": False,
                        "timeSpent": 0
                    })
                
                modules.append({
                    **m,
                    "id": mod_id,
                    "status": "locked" if idx > 0 else "in_progress", # Unlock first module
                    "lessons": lessons,
                    "order": idx + 1
                })
            
            return {
                "id": path_id,
                "title": path_data.get('title', 'Generated Path'),
                "description": path_data.get('description', ''),
                "estimatedDuration": path_data.get('estimatedDuration', ''),
                "modules": modules,
                "overallProgress": 0
            }

        except Exception as e:
            logger.error(f"Error generating learning path: {e}")
            # Fallback path when Grok API fails
            path_id = str(uuid.uuid4())
            fallback_modules = []
            topics = [
                "Foundations",
                "Core Concepts",
                "Applied Practice"
            ]
            for idx, title in enumerate(topics):
                mod_id = str(uuid.uuid4())
                lessons = []
                base_lessons = [
                    {
                        "title": f"{title} — Overview",
                        "type": "text",
                        "content": {
                            "type": "text",
                            "body": f"Introduction to {title.lower()} aligned to your goal: {data.learning_goal}.",
                        },
                        "duration": "20 min"
                    },
                    {
                        "title": f"{title} — Hands-on",
                        "type": "interactive",
                        "content": {
                            "type": "interactive",
                            "interactiveElements": []
                        },
                        "duration": "30 min"
                    },
                ]
                if idx == 0:
                    base_lessons.append({
                        "title": f"{title} — Video Intro",
                        "type": "video",
                        "content": {
                            "type": "video",
                            "videoUrl": "https://example.com/intro.mp4"
                        },
                        "duration": "10 min"
                    })
                for l in base_lessons:
                    lessons.append({
                        **l,
                        "id": str(uuid.uuid4()),
                        "completed": False,
                        "timeSpent": 0
                    })
                fallback_modules.append({
                    "id": mod_id,
                    "title": title,
                    "description": f"{title} tailored for {data.skill_level} learners.",
                    "status": "locked" if idx > 0 else "in_progress",
                    "estimatedTime": "1 week",
                    "skillsGained": ["Fundamentals", "Practice", "Confidence"],
                    "lessons": lessons,
                    "order": idx + 1
                })
            return {
                "id": path_id,
                "title": f"{data.learning_goal} — Personalized Path",
                "description": f"Fallback path generated due to AI service unavailability. Format: {data.preferred_format}",
                "estimatedDuration": "3 weeks",
                "modules": fallback_modules,
                "overallProgress": 0
            }

async def recommend_courses(profile: dict, courses: list) -> list:
    courses_summary = []
    for c in courses:
        # c is a dict (ExternalCourse.model_dump() or from DB)
        # Ensure we handle missing keys gracefully
        skills = c.get('skills', [])
        if isinstance(skills, list):
            skills_str = ', '.join(skills)
        else:
            skills_str = str(skills)
        courses_summary.append(f"ID: {c.get('id')}, Title: {c.get('title')}, Skills: {skills_str}, Difficulty: {c.get('difficulty')}")
    
    courses_text = "\n".join(courses_summary)
    
    prompt = f"""
    Based on the following learner profile, recommend the top 3 most relevant courses from the list below.
    
    Profile:
    - Goal: {profile.get('learning_goal')}
    - Domain: {profile.get('preferred_domain')}
    - Skill Level: {profile.get('skill_level')}
    - Strengths: {', '.join(profile.get('strengths', []))}
    - Weaknesses: {', '.join(profile.get('weaknesses', []))}
    
    Available Courses:
    {courses_text}
    
    Return the result as a JSON list of objects with "course_id" and "reason".
    Example:
    [
        {{"course_id": "...", "reason": "..."}}
    ]
    ONLY valid JSON.
    """
    
    async with httpx.AsyncClient() as client:
        try:
            response = await client.post(
                "https://api.x.ai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.GROK_API_KEY}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "grok-beta",
                    "messages": [
                        {"role": "system", "content": "You are an expert curriculum counselor. Output ONLY valid JSON."},
                        {"role": "user", "content": prompt}
                    ],
                    "temperature": 0.5
                },
                timeout=30.0
            )
            response.raise_for_status()
            result = response.json()
            content = result['choices'][0]['message']['content']
            
            if "```json" in content:
                content = content.split("```json")[1].split("```")[0]
            elif "```" in content:
                content = content.split("```")[1]
                
            return json.loads(content)
            
        except Exception as e:
            logger.error(f"Error recommending courses: {e}")
            return []
