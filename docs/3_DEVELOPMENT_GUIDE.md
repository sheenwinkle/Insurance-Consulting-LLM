# 3. Development Guide

This guide provides developers with complete instructions from environment setup and local startup to Docker deployment, testing, and CI/CD.

---

## 3.1. Environment Setup

### 3.1.1. System Requirements
- **Operating System**: Windows 10+, macOS 10.15+, or a recent Linux distribution.
- **Node.js**: **v18.0** or higher (v20.x LTS recommended).
- **Memory/Disk**: At least 4GB RAM and 500MB disk space.

### 3.1.2. Install Node.js

Please visit the [official Node.js website](https://nodejs.org/) to download and install the LTS version of Node.js. After installation, run the following commands in your terminal to verify:

```bash
node --version
npm --version
```

### 3.1.3. Get the Project Code

Unzip the project files using `unzip`, or clone the code repository using `git clone`.

---

## 3.2. Key Configuration: Gemini API Key

**⚠️ This is the most critical step to run the project!**

You need a Google Gemini API Key. You can get one from [Google AI Studio](https://aistudio.google.com/).

**Configuration Method (Recommended)**:
1.  Go to the `backend` directory.
2.  Copy the environment variable template file:
    ```bash
    # Windows
    copy .env.example .env
    # Mac/Linux
    cp .env.example .env
    ```
3.  Edit the newly created `.env` file and enter your API Key:
    ```env
    GEMINI_API_KEY=your_real_api_key
    ```

---

## 3.3. Starting the Project

You can choose to start the project **locally** or with **Docker**. Please do **not** use both methods at the same time, as they use the same ports.

### 3.3.1. Local Start (Recommended for Development)

The `start.bat` (Windows) and `start.sh` (Mac/Linux) scripts in the project root directory will automate all the necessary steps.

**Startup Steps**:

1.  **Windows**: Double-click `start.bat`.
2.  **Mac/Linux**: 
    ```bash
    chmod +x start.sh
    ./start.sh
    ```

The script will automatically install frontend and backend dependencies, initialize the database, and start the services. After a successful start, the browser will automatically open `http://localhost:5173`.

- **Default Test Account**: Username `demo` / Password `123456`.

### 3.3.2. Docker Start (Recommended for Quick Deployment)

If you have Docker and Docker Compose installed on your machine, this is the most convenient way to start.

**Startup Steps**:

1.  Make sure you have completed the API Key configuration in [3.2. Key Configuration](#32-key-configuration-gemini-api-key).
2.  Run the following command in the project root directory:
    ```bash
    docker-compose up --build
    ```
    The first run will automatically build the images and install all dependencies. When you see logs indicating the frontend service is running on `http://localhost:5173/`, it means the startup was successful.

**Common Docker Commands**:
- **Start in background**: `docker-compose up -d`
- **Stop services**: `docker-compose down`
- **View logs**: `docker-compose logs -f`
- **Force rebuild**: `docker-compose build --no-cache`

---

## 3.4. Testing & Code Quality (CI)

The project integrates a complete CI process to ensure code quality.

### 3.4.1. One-Click Run All Checks

Run the script in the project root directory. It will execute code style checks and unit tests for both the frontend and backend:

```bash
./run-ci-tests.sh
```

### 3.4.2. Running Checks Manually

You can also go into specific directories to run checks manually.

**Backend (`/backend`)**:
```bash
npm run lint          # Check code style
npm run lint:fix      # Auto-fix style issues
npm test              # Run unit tests
npm run test:coverage # Generate test coverage report
npm audit             # Check for security vulnerabilities
```

**Frontend (`/frontend`)**:
```bash
npm run lint          # Check code style
npm run lint:fix      # Auto-fix style issues
npm test              # Run unit tests
npm run build         # Verify production build
```

### 3.4.3. Pre-commit Hook

The project provides a pre-commit hook that can automatically run code checks on every `git commit` to ensure code quality from the source.

- **Install hook**: `./scripts/setup-hooks.sh`
- **Functionality**: On commit, it only runs `lint` and `test` on the modified parts (frontend or backend).
- **Skip checks** (not recommended): `git commit --no-verify -m "..."`

### 3.4.4. GitHub Actions (CI/CD)

The code repository is configured with GitHub Actions (`.github/workflows/ci.yml`), which will automatically trigger the CI process in the following situations:
- A `push` to the `main` or `develop` branch.
- A `Pull Request` is created targeting the `main` or `develop` branch.

The CI process will execute a full check similar to `run-ci-tests.sh` to ensure the quality of code merged into the main branch.

---

## 3.5. Database Management

### 3.5.1. Database Technology

This project uses **`sql.js`** in the development phase, which is a pure JavaScript implementation of a SQLite library. The core advantage of this choice is **zero compilation dependencies**, which avoids environment configuration issues caused by `node-gyp` compilation failures on different operating systems, greatly facilitating project delivery and review.

- **Database file location**: `backend/data/insurance.db`
- **Data Persistence**: The database content is automatically saved to a file, so data will not be lost even if the service restarts.

### 3.5.2. Database Initialization & Reset

If you need to initialize or reset the database (e.g., to clear user data and restore the pre-seeded insurance products), you can run the following command:

```bash
cd backend
npm run seed
```

This command will delete the old database file (if it exists) and recreate the database and populate initial data according to the definitions in `backend/src/db/seed.js`.

---

## 3.6. Troubleshooting

- **Port in Use**: If you get an `EADDRINUSE` error on startup, it means the port (3000 or 5173) is being used by another program. Please close the other program or change the port in `docker-compose.yml` / `vite.config.js`.
- **Invalid API Key**: If the AI conversation fails, please check if `GEMINI_API_KEY` is correctly configured in the `backend/.env` file.
- **Dependency Installation Failure**: If `npm install` fails, try deleting the `node_modules` and `package-lock.json` files and retry, or switch to a different npm mirror.
- **Docker Issues**: If the Docker container fails to start, use `docker-compose logs <service_name>` to view the specific error logs.
