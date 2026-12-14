from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from app.config import settings
from app.database import Base, SessionLocal, engine
from app.engines.automation_engine import ensure_default_automation_rules
from app.routers import certificates, dashboard, operations
from app.seed import seed_database


def _ensure_data_origin_columns() -> None:
    """Safely upgrade existing local SQLite tables with data_origin column."""
    inspector = inspect(engine)
    tables_needing_origin = [
        "cloud_accounts",
        "certificate_issuers",
        "certificate_owners",
        "certificate_applications",
        "certificates",
        "certificate_domains",
        "certificate_deployments",
        "certificate_renewals",
        "certificate_alerts",
        "certificate_security_findings",
        "certificate_policies",
        "certificate_audit_logs",
        "certificate_scan_history",
        "automation_rules",
        "automation_runs",
        "renewal_tickets",
        "notification_dispatches",
    ]
    with engine.begin() as conn:
        for table in tables_needing_origin:
            if inspector.has_table(table):
                cols = {c["name"] for c in inspector.get_columns(table)}
                if "data_origin" not in cols:
                    conn.execute(
                        text(f"ALTER TABLE {table} ADD COLUMN data_origin VARCHAR(16) NOT NULL DEFAULT 'mock'")
                    )


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    _ensure_data_origin_columns()
    db = SessionLocal()
    try:
        seed_database(db)
        ensure_default_automation_rules(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(dashboard.router, prefix=settings.api_prefix)
app.include_router(certificates.router, prefix=settings.api_prefix)
app.include_router(operations.router, prefix=settings.api_prefix)


@app.get("/health")
def health():
    return {"status": "healthy", "service": "cloudsecops360-clm"}
