# Australian Health Insurance AI Recommendation System

An intelligent insurance recommendation platform based on AI Agent technology that helps users quickly find the most suitable health insurance plan through natural language conversation. The system uses the LangChain framework to build AI Agents that automatically understand user needs, query databases, calculate premiums, and compare products to provide personalized insurance recommendation services.

---

## 📋 Table of Contents

- [Project Overview](#project-overview)
- [Quick Start Guide](#quick-start-guide)
- [Main Features](#main-features)
- [File Structure](#file-structure)
- [AI Agent Overview](#ai-agent-overview)
- [Technology Stack](#technology-stack)
- [Advanced Technologies](#advanced-technologies)
- [Agile Development Showcase](#agile-development-showcase)
- [Contribution Table](#contribution-table)
- [Team Members and Responsibilities](#team-members-and-responsibilities)
- [Contact Information](#contact-information)

---

## Project Overview

**Australian Health Insurance AI Recommendation System** is an intelligent insurance recommendation platform based on AI Agent technology. The system understands user needs (age, budget, coverage requirements, etc.) through natural language conversation, automatically calls tools to query real insurance product databases, calculates personalized premiums, compares multiple products, and ultimately recommends the most suitable health insurance plan for users.

The system targets Australian international students, new immigrants, and other user groups, solving their difficulties in choosing insurance when facing a complex insurance market.

---

## Quick Start Guide

### Prerequisites

- **Node.js**: Version 18.0 or higher ([Download](https://nodejs.org/))
- **npm**: Automatically installed with Node.js
- **Google Gemini API Key**: [How to obtain](#configure-gemini-api-key)

Or use Docker (Recommended):
- **Docker Desktop**: [Download](https://www.docker.com/products/docker-desktop/)

### Port Configuration

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:3000

### Startup Methods

#### Method 1: Docker Startup (Recommended, Easiest)

```bash
# 1. Configure API Key (first time)
cd backend
cp .env.example .env  # Mac/Linux
# or copy .env.example .env  # Windows
# Edit the .env file and fill in your GEMINI_API_KEY

# 2. Start the project (automatically installs dependencies and starts frontend/backend)
cd ..
docker-compose up
```

**First startup takes 3-5 minutes** (downloading images and installing dependencies), subsequent startups only take 10-20 seconds.

Access: http://localhost:5173

**Stop the service**:
```bash
Ctrl+C  or  docker-compose down
```

**Viewing Logs**:
To view the real-time logs of all running services:
```bash
docker compose logs -f
```

To view the logs of a specific service (e.g., backend):
```bash
docker compose logs -f backend
```

#### Method 2: Traditional Startup (Requires Node.js)

**Windows users**:
```bash
Double-click start.bat
```

**Mac/Linux users**:
```bash
chmod +x start.sh
./start.sh
```

**Manual startup** (requires two terminals):

**Terminal 1 - Start Backend**:
```bash
cd backend
npm install
npm start
```

**Terminal 2 - Start Frontend**:
```bash
cd frontend
npm install
npm run dev
```

Then access: http://localhost:5173

### Database Initialization

⚠️ **Important**: The backend will **automatically seed the database** on first startup if no insurance products exist. You don't need to manually run the seed command in normal situations.

However, if you encounter issues with missing mock data (e.g., no insurance products showing up on the frontend), you can **force re-seed** the database:

```bash
# Go to backend directory
cd backend

# Force delete database and re-inject all seed data
npm run seed
```

**What the seed includes**:
- 12 insurance products (HCF, NIB, AHM, etc.)
- 16 test users with profiles
- 22 recommendation records
- 18 recommendation sessions
- 48 medical cost records
- Sample conversation history

**When to force re-seed**:
- Frontend shows no insurance products
- Demo data appears incomplete
- Database corruption or missing tables
- Testing with fresh data

### Configure Gemini API Key

⚠️ **Important**: This project requires a Google Gemini API Key to run the AI Agent functionality normally.

1. Visit [Google AI Studio](https://aistudio.google.com/)
2. Log in with your Google account
3. Click "Get API Key"
4. Create a new API Key
5. Copy the generated Key

**Configuration method**:

```bash
# Go to backend directory
cd backend

# Copy environment variable template
cp .env.example .env  # Mac/Linux
# or copy .env.example .env  # Windows

# Edit the .env file and fill in your API Key
# GEMINI_API_KEY=your_actual_key
```

⚠️ **Notes**:
- **For demonstration purposes, the `.env` file can currently be committed.**
- **Warning**: Please ensure you do not commit a `.env` file containing real API Keys to a public repository.
- **After the project is graded, be sure to remove the `.env` file from the repository or re-ignore it in `.gitignore`.**
- The system will check if the API Key is configured on startup.

### Test Accounts

- **Normal User**: `demo` / `123456`
- **Insurance Provider**: `provider demo` / `123456`
- **Medical Personnel**: `medical demo` / `123456`

---

## Main Features

### 1. Intelligent Conversational Insurance Consultation
Users can communicate with the AI Agent in natural language, describing their age, budget, coverage needs, and other information. The system will automatically understand and provide recommendations.

### 2. Intelligent Recommendation Based on Personal Situation
The system filters the most suitable insurance products from the real database based on multiple factors including user age, budget, student status, and coverage needs.

### 3. Real-time Premium Calculation
Supports personalized premium calculation, automatically applying student discounts, family discounts, and other benefits, displaying monthly premiums and annual total costs.

### 4. Multi-Product Comparison Analysis
Users can compare 2-4 insurance products, and the system will provide detailed comparison from multiple dimensions including price, coverage, discounts, etc.

### 5. AI Agent Automatic Tool Calling
The Agent can autonomously decide when to call the following tools:
- **search_insurance**: Search for matching insurance products
- **calculate_premium**: Calculate personalized premiums
- **compare_products**: Compare multiple products
- **recommend_insurance**: Save recommendation records
- **search_insurance_online**: Online insurance information search (when not in database)
- **calculate_medical_cost**: Calculate medical costs

### 6. User Authentication and Profile
- User registration/login system
- JWT Token authentication
- Personal profile management
- Conversation history

### 7. Insurance Provider Features
- Insurance provider registration/login
- Product management (add, edit, bulk upload)
- Product data analysis and statistics

### 8. Medical Cost Calculation Features
- Medical professional registration/login
- Patient verification system
- Medical cost calculation
- Pre-consultation cost inquiry

---

## File Structure

```
Insurance_LLM/
├── backend/                          # Backend code (Node.js + Express)
├── frontend/                         # Frontend code (React + Vite)
├── docs/                             # Project documentation (this directory, contains all detailed docs)
├── scripts/                          # Scripts directory (Git Hooks, CI scripts, etc.)
├── agile-process-showcase-images/    # Agile development evidence images (Jira, GitHub, CI/CD screenshots)
├── docker-compose.yml                # Docker Compose configuration
├── start.bat                         # Windows startup script
├── start.sh                          # Mac/Linux startup script
├── run-ci-tests.sh                   # CI test script
└── README.md                         # Project entrypoint document (this file)
```

### Core Directory Description

- **backend/**: Backend service code, including core logic for Agents, tools, routes, database, etc.
- **frontend/**: Frontend UI code, including pages, components, services, etc.
- **docs/**: All detailed project documentation. Please refer to the files in this directory.
- **agile-process-showcase-images/**: Screenshots and images demonstrating our Agile development practices (referenced in the Agile Development Showcase section).

---

## AI Agent Overview

This system uses the **LangChain framework** to build two independent AI Agents that can autonomously understand user intent, call tools, and generate responses.

### 1. Insurance Recommendation Agent (`insuranceAgent.js`)

**Purpose**: Acts as an insurance advisor to help users find the most suitable health insurance products.

**Workflow**:
1. **Understand user needs**: Understand user's age, budget, identity (student/immigrant, etc.), and coverage needs through natural language conversation
2. **Autonomous decision-making**: The Agent autonomously decides which tools to call based on the conversation content
3. **Tool calling**:
   - `search_insurance`: Search for matching products from the database
   - `search_insurance_online`: Online search (when database has no data)
   - `calculate_premium`: Calculate personalized premiums
   - `compare_products`: Compare multiple products
   - `recommend_insurance`: Save recommendation records
4. **Generate response**: Generate personalized recommendation reasons and plans based on real data returned by tools

**Example conversation**:
```
User: "I'm 25 years old, an international student, with a monthly budget of $100 AUD, and I need dental insurance"
  ↓
Agent thinking: "The user is a 25-year-old international student, needs dental insurance, with a budget of $100 AUD. I should call the search_insurance tool to search for matching products."
  ↓
Call search_insurance({ age: 25, isStudent: true, maxBudget: 100, needDental: true })
  ↓
Tool returns: Found HCF Student Health Cover ($58/month) and Allianz Essential ($72/month)
  ↓
Agent generates response: "Based on your situation, I recommend HCF Student Health Cover, monthly fee $58, includes basic dental coverage, meets student visa requirements..."
```

### 2. Cost Calculation Agent (`costCalculatorAgent.js`)

**Purpose**: Helps medical professionals calculate patient medical costs and provides pre-consultation cost inquiries.

**Workflow**:
1. **Understand medical scenarios**: Understand medical procedures, patient information, and insurance coverage
2. **Call tools**:
   - `calculate_medical_cost`: Calculate medical costs (considering insurance coverage)
   - `search_insurance`: Query patient insurance product information
3. **Generate cost report**: Provide detailed cost breakdown and insurance reimbursement information

### 3. Insurance Comparison Agent (`CompareAgent.jsx`)

**Purpose**: Helps potential users compare 2-4 insurance products through multi-dimensions to choose an appropriate insurance product according to their preference like price or coverage

**Workflow**:
1. **Understand insurance product**: Understand insurance price, patient preference, and insurance coverage
2. **InputTemplate**: Provide hot products and query template for use
3. **Call tools**:
   - `Compare_agent`: Compare products at multi-angles (considering insurance price or coverage)
   - `Handle_request`: Query insurance product information
3. **Generate Comparison Analysis**: Provide detailed comparison report and insurance  information

### Agent Core Technology

- **Framework**: LangChain.js
- **Model**: Google Gemini 1.5 Flash
- **Pattern**: ReAct (Reasoning + Acting) - Combining reasoning and action
- **Tool system**: Structured tool calling, supporting multi-turn conversations
- **Memory management**: Automatically manages conversation context, supporting multi-turn interactions

### Agent Advantages

✅ **Autonomous decision-making**: No manual intervention required, Agent automatically determines when to call tools  
✅ **Data-driven**: Based on real database, no fabricated information  
✅ **Personalized**: Considers multiple user factors, provides customized recommendations  
✅ **Transparent**: Clearly displays recommendation reasons and calculation process  
✅ **Extensible**: Easy to add new tools and new functions

---

## Technology Stack

### Frontend Technology Stack

- **React 18**: UI framework for building user interfaces
- **Vite**: Modern build tool providing fast development and building
- **Ant Design 5**: Enterprise-grade UI component library with rich components
- **ProChat**: Professional chat component for building conversation interfaces
- **React Router**: Frontend routing management
- **Axios**: HTTP client for API calls
- **Vitest**: Frontend testing framework

### Backend Technology Stack

- **Node.js**: JavaScript runtime environment
- **Express**: Web application framework providing RESTful API services
- **LangChain.js**: AI Agent framework for building intelligent Agents
- **Google Gemini API**: Large language model providing AI capabilities
- **sql.js**: Pure JavaScript implementation of SQLite, zero compilation dependencies
- **JWT**: JSON Web Token for user authentication
- **bcryptjs**: Password encryption library
- **Jest**: Backend testing framework

### Database

- **SQLite (sql.js)**: 
  - Pure JavaScript implementation, no C++ compilation tools required
  - Cross-platform compatible (Windows/Mac/Linux)
  - Automatically persists to file system
  - Suitable for MVP and demo projects

### Development Tools

- **Docker**: Containerized deployment
- **Docker Compose**: Multi-container orchestration
- **Git**: Version control
- **ESLint**: Code quality checking

### Deployment Methods

- **Development environment**: Docker Compose or local Node.js
- **Production environment**: Supports Docker deployment, can be extended to cloud platforms (AWS/Azure/GCP)

### Technology Selection Rationale

- **Full-stack JavaScript**: Unified language for frontend and backend, reducing development costs
- **LangChain**: Mature Agent framework with rich tool ecosystem
- **Gemini Flash**: High cost-performance, fast response speed, suitable for real-time conversations
- **sql.js**: Zero configuration, zero compilation dependencies, easy to demonstrate and deliver
- **React + Ant Design**: Mature ecosystem, rich components, high development efficiency

---

## Advanced Technologies

This project demonstrates the effective use of cutting-edge technologies to build an intelligent, scalable, and production-ready insurance recommendation platform.

### 1. Application Frameworks (React + Express)

#### Frontend Framework
- **React 18.2** with modern hooks architecture
  - Component-based architecture for maintainable UI development
  - React Router DOM v6 for seamless client-side navigation
  - Fast Refresh for instant development feedback

- **Vite 5.0** - Next-generation build tool
  - 10x faster Hot Module Replacement (HMR) compared to traditional bundlers
  - esbuild-powered bundling for production builds
  - Optimized chunk splitting and tree-shaking

- **Ant Design 5.12** - Enterprise UI Component Library
  - Professional chat interface using `@ant-design/pro-chat` for conversational AI
  - Data visualization with `@ant-design/plots` for provider analytics dashboard
  - Consistent design system across 15+ pages

#### Backend Framework
- **Express.js 4.18** RESTful API server
  - Middleware-based architecture for clean separation of concerns
  - 25+ API endpoints organized by feature modules
  - JWT-based stateless authentication with bcrypt password hashing

- **LangChain.js 0.1** - AI Agent Framework
  - Structured agent orchestration using ReAct (Reasoning + Acting) pattern
  - Multi-agent system: Insurance Recommendation Agent + Cost Calculator Agent
  - 6+ custom tools with Zod schema validation for type-safe AI function calling
  - Conversation memory management for context-aware multi-turn dialogues

### 2. Cloud Services (Google Cloud Platform)

#### Google Cloud Storage Integration
- **Use Case**: User profile image uploads and static asset hosting
- **Implementation**:
  - `@google-cloud/storage` SDK with service account authentication
  - Automatic gzip compression for optimized file transfer
  - Public URL generation for seamless image access: `https://storage.googleapis.com/insurance-llm-bucket/{filename}`
  - Bucket: `insurance-llm-bucket` with configurable storage classes

- **Benefits**:
  - Scalable storage without local server disk limitations
  - High availability (99.95% SLA) and durability (99.999999999%)
  - Global CDN distribution for fast image loading

#### Google Gemini AI API
- **Model**: Gemini 2.5 Flash (latest generation multimodal LLM)
- **Use Cases**:
  1. **Insurance Recommendation Engine**: Intelligent conversation understanding and personalized product matching
  2. **Cost Calculation Assistant**: Medical cost estimation with insurance coverage analysis
  3. **Business Analytics**: AI-powered insights generation for insurance providers
  4. **Online Search Fallback**: Web search integration when database lacks information

- **Advanced Configuration**:
  - Temperature: 0.5 (balanced creativity and accuracy)
  - Max iterations: 5 (optimized for response time)
  - Streaming responses for real-time user feedback

### 3. Deployment Systems (CI/CD + Docker)

#### Docker Containerization
- **Multi-container Architecture**:
  - **Backend Container**: Node.js 20 Alpine (minimal 40MB base image)
  - **Frontend Container**: Node.js 20 Alpine with Vite production build
  - **Network**: Custom bridge network `insurance-network` for container communication

- **Production Optimizations**:
  - Multi-stage builds with `.dockerignore` to reduce image size by 70%
  - Volume mounts for persistent SQLite database storage
  - Health checks for backend service monitoring
  - Environment-based configuration with `.env` files

- **Docker Compose Orchestration**:
  - One-command deployment: `docker-compose up`
  - Automatic dependency management and service linking
  - Port mapping: Frontend (5173), Backend (3000)
  - Hot-reload support in development mode

#### GitHub Actions CI/CD Pipeline
- **Automated Quality Gates** (`.github/workflows/ci.yml`):
  1. **Backend Checks**:
     - ESLint code quality analysis
     - Jest unit tests with coverage reports
     - npm security audit for vulnerability scanning

  2. **Frontend Checks**:
     - ESLint linting with React-specific rules
     - Vitest unit tests with React Testing Library
     - Production build validation

  3. **Code Formatting**:
     - Prettier format verification

- **Workflow Triggers**:
  - Automatic runs on push to `main` and `develop` branches
  - Pull request validation before merge
  - Matrix testing across Node.js versions

- **Pre-commit Hooks**:
  - Local Git hooks (`scripts/hooks/pre-commit`) to catch issues before CI
  - Runs ESLint and tests automatically on commit

### 4. Advanced AI Technologies

#### AI-Powered Recommendation System
- **Intelligent Scoring Algorithm**:
  - Multi-factor ranking combining price matching (25-40%), coverage needs (20-40%), user type (20%), age compatibility (10%), and special discounts (10%)
  - Smart caching layer to avoid redundant calculations
  - Session-based recommendations with UUID tracking

- **Context-Aware Conversations**:
  - LangChain conversation memory for multi-turn dialogues
  - Automatic user intent recognition (compare, calculate, search, recommend)
  - Tool chaining: Agent autonomously decides which tools to invoke in sequence

#### AI Agent Tool Ecosystem
- **6 Custom Tools Built for Insurance Domain**:
  1. `search_insurance`: Database query with complex filtering (age, budget, coverage types)
  2. `calculate_premium`: Dynamic pricing with student/family discount logic
  3. `compare_products`: Multi-dimensional product comparison (2-4 products)
  4. `recommend_insurance`: Save recommendations with scoring to database
  5. `search_insurance_online`: Gemini-powered web search fallback
  6. `calculate_medical_cost`: Medical cost estimation with insurance coverage calculations

- **Schema Validation with Zod**:
  - Type-safe tool parameters with automatic validation
  - Clear error messages for AI and users when validation fails

### 5. Additional Technologies for Production Readiness

#### Testing Infrastructure
- **Backend Testing**: Jest + Supertest for API integration tests
- **Frontend Testing**: Vitest + React Testing Library + jsdom for component tests
- **Test Coverage**: Automated coverage reports in CI pipeline
- **Test-Driven Development**: 10+ test suites covering critical paths

#### Security & Authentication
- **JWT (JSON Web Tokens)**: Stateless authentication for scalability
- **bcryptjs**: Industry-standard password hashing (10 salt rounds)
- **CORS Configuration**: Secure cross-origin resource sharing
- **Environment Variables**: Secrets management with `.env` files (never committed)
- **SQL Injection Prevention**: Parameterized queries throughout database layer

#### Database Technology
- **sql.js (SQLite in JavaScript)**:
  - Zero C++ compilation dependencies (cross-platform compatibility)
  - Persistent file-based storage with automatic backups
  - 9 normalized tables with foreign key constraints
  - Efficient indexing for fast queries

#### Development Tools
- **ESLint + Prettier**: Consistent code style across team
- **Nodemon**: Auto-reload backend server in development
- **Vite Dev Server**: Instant HMR and optimized dev experience
- **Multer**: CSV file upload for bulk insurance product imports

---

### Innovation Highlights

✅ **AI Agent Architecture**: First-class AI Agent design using LangChain with autonomous tool selection
✅ **Cloud-Native**: Google Cloud Storage integration for scalable media handling
✅ **Full CI/CD Pipeline**: Automated testing and quality checks on every commit
✅ **Production Docker Setup**: One-command deployment with health checks and volume persistence
✅ **Advanced Analytics**: AI-powered business insights for insurance providers
✅ **Multi-Agent System**: Separate specialized agents for recommendations and cost calculations
✅ **Type-Safe AI Tools**: Zod schema validation for reliable AI function calling

---

## Agile Development Showcase

This section demonstrates how we applied the Agile development model in our Insurance_LLM project, focusing on iterative development, feedback loops, and team collaboration.

### 1. Iterative Development

We break down large features into user stories for iterative development. For example, we first create an Epic for "Vendor Product Management", then split it into multiple manageable User Stories.

**Evidence: Task Breakdown and Iteration Management in Jira**

![Jira Backlog showing user stories breakdown](./agile-process-showcase-images/jira-backlog.jpg)
*Figure 1: The Jira backlog shows 33 work items broken down systematically, including feature development, testing, and deployment tasks, demonstrating iterative task management.*

**Additional Evidence: Feature Branches Show Iterative Development**

![GitHub branches showing iterative features](./agile-process-showcase-images/github-branch-2.png)
*Figure 1-1: GitHub branch list shows specific iterative features like "improve-insurance-summary", "chat-3-buttons-and-insurance-summary-bot", "fix-user-profile-picture-upload", etc. Each branch represents an independent feature iteration.*

### 2. Feedback Loops

We have built multiple feedback mechanisms to ensure code quality and correct project direction.

#### 2.1 Code Review

All code must be reviewed by at least one team member before merging. This promotes knowledge sharing and effectively improves code quality.

**Evidence: Pull Requests and Commit History on GitHub**

![GitHub commit history showing PR merges](./agile-process-showcase-images/github-commit-history-1.png)
*Figure 2: GitHub commit history shows multiple PR merge records and collaborative commits from team members, including feature development, refactoring, and fixes, demonstrating continuous feedback loops.*

#### 2.2 Automated Feedback

We have configured CI/CD pipelines that automatically run tests on every code commit, providing instant feedback.

**Evidence: GitHub Actions Automated Testing**

![GitHub Actions performance metrics](./agile-process-showcase-images/github-actions-performance-metrics.png)
*Figure 3: GitHub Actions automated pipeline shows CI/CD workflow performance metrics with an average run time of 20 seconds, providing fast automated feedback for code commits.*

![GitHub Actions usage metrics](./agile-process-showcase-images/github-actions-usage-metrics.png)
*Figure 3-1: GitHub Actions usage statistics show 105 workflow runs this month, totaling 105 minutes, demonstrating high-frequency use of continuous integration.*

### 3. Team Collaboration

We use Jira board as the center of team collaboration, visualizing all workflows.

**Evidence: Jira Project Summary and Team Collaboration**

![Jira Summary showing project overview](./agile-process-showcase-images/jira-summary.jpg)
*Figure 4: Jira project summary shows 29 out of 31 work items completed (93.5% completion rate). The real-time activity stream on the right shows team member collaboration updates, with all tasks having clear assignees and status tracking.*

**Additional Evidence: Feature Branch Management**

![GitHub branches showing feature branch workflow](./agile-process-showcase-images/github-branch-1.png)
*Figure 5: GitHub shows 31 active branches, with each feature branch linked to a PR, demonstrating the team's parallel development and collaboration capabilities.*

### Summary of Agile Practices

Through the above evidence, we demonstrate complete Agile development practices in the Insurance_LLM project:

- **Iterative Development**: 33 systematically broken-down work items, developed through isolated feature branches
- **Feedback Loops**: PR review mechanism + CI/CD automated testing (20-second fast feedback)
- **Team Collaboration**: 4 members working efficiently together, 93.5% task completion rate, real-time synchronized updates

![GitHub Repository Overview](./agile-process-showcase-images/github-repo.png)
*Figure 6: Insurance_LLM project GitHub repository, showing 117 commits and active team collaboration.*

---

## Contribution Table

| Team Member | Role | Key Contributions |
|-------------|------|-------------------|
| **Pai Liu**<br/>[Kare0638](https://github.com/Kare0638) | Project Infrastructure<br/>Core Backend Development<br/>Database Design<br/>DevOps | • Built full-stack architecture (React + Node.js/Express) from scratch<br/>• Developed AI Agent system using LangChain + Gemini API<br/>• Configured Docker containerization and CI/CD pipeline<br/>• Implemented provider & medical dashboards with product management<br/>• Integrated Google Cloud Storage for profile uploads<br/>• Database migration (bettersqlite → sql.js) for cross-platform compatibility |
| **Kexin Wang**<br/>[sheenwinkle](https://github.com/sheenwinkle) | Insurance Product<br/>Comparison Feature | • Developed complete comparison system (frontend + backend)<br/>• Implemented comparison API supporting 2-4 products<br/>• Built multi-dimensional analysis (price, coverage, age, discounts)<br/>• Created comparison UI with side-by-side product details<br/>• Added sorting options and age compatibility checking |
| **Botian Liang**<br/>[Ruby Liang](https://github.com/RubyLiang) | Medical Cost Calculator<br/>Database Design<br/>Code Quality Tools | • Designed and implemented medical cost calculation system<br/>• Created Australian medical costs database (48+ records)<br/>• Built Cost Calculator AI Agent using LangChain<br/>• Implemented cost calculation API with detailed breakdown formula<br/>• Configured pre-commit Git hooks for code quality checks<br/>• Performed database migrations for recommendation enhancements |
| **Jiaqi Kong**<br/>[Jiaqi Kong](https://github.com/kongjiaqi99) | Frontend Development<br/>User Profile System<br/>Recommendation Interface | • Developed user profile management interface<br/>• Implemented one-click recommendation feature<br/>• Built recommendation display with scoring and ranking<br/>• Fixed recommendation score formatting across the system<br/>• Enhanced UI/UX for recommendation flow<br/>• Resolved merge conflicts and improved code quality |

---

## Team Members and Responsibilities

### Pai Liu (GitHub: [Kare0638](https://github.com/Kare0638))
- **Responsible for**: Project Infrastructure, Core Backend Development, Database Design, DevOps
- **Main contributions**:
  - **Project Foundation & Infrastructure**:
    - Built initial project structure and infrastructure from scratch, setting up full-stack architecture with React frontend and Node.js/Express backend
    - Designed and migrated database architecture from bettersqlite to sql.js for zero-compilation deployment, enabling cross-platform compatibility
    - Configured Docker containerization with docker-compose and set up complete CI/CD pipeline with automated testing (ESLint, unit tests) for both frontend and backend
  
  - **Core AI Agent & Features**:
    - Developed core AI Agent functionality using LangChain and Gemini API integration for insurance recommendation
    - Implemented chat history memorization, enabling multi-turn conversations with context awareness
    - Added Google online search functionality for insurance information when database doesn't have products
    - Created insurance summary bot with chat functionality and optimized Agent performance (reduced iterations, lower temperature)
  
  - **Provider & Medical Dashboards**:
    - Built insurance provider dashboard with product management (add, edit, list products), batch CSV upload functionality, and data analytics
    - Implemented provider analytics features with AI-powered business insights reports using Gemini API
    - Created medical staff dashboard with two LLM services for patient verification and pre-consultation cost checks
    - Added profile picture upload using Google Cloud Storage with proper URL handling
  
  - **UI/UX Enhancements & Code Quality**:
    - Added insurance quick look feature and official site navigation, implemented 3 buttons on chat page for better user interaction
    - Optimized chat user experience and fixed demo account logic across three platforms (user, provider, medical staff)
    - Fixed Docker runtime database issues using volumes for persistent data storage and configured pre-commit hooks

### Kexin Wang (GitHub: [sheenwinkle/kexin](https://github.com/sheenwinkle))
- **Responsible for**: Insurance Product Comparison Feature
- **Main contributions**:
  - **Comparison System Development**:
    - Developed complete insurance product comparison functionality for both frontend and backend
    - Implemented comparison API (`/api/insurance/compare`) supporting 2-4 products with multi-dimensional analysis (price, coverage, age range, discounts)
    - Created comparison logic in `compareProductsRaw()` that evaluates products by price, coverage count, age fit, and feature comparison
  
  - **User Interface & Interaction**:
    - Built comparison button and user interface components for seamless product selection
    - Implemented frontend comparison view displaying side-by-side product details including monthly premiums, coverage types, annual limits, student/family discounts, and excess amounts
    - Enhanced comparison feature usability with sorting options (by price, coverage) and age compatibility checking
  
  - **Backend Integration**:
    - Modified comparison backend to handle multiple product IDs and return normalized comparison data
    - Integrated comparison results with insurance recommendation system for better user decision-making
    - Added comparison result validation and error handling for edge cases (invalid product IDs, missing data)

### Botian Liang (GitHub: [Ruby LIang](https://github.com/RubyLiang))
- **Responsible for**: Medical Cost Calculator System, Database Design, Code Quality Tools
- **Main contributions**: 
  - **Medical Cost Calculator System**:
    - Designed and implemented complete medical cost calculation system from scratch, including Australian medical costs database with 48+ records covering surgeries, maternity, and dental treatments
    - Implemented cost calculation API (`/api/cost-calculator/calculate`) supporting single/bulk calculations with detailed breakdown formula: `Actual cost = Treatment cost + Insurance cost - Insurance reimbursement`
    - Added comparison functionality for three scenarios: public hospital, private hospital, and with insurance coverage
  
  - **AI Agent for Cost Calculation**:
    - Created dedicated `costCalculatorAgent.js` using LangChain for conversational medical cost inquiries with standalone chatbox (`/api/cost-chat`) for faster response times
    - Developed conversational AI that proactively asks for missing information (age, procedure name, insurance type) with intelligent insurance product search by description
    - Added online search fallback using Gemini API when database lacks specific procedures, with warning messages and disclaimers
  
  - **Database Design & Code Quality**:
    - Designed `medical_costs` table schema with fields for public/private hospital costs, Medicare rebates, out-of-pocket expenses, and treatment descriptions
    - Performed database migrations for recommendation system enhancements (added `score` and `is_best_match` columns)
    - Implemented pre-commit Git hooks for automatic code quality checks (ESLint and tests) before commits

### Jiaqi Kong (GitHub: [Jiaqi Kong](https://github.com/kongjiaqi99))
- **Responsible for**: Frontend Development, User Profile System, Recommendation Interface
- **Main contributions**:
  - **User Profile & Recommendation Frontend**:
    - Developed complete user profile management interface with form validation and data persistence
    - Implemented one-click recommendation feature (`/quick-recommend`) that generates personalized insurance recommendations based on user profile
    - Built recommendation display interface showing top 5 products with priority ranking, matching scores, and personalized recommendation reasons
  
  - **Data Formatting & Display**:
    - Fixed recommendation score formatting to consistently display 2 decimal places across API responses and UI components
    - Implemented `formatDecimalsInText()` utility function to clean and format recommendation reason text for better readability
    - Ensured consistent number formatting in recommendation displays, including premium calculations with student/family discounts applied
  
  - **Code Quality & Integration**:
    - Resolved merge conflicts and fixed runtime issues during feature integration with recommendation service
    - Improved code quality by removing console.log statements and fixing ESLint linter issues to pass CI checks
    - Integrated recommendation frontend components with backend API endpoints (`/api/profile/quick-recommend`) and recommendation service
  
  - **User Experience Enhancement**:
    - Enhanced recommendation UI to display product details including actual premiums (with discounts applied), coverage types, and best match indicators
    - Improved user interaction flow for profile completion and recommendation generation with clear visual feedback
    - Added recommendation history tracking and display functionality for better user decision-making

---

## Contact Information

**Project Repository**: [GitHub Repository URL]  
**Issue Reporting**: Please submit an Issue or contact the development team.

**Team Emails**:
- Jiaqi Kong: `jkon0696@uni.sydney.edu.au`
- Botian Liang: `blia0673@uni.sydney.edu.au`
- Pai Liu: `pliu0157@uni.sydney.edu.au`
- Kexin Wang: `kwan0251@uni.sydney.edu.au`

---

## 📋 Group Information

**Wed-14-16 Group 86**

-   **No. 1** Student Name: Jiaqi Kong, Unikey: jkon0696, SID: 530410962
-   **No. 2** Student Name: Botian Liang, Unikey: blia0673, SID: 540180464
-   **No. 3** Student Name: Pai Liu, Unikey: pliu0157, SID: 550527909
-   **No. 4** Student Name: Kexin Wang, Unikey: kwan0251, SID: 540626238

---

## Detailed Documentation

For more configuration and usage instructions, please refer to the `docs/` directory:

- **[1. Project Overview](./docs/1_PROJECT_OVERVIEW.md)**: Project goals, core features, and technology stack overview.
- **[2. System Design](./docs/2_SYSTEM_DESIGN.md)**: Detailed architecture, AI Agent design, database design, and security design.
- **[3. Development Guide](./docs/3_DEVELOPMENT_GUIDE.md)**: Environment setup, local/Docker startup, testing, and CI/CD.
- **[4. API Reference](./docs/4_API_REFERENCE.md)**: All API interface protocols, data models, and error codes.
- **[5. Chatbot Examples](./docs/5_CHATBOT_EXAMPLES.md)**: Intelligent conversation examples, interaction flows, and design principles.

---

## License

MIT License

---

**Last Updated**: 2025  
**Version**: 1.0.0
