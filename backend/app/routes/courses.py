from fastapi import APIRouter, Depends, HTTPException, Query
from typing import List, Optional
from app.database import db
from app.schemas.learning import ExternalCourse, UserCourseProgress
from app.dependencies import get_current_user
from app.services.grok_service import recommend_courses
from datetime import datetime
from bson import ObjectId

router = APIRouter(tags=["courses"])

@router.get("/courses/external", response_model=List[ExternalCourse])
async def get_external_courses(
    skill: Optional[str] = None, 
    difficulty: Optional[str] = None,
    limit: int = 20
):
    query = {}
    if skill:
        query["skills"] = {"$in": [skill]} # Simple match
    if difficulty:
        query["difficulty"] = difficulty
        
    cursor = db.external_courses.find(query).limit(limit)
    courses = await cursor.to_list(length=limit)
    
    # Map _id to id and handle fields
    for course in courses:
        course["id"] = str(course["_id"])
        if "url" not in course and "official_url" in course:
            course["url"] = course["official_url"]
        elif "url" in course and "official_url" not in course:
            course["official_url"] = course["url"]
        
    return courses

@router.get("/courses/search")
async def search_courses(
    q: str, 
    limit: int = 10,
    current_user: dict = Depends(get_current_user)
):
    """
    Search across external courses and internal learning path modules/lessons.
    """
    if not q:
        return []
        
    results = []
    
    # 1. Search External Courses
    # Using regex for partial match (case insensitive)
    external_cursor = db.external_courses.find({
        "$or": [
            {"title": {"$regex": q, "$options": "i"}},
            {"skills": {"$in": [q]}}, # Exact match for skill
            {"platform": {"$regex": q, "$options": "i"}}
        ]
    }).limit(limit)
    
    async for course in external_cursor:
        results.append({
            "id": str(course["_id"]),
            "title": course["title"],
            "type": "external_course",
            "source": course.get("platform", "External"),
            "difficulty": course.get("difficulty"),
            "url": course.get("official_url") or course.get("url"),
            "skills": course.get("skills", [])
        })
        
    # 2. Search Internal Learning Path (Lessons)
    path = await db.learning_paths.find_one({"user_id": str(current_user["_id"])})
    if path:
        count = 0
        for module in path.get("modules", []):
            if count >= limit: break
            
            # Check module title
            if q.lower() in module.get("title", "").lower():
                # Add first lesson of module or the module itself
                # Let's return the first lesson to be actionable
                first_lesson = module["lessons"][0] if module.get("lessons") else None
                if first_lesson:
                    results.append({
                        "id": first_lesson["id"],
                        "title": module["title"], # Use module title
                        "type": "module",
                        "source": "Learning Path",
                        "difficulty": "Adaptive",
                        "url": f"/lesson/{first_lesson['id']}",
                        "skills": module.get("skills_gained", [])
                    })
                    count += 1
            
            # Check lessons
            for lesson in module.get("lessons", []):
                if count >= limit: break
                if q.lower() in lesson.get("title", "").lower():
                    results.append({
                        "id": lesson["id"],
                        "title": lesson["title"],
                        "type": "lesson",
                        "source": "Learning Path",
                        "difficulty": "Adaptive",
                        "url": f"/lesson/{lesson['id']}",
                        "skills": [] # Lesson specific skills not always available
                    })
                    count += 1
                    
    return results

@router.get("/courses/external/{course_id}/open")
async def open_external_course(course_id: str, current_user: dict = Depends(get_current_user)):
    # Verify course exists
    try:
        oid = ObjectId(course_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid course ID")
        
    course = await db.external_courses.find_one({"_id": oid})
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    target_url = course.get("official_url") or course.get("url")
    if not target_url:
        raise HTTPException(status_code=500, detail="Course URL missing")

    # Log the access
    user_id = str(current_user["_id"])
    timestamp = datetime.utcnow().isoformat()
    
    # Check if already started
    existing_progress = await db.user_progress.find_one({
        "user_id": user_id,
        "course_id": course_id
    })
    
    if not existing_progress:
        progress_entry = {
            "user_id": user_id,
            "course_id": course_id,
            "status": "started",
            "progress_percentage": 0,
            "started_at": timestamp,
            "last_updated": timestamp,
            "completed_at": None
        }
        await db.user_progress.insert_one(progress_entry)
        
        # Update user stats
        await db.users.update_one(
            {"_id": current_user["_id"]},
            {"$inc": {"profile.total_courses_started": 1}}
        )
    else:
        # Update last updated
        await db.user_progress.update_one(
            {"_id": existing_progress["_id"]},
            {"$set": {"last_updated": timestamp}}
        )

    # Redirect
    # Since this is an API called by frontend, we can return the URL or 302
    # The requirement says "Redirect user", but often in SPAs we return the URL.
    # However, to be strict with "Redirect user", we use RedirectResponse
    # But for auth reasons (JWT in header), direct browser navigation to this endpoint is hard.
    # Usually the frontend calls this, gets the URL, and opens it.
    # BUT, the requirement says "Redirect user to official_url".
    # I will support both: return URL in JSON for SPA, but technically it's a GET that *could* redirect.
    # Given the previous implementation returned JSON, I'll stick to returning JSON with the URL
    # so the frontend can window.open() it.
    # Wait, the requirement says "Redirect user to official_url". 
    # If I return a RedirectResponse, the fetch() call will follow it, and return the content of the external page (CORS issues).
    # So for an API used by a SPA, returning the URL is the correct "Redirect" pattern.
    return {"url": target_url}

# Maintain legacy route for now or update frontend
@router.post("/courses/{course_id}/redirect")
async def redirect_course_legacy(course_id: str, current_user: dict = Depends(get_current_user)):
    return await open_external_course(course_id, current_user)

@router.post("/courses/{course_id}/complete")
async def complete_course(course_id: str, current_user: dict = Depends(get_current_user)):
    user_id = str(current_user["_id"])
    
    result = await db.user_progress.update_one(
        {"user_id": user_id, "course_id": course_id},
        {
            "$set": {
                "status": "Completed",
                "completed_at": datetime.utcnow().isoformat()
            }
        }
    )
    
    if result.modified_count > 0:
        # Update user stats
        await db.users.update_one(
            {"_id": current_user["_id"]},
            {"$inc": {"profile.courses_completed": 1}}
        )
        
    return {"status": "success"}

@router.get("/my-courses", response_model=List[UserCourseProgress])
async def get_my_courses(current_user: dict = Depends(get_current_user)):
    user_id = str(current_user["_id"])
    cursor = db.user_progress.find({"user_id": user_id})
    progress_list = await cursor.to_list(length=100)
    return progress_list

@router.get("/courses/recommendations")
async def get_course_recommendations(current_user: dict = Depends(get_current_user)):
    profile = current_user.get("profile")
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found. Please complete onboarding.")
        
    # Fetch all courses (for MVP)
    cursor = db.external_courses.find({})
    all_courses = await cursor.to_list(length=100)
    for c in all_courses:
        c["id"] = str(c["_id"])
        
    recommendations = await recommend_courses(profile, all_courses)
    
    result = []
    for rec in recommendations:
        course = next((c for c in all_courses if c["id"] == rec.get("course_id")), None)
        if course:
            course_copy = course.copy()
            course_copy["recommendation_reason"] = rec.get("reason")
            if "_id" in course_copy:
                del course_copy["_id"]
            result.append(course_copy)
            
    return result
