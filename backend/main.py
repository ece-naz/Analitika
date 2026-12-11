import os
import re
import uuid
import json
import urllib.request
import urllib.error
import urllib.parse
from collections import Counter
from typing import List, Optional

import jwt
from jwt import PyJWTError
from fastapi import FastAPI, Depends, HTTPException, status, File, UploadFile, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, RedirectResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

import models
import schemas
import auth
from database import engine, get_db, SessionLocal
from eda import analyze_csv, preview_csv_file, preview_notebook_file, preview_text_file

# Tabloları oluştur
models.Base.metadata.create_all(bind=engine)


def run_sqlite_migrations():
    """Mevcut analitika.db şemasını veri kaybetmeden yeni sütunlarla günceller."""
    migrations = [
        ("users", "bio", "TEXT DEFAULT ''"),
        ("users", "github_handle", "VARCHAR DEFAULT ''"),
        ("users", "github_data", "JSON"),
        ("users", "linkedin_url", "VARCHAR DEFAULT ''"),
        ("users", "linkedin_headline", "VARCHAR DEFAULT ''"),
        ("projects", "category", "VARCHAR DEFAULT 'Proje'"),
        ("projects", "tags", "VARCHAR DEFAULT ''"),
        ("projects", "file_url", "VARCHAR DEFAULT ''"),
        ("projects", "eda_stats", "JSON"),
        ("datasets", "description", "TEXT DEFAULT ''"),
    ]
    with engine.connect() as conn:
        for table, column, col_type in migrations:
            try:
                cols = [row[1] for row in conn.execute(text(f"PRAGMA table_info({table})")).fetchall()]
                if column not in cols:
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {col_type}"))
                    conn.commit()
            except Exception:
                pass


def seed_initial_data():
    """Boşsa örnek etkinlikler, takım ilanları ve topluluk sohbet odası ekler."""
    db = SessionLocal()
    try:
        # Sistem kullanıcısı yoksa oluştur
        sys_user = db.query(models.User).filter(models.User.email == "system@analitika.ai").first()
        if not sys_user:
            sys_user = models.User(
                username="Analitika",
                email="system@analitika.ai",
                hashed_password=auth.get_password_hash("analitika2026_system"),
                university="Analitika Topluluk",
                fields_of_interest="AI, Veri Bilimi, Eğitim",
                bio="Veri bilimi ve yapay zeka öğrencileri için resmi topluluk hesabı.",
            )
            db.add(sys_user)
            db.commit()
            db.refresh(sys_user)

        if db.query(models.Event).count() == 0:
            default_events = [
                models.Event(
                    title="TEKNOFEST 2026",
                    event_date="30 Eyl",
                    event_type="Yarışma",
                    host="Şanlıurfa",
                    description="Türkiye'nin en büyük teknoloji ve yapay zeka yarışmaları festivali.",
                    link="https://www.teknofest.org",
                ),
                models.Event(
                    title="TRAI Yapay Zeka Zirvesi",
                    event_date="15 Haz",
                    event_type="Zirve",
                    host="İstanbul",
                    description="Türkiye Yapay Zeka İnisiyatifi yıllık ekosistem buluşması.",
                    link="https://turkiye.ai",
                ),
                models.Event(
                    title="Kaggle WiDS Datathon",
                    event_date="20 Nis",
                    event_type="Yarışma",
                    host="Online / Kaggle",
                    description="Gerçek dünya sağlık ve iklim verileriyle makine öğrenmesi yarışması.",
                    link="https://www.kaggle.com/competitions",
                ),
                models.Event(
                    title="TÜBİTAK 2242 Proje Başvurusu",
                    event_date="15 May",
                    event_type="Deadline",
                    host="Online",
                    description="Üniversite öğrencileri araştırma projeleri yarışması son başvuru tarihi.",
                    link="https://tubitak.gov.tr",
                ),
            ]
            db.add_all(default_events)
            db.commit()

        if db.query(models.TeamListing).count() == 0:
            default_teams = [
                models.TeamListing(
                    user_id=sys_user.id,
                    title="Kaggle: WiDS Datathon Takımı",
                    competition="Kaggle",
                    description="Görüntü işleme ve PyTorch tecrübesi olan 1 takım arkadaşı aranıyor.",
                    needed_roles="Computer Vision, PyTorch",
                    status="Açık",
                ),
                models.TeamListing(
                    user_id=sys_user.id,
                    title="TEKNOFEST Sağlıkta Yapay Zeka",
                    competition="TEKNOFEST 2026",
                    description="Tıbbi görüntü segmentasyonu ve FastAPI backend için öğrenci arkadaşlarla takım kuruyoruz.",
                    needed_roles="Deep Learning, Backend",
                    status="Açık",
                ),
            ]
            db.add_all(default_teams)
            db.commit()

        if db.query(models.ChatGroup).count() == 0:
            default_groups = [
                models.ChatGroup(
                    name="Genel Veri Bilimi Sohbeti",
                    description="Projeler, kütüphaneler, ödevler ve genel yapay zeka sohbet odası.",
                    creator_id=sys_user.id,
                ),
                models.ChatGroup(
                    name="Kaggle & TEKNOFEST Takım Odası",
                    description="Yarışmalar için ekip kurma, strateji ve model paylaşım kanalı.",
                    creator_id=sys_user.id,
                ),
            ]
            db.add_all(default_groups)
            db.commit()
            db.refresh(default_groups[0])

            welcome_msg = models.ChatMessage(
                group_id=default_groups[0].id,
                sender_id=sys_user.id,
                content="Analitika topluluk sohbetine hoş geldiniz! Burada veri bilimi sorularınızı sorabilir ve proje arkadaşı bulabilirsiniz.",
            )
            db.add(welcome_msg)
            db.commit()
    finally:
        db.close()


run_sqlite_migrations()
seed_initial_data()

UPLOAD_DIR = os.path.abspath("uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)
ALLOWED_EXTENSIONS = {".csv", ".json", ".txt", ".md", ".pdf", ".ipynb", ".xlsx", ".parquet", ".png", ".jpg", ".jpeg"}
MAX_UPLOAD_BYTES = 15 * 1024 * 1024  # 15 MB

app = FastAPI(title="Analitika API", description="Veriyi Analiz Et, Geleceği Modelle")

allowed_origins = os.getenv("ANALITIKA_CORS_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="auth/login", auto_error=False)


def _decode_user_from_token(token: Optional[str], db: Session) -> Optional[models.User]:
    if not token:
        return None
    try:
        payload = jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        email: str = payload.get("sub")
        if not email:
            return None
        return db.query(models.User).filter(models.User.email == email).first()
    except PyJWTError:
        return None


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> models.User:
    user = _decode_user_from_token(token, db)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Geçersiz kimlik bilgileri",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def get_optional_user(token: Optional[str] = Depends(oauth2_scheme_optional), db: Session = Depends(get_db)) -> Optional[models.User]:
    return _decode_user_from_token(token, db)


def _safe_upload_path(file_id: str) -> str:
    safe_name = os.path.basename(file_id)
    if not safe_name or safe_name != file_id or ".." in file_id:
        raise HTTPException(status_code=400, detail="Geçersiz dosya adı")
    full_path = os.path.abspath(os.path.join(UPLOAD_DIR, safe_name))
    if not full_path.startswith(UPLOAD_DIR):
        raise HTTPException(status_code=400, detail="Geçersiz dosya yolu")
    return full_path


def _notify(db: Session, user_id: int, actor_id: Optional[int], notif_type: str, message: str):
    if not user_id or user_id == actor_id:
        return
    db.add(models.Notification(user_id=user_id, actor_id=actor_id, notif_type=notif_type, message=message))


def _serialize_project(project: models.Project, current_user: Optional[models.User] = None) -> schemas.ProjectResponse:
    likes_count = len(project.likes) if project.likes else 0
    comments_count = len(project.comments) if project.comments else 0
    liked_by_me = False
    bookmarked_by_me = False
    if current_user and project.likes:
        liked_by_me = any(like.user_id == current_user.id for like in project.likes)
    if current_user and project.bookmarks:
        bookmarked_by_me = any(b.user_id == current_user.id for b in project.bookmarks)

    # Eski gönderilerdeki açıklama içi dosya linkini geriye dönük yakala
    file_url = project.file_url or ""
    if not file_url and project.description:
        m = re.search(r"\[Eklenen Veri Seti / Dosya: (uploads/[^\]]+)\]", project.description)
        if m:
            file_url = m.group(1)

    return schemas.ProjectResponse(
        id=project.id,
        user_id=project.user_id,
        title=project.title,
        description=project.description,
        github_url=project.github_url or "",
        category=project.category or "Proje",
        tags=project.tags or "",
        file_url=file_url,
        eda_stats=project.eda_stats,
        created_at=project.created_at,
        owner=project.owner,
        likes_count=likes_count,
        comments_count=comments_count,
        liked_by_me=liked_by_me,
        bookmarked_by_me=bookmarked_by_me,
    )


# ==================== AUTH & USERS ====================

@app.post("/auth/register", response_model=schemas.UserResponse)
def register(user: schemas.UserCreate, db: Session = Depends(get_db)):
    if db.query(models.User).filter(models.User.email == user.email).first():
        raise HTTPException(status_code=400, detail="Bu e-posta adresi sistemde zaten kayıtlı.")
    if db.query(models.User).filter(models.User.username == user.username).first():
        raise HTTPException(status_code=400, detail="Bu kullanıcı adı sistemde zaten kayıtlı. Lütfen farklı bir isim deneyin.")

    new_user = models.User(
        username=user.username.strip(),
        email=user.email.strip().lower(),
        hashed_password=auth.get_password_hash(user.password),
        university=user.university or "",
        fields_of_interest=user.fields_of_interest or "",
        avatar_url=user.avatar_url or "",
        bio=user.bio or "",
        github_handle=user.github_handle or "",
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@app.post("/auth/login", response_model=schemas.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    email = form_data.username.strip().lower()
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Kullanıcı e-posta adresi veya şifre hatalı",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = auth.create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer", "user": user}


@app.get("/auth/me", response_model=schemas.UserResponse)
def get_me(current_user: models.User = Depends(get_current_user)):
    return current_user


@app.put("/auth/me", response_model=schemas.UserResponse)
def update_me(payload: schemas.UserUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if payload.username and payload.username.strip() != current_user.username:
        exists = db.query(models.User).filter(models.User.username == payload.username.strip()).first()
        if exists:
            raise HTTPException(status_code=400, detail="Bu kullanıcı adı zaten kullanılıyor.")
        current_user.username = payload.username.strip()
    if payload.university is not None:
        current_user.university = payload.university
    if payload.fields_of_interest is not None:
        current_user.fields_of_interest = payload.fields_of_interest
    if payload.bio is not None:
        current_user.bio = payload.bio
    if payload.github_handle is not None:
        current_user.github_handle = payload.github_handle
    if payload.linkedin_url is not None:
        current_user.linkedin_url = payload.linkedin_url
    if payload.linkedin_headline is not None:
        current_user.linkedin_headline = payload.linkedin_headline
    if payload.avatar_url is not None:
        current_user.avatar_url = payload.avatar_url

    db.commit()
    db.refresh(current_user)
    return current_user


@app.put("/auth/password")
def change_password(
    payload: schemas.PasswordChangeRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if not auth.verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Mevcut şifreniz hatalı.")
    if len(payload.new_password) < 6:
        raise HTTPException(status_code=400, detail="Yeni şifre en az 6 karakter olmalıdır.")
    current_user.hashed_password = auth.get_password_hash(payload.new_password)
    db.commit()
    return {"message": "Şifreniz başarıyla güncellendi."}


@app.get("/notifications", response_model=List[schemas.NotificationResponse])
def get_notifications(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return (
        db.query(models.Notification)
        .filter(models.Notification.user_id == current_user.id)
        .order_by(models.Notification.created_at.desc())
        .limit(30)
        .all()
    )


@app.post("/notifications/read-all")
def mark_notifications_read(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    db.query(models.Notification).filter(
        models.Notification.user_id == current_user.id, models.Notification.is_read == False
    ).update({"is_read": True})
    db.commit()
    return {"message": "Tüm bildirimler okundu işaretlendi."}


# ==================== GITHUB & LINKEDIN INTEGRATIONS ====================

def _extract_github_username(raw: str) -> str:
    val = (raw or "").strip().rstrip("/")
    val = re.sub(r"^https?://(www\.)?github\.com/", "", val, flags=re.IGNORECASE)
    val = val.lstrip("@").split("/")[0].strip()
    if not re.match(r"^[a-zA-Z0-9-]{1,39}$", val):
        raise HTTPException(status_code=400, detail="Geçerli bir GitHub kullanıcı adı veya profil linki giriniz.")
    return val


def _normalize_linkedin_url(raw: str) -> str:
    val = (raw or "").strip()
    if not val:
        raise HTTPException(status_code=400, detail="LinkedIn profil linki veya kullanıcı adı boş olamaz.")
    if "linkedin.com" not in val.lower():
        slug = val.lstrip("@/").strip()
        if not re.match(r"^[a-zA-Z0-9._-]{2,100}$", slug):
            raise HTTPException(status_code=400, detail="Geçerli bir LinkedIn kullanıcı adı veya URL giriniz.")
        return f"https://www.linkedin.com/in/{slug}"
    if not val.startswith("http"):
        val = f"https://{val}"
    return val


def _fetch_github_public_profile(username: str) -> dict:
    headers = {"User-Agent": "Analitika-App", "Accept": "application/vnd.github+json"}
    profile_data = {
        "login": username,
        "html_url": f"https://github.com/{username}",
        "avatar_url": "",
        "name": username,
        "bio": "",
        "followers": 0,
        "public_repos": 0,
        "repos": [],
        "synced": False,
    }
    try:
        req = urllib.request.Request(f"https://api.github.com/users/{urllib.parse.quote(username)}", headers=headers)
        with urllib.request.urlopen(req, timeout=5) as resp:
            u = json.loads(resp.read().decode("utf-8"))
            profile_data.update({
                "login": u.get("login", username),
                "html_url": u.get("html_url", f"https://github.com/{username}"),
                "avatar_url": u.get("avatar_url") or "",
                "name": u.get("name") or u.get("login", username),
                "bio": u.get("bio") or "",
                "followers": u.get("followers", 0),
                "public_repos": u.get("public_repos", 0),
                "synced": True,
            })

        req_repos = urllib.request.Request(
            f"https://api.github.com/users/{urllib.parse.quote(username)}/repos?sort=updated&per_page=6",
            headers=headers,
        )
        with urllib.request.urlopen(req_repos, timeout=5) as resp:
            repos = json.loads(resp.read().decode("utf-8"))
            profile_data["repos"] = [
                {
                    "name": r.get("name", ""),
                    "html_url": r.get("html_url", ""),
                    "description": r.get("description") or "",
                    "language": r.get("language") or "",
                    "stargazers_count": r.get("stargazers_count", 0),
                }
                for r in repos
                if isinstance(r, dict)
            ]
    except Exception:
        # Çevrimdışı veya rate-limit durumunda bağlantıyı yine de kaydet
        pass
    return profile_data


@app.get("/auth/oauth/config")
def get_oauth_config():
    return {
        "github_oauth_enabled": bool(os.getenv("GITHUB_CLIENT_ID") and os.getenv("GITHUB_CLIENT_SECRET")),
        "linkedin_oauth_enabled": bool(os.getenv("LINKEDIN_CLIENT_ID") and os.getenv("LINKEDIN_CLIENT_SECRET")),
    }


@app.get("/auth/oauth/{provider}")
def start_oauth(provider: str):
    if provider == "github":
        client_id = os.getenv("GITHUB_CLIENT_ID")
        if not client_id:
            raise HTTPException(status_code=400, detail="GITHUB_CLIENT_ID tanımlı değil. Hızlı GitHub bağlantısını kullanabilirsiniz.")
        redirect_uri = os.getenv("GITHUB_REDIRECT_URI", "http://127.0.0.1:8000/auth/oauth/github/callback")
        url = (
            f"https://github.com/login/oauth/authorize?client_id={urllib.parse.quote(client_id)}"
            f"&redirect_uri={urllib.parse.quote(redirect_uri)}&scope=read:user%20user:email"
        )
        return RedirectResponse(url)
    elif provider == "linkedin":
        client_id = os.getenv("LINKEDIN_CLIENT_ID")
        if not client_id:
            raise HTTPException(status_code=400, detail="LINKEDIN_CLIENT_ID tanımlı değil. Hızlı LinkedIn bağlantısını kullanabilirsiniz.")
        redirect_uri = os.getenv("LINKEDIN_REDIRECT_URI", "http://127.0.0.1:8000/auth/oauth/linkedin/callback")
        url = (
            f"https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id={urllib.parse.quote(client_id)}"
            f"&redirect_uri={urllib.parse.quote(redirect_uri)}&scope=openid%20profile%20email"
        )
        return RedirectResponse(url)
    raise HTTPException(status_code=404, detail="Desteklenmeyen sağlayıcı")


@app.get("/auth/oauth/{provider}/callback")
def oauth_callback(provider: str, code: str = Query(...), db: Session = Depends(get_db)):
    """Gerçek OAuth2 token değişim callback ucu (GITHUB_CLIENT_SECRET / LINKEDIN_CLIENT_SECRET tanımlıysa çalışır)."""
    if provider == "github":
        client_id = os.getenv("GITHUB_CLIENT_ID")
        client_secret = os.getenv("GITHUB_CLIENT_SECRET")
        if not client_id or not client_secret:
            raise HTTPException(status_code=400, detail="GitHub OAuth ortam değişkenleri eksik.")
        data = urllib.parse.urlencode({"client_id": client_id, "client_secret": client_secret, "code": code}).encode()
        req = urllib.request.Request(
            "https://github.com/login/oauth/access_token",
            data=data,
            headers={"Accept": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            tok_data = json.loads(resp.read().decode("utf-8"))
        gh_token = tok_data.get("access_token")
        if not gh_token:
            raise HTTPException(status_code=400, detail="GitHub token alınamadı.")
        u_req = urllib.request.Request(
            "https://api.github.com/user",
            headers={"Authorization": f"Bearer {gh_token}", "User-Agent": "Analitika-App"},
        )
        with urllib.request.urlopen(u_req, timeout=8) as resp:
            gh_user_info = json.loads(resp.read().decode("utf-8"))
        tok = social_quick_login(
            schemas.SocialQuickLoginRequest(
                provider="github",
                handle_or_url=gh_user_info.get("login", ""),
                email=gh_user_info.get("email") or "",
                username=gh_user_info.get("name") or gh_user_info.get("login", ""),
            ),
            db,
        )
        return RedirectResponse(f"/?oauth_token={urllib.parse.quote(tok['access_token'])}")
    elif provider == "linkedin":
        client_id = os.getenv("LINKEDIN_CLIENT_ID")
        client_secret = os.getenv("LINKEDIN_CLIENT_SECRET")
        redirect_uri = os.getenv("LINKEDIN_REDIRECT_URI", "http://127.0.0.1:8000/auth/oauth/linkedin/callback")
        if not client_id or not client_secret:
            raise HTTPException(status_code=400, detail="LinkedIn OAuth ortam değişkenleri eksik.")
        data = urllib.parse.urlencode({
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": redirect_uri,
            "client_id": client_id,
            "client_secret": client_secret,
        }).encode()
        req = urllib.request.Request(
            "https://www.linkedin.com/oauth/v2/accessToken",
            data=data,
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            tok_data = json.loads(resp.read().decode("utf-8"))
        li_token = tok_data.get("access_token")
        if not li_token:
            raise HTTPException(status_code=400, detail="LinkedIn token alınamadı.")
        u_req = urllib.request.Request(
            "https://api.linkedin.com/v2/userinfo",
            headers={"Authorization": f"Bearer {li_token}"},
        )
        with urllib.request.urlopen(u_req, timeout=8) as resp:
            li_info = json.loads(resp.read().decode("utf-8"))
        tok = social_quick_login(
            schemas.SocialQuickLoginRequest(
                provider="linkedin",
                handle_or_url=li_info.get("sub", "linkedin-user"),
                email=li_info.get("email") or "",
                username=li_info.get("name") or "",
            ),
            db,
        )
        return RedirectResponse(f"/?oauth_token={urllib.parse.quote(tok['access_token'])}")
    raise HTTPException(status_code=404, detail="Desteklenmeyen sağlayıcı")


@app.post("/auth/social-login", response_model=schemas.Token)
def social_quick_login(payload: schemas.SocialQuickLoginRequest, db: Session = Depends(get_db)):
    """GitHub veya LinkedIn hesabı ile tek adımda bağlanıp giriş yapma (OAuth anahtarı gerekmeden de çalışır)."""
    provider = payload.provider.lower().strip()
    if provider not in ("github", "linkedin"):
        raise HTTPException(status_code=400, detail="Desteklenmeyen sağlayıcı.")

    if provider == "github":
        gh_user = _extract_github_username(payload.handle_or_url)
        gh_data = _fetch_github_public_profile(gh_user)
        user = db.query(models.User).filter(models.User.github_handle == gh_user).first()
        if not user and payload.email:
            user = db.query(models.User).filter(models.User.email == payload.email.strip().lower()).first()
        if not user:
            email = (payload.email or f"{gh_user.lower()}@github.analitika.local").strip().lower()
            base_name = (payload.username or gh_data.get("name") or gh_user).strip()
            unique_name = base_name
            if db.query(models.User).filter(models.User.username == unique_name).first():
                unique_name = f"{base_name}_{uuid.uuid4().hex[:4]}"
            user = models.User(
                username=unique_name,
                email=email,
                hashed_password=auth.get_password_hash(uuid.uuid4().hex),
                university=payload.university or "GitHub Topluluğu",
                fields_of_interest="Open Source, Veri Bilimi",
                bio=gh_data.get("bio") or "",
                avatar_url=gh_data.get("avatar_url") or "",
                github_handle=gh_user,
                github_data=gh_data,
            )
            db.add(user)
        else:
            user.github_handle = gh_user
            user.github_data = gh_data
        db.commit()
        db.refresh(user)
    else:
        li_url = _normalize_linkedin_url(payload.handle_or_url)
        slug = li_url.rstrip("/").split("/")[-1]
        user = db.query(models.User).filter(models.User.linkedin_url == li_url).first()
        if not user and payload.email:
            user = db.query(models.User).filter(models.User.email == payload.email.strip().lower()).first()
        if not user:
            email = (payload.email or f"{slug.lower()}@linkedin.analitika.local").strip().lower()
            base_name = (payload.username or slug.replace("-", " ").title()).strip()
            unique_name = base_name
            if db.query(models.User).filter(models.User.username == unique_name).first():
                unique_name = f"{base_name}_{uuid.uuid4().hex[:4]}"
            user = models.User(
                username=unique_name,
                email=email,
                hashed_password=auth.get_password_hash(uuid.uuid4().hex),
                university=payload.university or "LinkedIn Ağı",
                fields_of_interest="Veri Bilimi, Yapay Zeka",
                linkedin_url=li_url,
            )
            db.add(user)
        else:
            user.linkedin_url = li_url
        db.commit()
        db.refresh(user)

    access_token = auth.create_access_token(data={"sub": user.email})
    return {"access_token": access_token, "token_type": "bearer", "user": user}


@app.post("/auth/connect/github", response_model=schemas.UserResponse)
def connect_github(
    payload: schemas.GitHubConnectRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    gh_user = _extract_github_username(payload.github_handle)
    gh_data = _fetch_github_public_profile(gh_user)
    current_user.github_handle = gh_user
    current_user.github_data = gh_data
    if not current_user.bio and gh_data.get("bio"):
        current_user.bio = gh_data["bio"]
    db.commit()
    db.refresh(current_user)
    return current_user


@app.put("/auth/password")
def change_password(
    payload: schemas.PasswordChangeRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if not auth.verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Mevcut şifreniz hatalı.")
    if len(payload.new_password) < 6:
        raise HTTPException(status_code=400, detail="Yeni şifre en az 6 karakter olmalıdır.")
    current_user.hashed_password = auth.get_password_hash(payload.new_password)
    db.commit()
    return {"message": "Şifreniz başarıyla güncellendi."}


@app.get("/notifications", response_model=List[schemas.NotificationResponse])
def get_notifications(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return (
        db.query(models.Notification)
        .filter(models.Notification.user_id == current_user.id)
        .order_by(models.Notification.created_at.desc())
        .limit(30)
        .all()
    )


@app.post("/notifications/read-all")
def mark_notifications_read(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    db.query(models.Notification).filter(
        models.Notification.user_id == current_user.id, models.Notification.is_read == False
    ).update({"is_read": True})
    db.commit()
    return {"message": "Tüm bildirimler okundu işaretlendi."}


@app.post("/auth/connect/linkedin", response_model=schemas.UserResponse)
def connect_linkedin(
    payload: schemas.LinkedInConnectRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    li_url = _normalize_linkedin_url(payload.linkedin_url)
    current_user.linkedin_url = li_url
    current_user.linkedin_headline = (payload.linkedin_headline or "").strip()
    db.commit()
    db.refresh(current_user)
    return current_user


@app.put("/auth/password")
def change_password(
    payload: schemas.PasswordChangeRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if not auth.verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Mevcut şifreniz hatalı.")
    if len(payload.new_password) < 6:
        raise HTTPException(status_code=400, detail="Yeni şifre en az 6 karakter olmalıdır.")
    current_user.hashed_password = auth.get_password_hash(payload.new_password)
    db.commit()
    return {"message": "Şifreniz başarıyla güncellendi."}


@app.get("/notifications", response_model=List[schemas.NotificationResponse])
def get_notifications(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return (
        db.query(models.Notification)
        .filter(models.Notification.user_id == current_user.id)
        .order_by(models.Notification.created_at.desc())
        .limit(30)
        .all()
    )


@app.post("/notifications/read-all")
def mark_notifications_read(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    db.query(models.Notification).filter(
        models.Notification.user_id == current_user.id, models.Notification.is_read == False
    ).update({"is_read": True})
    db.commit()
    return {"message": "Tüm bildirimler okundu işaretlendi."}


@app.delete("/auth/connect/{provider}", response_model=schemas.UserResponse)
def disconnect_social(
    provider: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    p = provider.lower().strip()
    if p == "github":
        current_user.github_handle = ""
        current_user.github_data = None
    elif p == "linkedin":
        current_user.linkedin_url = ""
        current_user.linkedin_headline = ""
    else:
        raise HTTPException(status_code=400, detail="Geçersiz sağlayıcı")
    db.commit()
    db.refresh(current_user)
    return current_user


@app.put("/auth/password")
def change_password(
    payload: schemas.PasswordChangeRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if not auth.verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Mevcut şifreniz hatalı.")
    if len(payload.new_password) < 6:
        raise HTTPException(status_code=400, detail="Yeni şifre en az 6 karakter olmalıdır.")
    current_user.hashed_password = auth.get_password_hash(payload.new_password)
    db.commit()
    return {"message": "Şifreniz başarıyla güncellendi."}


@app.get("/notifications", response_model=List[schemas.NotificationResponse])
def get_notifications(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return (
        db.query(models.Notification)
        .filter(models.Notification.user_id == current_user.id)
        .order_by(models.Notification.created_at.desc())
        .limit(30)
        .all()
    )


@app.post("/notifications/read-all")
def mark_notifications_read(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    db.query(models.Notification).filter(
        models.Notification.user_id == current_user.id, models.Notification.is_read == False
    ).update({"is_read": True})
    db.commit()
    return {"message": "Tüm bildirimler okundu işaretlendi."}


@app.get("/users/{user_id}", response_model=schemas.UserProfileResponse)
def get_user_profile(user_id: int, db: Session = Depends(get_db), current_user: Optional[models.User] = Depends(get_optional_user)):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")

    projects = (
        db.query(models.Project)
        .filter(models.Project.user_id == user_id)
        .order_by(models.Project.created_at.desc())
        .all()
    )
    datasets_count = db.query(models.Dataset).filter(models.Dataset.user_id == user_id).count()
    total_likes = sum(len(p.likes) for p in projects)

    return schemas.UserProfileResponse(
        user=user,
        projects_count=len(projects),
        datasets_count=datasets_count,
        total_likes_received=total_likes,
        projects=[_serialize_project(p, current_user) for p in projects],
    )


# ==================== FEED / PROJECTS ====================

@app.get("/feed", response_model=List[schemas.ProjectResponse])
def get_feed(
    category: Optional[str] = Query(default=None),
    tag: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    user_id: Optional[int] = Query(default=None),
    bookmarked_only: bool = Query(default=False),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: Optional[models.User] = Depends(get_optional_user),
):
    query = db.query(models.Project)
    if user_id:
        query = query.filter(models.Project.user_id == user_id)
    if category and category != "Tümü":
        query = query.filter(models.Project.category == category)
    if bookmarked_only:
        if not current_user:
            return []
        bookmarked_ids = [
            b.project_id for b in db.query(models.ProjectBookmark).filter(models.ProjectBookmark.user_id == current_user.id).all()
        ]
        if not bookmarked_ids:
            return []
        query = query.filter(models.Project.id.in_(bookmarked_ids))

    projects = query.order_by(models.Project.created_at.desc()).all()

    if tag:
        tl = tag.lower().strip("#")
        projects = [
            p for p in projects
            if tl in (p.tags or "").lower() or tl in (p.title or "").lower() or tl in (p.description or "").lower()
        ]
    if search:
        sl = search.lower()
        projects = [
            p for p in projects
            if sl in (p.title or "").lower()
            or sl in (p.description or "").lower()
            or sl in (p.tags or "").lower()
            or sl in (p.owner.username or "").lower()
            or sl in (p.owner.university or "").lower()
        ]

    sliced = projects[skip : skip + limit]
    return [_serialize_project(p, current_user) for p in sliced]


@app.post("/feed", response_model=schemas.ProjectResponse)
def create_project(
    project: schemas.ProjectBase,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    eda_stats = None
    if project.file_url and project.file_url.startswith("uploads/"):
        file_id = project.file_url.split("uploads/", 1)[1]
        try:
            full_path = _safe_upload_path(file_id)
            eda_stats = analyze_csv(full_path)
        except HTTPException:
            eda_stats = None

    new_project = models.Project(
        title=project.title.strip(),
        description=project.description.strip(),
        github_url=(project.github_url or "").strip(),
        category=project.category or "Proje",
        tags=(project.tags or "").strip(),
        file_url=(project.file_url or "").strip(),
        eda_stats=eda_stats,
        user_id=current_user.id,
    )
    db.add(new_project)
    db.commit()
    db.refresh(new_project)
    return _serialize_project(new_project, current_user)


@app.put("/feed/{project_id}", response_model=schemas.ProjectResponse)
def update_project(
    project_id: int,
    payload: schemas.ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    proj = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=404, detail="Proje bulunamadı")
    if proj.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Başkasının projesini düzenleyemezsiniz.")

    if payload.title is not None:
        proj.title = payload.title.strip()
    if payload.description is not None:
        proj.description = payload.description.strip()
    if payload.github_url is not None:
        proj.github_url = payload.github_url.strip()
    if payload.category is not None:
        proj.category = payload.category
    if payload.tags is not None:
        proj.tags = payload.tags.strip()
    if payload.file_url is not None and payload.file_url != proj.file_url:
        proj.file_url = payload.file_url.strip()
        if proj.file_url.startswith("uploads/"):
            file_id = proj.file_url.split("uploads/", 1)[1]
            try:
                proj.eda_stats = analyze_csv(_safe_upload_path(file_id))
            except HTTPException:
                pass

    db.commit()
    db.refresh(proj)
    return _serialize_project(proj, current_user)


@app.delete("/feed/{project_id}")
def delete_project(project_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    proj = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=404, detail="Proje bulunamadı")
    if proj.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Başkasının projesini silemezsiniz.")

    db.delete(proj)
    db.commit()
    return {"message": "Silindi"}


# ==================== LIKES & COMMENTS ====================

@app.post("/feed/{project_id}/like")
def toggle_like(project_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    proj = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=404, detail="Proje bulunamadı")

    existing = (
        db.query(models.ProjectLike)
        .filter(models.ProjectLike.project_id == project_id, models.ProjectLike.user_id == current_user.id)
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()
        liked = False
    else:
        db.add(models.ProjectLike(project_id=project_id, user_id=current_user.id))
        _notify(db, proj.user_id, current_user.id, "like", f"{current_user.username}, '{proj.title}' paylaşımınızı beğendi.")
        db.commit()
        liked = True

    likes_count = db.query(models.ProjectLike).filter(models.ProjectLike.project_id == project_id).count()
    return {"liked": liked, "likes_count": likes_count}


@app.post("/feed/{project_id}/bookmark")
def toggle_bookmark(project_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    proj = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=404, detail="Proje bulunamadı")

    existing = (
        db.query(models.ProjectBookmark)
        .filter(models.ProjectBookmark.project_id == project_id, models.ProjectBookmark.user_id == current_user.id)
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()
        return {"bookmarked": False}
    db.add(models.ProjectBookmark(project_id=project_id, user_id=current_user.id))
    db.commit()
    return {"bookmarked": True}


@app.get("/feed/{project_id}/comments", response_model=List[schemas.CommentResponse])
def get_comments(project_id: int, db: Session = Depends(get_db)):
    return (
        db.query(models.ProjectComment)
        .filter(models.ProjectComment.project_id == project_id)
        .order_by(models.ProjectComment.created_at.asc())
        .all()
    )


@app.post("/feed/{project_id}/comments", response_model=schemas.CommentResponse)
def add_comment(
    project_id: int,
    payload: schemas.CommentCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    proj = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=404, detail="Proje bulunamadı")
    content = payload.content.strip()
    if not content:
        raise HTTPException(status_code=400, detail="Yorum boş olamaz.")

    comment = models.ProjectComment(project_id=project_id, user_id=current_user.id, content=content)
    db.add(comment)
    _notify(db, proj.user_id, current_user.id, "comment", f"{current_user.username}, '{proj.title}' paylaşımınıza yorum yaptı.")
    db.commit()
    db.refresh(comment)
    return comment


@app.delete("/comments/{comment_id}")
def delete_comment(comment_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    comment = db.query(models.ProjectComment).filter(models.ProjectComment.id == comment_id).first()
    if not comment:
        raise HTTPException(status_code=404, detail="Yorum bulunamadı")
    if comment.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Başkasının yorumunu silemezsiniz.")
    db.delete(comment)
    db.commit()
    return {"message": "Yorum silindi"}


# ==================== FILE UPLOAD, DOWNLOAD & CSV EDA ====================

@app.post("/upload")
async def upload_file(file: UploadFile = File(...), current_user: models.User = Depends(get_current_user)):
    original_name = os.path.basename(file.filename or "dosya")
    _, ext = os.path.splitext(original_name.lower())
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Desteklenmeyen dosya türü ({ext}). İzin verilenler: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    content = await file.read()
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="Dosya boyutu en fazla 15 MB olabilir.")

    safe_clean_name = re.sub(r"[^a-zA-Z0-9._-]", "_", original_name)
    unique_name = f"{current_user.id}_{uuid.uuid4().hex[:8]}_{safe_clean_name}"
    file_path = os.path.join(UPLOAD_DIR, unique_name)

    with open(file_path, "wb") as f:
        f.write(content)

    eda_stats = analyze_csv(file_path) if ext == ".csv" else None
    return {
        "info": "Yüklendi",
        "file_url": f"uploads/{unique_name}",
        "filename": original_name,
        "size_bytes": len(content),
        "eda_stats": eda_stats,
    }


@app.get("/preview/{file_id}")
def preview_file(file_id: str):
    file_path = _safe_upload_path(file_id)
    if not os.path.isfile(file_path):
        raise HTTPException(status_code=404, detail="Dosya bulunamadı")

    lower = file_path.lower()
    try:
        if lower.endswith(".csv"):
            preview = preview_csv_file(file_path, limit=15)
            preview["eda_stats"] = analyze_csv(file_path)
            return preview
        if lower.endswith(".ipynb"):
            return preview_notebook_file(file_path, max_cells=20)
        if lower.endswith((".md", ".txt", ".json")):
            return preview_text_file(file_path, max_chars=6000)
        return {
            "type": "unsupported",
            "headers": [],
            "rows": [["Bu dosya türü için satır içi önizleme desteklenmiyor; indirme butonunu kullanabilirsiniz."]],
            "eda_stats": None,
        }
    except Exception as e:
        return {"type": "error", "headers": [], "rows": [[f"Önizleme hatası: {str(e)}"]], "eda_stats": None}


@app.get("/uploads/{file_id}")
def download_uploaded_file(file_id: str):
    file_path = _safe_upload_path(file_id)
    if not os.path.isfile(file_path):
        raise HTTPException(status_code=404, detail="Dosya bulunamadı")
    return FileResponse(file_path, filename=os.path.basename(file_path))


# ==================== DATASETS (EĞİTİM & VERİ HAVUZU) ====================

@app.get("/datasets", response_model=List[schemas.DatasetResponse])
def get_datasets(category: Optional[str] = Query(default=None), db: Session = Depends(get_db)):
    q = db.query(models.Dataset)
    if category and category != "Tümü":
        q = q.filter(models.Dataset.category == category)
    return q.order_by(models.Dataset.created_at.desc()).all()


@app.post("/datasets", response_model=schemas.DatasetResponse)
def create_dataset(
    payload: schemas.DatasetCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    eda_stats = None
    if payload.file_url.startswith("uploads/"):
        file_id = payload.file_url.split("uploads/", 1)[1]
        try:
            eda_stats = analyze_csv(_safe_upload_path(file_id))
        except HTTPException:
            eda_stats = None

    ds = models.Dataset(
        user_id=current_user.id,
        name=payload.name.strip(),
        description=(payload.description or "").strip(),
        category=payload.category or "Genel",
        file_url=payload.file_url,
        eda_stats=eda_stats,
    )
    db.add(ds)
    db.commit()
    db.refresh(ds)
    return ds


@app.delete("/datasets/{dataset_id}")
def delete_dataset(dataset_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    ds = db.query(models.Dataset).filter(models.Dataset.id == dataset_id).first()
    if not ds:
        raise HTTPException(status_code=404, detail="Veri seti bulunamadı")
    if ds.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Başkasının veri setini silemezsiniz.")
    db.delete(ds)
    db.commit()
    return {"message": "Veri seti silindi"}


# ==================== TEAMS & CHAT (KAGGLE & TAKIM) ====================

@app.get("/teams", response_model=List[schemas.TeamListingResponse])
def get_teams(db: Session = Depends(get_db), current_user: Optional[models.User] = Depends(get_optional_user)):
    items = db.query(models.TeamListing).order_by(models.TeamListing.created_at.desc()).all()
    result = []
    for t in items:
        apps = t.applications or []
        result.append(
            schemas.TeamListingResponse(
                id=t.id,
                user_id=t.user_id,
                title=t.title,
                competition=t.competition,
                description=t.description,
                needed_roles=t.needed_roles,
                status=t.status,
                created_at=t.created_at,
                owner=t.owner,
                applications_count=len(apps),
                applied_by_me=bool(current_user and any(a.user_id == current_user.id for a in apps)),
            )
        )
    return result


@app.post("/teams/{team_id}/apply", response_model=schemas.TeamApplicationResponse)
def apply_to_team(
    team_id: int,
    payload: schemas.TeamApplyRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    team = db.query(models.TeamListing).filter(models.TeamListing.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail="Takım ilanı bulunamadı")
    existing = (
        db.query(models.TeamApplication)
        .filter(models.TeamApplication.team_id == team_id, models.TeamApplication.user_id == current_user.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Bu takım ilanına zaten başvurdunuz.")
    app_row = models.TeamApplication(team_id=team_id, user_id=current_user.id, message=(payload.message or "").strip())
    db.add(app_row)
    _notify(db, team.user_id, current_user.id, "team_apply", f"{current_user.username}, '{team.title}' takım ilanınıza başvurdu.")
    db.commit()
    db.refresh(app_row)
    return app_row


@app.get("/teams/{team_id}/applications", response_model=List[schemas.TeamApplicationResponse])
def get_team_applications(team_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    return (
        db.query(models.TeamApplication)
        .filter(models.TeamApplication.team_id == team_id)
        .order_by(models.TeamApplication.created_at.desc())
        .all()
    )


@app.post("/teams", response_model=schemas.TeamListingResponse)
def create_team_listing(
    payload: schemas.TeamListingCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    item = models.TeamListing(
        user_id=current_user.id,
        title=payload.title.strip(),
        competition=(payload.competition or "Genel").strip(),
        description=payload.description.strip(),
        needed_roles=(payload.needed_roles or "").strip(),
        status="Açık",
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@app.delete("/teams/{team_id}")
def delete_team_listing(team_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    item = db.query(models.TeamListing).filter(models.TeamListing.id == team_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="İlan bulunamadı")
    if item.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Başkasının ilanını silemezsiniz.")
    db.delete(item)
    db.commit()
    return {"message": "İlan silindi"}


@app.get("/groups", response_model=List[schemas.ChatGroupResponse])
def get_chat_groups(db: Session = Depends(get_db)):
    groups = db.query(models.ChatGroup).order_by(models.ChatGroup.created_at.asc()).all()
    return [
        schemas.ChatGroupResponse(
            id=g.id,
            name=g.name,
            description=g.description or "",
            creator_id=g.creator_id,
            created_at=g.created_at,
            message_count=len(g.messages) if g.messages else 0,
        )
        for g in groups
    ]


@app.post("/groups", response_model=schemas.ChatGroupResponse)
def create_chat_group(
    payload: schemas.ChatGroupCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    group = models.ChatGroup(
        name=payload.name.strip(),
        description=(payload.description or "").strip(),
        creator_id=current_user.id,
    )
    db.add(group)
    db.commit()
    db.refresh(group)
    return schemas.ChatGroupResponse(
        id=group.id,
        name=group.name,
        description=group.description,
        creator_id=group.creator_id,
        created_at=group.created_at,
        message_count=0,
    )


@app.get("/groups/{group_id}/messages", response_model=List[schemas.ChatMessageResponse])
def get_group_messages(group_id: int, db: Session = Depends(get_db)):
    return (
        db.query(models.ChatMessage)
        .filter(models.ChatMessage.group_id == group_id)
        .order_by(models.ChatMessage.timestamp.asc())
        .limit(100)
        .all()
    )


@app.post("/groups/{group_id}/messages", response_model=schemas.ChatMessageResponse)
def post_group_message(
    group_id: int,
    payload: schemas.ChatMessageCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    group = db.query(models.ChatGroup).filter(models.ChatGroup.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Grup bulunamadı")
    content = payload.content.strip()
    if not content:
        raise HTTPException(status_code=400, detail="Mesaj boş olamaz.")

    msg = models.ChatMessage(group_id=group_id, sender_id=current_user.id, content=content)
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg


# ==================== EVENTS & TRENDS ====================

@app.get("/events", response_model=List[schemas.EventResponse])
def get_events(db: Session = Depends(get_db)):
    return db.query(models.Event).order_by(models.Event.id.desc()).all()


@app.post("/events", response_model=schemas.EventResponse)
def create_event(
    payload: schemas.EventCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    ev = models.Event(
        title=payload.title.strip(),
        event_date=payload.event_date.strip(),
        event_type=payload.event_type or "Yarışma",
        host=(payload.host or "Online").strip(),
        description=(payload.description or "").strip(),
        link=(payload.link or "").strip(),
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)
    return ev


@app.get("/trends")
def get_trends(db: Session = Depends(get_db)):
    projects = db.query(models.Project).all()
    counter = Counter()
    for p in projects:
        if p.tags:
            for t in p.tags.split(","):
                clean = t.strip().lstrip("#")
                if clean:
                    counter[clean] += 1
        # Kategori/anahtar kelimelerden yedek trend çıkar
        title_lower = (p.title or "").lower()
        for kw, label in [
            ("teknofest", "TEKNOFEST 2026"),
            ("kaggle", "Kaggle"),
            ("llm", "LLM"),
            ("rag", "RAG"),
            ("nlp", "NLP"),
            ("machine learning", "Machine Learning"),
            ("deep learning", "Deep Learning"),
            ("tübitak", "TÜBİTAK 2242"),
        ]:
            if kw in title_lower:
                counter[label] += 1

    if not counter:
        return [
            {"name": "LLM", "posts": 1},
            {"name": "TEKNOFEST 2026", "posts": 1},
            {"name": "Kaggle", "posts": 1},
            {"name": "Machine Learning", "posts": 1},
        ]

    return [{"name": name, "posts": count} for name, count in counter.most_common(6)]


# ==================== FRONTEND STATIC SERVING ====================

API_PREFIXES = ("feed", "auth", "preview", "upload", "uploads", "comments", "datasets", "teams", "groups", "events", "trends", "users", "notifications")

if os.path.exists("static"):
    if os.path.exists("static/assets"):
        app.mount("/assets", StaticFiles(directory="static/assets"), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        if any(full_path.startswith(prefix) for prefix in API_PREFIXES):
            raise HTTPException(status_code=404)
        file_path = os.path.join("static", full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse("static/index.html")
else:
    @app.get("/")
    def read_root():
        return {"message": "Analitika API Çalışıyor. Ön uç dosyaları (static) bulunamadı. Lütfen 'npm run build' yapın."}
