"""Shared data-scope helper for Mock vs. Live data mode filtering."""

from sqlalchemy.orm import Query, Session

from app.models import PlatformSettings


def get_platform_settings(db: Session) -> PlatformSettings:
    cfg = db.query(PlatformSettings).first()
    if not cfg:
        cfg = PlatformSettings(mock_data_enabled=True, azure_auth_enabled=False)
        db.add(cfg)
        db.commit()
        db.refresh(cfg)
    return cfg


def is_mock_enabled(db: Session) -> bool:
    return get_platform_settings(db).mock_data_enabled


def apply_origin_filter(query: Query, model, db: Session) -> Query:
    """Filter query to 'live' records when mock data mode is disabled."""
    if not is_mock_enabled(db):
        return query.filter(model.data_origin == "live")
    return query
