# 1. Project Overview

## 1.1. Introduction

This is an intelligent recommendation system for Australian health insurance based on an AI Agent, built with the LangChain framework. It aims to provide personalized and intelligent insurance product recommendations and cost estimations for different types of users.

Core capabilities include:
- **Intelligent Conversation**: Interacts with users in natural language and proactively asks for missing information.
- **Personalized Recommendations**: Recommends the most suitable insurance products based on the user's personal situation (e.g., age, budget) and user type.
- **Dynamic Search**: Prioritizes querying the local database for speed and can automatically fall back to a web search to obtain the latest information when it's not available locally.
- **In-depth Analysis**: Provides deep analysis features such as product comparison and premium calculation.

---

## 1.2. Core Features

### 1.2.1. User Type System

The system defines 10 core user types to achieve precise, personalized recommendations. Each user type has a unique recommendation strategy and focus.

- **Students**: International Students (OSHC), Local Students
- **Residents**: Skilled Migrants, Permanent Residents (PR)
- **Special Needs**: Patients with Chronic Conditions
- **Visitors**: Temporary Visa Holders (OVHC), Short-term Visitors
- **B2B Users**: Medical Providers, Insurance Companies, Corporate HR

By setting a user type in their personal information, the system can automatically adjust the recommendation logic and rationale, such as prioritizing discounted products for students or products with low deductibles for patients with chronic conditions.

### 1.2.2. Hybrid Search Mechanism

To balance speed with real-time information, the system uses a hybrid search strategy that combines database and web searches.

- **Database First**: For common queries, the Agent first calls the `search_insurance` tool to look up the local SQLite database, ensuring a fast response (approx. 500ms).
- **Automatic Web Fallback**: When a specific product (e.g., a user queries for a new product like "Allianz OSHC") is not found in the database, the Agent automatically calls the `search_insurance_online` tool. This tool uses the **Google Search Grounding** feature of **Gemini 2.5 Flash** to perform a real-time web search, ensuring the latest product information can be retrieved.

This mechanism ensures that users can quickly get known information while also seamlessly querying for any product outside the database.

---

## 1.3. Technology Stack

| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Backend** | Node.js + Express | Server Framework |
| | LangChain.js | AI Agent Framework |
| | Google Gemini 2.5 Flash | Large Language Model (LLM) |
| | sql.js | Pure JS SQLite Database |
| | JWT (JSON Web Token) | User Authentication |
| **Frontend** | React 18 + Vite | UI Framework & Build Tool |
| | Ant Design / ProChat | UI Library & Chat Component |
| | Axios & React Router | HTTP Client & Router |

---

## 1.4. Project Directory Structure

```
Insurance_LLM/
│
├── backend/                          # Backend code
│   ├── data/                         # Database files directory
│   ├── src/
│   │   ├── agent/                    # AI Agent core
│   │   ├── tools/                    # Agent tools
│   │   ├── db/                       # Database related
│   │   ├── routes/                   # API routes
│   │   ├── middleware/               # Express middleware
│   │   └── index.js                  # Server entrypoint
│   └── package.json
│
├── frontend/                         # Frontend code
│   ├── src/
│   │   ├── pages/                    # Page components (Login, Register, Chat, etc.)
│   │   ├── services/                 # API service layer
│   │   ├── components/               # Reusable components
│   │   └── App.jsx                   # Main app component & route configuration
│   └── package.json
│
├── docs/                             # Project documentation (you are here)
│
├── start.bat                         # Windows startup script
├── start.sh                          # Mac/Linux startup script
└── README.md                         # Project entrypoint document
```
