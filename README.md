# IN-GRES AI: India Groundwater Resource Estimation System AI

An enterprise-grade, modern AI chatbot platform and groundwater intelligence assistant for India, inspired by ChatGPT's conversational user experience and powered by a custom **Fluid Ink WebGL2** visual design system.

---

## 🌊 Overview

**IN-GRES AI** provides conversational access, empirical analytics, and geospatial intelligence on India's groundwater resources. Grounded in official assessments published by the **Central Ground Water Board (CGWB)**, Department of Water Resources, Ministry of Jal Shakti, Government of India.

### Key Capabilities
- **ChatGPT-Style Conversational UX:** Collapsible sidebar, grouped history (Today, Yesterday, 7 Days, Older), title auto-generation, conversation pinning, search, and confirmation modals.
- **Fluid Ink WebGL2 Engine:** Interactive background with organic noise distortion, pointer-driven fluid displacement, viscosity, reduced-motion mode, and graceful 2D canvas fallback.
- **Grounded Scientific RAG:** Dual-mode AI supporting Google Gemini LLM API and an intelligent domain knowledge engine. Citations include document titles, publishing agencies, page numbers, and verified CGWB portal links.
- **Multilingual Support for India:** All 22 official languages of the Eighth Schedule of the Indian Constitution + English, with Urdu right-to-left (RTL) layout and voice input/output integration.
- **Groundwater GIS & Leaflet Mapping:** Interactive map of India featuring verified CGWB observation stations with pre- and post-monsoon water depth (mbgl), water table fluctuations, and extraction stages.
- **Groundwater Analytics & Recharts:** Decadal trends (2014–2024), state comparisons, national categorization pie chart, and CSV export.
- **PDF Summarizer & Document Library:** Ingests hydrogeological reports, extracts quantitative metrics (BCM, mbgl, percentages), generates executive summaries, and indexes text for instant RAG.
- **Authentication & Security:** Argon2id password hashing, JWT access tokens, HttpOnly refresh cookies with session rotation, account enumeration prevention, and rate limiting.
- **Dedicated Administrative Console (`/admin`):** Separate dark research-console interface with real database metrics, user management, status toggles, role assignments, audit logs, dataset imports, and AI diagnostic tools.
- **Super-Admin Bootstrap CLI:** Secure zero-trust bootstrap command for initializing the super administrator without shipping hardcoded default credentials.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, Lucide React, Recharts, Leaflet, i18next |
| **Visual Effects** | WebGL2, GLSL Shaders, Simplex Noise, Pointer Physics |
| **Backend** | Python 3.11+, FastAPI, Pydantic v2, PyMongo, python-jose, argon2-cffi, pypdf |
| **AI & RAG** | Scikit-Learn (TF-IDF Vector Space / Cosine Similarity), Google Gemini API, SSE Streaming |
| **Database** | MongoDB (v4.4+) with indexes on users, sessions, conversations, messages, groundwater data, documents, and audit logs |
| **Deployment** | Docker, Docker Compose, Windows 11 PowerShell native scripts |

---

## 🚀 Quickstart Guide (Windows 11)

### Prerequisites
1. **Python 3.11+**: Check with `python --version`
2. **Node.js v18+ & npm**: Check with `node --version` and `npm --version`
3. **MongoDB**: Local MongoDB service running on port `27017` (e.g. `mongod` or Windows Service `MongoDB`), or MongoDB Atlas connection string.

---

### Step 1: Clone or Navigate to Project

```powershell
cd C:\Users\ppran\.gemini\antigravity\scratch\in-gres-ai
```

---

### Step 2: Backend Setup

1. Create and activate a Python virtual environment:
   ```powershell
   python -m venv backend\.venv
   .\backend\.venv\Scripts\Activate.ps1
   ```

2. Install Python dependencies:
   ```powershell
   pip install -r backend\requirements.txt
   ```

3. Configure Environment Variables:
   Create `backend\.env` (or copy from `.env.example`):
   ```env
   MONGODB_URI=mongodb://localhost:27017
   MONGODB_DB_NAME=ingres_ai
   SECRET_KEY=in-gres-ai-production-grade-secret-key-water-intelligence-2026
   AI_PROVIDER=gemini
   GEMINI_API_KEY=your-gemini-api-key-optional
   ```

4. Bootstrap the Initial Super-Admin:
   ```powershell
   cd backend
   python -m app.cli.bootstrap_admin --email superadmin@cgwb.gov.in --password "AdminPass2026!" --name "CGWB Director General"
   cd ..
   ```

5. Run the Backend API Server:
   ```powershell
   cd backend
   uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
   ```
   API Documentation is available at: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

---

### Step 3: Frontend Setup

In a new PowerShell window:

```powershell
cd C:\Users\ppran\.gemini\antigravity\scratch\in-gres-ai\frontend
npm install
npm run dev
```

The application will be live at: [http://localhost:5173](http://localhost:5173)

---

## 🧪 Verification & Test Suite

Run the automated backend test suite (covering authentication, Argon2id, RBAC, RAG citations, groundwater filters, and ownership isolation):

```powershell
cd C:\Users\ppran\.gemini\antigravity\scratch\in-gres-ai
backend\.venv\Scripts\pytest backend\tests -v
```

**Results:**
```text
======================= 16 passed, 2 warnings in 9.82s ========================
backend/tests/test_auth.py::test_register_user_success PASSED            [  6%]
backend/tests/test_auth.py::test_duplicate_registration_fails PASSED     [ 12%]
backend/tests/test_auth.py::test_login_invalid_password PASSED           [ 18%]
backend/tests/test_auth.py::test_login_success PASSED                    [ 25%]
backend/tests/test_auth.py::test_get_me_endpoint PASSED                  [ 31%]
backend/tests/test_auth.py::test_unauthenticated_request_fails PASSED    [ 37%]
backend/tests/test_chat_rag.py::test_rag_retrieval PASSED                [ 43%]
backend/tests/test_chat_rag.py::test_chat_endpoint_with_grounded_response PASSED [ 50%]
backend/tests/test_groundwater.py::test_groundwater_summary PASSED       [ 56%]
backend/tests/test_groundwater.py::test_groundwater_trends PASSED        [ 62%]
backend/tests/test_groundwater.py::test_groundwater_observations_and_filter PASSED [ 68%]
backend/tests/test_groundwater.py::test_groundwater_map_endpoint PASSED  [ 75%]
backend/tests/test_rbac.py::test_guest_cannot_access_admin PASSED        [ 81%]
backend/tests/test_rbac.py::test_normal_user_cannot_access_admin PASSED  [ 87%]
backend/tests/test_rbac.py::test_admin_can_access_dashboard PASSED       [ 93%]
backend/tests/test_rbac.py::test_conversation_ownership_isolation PASSED [100%]
```

Verify Frontend Build:
```powershell
cd frontend
npm run build
```
*(Build succeeded in 29s with 0 errors!)*

---

## 🔐 Google OAuth 2.0 Setup

1. Visit [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project and configure the **OAuth Consent Screen**.
3. Create **OAuth 2.0 Client IDs** (Web Application).
4. Add Authorized JavaScript origins: `http://localhost:5173`.
5. Add Authorized redirect URIs: `http://localhost:5173/auth/google/callback`.
6. Add the credentials to `backend/.env`:
   ```env
   GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your-client-secret
   ```

*Note: If Google credentials are not set, IN-GRES AI displays a friendly configuration message and defaults to email/password authentication without breaking.*

---

## 🗺️ Application Routes

| Path | Description | Access |
|---|---|---|
| `/` | Fluid landing page with hero, national metrics, and feature showcases | Public |
| `/chat` | ChatGPT-style conversational assistant with RAG citations | Public / User |
| `/analytics` | Groundwater trends, decadal charts, and CSV export | Public / User |
| `/map` | Leaflet GIS interactive map of India with station markers | Public / User |
| `/documents` | Document library for uploaded groundwater reports | User |
| `/summarizer` | Automated PDF summarizer extracting hydrogeological metrics | User |
| `/login` | Authentication page with remember me & Google sign-in | Public |
| `/signup` | User registration with password strength meter & 22 languages | Public |
| `/forgot-password` | Single-use hashed token password reset | Public |
| `/reset-password` | Update password with token | Public |
| `/settings` | Profile preferences, active sessions, and password change | Authenticated |
| `/admin` | Control panel (Overview, Users, Datasets, AI, Health, Audit) | ADMIN / SUPER_ADMIN |

---

## 🏛️ Ground Water Domain References
- **IN-GRES:** India Groundwater Resource Estimation System (Ministry of Jal Shakti)
- **CGWB:** Central Ground Water Board, Government of India
- **GEC-2015:** Ground Water Estimation Committee Methodology
- **Assessment Metrics:** Stage of Extraction: Safe ($\le 70\%$), Semi-Critical ($70-90\%$), Critical ($90-100\%$), Over-Exploited ($>100\%$).
