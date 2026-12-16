# AIVOA.AI — AI-Assisted Root Cause Analysis System

<p align="center">
  <strong>Intelligent Deviation Investigation for Pharmaceutical Manufacturing</strong>
</p>

<p align="center">
  React · Redux · Python · FastAPI · PostgreSQL · LangGraph · Groq
</p>

---

## Overview

**AIVOA.AI** is an AI-assisted Root Cause Analysis (RCA) platform designed to support deviation investigations in pharmaceutical manufacturing.

The system helps organize incident information, prepare structured investigation records, explore potential root causes, identify evidence gaps, and document Corrective and Preventive Actions (CAPA).

It combines a modern React frontend, a Python FastAPI backend, PostgreSQL database storage, and an AI-assisted analysis workflow.

> **Important:** AIVOA.AI is a decision-support prototype. AI-generated findings and CAPA recommendations require human review. Final investigation decisions and approvals remain the responsibility of authorized Quality Assurance (QA) personnel.

## Key Features

- **Incident Intake:** Accept incident information through PDF uploads and text input.
- **Information Extraction:** Prepare structured investigation details from supplied incident information.
- **Investigation Management:** Create, edit, save, and retrieve investigation records.
- **Root Cause Analysis:** Organize potential root causes and contributing factors.
- **Five Whys:** Support systematic investigation of underlying causes.
- **Evidence Gap Tracking:** Document missing information and supporting evidence requirements.
- **CAPA Management:** Organize corrective and preventive action suggestions.
- **Investigation History:** Store and retrieve previously created investigations.
- **QA Review:** Support a human-reviewed investigation workflow.
- **Interactive Dashboard:** Access investigation features through a centralized interface.

## Application Workflow

```text
Incident Input
      |
      v
Document / Text Processing
      |
      v
Structured Investigation Record
      |
      v
Investigator Review and Editing
      |
      v
Root Cause Analysis
      |
      v
Five Whys and Evidence Gaps
      |
      v
Corrective and Preventive Actions
      |
      v
Save Investigation
      |
      v
QA Review and Approval
```

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js |
| State Management | Redux |
| Styling | CSS |
| Backend | Python |
| REST API | FastAPI |
| AI Workflow | LangGraph |
| AI Provider | Groq |
| Language Model | Llama 3.3 70B Versatile |
| Database | PostgreSQL |
| API Documentation | Swagger UI |
| Development IDE | Visual Studio Code |

## Project Structure

```text
aivoa_rca_submission/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   └── rca_graph.py
│   │
│   ├── .venv/
│   ├── .env
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── store.js
│   │   └── style.css
│   │
│   ├── package.json
│   └── ...
│
└── README.md
```

*This is a simplified representation. Additional project files and modules may be present.*

## Prerequisites

Install the following before running the project:

- Python 3.10 or compatible version
- Node.js and npm
- PostgreSQL
- Visual Studio Code
- Git (optional)

## Installation and Setup

### 1. Clone or Open the Project

If the project is already downloaded, open the project folder in VS Code.

Otherwise, clone your repository:

```bash
git clone YOUR_REPOSITORY_URL
cd aivoa_rca_submission
```

### 2. Configure PostgreSQL

Install and start PostgreSQL.

Create a database named:

```sql
CREATE DATABASE aivoa_rca;
```

Configure the database connection in the backend environment file.

### 3. Configure Environment Variables

Create or update:

`backend/.env`

Add the required configuration using your own credentials:

```env
DATABASE_URL=your_postgresql_connection_string
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile
```

Use the actual variable names expected by your backend code.

**Security:** Never commit `.env`, API keys, database passwords, or other credentials to a public repository.

### 4. Start the Backend

Open a VS Code terminal:

```powershell
cd backend
```

Activate the existing virtual environment:

```powershell
.\.venv\Scripts\Activate.ps1
```

Start FastAPI:

```powershell
uvicorn app.main:app --reload --port 8000 --env-file .env
```

Backend URL:

http://127.0.0.1:8000

API documentation:

http://127.0.0.1:8000/docs

### 5. Start the Frontend

Open a **second VS Code terminal**:

```powershell
cd frontend
```

Install dependencies if required:

```powershell
npm install
```

Start the React application:

```powershell
npm run dev
```

Frontend URL:

http://localhost:5173

Keep both backend and frontend terminals running while using the application.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Backend health check |
| POST | `/api/extract` | Extract incident information |
| POST | `/api/analyze` | Run RCA analysis |
| GET | `/api/investigations` | Retrieve investigation records |
| POST | `/api/investigations` | Create an investigation |
| GET | `/api/investigations/full` | Retrieve full investigation records |
| GET | `/api/investigations/{id}` | Retrieve a specific investigation |
| PUT | `/api/investigations/{id}` | Update an investigation |

Explore and test these endpoints using the interactive Swagger documentation at:

http://127.0.0.1:8000/docs

## AI-Assisted Analysis

The project is designed to use LangGraph and Groq for an organized AI-assisted investigation workflow.

The configured model is:

`llama-3.3-70b-versatile`

The intended analysis includes:

- Understanding incident information.
- Identifying potential root causes.
- Exploring contributing factors.
- Preparing Five Whys analysis.
- Identifying evidence gaps.
- Suggesting corrective and preventive actions.

**Development note:** During development testing, a live Groq request returned a `NotFoundError`, and a rule-based demo fallback was observed. Live AI analysis has not yet been successfully verified. PDF extraction also requires additional accuracy testing.

## Database

PostgreSQL is used for persistent investigation storage.

Database name:

`aivoa_rca`

Investigation records include information such as:

- Deviation and batch details.
- Product and process information.
- Incident descriptions.
- Immediate actions.
- Root cause analysis.
- Evidence gaps.
- Five Whys responses.
- CAPA information.
- Investigation status.

## Testing

Development checks performed include:

| Component | Development Status |
|---|---|
| FastAPI backend | Working |
| React frontend | Working |
| PostgreSQL connection | Tested |
| Investigation retrieval | Tested |
| Investigation update | Tested |
| Investigation saving | Tested |
| PDF upload endpoint | HTTP 200 received; extraction accuracy needs improvement |
| Live Groq integration | Not verified successfully |
| Rule-based fallback | Observed working |

## Current Limitations

- Live Groq-powered analysis requires further verification.
- PDF extraction accuracy needs improvement.
- Fallback analysis may be used when AI requests fail.
- Production authentication and authorization require further verification.
- Audit trails and regulatory validation need additional development.
- The prototype is not a validated pharmaceutical quality-management system.

## Future Enhancements

- Improved PDF and document extraction.
- Reliable AI-powered RCA.
- Advanced Fishbone/Ishikawa diagrams.
- More detailed Five Whys workflows.
- Evidence document attachments.
- Role-based access control.
- Investigation audit trails.
- CAPA assignment and progress tracking.
- PDF investigation report generation.
- Secure cloud deployment.
- Integration with MES and LIMS systems.

## Security and Responsible Use

- Keep API credentials in environment variables.
- Do not expose confidential manufacturing information.
- Review AI-generated findings before accepting them.
- Verify root causes using actual evidence.
- Require authorized QA review and approval.
- Validate the system before any regulated production use.

## Project Information

| Field | Details |
|---|---|
| Project Name | AIVOA.AI |
| Project Type | AI-Assisted RCA Platform |
| Domain | Pharmaceutical Manufacturing |
| Version | 1.0.0 |
| Academic Year | 2026–2027 |
| Status | Working Development Prototype |

## Conclusion

AIVOA.AI demonstrates how AI-assisted workflows and modern web technologies can support structured pharmaceutical deviation investigations.

By combining incident intake, investigation management, root cause analysis, evidence tracking, and CAPA documentation, the platform aims to make investigation workflows more organized, accessible, and reviewable.

**AIVOA.AI — Know the deviation. Investigate the cause. Strengthen the process.**

---

*Developed as an AI Product Engineering Challenge project.*