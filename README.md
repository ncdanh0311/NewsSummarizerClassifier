# News Summarizer & Classifier

 News Summarizer & Classifier is a Django REST Framework and React application for analyzing news articles. Users can paste article text or submit an article URL, then receive an AI-generated headline, concise summary, category, sentiment, and keywords. Each analysis is saved into article history and reflected in the dashboard statistics.

## Core Features

- Article URL or pasted text analysis
- AI-generated headline
- 3-5 sentence news summary
- Category classification across Technology, Business, Sports, Politics, Health, Entertainment, Science, World, and Education
- Positive, Neutral, or Negative sentiment analysis
- Five-keyword extraction
- Article history with search, category filters, sentiment filters, and delete support
- Analytics dashboard with category and sentiment charts
- Optional JWT authentication
- PostgreSQL-ready configuration through environment variables

## Tech Stack

- Backend: Django 5, Django REST Framework
- Frontend: React 18, Material UI
- Database: PostgreSQL in production, SQLite fallback for local development
- AI/NLP: Gemini API when `GEMINI_API_KEY` is configured, with a local rules-based fallback for offline development

## API Endpoints

- `POST /api/articles/analyze`
- `GET /api/articles`
- `GET /api/articles/{id}`
- `DELETE /api/articles/{id}`
- `GET /api/articles/stats`
- Optional JWT: `POST /api/auth/token`, `POST /api/auth/token/refresh`

## Backend Setup

```bash
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

For PostgreSQL, set either `DATABASE_URL` or the individual `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST`, and `POSTGRES_PORT` variables.

Optional Gemini configuration:

```env
GEMINI_API_KEY=your-key
GEMINI_MODEL=gemini-1.5-flash
SECRET_KEY=your-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1
```

## Frontend Setup

```bash
cd frontend
npm install
npm start
```

Set `REACT_APP_API_URL` if the backend is not running at `http://127.0.0.1:8000`.

## Folder Structure

```text
backend/       Django project settings and root URLs
articles/      News article model, serializers, APIs, and AI service layer
frontend/      React dashboard application
models/        Existing local NLP model assets retained as reusable project assets
test/          Legacy and utility test scripts
```
