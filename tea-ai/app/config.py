from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite:///./tea_ai.db"
    UPLOAD_DIR: str = "./uploads"
    ALLOWED_EXTENSIONS: list = ["jpg", "jpeg", "png"]
    MIN_GOLDEN_FLOWER_SIZE: int = 3
    MAX_GOLDEN_FLOWER_SIZE: int = 30
    MAX_UPLOAD_SIZE_MB: int = 20
    MAX_IMAGE_DIMENSION: int = 1920
    ANALYSIS_TIMEOUT_SECONDS: int = 3

    MIN_HUMIDITY_THRESHOLD: float = 65.0
    MAX_HUMIDITY_THRESHOLD: float = 85.0
    MIN_TEMPERATURE: float = 25.0
    MAX_TEMPERATURE: float = 30.0
    SLOW_GROWTH_SCORE_THRESHOLD: float = 30.0
    HUMIDIFIER_DURATION_SECONDS: int = 300
    AUTO_SPRAY_CHECK_INTERVAL: int = 60

    class Config:
        env_file = ".env"


settings = Settings()
