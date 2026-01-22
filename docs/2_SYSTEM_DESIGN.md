# 2. System Design

## 2.1. Overview & Technology Choices

### 2.1.1. Project Goals
This system aims to solve the problem of information asymmetry in the Australian health insurance market by providing intelligent and personalized insurance recommendations for users (especially international students and new immigrants) through an AI Agent.

- **Core Values**: Intelligent understanding, data-driven, personalization, and transparency.
- **MVP Goal**: To complete a feature-complete, data-driven, and demonstrable Minimum Viable Product within 2-3 weeks.

### 2.1.2. Technology Choices

After a comparative analysis, we decided on the following technology stack to balance development speed, community support, and project requirements:

| Layer | Technology | Reason |
| :--- | :--- | :--- |
| **Backend** | Node.js + Express | Team is familiar, good support for LangChain.js, fast development speed. |
| **AI Framework** | LangChain.js | Mature Agent framework with a complete tool-calling mechanism. |
| **LLM** | Google Gemini 1.5 Flash | Fast, cost-effective, supports million-token context and web search. |
| **Database** | **sql.js** (MVP phase) | **Zero compilation dependencies**, pure JS implementation, cross-platform compatible, very suitable for academic project delivery. |
| **Frontend** | React + Vite | Strong ecosystem, has mature conversation components (Ant Design ProChat). |

---

## 2.2. System Architecture

This system uses a classic frontend-backend separation architecture, mainly divided into a UI layer, API gateway layer, business logic layer, and data/service layer.

```mermaid
graph TD
    A[User Interface (React SPA)] -- HTTPS/JSON --> B[API Gateway (Express)];
    B --> C[Auth Routes];
    B --> D[Chat Routes];
    B --> E[Product Routes];
    
    subgraph Business Logic Layer
        D --> F{AI Agent Core (LangChain)};
    end

    subgraph Agent Internals
        F -- ReAct Loop --> G[1. Thought];
        G --> H[2. Decision/Select Tool];
        H --> I[3. Execute Tool];
        I --> J[4. Observation];
        J --> G;
        J -- Finish --> K[Generate Final Reply];
    end

    subgraph Data/Service Layer
        I -- invokes --> L[Tool 1: search_insurance];
        I -- invokes --> M[Tool 2: calculate_premium];
        I -- invokes --> N[Tool 3: compare_products];
        L --> O[Database (sql.js)];
        M --> O;
        N --> O;
        F -- invokes --> P[LLM (Gemini API)];
    end
```

### Core Flow: User Conversation
1.  **Frontend**: User inputs a message in the chat interface and sends it to the `/api/chat` endpoint via axios.
2.  **Backend Middleware**: The Express server receives the request, and the JWT middleware validates the user's token.
3.  **Agent Execution**: The `insuranceAgent` starts its work, entering the ReAct (Reasoning + Acting) loop.
    - **Thought**: The LLM analyzes the user's intent.
    - **Action**: The LLM decides which tool to call (e.g., `search_insurance`) and with what parameters.
    - **Observation**: The tool is executed (e.g., querying the database), and the result is returned to the LLM.
    - **Thought**: The LLM analyzes the result from the tool and decides whether to continue calling other tools or to generate the final answer.
4.  **Return**: The Agent generates the final reply, the backend saves the conversation history, and returns it to the frontend for display.

---

## 2.3. AI Agent & Tool Design

The Agent uses the **Gemini Function Calling** model, combined with the **ReAct pattern** for autonomous thinking and tool calling.

### 2.3.1. Core Tools

- **`search_insurance`**: Filters insurance products from the database based on user criteria (age, budget, needs, etc.).
- **`search_insurance_online`**: When the local database query yields no results, this tool is called to perform a real-time web search using Gemini's Google Search Grounding feature.
- **`calculate_premium`**: Accurately calculates the personalized premium for a single product, considering student discounts, family plans, etc.
- **`compare_products`**: Provides a side-by-side comparison of 2-4 products, including details on price, coverage, etc.
- **`calculate_medical_cost`**: Estimates the cost for specific medical procedures (e.g., appendicitis, childbirth) under different scenarios (public/private, with/without insurance) based on the user's situation.
- **`recommendInsuranceTool`**: Records the final recommendation given by the Agent for later analysis and tracking.

### 2.3.2. Case Study: Medical Cost Calculation System

To support precise cost inquiries, we designed a separate medical cost calculation system, which includes its own dedicated AI Agent (`costCalculatorAgent`).

**Features**: 
- Provides a database containing 48 real medical procedure cost records.
- Compares costs across three scenarios: public hospital, private hospital (with/without insurance).
- Analyzes the savings amount and return on investment (ROI) of having insurance.

**Dedicated Tool: `calculate_medical_cost`**
- **Input**: `medicalCostId`, `insuranceProductId`, `userAge`, etc.
- **Output**: A detailed cost breakdown in JSON, including a comparison of the three scenarios and a recommendation.

**Relationship with the Main Agent**: `costCalculatorAgent` is a lightweight, fast-response Agent focused on cost calculation. The main `insuranceAgent` can call it via orchestration or use its core tools directly when complex cost analysis is needed.

---

## 2.4. Database Design

We use **sql.js** (SQLite) as the database for the MVP phase to ensure project portability and zero-configuration setup.

### 2.4.1. ER Diagram

```mermaid
erDiagram
    users ||--|{ user_profiles : "has"
    users ||--o{ conversations : "has"
    users ||--o{ recommendations : "has"
    insurance_providers ||--o{ insurance_products : "provides"
    recommendations }|--|| insurance_products : "recommends"
    medical_costs {
        int id PK
        string condition_name
    }
```

### 2.4.2. Core Data Tables

- **`users`**: Stores user information. Passwords are encrypted using `bcrypt`.
- **`user_profiles`**: Stores detailed user profile information, such as user type, age, budget, etc., which is key to implementing personalized recommendations.
- **`insurance_providers`**: Stores information about insurance companies.
- **`insurance_products`**: Stores 8 pre-seeded real insurance product records, including price, coverage, discounts, etc.
- **`medical_costs`**: Stores 48 pre-seeded medical procedure cost records, which are the core basis for cost calculations.
- **`conversations`**: Records the complete conversation history between the user and the AI for debugging and analysis.
- **`recommendations`**: Records the products that the AI has recommended to users for tracking and statistics.

---

## 2.5. Security Design

To ensure system security, we have implemented multiple layers of protection:

- **Password Security**: Uses `bcrypt` for one-way hashing of user passwords. Plaintext passwords are never stored.
- **Authentication & Authorization**: Uses **JWT (JSON Web Token)** for stateless authentication. Tokens have an expiration time and are signed with a secret key from environment variables.
- **SQL Injection Prevention**: All database queries use parameterized queries (Prepared Statements) to fundamentally prevent SQL injection attacks.
- **XSS Prevention**: The frontend React framework automatically escapes rendered content. User input is validated on the backend.
- **CORS Policy**: The backend is configured with a strict CORS policy, only allowing cross-origin requests from the specified frontend domain.
- **Environment Variables**: All sensitive information (e.g., API Key, JWT Secret) is stored in the `.env` file, which is excluded from the Git repository via `.gitignore`.
