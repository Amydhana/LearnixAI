from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import auth, users, learning_path, courses

app = FastAPI(title="LearnixAI API", version="1.0.0")

# ✅ CORS — NO WILDCARD
origins = [
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ Routes
app.include_router(auth.router, prefix="/api/v1")
app.include_router(users.router, prefix="/api/v1")
app.include_router(learning_path.router, prefix="/api/v1")
app.include_router(courses.router, prefix="/api/v1")

@app.on_event("startup")
async def startup_event():
    from app.database import db
    from app.schemas.learning import ExternalCourse
    
    # Seed data if empty
    count = await db.external_courses.count_documents({})
    if count == 0:
        seed_courses = [
            {
                "title": "Machine Learning by Andrew Ng",
                "platform": "Coursera",
                "official_url": "https://www.coursera.org/specializations/machine-learning-introduction",
                "skills": ["Machine Learning", "Python", "Algorithms"],
                "difficulty": "Intermediate",
                "thumbnail": "https://d3njjcbhbojbot.cloudfront.net/api/utilities/v1/imageproxy/https://d15cw65ipctsrr.cloudfront.net/4c/851e505501438a9d863a3d54d24177/Specialization-Logo.png"
            },
            {
                "title": "CS50: Introduction to Computer Science",
                "platform": "Harvard / edX",
                "official_url": "https://cs50.harvard.edu/x/",
                "skills": ["Computer Science", "C", "Python", "SQL"],
                "difficulty": "Beginner",
                "thumbnail": "https://cs50.harvard.edu/x/2023/assets/img/icon.png"
            },
            {
                "title": "Introduction to Python Programming",
                "platform": "Udemy",
                "official_url": "https://www.udemy.com/course/python-the-complete-python-developer-bootcamp/",
                "skills": ["Python", "Programming"],
                "difficulty": "Beginner",
                "thumbnail": "https://img-c.udemycdn.com/course/240x135/567828_67d0.jpg"
            },
            {
                "title": "Deep Learning Specialization",
                "platform": "Coursera",
                "official_url": "https://www.coursera.org/specializations/deep-learning",
                "skills": ["Deep Learning", "Neural Networks", "TensorFlow"],
                "difficulty": "Advanced",
                "thumbnail": "https://d3njjcbhbojbot.cloudfront.net/api/utilities/v1/imageproxy/https://d15cw65ipctsrr.cloudfront.net/a0/62d8807d9f11e69557053e085c8801/DL-Specialization.png"
            }
        ]
        await db.external_courses.insert_many(seed_courses)
        print("Seeded external courses.")

@app.get("/")
async def root():
    return {"message": "LearnixAI backend running 🚀"}

@app.get("/api/v1/legal/disclaimer")
async def get_legal_disclaimer():
    return {
        "disclaimer": "Courses are hosted on third-party platforms. This app does not own or distribute course content.",
        "terms": "By using this platform, you acknowledge that we only provide links to external educational resources."
    }

@app.get("/disclaimer")
async def get_disclaimer_root():
    return {
        "disclaimer": "Courses are hosted on third-party platforms. This app does not own or distribute course content."
    }
