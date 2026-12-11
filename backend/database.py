from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Gerçek kullanımda PostgreSQL adresi buraya girilecek (Örn: postgresql://user:pass@localhost/analitika)
# Geliştirme kolaylığı için ve anında çalışabilmesi adına SQLite ile başlıyoruz.
SQLALCHEMY_DATABASE_URL = "sqlite:///./analitika.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False} # Sadece SQLite için
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
