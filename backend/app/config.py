"""Axiom backend configuration."""

from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


_ENV_FILE = Path(__file__).resolve().parent.parent / ".env"


def normalize_database_url(url: str) -> str:
    """Accept Railway/Heroku-style URLs and prefer psycopg (v3) driver."""
    value = (url or "").strip()
    if value.startswith("postgres://"):
        value = "postgresql://" + value[len("postgres://") :]
    if value.startswith("postgresql://") and "+" not in value.split("://", 1)[0]:
        value = "postgresql+psycopg://" + value[len("postgresql://") :]
    return value


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(_ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Axiom"
    app_version: str = "1.3.2"
    debug: bool = True

    # Paths
    base_dir: Path = Path(__file__).resolve().parent.parent
    database_url: str = (
        f"sqlite:///{Path(__file__).resolve().parent.parent.parent / 'database' / 'axiom.db'}"
    )
    upload_dir: Path = Path(__file__).resolve().parent.parent / "uploads"
    vision_upload_dir: Path = Path(__file__).resolve().parent.parent / "uploads" / "vision"
    document_upload_dir: Path = Path(__file__).resolve().parent.parent / "uploads" / "documents"

    # Phase-1 deploy: comma-separated browser origins (plus localhost defaults in main.py)
    cors_origins: str = ""
    # Optional shared secret for early cloud demo (empty = disabled, local-friendly)
    access_token: str = ""
    # Owner key for /api/usage/summary. Empty = summary stays closed.
    analytics_key: str = ""

    # Signed session tokens for email/password login (set AUTH_SECRET in production)
    auth_secret: str = "axiom-dev-auth-secret-change-me"
    auth_token_ttl_hours: int = 720  # 30 days

    # Google Sign-In (GIS id_token). Empty = button disabled until configured.
    google_client_id: str = ""

    # AI quota (UTC day). Protects shared Gemini/OpenAI key from abuse.
    ai_quota_enabled: bool = True
    ai_daily_limit_guest: int = 3
    ai_daily_limit_user: int = 40

    # Local single-user mode when neither auth nor guest header is present
    default_user_id: int = 1
    default_user_name: str = "Student"
    default_user_email: str = "student@axiom.local"

    @field_validator("database_url", mode="before")
    @classmethod
    def _normalize_db_url(cls, value: object) -> object:
        if value is None:
            return value
        if isinstance(value, str):
            if not value.strip():
                return (
                    f"sqlite:///{Path(__file__).resolve().parent.parent.parent / 'database' / 'axiom.db'}"
                )
            return normalize_database_url(value)
        return value

    # Text ModelProvider (Brain). ollama | openai | gemini; anthropic later.
    # See docs/AXIOM_PRODUCT_ARCHITECTURE.md — Model ≠ product; Axiom understands the learner.
    ai_provider: str = "ollama"  # ollama | openai | gemini | deepseek | groq | anthropic | cloud(deprecated)
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_model: str = "llama3.2:latest"
    # Local CPU-friendly caps (no GPU → long generations dominate latency)
    ollama_num_ctx: int = 2048
    ollama_num_predict_chat: int = 384
    ollama_num_predict_solve: int = 640
    ollama_num_predict_workflow: int = 640
    ollama_temperature: float = 0.4
    ollama_keep_alive: str = "30m"

    # OpenAI Cloud Brain (Responses API). Key stays in backend env only.
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    openai_base_url: str = "https://api.openai.com/v1"

    # DeepSeek Cloud Brain (OpenAI-compatible chat/completions). Gemini failover.
    deepseek_api_key: str = ""
    deepseek_model: str = "deepseek-chat"
    deepseek_base_url: str = "https://api.deepseek.com"

    # Groq Cloud Brain (OpenAI-compatible chat/completions).
    groq_api_key: str = ""
    groq_model: str = "qwen/qwen3.8-27b"
    groq_base_url: str = "https://api.groq.com/openai/v1"

    # Google Gemini Cloud Brain (generateContent). Key stays in backend env only.
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    gemini_base_url: str = "https://generativelanguage.googleapis.com/v1beta"
    gemini_temperature: float = 0.4
    # 2.5 Flash：thinking 與可見文字共用 maxOutputTokens，務必留足空間
    gemini_max_output_tokens: int = 8192
    # 0 = 關閉 thinking（避免回覆寫到一半被截斷）
    gemini_thinking_budget: int = 0

    # VisionProvider — v0.3 phase 1
    # Default mock until user confirms pulling a local VLM (recommended: moondream)
    vision_provider: str = "mock"  # mock | ollama | cloud
    ollama_vision_model: str = "moondream:latest"
    max_image_bytes: int = 5 * 1024 * 1024

    # Upload / document ingestion
    max_upload_size: int = 20 * 1024 * 1024
    max_pdf_pages: int = 200
    chunk_size: int = 900
    chunk_overlap: int = 120

    # Agent / providers
    max_agent_steps: int = 6
    model_timeout_seconds: float = 120.0
    # Gemini free/flash often queues; fail faster so auto / soft-fallback can switch.
    gemini_timeout_seconds: float = 45.0
    vision_timeout_seconds: float = 180.0
    tool_timeout_seconds: float = 5.0
    python_timeout_seconds: float = 3.0
    python_output_limit: int = 20_000

    # Vision confidence boundaries
    vision_high_confidence_threshold: float = 0.75
    vision_low_confidence_threshold: float = 0.35

    # Local deterministic embeddings (no extra model download)
    embedding_provider: str = "local_hash"
    embedding_dimensions: int = 256

    # P0 Workflow Engine: single in-process worker, SQLite queue only.
    workflow_worker_enabled: bool = True
    workflow_lease_seconds: int = 45
    workflow_heartbeat_seconds: float = 10.0
    workflow_poll_seconds: float = 1.0
    workflow_max_parallel_steps: int = 1
    workflow_step_timeout_seconds: float = 120.0
    workflow_max_llm_calls: int = 48
    workflow_use_fake_provider: bool = False
    workflow_openai_max_output_tokens: int = 1600


settings = Settings()
settings.upload_dir.mkdir(parents=True, exist_ok=True)
settings.vision_upload_dir.mkdir(parents=True, exist_ok=True)
settings.document_upload_dir.mkdir(parents=True, exist_ok=True)
if settings.database_url.startswith("sqlite"):
    (Path(__file__).resolve().parent.parent.parent / "database").mkdir(parents=True, exist_ok=True)
