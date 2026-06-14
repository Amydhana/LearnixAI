from fastapi import APIRouter, HTTPException, status
from datetime import datetime, timedelta
from app.database import db


from app.schemas.auth import UserCreate, UserLogin, Token
from app.auth_utils import verify_password, get_password_hash, create_access_token
from app.config import settings

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/signup", response_model=Token)
async def signup(user: UserCreate):
    try:
        print("SIGNUP_REQUEST", user.email)
        if db is None:
            raise HTTPException(status_code=500, detail="Database not connected")

        existing_user = await db.users.find_one({"email": user.email})
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )

        password_hash = get_password_hash(user.password)
        new_user = {
            "email": user.email,
            "password_hash": password_hash,
            "full_name": user.full_name or "",
            "created_at": datetime.utcnow()
        }

        await db.users.insert_one(new_user)

        access_token = create_access_token(
            data={"sub": user.email},
            expires_delta=timedelta(
                minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
            )
        )

        print("SIGNUP_SUCCESS", user.email)
        return {
            "access_token": access_token,
            "token_type": "bearer"
        }
    except HTTPException:
        raise
    except Exception as e:
        print("SIGNUP_ERROR", repr(e))
        raise HTTPException(status_code=500, detail="Signup failed")


@router.post("/login", response_model=Token)
async def login(user: UserLogin):
    if db is None:
        raise HTTPException(status_code=500, detail="Database not connected")

    db_user = await db.users.find_one({"email": user.email})

    if not db_user or not verify_password(
        user.password,
        db_user["password_hash"]
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )

    access_token = create_access_token(
        data={"sub": db_user["email"]},
        expires_delta=timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )
    )

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }

@router.get("/courses")
async def get_all_courses():
    courses = await courses_collection.find({}).to_list(100)
    return courses

