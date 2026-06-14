# LearnixAI Backend

## Setup

1. Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # Windows: venv\Scripts\activate
   ```

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Configure Environment:
   - Copy `.env.example` to `.env`
   - Set `MONGODB_URI` (e.g., `mongodb://localhost:27017/learnixai`)
   - Set `JWT_SECRET_KEY` (generate one: `openssl rand -hex 32`)
   - Set `GROK_API_KEY`

4. Run the server:
   ```bash
   uvicorn app.main:app --reload
   ```

## API Documentation

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Authentication

The backend enforces authentication on most endpoints.
Since the frontend UI does not currently support Login/Signup, you can:

1. Use Swagger UI (`/docs`) to `POST /api/v1/auth/signup` and create an account.
2. `POST /api/v1/auth/login` to get an `access_token`.
3. Manually set the token in your browser's Local Storage for the frontend:
   - Open Frontend (http://localhost:5173)
   - Open Developer Tools (F12) -> Console
   - Run: `localStorage.setItem('auth_token', 'YOUR_ACCESS_TOKEN')`
   - Reload the page.

Now you can proceed with Onboarding and Dashboard.
