# Personal Expense Tracker

## Overview

The Personal Expense Tracker is a production-grade web application designed to help individuals manage their finances efficiently. It provides a clean, responsive interface for recording daily expenses, categorized filtering, and automated monthly summaries. The application is built with a focus on clean architecture, performance, and maintainability.

## Technology Stack

- **Frontend**: React, Vite, TypeScript, TailwindCSS, Axios, React Query
- **Backend**: FastAPI (Python), Pydantic, SQLAlchemy ORM
- **Database**: SQLite (via SQLAlchemy for database-agnostic architecture)

## Architecture

The application follows a strictly modular, service-layer architecture. This ensures a clear separation of concerns, high testability, and future scalability.

### Backend Architecture

The backend is structured into distinct layers:

1.  **API Layer (Controllers)**: Handles HTTP request routing, path operations, and dependency injection. Built with FastAPI.
2.  **Service Layer**: Encapsulates core business logic. It orchestrates interactions between the repository and external dependencies, ensuring that business rules remain isolated from the web framework.
3.  **Repository Layer**: Abstracts database operations. This layer handles all raw data access using SQLAlchemy, ensuring the service layer remains database-agnostic.
4.  **Data Transfer Objects (DTOs)**: Pydantic schemas validate all incoming and outgoing data, creating a strict contract between the frontend and backend.
5.  **Data Models**: SQLAlchemy models define the database schema and relationships.

### Frontend Architecture

The frontend leverages a modern React stack prioritizing speed and developer experience:

-   **Vite**: Utilized for near-instant hot module replacement and optimized production builds.
-   **React Query**: Manages server state, caching, and background synchronization, reducing boilerplate and improving perceived performance.
-   **TailwindCSS**: Provides utility-first styling for a polished, responsive, and minimal user interface without the overhead of complex CSS architectures.

## Design Decisions and Tradeoffs

### 1. SQLite over PostgreSQL
For local execution and simplified setup, SQLite was chosen as the primary database. By utilizing SQLAlchemy ORM, the application maintains a database-agnostic architecture. Migrating to PostgreSQL for production deployment requires only a connection string update and a compatible driver, preserving all models and repository logic.

### 2. FastAPI
FastAPI was selected for its high performance (approaching Node.js and Go), asynchronous support, and automatic OpenAPI documentation generation. Pydantic models ensure robust data validation and serialization.

### 3. Aggregation Strategy
Monthly expense summaries and category breakdowns are computed at the database level using SQL aggregate functions (SUM, GROUP BY). This minimizes network transfer and application memory footprint compared to fetching raw rows and computing in Python.

### 4. Indexing and Filtering
The `date` and `category` columns are indexed at the database level. Since date-range and category filters are the most frequent read operations in an expense tracker, this indexing strategy ensures optimal read performance even as the dataset grows. Frontend filtering incorporates debounced search inputs to prevent excessive API calls.

## Project Structure

```text
expense-tracker/
├── backend/
│   ├── app/
│   │   ├── api/          # Route handlers
│   │   ├── core/         # Configuration and setup
│   │   ├── db/           # Database session management
│   │   ├── models/       # SQLAlchemy ORM models
│   │   ├── schemas/      # Pydantic data validation models
│   │   ├── services/     # Business logic layer
│   │   ├── repositories/ # Data access layer
│   │   └── main.py       # FastAPI application entry point
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/          # Axios setup and client functions
│   │   ├── components/   # Reusable UI components
│   │   ├── features/     # Feature-specific components
│   │   ├── hooks/        # Custom React Query hooks
│   │   ├── layout/       # Application layout
│   │   ├── types/        # TypeScript interfaces
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
└── README.md
```

## Setup Instructions

### Prerequisites
- Python 3.10+
- Node.js 18+
- npm or yarn

### Backend Setup

1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```
2.  Create a virtual environment:
    ```bash
    python -m venv venv
    ```
3.  Activate the virtual environment:
    -   Windows: `venv\Scripts\activate`
    -   Unix/MacOS: `source venv/bin/activate`
4.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```
5.  Start the FastAPI server:
    ```bash
    uvicorn app.main:app --reload
    ```
    The API will be available at `http://localhost:8000`. API documentation is accessible at `http://localhost:8000/docs`.

### Frontend Setup

1.  Navigate to the frontend directory:
    ```bash
    cd frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```
    The application will be available at `http://localhost:5173`.

## Future Improvements

-   **Authentication**: Implement JWT-based authentication for multi-user support.
-   **Caching**: Integrate Redis for caching frequent read operations, such as dashboard summaries.
-   **Containerization**: Introduce Docker and Docker Compose for streamlined deployment pipelines.
-   **Pagination Strategy**: Transition from offset-based pagination to cursor-based pagination for improved performance on extremely large datasets.
