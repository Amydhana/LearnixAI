from fastapi import APIRouter, Depends, HTTPException, Body
from app.database import db
from app.schemas.learning import (
    LearningPath, Module, Lesson, LessonCompletionData, 
    DashboardData, ProgressData, SmartResumeData, AIRecommendation
)
from app.dependencies import get_current_user
from typing import Dict, Any, Optional
from datetime import datetime
from bson import ObjectId

router = APIRouter()

@router.get("/learning-path", response_model=LearningPath)
async def get_learning_path(current_user: dict = Depends(get_current_user)):
    path = await db.learning_paths.find_one({"user_id": str(current_user["_id"])})
    if not path:
        raise HTTPException(status_code=404, detail="Learning path not found")
    return path

@router.get("/modules/{module_id}", response_model=Module)
async def get_module(module_id: str, current_user: dict = Depends(get_current_user)):
    path = await db.learning_paths.find_one(
        {"user_id": str(current_user["_id"]), "modules.id": module_id},
        {"modules.$": 1}
    )
    if not path or not path.get("modules"):
        raise HTTPException(status_code=404, detail="Module not found")
    return path["modules"][0]

@router.get("/lessons/{lesson_id}", response_model=Lesson)
async def get_lesson(lesson_id: str, current_user: dict = Depends(get_current_user)):
    # Search in all modules
    path = await db.learning_paths.find_one(
        {"user_id": str(current_user["_id"]), "modules.lessons.id": lesson_id}
    )
    if not path:
        raise HTTPException(status_code=404, detail="Lesson not found")
    
    # Find the lesson manually or via projection
    for module in path.get("modules", []):
        for lesson in module.get("lessons", []):
            if lesson.get("id") == lesson_id:
                return lesson
    raise HTTPException(status_code=404, detail="Lesson not found")

@router.post("/lessons/complete")
async def complete_lesson(data: LessonCompletionData, current_user: dict = Depends(get_current_user)):
    # Update lesson status
    result = await db.learning_paths.update_one(
        {
            "user_id": str(current_user["_id"]),
            "modules.lessons.id": data.lesson_id
        },
        {
            "$set": {
                "modules.$[].lessons.$[less].completed": True,
                "modules.$[].lessons.$[less].timeSpent": data.time_spent
            }
        },
        array_filters=[{"less.id": data.lesson_id}]
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Lesson not found")
    
    # Update overall progress (simplified)
    # Ideally trigger a recalculation
    return {"status": "success"}

@router.patch("/lessons/{lesson_id}/progress")
async def update_lesson_progress(lesson_id: str, data: Dict[str, Any] = Body(...), current_user: dict = Depends(get_current_user)):
    time_spent = data.get("timeSpent")
    if time_spent is None:
        raise HTTPException(status_code=400, detail="timeSpent is required")
    
    await db.learning_paths.update_one(
        {
            "user_id": str(current_user["_id"]),
            "modules.lessons.id": lesson_id
        },
        {
            "$set": {
                "modules.$[].lessons.$[less].timeSpent": time_spent
            }
        },
        array_filters=[{"less.id": lesson_id}]
    )
    return {"status": "success"}

@router.get("/dashboard", response_model=DashboardData)
async def get_dashboard(current_user: dict = Depends(get_current_user)):
    user_id = str(current_user["_id"])
    path = await db.learning_paths.find_one({"user_id": user_id})
    if not path:
        raise HTTPException(status_code=404, detail="No learning path found")
    
    # Calculate stats
    total_lessons = 0
    completed_lessons = 0
    next_lesson = None
    next_lesson_module_title = ""
    total_time = 0
    
    for module in path.get("modules", []):
        for lesson in module.get("lessons", []):
            total_lessons += 1
            if lesson.get("completed"):
                completed_lessons += 1
                total_time += lesson.get("timeSpent", 0)
            elif not next_lesson:
                next_lesson = lesson
                next_lesson_module_title = module.get("title")
    
    # Include external courses in progress
    external_progress_count = await db.user_progress.count_documents({
        "user_id": user_id,
        "status": "completed"
    })
    
    total_items = total_lessons
    completed_items = completed_lessons
    
    # Simple logic: If we want to include external courses in overall progress, we need to know total intended courses.
    # For now, let's keep overall_progress focused on the Learning Path as that's the "Main Quest".
    # But we can boost confidence score or add a secondary metric.
    
    overall_progress = int((completed_lessons / total_lessons * 100) if total_lessons > 0 else 0)
    
    # Calculate streak (simplified based on last activity)
    # We check both internal and external activity
    last_activity = current_user.get("last_active")
    streak_days = 1 # Default
    
    # Check if there was recent activity in external courses too
    latest_external = await db.user_progress.find_one(
        {"user_id": user_id},
        sort=[("last_updated", -1)]
    )
    
    if latest_external:
        ext_date = datetime.fromisoformat(latest_external["last_updated"]) if isinstance(latest_external["last_updated"], str) else latest_external["last_updated"]
        # Logic to compare dates could go here to refine streak
        pass
    
    if last_activity:
         # Logic to calculate streak days based on dates would go here
         pass

    # AI recommendation logic refined
    # If no next lesson in path (path completed), recommend an external course?
    # For now, stick to next lesson or generic message
    
    ai_rec = AIRecommendation(
        lesson_id=next_lesson["id"] if next_lesson else "none",
        reason="Based on your progress, this is the best next step." if next_lesson else "You have completed your path! Check out external courses.",
        adaptive_difficulty="optimal"
    )
    
    return {
        "current_path": path,
        "overall_progress": overall_progress,
        "next_lesson": next_lesson,
        "next_lesson_module_title": next_lesson_module_title,
        "ai_recommendation": ai_rec,
        "confidence_score": min(85 + (completed_lessons * 2), 100), # Dynamic confidence
        "streak_days": streak_days,
        "total_time_spent": total_time
    }

@router.get("/resume", response_model=SmartResumeData)
async def get_smart_resume(current_user: dict = Depends(get_current_user)):
    user_id = str(current_user["_id"])
    path = await db.learning_paths.find_one({"user_id": user_id})
    if not path:
        raise HTTPException(status_code=404, detail="No path")
        
    last_lesson_id = ""
    last_module_id = ""
    
    # Find the first incomplete lesson
    for module in path.get("modules", []):
        for lesson in module.get("lessons", []):
            if not lesson.get("completed"):
                last_lesson_id = lesson.get("id")
                last_module_id = module.get("id")
                break
        if last_lesson_id:
            break
            
    if not last_lesson_id and path.get("modules"):
        # If all completed, point to the last one
        last_module = path["modules"][-1]
        if last_module.get("lessons"):
            last_lesson_id = last_module["lessons"][-1]["id"]
            last_module_id = last_module["id"]
    
    return {
        "last_lesson_id": last_lesson_id,
        "last_module_id": last_module_id,
        "last_timestamp": datetime.utcnow().isoformat()
    }

@router.get("/progress", response_model=ProgressData)
async def get_progress(current_user: dict = Depends(get_current_user)):
    user_id = str(current_user["_id"])
    path = await db.learning_paths.find_one({"user_id": user_id})
    
    skills_map = {}
    total_completed = 0
    recent_activity = []
    
    if path:
        for module in path.get("modules", []):
            for lesson in module.get("lessons", []):
                if lesson.get("completed"):
                    total_completed += 1
                    # Aggregate skills from modules
                    for skill in module.get("skills_gained", []):
                        skills_map[skill] = skills_map.get(skill, 0) + 1
                        
                    recent_activity.append({
                        "id": lesson.get("id"),
                        "type": "lesson",
                        "description": f"Completed lesson: {lesson.get('title')}",
                        "timestamp": datetime.utcnow().isoformat() # Ideally store completion time
                    })

    # External courses
    cursor = db.user_progress.find({"user_id": user_id}).sort("last_updated", -1).limit(5)
    async for progress in cursor:
        course = await db.external_courses.find_one({"_id": ObjectId(progress["course_id"])})
        if course:
            recent_activity.append({
                "id": str(course["_id"]),
                "type": "course",
                "description": f"Started course: {course.get('title')}",
                "timestamp": progress["last_updated"]
            })
            if progress.get("status") == "completed":
                for skill in course.get("skills", []):
                    skills_map[skill] = skills_map.get(skill, 0) + 5 # Weight courses higher

    # Format skills
    skills_list = []
    for name, score in skills_map.items():
        mastery = min(score * 10, 100) # Simple calculation
        trend = "improving" if mastery > 50 else "stable"
        skills_list.append({"name": name, "mastery": mastery, "trend": trend})
        
    skills_list.sort(key=lambda x: x["mastery"], reverse=True)
    
    return {
        "skills": skills_list[:5],
        "strengths": [s["name"] for s in skills_list[:3]],
        "weak_areas": [s["name"] for s in skills_list[-2:]] if len(skills_list) > 3 else [],
        "overall_mastery": int(sum(s["mastery"] for s in skills_list) / len(skills_list)) if skills_list else 0,
        "recent_activity": sorted(recent_activity, key=lambda x: x["timestamp"], reverse=True)[:5]
    }

@router.get("/ai/explain/{lesson_id}")
async def get_ai_explanation(lesson_id: str):
    return {"explanation": "This is an AI generated explanation for the lesson."}

@router.get("/ai/difficulty/{lesson_id}")
async def get_adaptive_difficulty(lesson_id: str):
    return {"difficulty": "optimal"}
