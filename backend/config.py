"""Application settings, read from the environment or a local .env file."""

from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=PROJECT_ROOT / ".env", extra="ignore")

    # Storage. Without a DATABASE_URL the app uses a local SQLite file so it runs with no setup.
    database_url: str = f"sqlite+aiosqlite:///{(PROJECT_ROOT / 'payment_ops.db').as_posix()}"
    # Without a REDIS_URL, locks and cached values live in this process only.
    redis_url: str | None = None

    # LLM. Without a key, agents use their rule-based reasoning.
    gemini_api_key: SecretStr | None = None
    gemini_model: str = "gemini-3.1-flash-lite"
    llm_timeout_seconds: float = Field(default=20.0, gt=0)
    # A call that has said nothing for this long has usually stalled, so it is dropped and sent again.
    llm_attempt_seconds: float = Field(default=6.0, gt=0)

    policy_path: Path = PROJECT_ROOT / "data" / "policies" / "recovery_policy.json"

    # Load the synthetic dataset on startup when the event table is empty.
    auto_seed: bool = True
    synthetic_seed: int = 42

    # Optional integrations. Each stays off until its address is set.
    kafka_bootstrap_servers: str | None = None
    kafka_topic: str = "payment-events"
    kafka_group_id: str = "agentic-payment-ops"
    otel_exporter_otlp_endpoint: str | None = None

    @field_validator("redis_url", "gemini_api_key", "kafka_bootstrap_servers", "otel_exporter_otlp_endpoint", mode="before")
    @classmethod
    def blank_is_unset(cls, value: object) -> object:
        """Treat `KEY=` in a .env file the same as leaving the key out."""
        return None if isinstance(value, str) and not value.strip() else value

    @field_validator("database_url")
    @classmethod
    def use_async_driver(cls, value: str) -> str:
        """Accept the plain postgresql:// form and select the async driver."""
        for prefix in ("postgresql://", "postgres://"):
            if value.startswith(prefix):
                return "postgresql+asyncpg://" + value.removeprefix(prefix)
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
