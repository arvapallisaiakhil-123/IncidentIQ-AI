from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "IncidentIQ AI"
    app_env: str = "development"
    backend_host: str = "127.0.0.1"
    backend_port: int = 8000
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    database_url: str = "sqlite:///./incidentiq.db"
    max_upload_bytes: int = 2 * 1024 * 1024  # 2 MB

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
