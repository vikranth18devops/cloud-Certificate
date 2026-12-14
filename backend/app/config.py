from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    app_name: str = "CloudSecOps 360 - Centralized Certificate Lifecycle Management"
    api_prefix: str = "/api/v1"
    database_url: str = "sqlite:///./clm.db"
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    model_config = {"env_prefix": "CLM_", "env_file": ".env", "extra": "ignore"}


settings = Settings()
