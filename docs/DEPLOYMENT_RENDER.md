# Render Deployment Guide

This project is deployed as one Docker web service:

- Express serves `/api/*` and `/health`.
- Express serves the built React/Vite frontend for all page routes.
- SQLite data is written to `/data/insurance.db` on a Render persistent disk.

## 1. Clean secrets before GitHub

Do not commit local `.env` files or Google service account files.

Run this once if `backend/.env` is already tracked:

```powershell
git rm --cached backend/.env
```

Then verify no real Gemini key remains in tracked source files:

```powershell
rg "AIza|GEMINI_API_KEY=AIza" . -g "!backend/.env" -g "!node_modules" -g "!frontend/dist"
```

## 2. Create a new Gemini key

Create a fresh Gemini API key in Google AI Studio.

Update local development only:

```text
backend/.env
GEMINI_API_KEY=your_new_key
JWT_SECRET=any_long_local_secret
DATABASE_PATH=./data/insurance.db
```

## 3. Push to GitHub

Create a GitHub repository, then push this project.

```powershell
git add .
git commit -m "Prepare production deployment"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

## 4. Create Render service

Recommended path:

1. Open Render Dashboard.
2. Choose New > Blueprint.
3. Connect the GitHub repository.
4. Render should detect `render.yaml`.
5. Confirm the service uses Docker and the root `Dockerfile`.

If creating manually instead:

```text
Service type: Web Service
Runtime: Docker
Dockerfile path: ./Dockerfile
Health check path: /health
```

## 5. Set Render environment variables

Set these in Render before the first successful deploy:

```text
NODE_ENV=production
PORT=3000
DATABASE_PATH=/data/insurance.db
GEMINI_API_KEY=your_new_gemini_key
JWT_SECRET=generate_or_paste_a_long_random_secret
```

For profile avatar uploads, also set:

```text
GOOGLE_CLOUD_STORAGE_BUCKET=your_bucket_name
GOOGLE_CLOUD_CREDENTIALS_JSON={"type":"service_account",...}
```

If you do not set the Google Cloud Storage variables, the app can still run, but avatar uploads may fail.

## 6. Add persistent disk

The SQLite database must live on a persistent disk:

```text
Mount path: /data
Size: 1 GB
```

Without this disk, user accounts, profiles, and chat history can be lost when the service restarts.

## 7. Verify after deploy

Open:

```text
https://YOUR_RENDER_SERVICE.onrender.com/health
https://YOUR_RENDER_SERVICE.onrender.com/login
```

Then test:

- Register a user.
- Log in.
- Save profile information.
- Send a chat message.
- Refresh and confirm history is still available.

## Notes

- This is an HR portfolio deployment, not a production healthcare/insurance system.
- The app displays a disclaimer banner for Australian users.
- Render persistent disks require a paid web service.
- Free web services do not preserve local SQLite files across deploys/restarts.
