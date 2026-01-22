# 4. API Reference

This document defines all API interface protocols for the project, including general conventions, endpoint details, data models, and error codes.

---

## 4.1. General Conventions

### Base URL
- **Development Environment**: `http://localhost:3000`
- **Production Environment**: `https://your-domain.com`

### Request & Response Format
- **Request `Content-Type`**: `application/json`
- **Generic Success Response**:
  ```json
  {
    "success": true,
    "data": { ... }
  }
  ```
- **Generic Error Response**:
  ```json
  {
    "success": false,
    "error": {
      "message": "Error description",
      "code": "ERROR_CODE" // optional
    }
  }
  ```

### Authentication
Except for the login/register endpoints, all other authenticated endpoints must carry a `Bearer Token` in the request header:
```http
Authorization: Bearer <your_jwt_token>
```

---

## 4.2. Core API Endpoints

### 4.2.1. Auth Endpoints (`/api/auth`)

- **`POST /register`**: User registration. Provide `username`, `password`, `email`. Returns a token and user information on success.
- **`POST /login`**: User login. Provide `username`, `password`. Returns a token and user information on success.

### 4.2.2. Chat Endpoints (`/api/chat`)

- **`POST /`**: Send a message to the AI Agent for a conversation. Authentication required.
  - **Request**: `{ "message": "string", "sessionId": "string" }`
  - **Response**: `{ "message": "AI reply", "sessionId": "..." }`
- **`GET /history/:sessionId`**: Get the chat history for a specific session. Authentication required.
- **`GET /sessions`**: Get a list of all conversation sessions for the current user. Authentication required.

### 4.2.3. Insurance Product Endpoints (`/api/insurance`)

- **`GET /products`**: Get a list of insurance products, supports filtering by type, price, etc. Authentication required.
- **`GET /products/:id`**: Get detailed information for a single insurance product. Authentication required.
- **`GET /recommendations`**: Get the recommendation history for the current user. Authentication required.

### 4.2.4. Product Summary Endpoint (`/api/summary`)

This endpoint uses AI to generate a deep analysis report for a single insurance product.

- **`POST /`**: Generate product summary. Authentication required.
  - **Request**: `{ "productId": 1 }`
  - **Response**: Returns a detailed JSON object containing the product's pros and cons, cost analysis, coverage, recommendations, and an overall rating.

**Detailed Response Structure Example**:
```json
{
  "success": true,
  "data": {
    "summary": {
      "productName": "Product Name",
      "provider": "Provider",
      "overview": "Product Overview",
      "advantages": ["Advantage 1", "Advantage 2"],
      "disadvantages": ["Disadvantage 1"],
      "overallRating": "8/10",
      "finalRecommendation": "Final Recommendation"
    },
    "productId": 1
  }
}
```

---

## 4.3. Data Models

- **`User`**: `{ id, username, email, created_at }`
- **`InsuranceProduct`**: `{ id, name, provider, base_premium, ... }`
- **`Message`**: `{ role, content, created_at }`

---

## 4.4. Error Codes

| HTTP Status Code | Description | Common Scenarios |
| :--- | :--- | :--- |
| 200 | Success | Successful GET, POST, PUT request |
| 201 | Created | User registration successful |
| 400 | Bad Request | Missing required fields, e.g., `productId` |
| 401 | Unauthorized | Token is invalid, expired, or not provided |
| 404 | Not Found | The queried insurance product ID does not exist |
| 409 | Conflict | Username already exists during registration |
| 500 | Internal Server Error | Agent processing failed, database connection error, etc. |

---

## 4.5. Testing

To test the API, you can download and import the project's Postman Collection.

- **Link**: `[Postman Collection Link (please replace with actual link or file path)]`
