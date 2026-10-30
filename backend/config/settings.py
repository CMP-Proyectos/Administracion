from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    SUPABASE_URL: str = "https://dmndjbpwoycwczqjpqbo.supabase.co"
    SUPABASE_KEY: str = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtbmRqYnB3b3ljd2N6cWpwcWJvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk2NjMxOTYsImV4cCI6MjEwNTIzOTE5Nn0.s97Vqk-G-XaVDHAxyzh_JT1ljzLiygsWje_aaRMtma8"

    class Config:
        env_file = ".env"

settings = Settings()
