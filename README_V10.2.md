# HR Manager — V10.2

## What's New

### Backend Fixes & Features
- **Dynamic resource charge**: calculated from assigned tasks (not manual input)
- **Dynamic project status**: auto-updates based on dates (scheduler + on create/update)
- **Resource self-edit**: resources can now edit their own profile
- **JWT payload**: includes first_name + last_name (no extra /me call on login)
- **Notifications**: full CRUD — get, mark read, delete
- **Messaging**: group CRUD (create/update/delete), direct messages, file uploads
- **services.py**: shared business logic (create_user, assign_task, create_project, charge calc)

### New Internal API (/internal/*)
| Endpoint | Method | Description |
|---|---|---|
| /internal/tasks | POST | Create task (API Key auth) |
| /internal/tasks | GET | List tasks with filters |
| /internal/projects | POST | Create project |
| /internal/notify | POST | Push in-app notification |
| /internal/users | GET | List users for automation |

### Frontend Fixes
- **"Modifier le profil"** button now works (opens edit dialog)
- **Notifications bell**: real-time data, delete, mark-all-read
- **Messages badge**: live unread count in sidebar
- **Messages route**: /dashboard/messages added to all roles

## Quick Start

### Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env  
python app.py
```

### Frontend
```bash
cd forntend
cp .env.example .env
npm install
npm run dev
```

## Environment Variables

### Backend (.env)
| Variable | Description |
|---|---|
| SECRET | JWT signing secret (min 32 chars) |
| folder | Image/file upload folder (default: images) |
| INTERNAL_API_KEY | API key for /internal/* routes |

### Frontend (.env)
| Variable | Description |
|---|---|
| VITE_API_URL | Backend URL (default: http://localhost:5000) |

## API Auth Modes

| Route prefix | Auth method | Used by |
|---|---|---|
| /api/* (standard) | Bearer JWT | Frontend users |
| /internal/* | X-Internal-API-Key header | n8n, Telegram bot |
| /login, /register | None | Public |

## Connecting n8n

Add this header to all HTTP Request nodes in n8n:
```
X-Internal-API-Key: your_internal_api_key_here
```

Base URL: `http://your-server:5000`
