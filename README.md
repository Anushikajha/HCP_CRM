# AI-First HCP CRM Module: Log Interaction Screen

An AI-First Customer Relationship Management (CRM) module tailored for Healthcare Professionals (HCPs) to assist medical sales representatives in logging, searching, editing, and managing interactions. 

Representatives can log meetings through a **Structured Form** or an **AI Chat Assistant** powered by a stateful LangGraph agent that executes backend database actions dynamically.

---

## Key Features

1. **Dual Logging Interface:**
   - **Structured Form:** Validation-ready form with dynamic dropdowns for database HCP lookups, preselected rep identifiers, and conditional follow-up scheduling.
   - **AI Chat Assistant:** A conversational panel enabling reps to write or voice notes (e.g. *"Met Dr. Amit Sharma at Apollo Hospital, discussed CardioProtect, he liked it, set a follow-up for next week"*).
2. **LangGraph Stateful Agent:** 
   - Uses `gemma2-9b-it` model on Groq.
   - Leverages **State Persistence (Checkpointing)** to remember conversation context.
   - Invokes 5 database tools dynamically based on user intent.
3. **5 Mandatory Agent Tools:**
   - **Log Interaction Tool:** Extracts entities, performs sentiment analysis, creates a clinical summary, and writes to database.
   - **Edit Interaction Tool:** Modifies existing interaction records based on user chat commands.
   - **Search HCP Tool:** Searches profiles and fetches history lists.
   - **Generate Follow-up Tool:** Schedules calendar reminders and follow-up activities.
   - **Meeting Summary Tool:** Performs standalone clinical summaries.
4. **Relational Database Schema:** Normalized tables using SQLAlchemy supporting SQLite, MySQL, and PostgreSQL.
5. **Modern Glassmorphism Design:** Beautiful clean blue-and-white theme styled using responsive vanilla CSS variables.

---

## Project Structure

```text
hcp-crm-module/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── endpoints.py     # FastAPI API endpoints
│   │   ├── config/
│   │   │   └── config.py        # Pydantic configuration settings
│   │   ├── database/
│   │   │   └── db.py            # Connection pool and engine setup
│   │   ├── langgraph/
│   │   │   └── graph.py         # LangGraph node, edges, checkpointer compile
│   │   ├── models/
│   │   │   └── models.py        # SQLAlchemy relation definitions
│   │   ├── schemas/
│   │   │   └── schemas.py       # Pydantic validation schemas
│   │   ├── services/
│   │   │   └── llm.py           # Groq API Gemma integration
│   │   ├── tools/
│   │   │   └── tools.py         # The 5 custom database agent tools
│   │   └── main.py              # App startup and default DB seed logic
│   ├── .env                     # Local environment settings
│   └── requirements.txt         # Python package requirements
│
└── frontend/
    ├── src/
    │   ├── assets/
    │   ├── components/
    │   │   ├── ChatInterface.jsx
    │   │   ├── InteractionForm.jsx
    │   │   ├── Navbar.jsx
    │   │   └── Sidebar.jsx
    │   ├── pages/
    │   │   ├── Dashboard.jsx
    │   │   └── LogInteraction.jsx
    │   ├── redux/
    │   │   ├── slices/
    │   │   │   ├── chatSlice.js
    │   │   │   └── interactionSlice.js
    │   │   └── store.js
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## Setup & Running Guide

### Prerequisites
- Python 3.11+
- Node.js (v18+) and npm
- Groq API Key (Sign up at [Groq Console](https://console.groq.com/))

### Backend Configuration

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Create a virtual environment and activate it:**
   - **Windows:**
     ```powershell
     python -m venv venv
     .\venv\Scripts\activate
     ```
   - **macOS/Linux:**
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```

3. **Install python packages:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure environment variables:**
   Create a `.env` file in the `backend/` folder (a placeholder has been created for you). Add your Groq API key:
   ```env
   GROQ_API_KEY=gsk_your_actual_key_here
   DATABASE_URL=sqlite:///./crm.db
   ```
   *Note: If no valid Groq key is set, the backend runs in mock fallback mode, allowing you to fully test the database tool interactions with rule-based entity parsing.*

5. **Run the FastAPI server:**
   ```bash
   python app/main.py
   ```
   The API will be available at `http://localhost:8000`. You can inspect the Swagger documentation at `http://localhost:8000/docs`.

### Frontend Configuration

1. **Navigate to the frontend directory:**
   ```bash
   cd ../frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Run Vite development server:**
   ```bash
   npm run dev
   ```
   Open your browser to `http://localhost:5173`. Vite will automatically proxy API calls starting with `/api` to the backend on `http://localhost:8000`.

---

## Future Improvements
- **Web Speech API:** Add real-time microphone dictation for conversational voice-to-text logging in the chat widget.
- **Persistent checkpointers:** Replace in-memory `MemorySaver` checkpointer with `PostgresSaver` to persist user sessions across server restarts.
- **Structured Outputs:** Enforce strict Pydantic schemas in Groq's tool calls to prevent JSON schema parse errors.
