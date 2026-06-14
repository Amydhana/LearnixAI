from fastapi import APIRouter, Depends, HTTPException
from app.database import db
from app.schemas.learning import OnboardingData, LearnerProfile, ProfileUpdate
from app.services.grok_service import generate_learning_path
from app.dependencies import get_current_user
from datetime import datetime

router = APIRouter(tags=["users"])

@router.post("/onboarding", response_model=LearnerProfile)
async def submit_onboarding(data: OnboardingData, current_user: dict = Depends(get_current_user)):
    # Generate profile ID or use User ID
    profile_id = str(current_user["_id"])
    
    profile_data = data.model_dump()
    
    profile_record = {
        **profile_data,
        "id": profile_id,
        "created_at": datetime.utcnow().isoformat(),
        # Initialize stats
        "total_courses_started": 0,
        "courses_completed": 0,
        "overall_progress": 0.0,
        "last_active": datetime.utcnow().isoformat()
    }
    
    # Update user
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"profile": profile_record}}
    )
    
    # Generate and store learning path
    # generate_learning_path returns a dict with camelCase keys (from Grok)
    path = await generate_learning_path(data)
    path["user_id"] = str(current_user["_id"])
    
    # Remove existing path for this user
    await db.learning_paths.delete_many({"user_id": str(current_user["_id"])})
    await db.learning_paths.insert_one(path)
    
    if "email" not in profile_record:
        profile_record["email"] = current_user.get("email")

    return profile_record

@router.get("/profile", response_model=LearnerProfile)
async def get_profile(current_user: dict = Depends(get_current_user)):
    profile = current_user.get("profile")
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    
    if "email" not in profile:
        profile["email"] = current_user.get("email")
        
    return profile

@router.put("/profile", response_model=LearnerProfile)
async def update_profile(data: ProfileUpdate, current_user: dict = Depends(get_current_user)):
    profile = current_user.get("profile")
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
        
    update_data = data.model_dump(exclude_unset=True)
    update_data["last_active"] = datetime.utcnow().isoformat()
    
    # Update nested fields
    for key, value in update_data.items():
        profile[key] = value
        
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"profile": profile}}
    )
    
    if "email" not in profile:
        profile["email"] = current_user.get("email")
        
    return profile
