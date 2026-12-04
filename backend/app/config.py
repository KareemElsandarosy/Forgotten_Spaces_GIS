"""Application configuration using pydantic-settings."""

from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(Path(__file__).resolve().parents[1] / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "Forgotten Spaces GIS Platform"
    APP_ENV: str = "development"
    API_HOST: str = "127.0.0.1"
    API_PORT: int = 8000

    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/forgotten_spaces"

    QGIS_MCP_HOST: str = "127.0.0.1"
    QGIS_MCP_PORT: int = 9876
    QGIS_MCP_TOKEN: str = ""

    QGIS_PROJECT_PATH: str = str(ROOT_DIR / "qgis_project" / "forgotten_spaces_new_damietta.qgz")
    DATA_DIR: str = str(ROOT_DIR / "data")


settings = Settings()
