# AI-Powered Web Application Security Testing and Remediation Platform

A full-stack educational cyber range that allows users to safely launch simulated attacks against intentionally vulnerable web applications.

## Getting Started

### Backend

1. Install Python 3.10+
2. Set environment variables:
   ```bash
   export SECRET_KEY=$(python -c "import secrets; print(secrets.token_hex(32))")
   export DATABASE_URL=sqlite:///./database.db  # or a PostgreSQL URL
   ```
3. Run the backend:
   ```bash
   cd backend/app && pip install -r ../requirements.txt && uvicorn app.main:app --port 8000
   ```

### Frontend

```bash
cd frontend && npm install && npm run dev
```
