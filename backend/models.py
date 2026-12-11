from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, JSON, UniqueConstraint, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    university = Column(String, default="")
    fields_of_interest = Column(String, default="")
    avatar_url = Column(String, default="")
    bio = Column(Text, default="")
    github_handle = Column(String, default="")
    github_data = Column(JSON, nullable=True)
    linkedin_url = Column(String, default="")
    linkedin_headline = Column(String, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    projects = relationship("Project", back_populates="owner", cascade="all, delete-orphan")
    datasets = relationship("Dataset", back_populates="owner", cascade="all, delete-orphan")
    likes = relationship("ProjectLike", back_populates="user", cascade="all, delete-orphan")
    bookmarks = relationship("ProjectBookmark", back_populates="user", cascade="all, delete-orphan")
    comments = relationship("ProjectComment", back_populates="author", cascade="all, delete-orphan")
    notifications = relationship("Notification", foreign_keys="Notification.user_id", back_populates="user", cascade="all, delete-orphan")
    team_listings = relationship("TeamListing", back_populates="owner", cascade="all, delete-orphan")
    sent_messages = relationship("ChatMessage", back_populates="sender", cascade="all, delete-orphan")
    owned_groups = relationship("ChatGroup", back_populates="creator", cascade="all, delete-orphan")


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    title = Column(String, index=True)
    description = Column(Text)
    github_url = Column(String, default="")
    category = Column(String, default="Proje")  # Proje, Veri Seti, Eğitim, Yarışma, Araştırma
    tags = Column(String, default="")  # virgülle ayrılmış etiketler
    file_url = Column(String, default="")
    eda_stats = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="projects")
    likes = relationship("ProjectLike", back_populates="project", cascade="all, delete-orphan")
    bookmarks = relationship("ProjectBookmark", back_populates="project", cascade="all, delete-orphan")
    comments = relationship("ProjectComment", back_populates="project", cascade="all, delete-orphan")


class ProjectBookmark(Base):
    __tablename__ = "project_bookmarks"
    __table_args__ = (UniqueConstraint("user_id", "project_id", name="uq_user_project_bookmark"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    project_id = Column(Integer, ForeignKey("projects.id"))
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="bookmarks")
    project = relationship("Project", back_populates="bookmarks")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    actor_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    notif_type = Column(String, default="info")  # like, comment, team_apply
    message = Column(String)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", foreign_keys=[user_id], back_populates="notifications")
    actor = relationship("User", foreign_keys=[actor_id])


class ProjectLike(Base):
    __tablename__ = "project_likes"
    __table_args__ = (UniqueConstraint("user_id", "project_id", name="uq_user_project_like"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    project_id = Column(Integer, ForeignKey("projects.id"))
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="likes")
    project = relationship("Project", back_populates="likes")


class ProjectComment(Base):
    __tablename__ = "project_comments"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"))
    user_id = Column(Integer, ForeignKey("users.id"))
    content = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    project = relationship("Project", back_populates="comments")
    author = relationship("User", back_populates="comments")


class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    name = Column(String, index=True)
    description = Column(Text, default="")
    category = Column(String, default="Genel")
    eda_stats = Column(JSON, nullable=True)
    file_url = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="datasets")


class TeamListing(Base):
    __tablename__ = "team_listings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    title = Column(String, index=True)
    competition = Column(String, default="Genel")
    description = Column(Text)
    needed_roles = Column(String, default="")
    status = Column(String, default="Açık")
    created_at = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="team_listings")
    applications = relationship("TeamApplication", back_populates="team", cascade="all, delete-orphan")


class TeamApplication(Base):
    __tablename__ = "team_applications"
    __table_args__ = (UniqueConstraint("team_id", "user_id", name="uq_team_user_apply"),)

    id = Column(Integer, primary_key=True, index=True)
    team_id = Column(Integer, ForeignKey("team_listings.id"))
    user_id = Column(Integer, ForeignKey("users.id"))
    message = Column(Text, default="")
    status = Column(String, default="Beklemede")
    created_at = Column(DateTime, default=datetime.utcnow)

    team = relationship("TeamListing", back_populates="applications")
    applicant = relationship("User")


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    event_date = Column(String)  # Örn: "30 Eyl"
    event_type = Column(String, default="Yarışma")  # Yarışma, Zirve, Konferans, Deadline
    host = Column(String, default="Online")
    description = Column(Text, default="")
    link = Column(String, default="")
    created_at = Column(DateTime, default=datetime.utcnow)


# --- Chat & Grup Modelleri ---

class ChatGroup(Base):
    __tablename__ = "chat_groups"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    description = Column(String, default="")
    avatar_url = Column(String, default="")
    creator_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.utcnow)

    creator = relationship("User", back_populates="owned_groups")
    messages = relationship("ChatMessage", back_populates="group", cascade="all, delete-orphan")
    members = relationship("GroupMember", back_populates="group", cascade="all, delete-orphan")


class GroupMember(Base):
    __tablename__ = "group_members"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    group_id = Column(Integer, ForeignKey("chat_groups.id"))
    joined_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User")
    group = relationship("ChatGroup", back_populates="members")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("chat_groups.id"))
    sender_id = Column(Integer, ForeignKey("users.id"))
    content = Column(Text)
    timestamp = Column(DateTime, default=datetime.utcnow)

    group = relationship("ChatGroup", back_populates="messages")
    sender = relationship("User", back_populates="sent_messages")
