from pydantic import BaseModel
from typing import Optional, List, Any, Dict
from datetime import datetime


class UserBase(BaseModel):
    username: str
    email: str
    university: str = ""
    fields_of_interest: str = ""
    avatar_url: Optional[str] = ""
    bio: Optional[str] = ""
    github_handle: Optional[str] = ""
    github_data: Optional[Dict[str, Any]] = None
    linkedin_url: Optional[str] = ""
    linkedin_headline: Optional[str] = ""


class UserCreate(UserBase):
    password: str


class UserUpdate(BaseModel):
    username: Optional[str] = None
    university: Optional[str] = None
    fields_of_interest: Optional[str] = None
    bio: Optional[str] = None
    github_handle: Optional[str] = None
    linkedin_url: Optional[str] = None
    linkedin_headline: Optional[str] = None
    avatar_url: Optional[str] = None


class GitHubConnectRequest(BaseModel):
    github_handle: str


class LinkedInConnectRequest(BaseModel):
    linkedin_url: str
    linkedin_headline: Optional[str] = ""


class SocialQuickLoginRequest(BaseModel):
    provider: str  # "github" or "linkedin"
    handle_or_url: str
    email: Optional[str] = ""
    username: Optional[str] = ""
    university: Optional[str] = ""


class UserResponse(UserBase):
    id: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


class CommentCreate(BaseModel):
    content: str


class CommentResponse(BaseModel):
    id: int
    project_id: int
    user_id: int
    content: str
    created_at: datetime
    author: UserResponse

    class Config:
        from_attributes = True


class ProjectBase(BaseModel):
    title: str
    description: str
    github_url: Optional[str] = ""
    category: Optional[str] = "Proje"
    tags: Optional[str] = ""
    file_url: Optional[str] = ""


class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    github_url: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[str] = None
    file_url: Optional[str] = None


class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str


class NotificationResponse(BaseModel):
    id: int
    notif_type: str
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True


class TeamApplyRequest(BaseModel):
    message: Optional[str] = ""


class TeamApplicationResponse(BaseModel):
    id: int
    team_id: int
    user_id: int
    message: str
    status: str
    created_at: datetime
    applicant: UserResponse

    class Config:
        from_attributes = True


class ProjectResponse(ProjectBase):
    id: int
    user_id: int
    created_at: Optional[datetime] = None
    owner: UserResponse
    eda_stats: Optional[Dict[str, Any]] = None
    likes_count: int = 0
    comments_count: int = 0
    liked_by_me: bool = False
    bookmarked_by_me: bool = False

    class Config:
        from_attributes = True


class DatasetCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    category: Optional[str] = "Genel"
    file_url: str


class DatasetResponse(BaseModel):
    id: int
    user_id: int
    name: str
    description: Optional[str] = ""
    category: str
    eda_stats: Optional[Dict[str, Any]] = None
    file_url: str
    created_at: Optional[datetime] = None
    owner: UserResponse

    class Config:
        from_attributes = True


class TeamListingCreate(BaseModel):
    title: str
    competition: Optional[str] = "Genel"
    description: str
    needed_roles: Optional[str] = ""


class TeamListingResponse(BaseModel):
    id: int
    user_id: int
    title: str
    competition: str
    description: str
    needed_roles: str
    status: str
    created_at: Optional[datetime] = None
    owner: UserResponse
    applications_count: int = 0
    applied_by_me: bool = False

    class Config:
        from_attributes = True


class EventCreate(BaseModel):
    title: str
    event_date: str
    event_type: Optional[str] = "Yarışma"
    host: Optional[str] = "Online"
    description: Optional[str] = ""
    link: Optional[str] = ""


class EventResponse(EventCreate):
    id: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ChatGroupCreate(BaseModel):
    name: str
    description: Optional[str] = ""


class ChatGroupResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = ""
    creator_id: int
    created_at: Optional[datetime] = None
    message_count: int = 0

    class Config:
        from_attributes = True


class ChatMessageCreate(BaseModel):
    content: str


class ChatMessageResponse(BaseModel):
    id: int
    group_id: int
    sender_id: int
    content: str
    timestamp: datetime
    sender: UserResponse

    class Config:
        from_attributes = True


class UserProfileResponse(BaseModel):
    user: UserResponse
    projects_count: int
    datasets_count: int
    total_likes_received: int
    projects: List[ProjectResponse]
