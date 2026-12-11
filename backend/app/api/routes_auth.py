"""Account registration and cookie-based authentication routes."""

import hashlib
import hmac
import re
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.config import settings
from app.db.models import User

router = APIRouter(prefix="/auth", tags=["authentication"])
PASSWORD_ITERATIONS = 600_000
SESSION_COOKIE = "codecourt_session"
SESSION_COOKIE_PATH = "/auth"
_DUMMY_PASSWORD_HASH = hashlib.pbkdf2_hmac(
    "sha256", b"invalid-password", b"codecourt-dummy-salt", PASSWORD_ITERATIONS
).hex()


class RegisterRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=100)
    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Name is required")
        return normalized

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", normalized):
            raise ValueError("Enter a valid email address")
        return normalized


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", normalized):
            raise ValueError("Enter a valid email address")
        return normalized


class ProfileUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=100)
    email: str = Field(min_length=3, max_length=320)
    avatar: str | None = Field(default=None, max_length=1_500_000)

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Name is required")
        return normalized

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        normalized = value.strip().lower()
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", normalized):
            raise ValueError("Enter a valid email address")
        return normalized


def _session_factory(request: Request):
    factory = getattr(request.app.state, "session_factory", None)
    if factory is None:
        raise HTTPException(status_code=503, detail="Authentication service is unavailable")
    return factory


def _user_data(user: User) -> dict[str, str | int | None]:
    return {"id": user.id, "name": user.name, "email": user.email, "avatar": user.avatar}


def _password_hash(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, PASSWORD_ITERATIONS
    )
    return f"{salt.hex()}:{digest.hex()}"


def _password_matches(password: str, stored_hash: str) -> bool:
    try:
        salt_hex, digest_hex = stored_hash.split(":", 1)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(digest_hex)
    except ValueError:
        return False
    actual = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, PASSWORD_ITERATIONS
    )
    return hmac.compare_digest(actual, expected)


def _set_session_cookie(response: Response, user_id: int) -> None:
    now = datetime.now(timezone.utc)
    ttl = timedelta(minutes=settings.AUTH_TOKEN_TTL_MINUTES)
    token = jwt.encode(
        {"sub": str(user_id), "iat": now, "exp": now + ttl},
        settings.AUTH_SECRET_KEY,
        algorithm="HS256",
    )
    response.set_cookie(
        key=SESSION_COOKIE,
        value=token,
        max_age=int(ttl.total_seconds()),
        httponly=True,
        secure=settings.AUTH_COOKIE_SECURE,
        samesite="lax",
        path=SESSION_COOKIE_PATH,
    )


def _authenticated_user(
    request: Request,
    factory=Depends(_session_factory),
) -> User:
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        raise HTTPException(status_code=401, detail="Please log in to continue")
    try:
        payload = jwt.decode(
            token,
            settings.AUTH_SECRET_KEY,
            algorithms=["HS256"],
            options={"require": ["sub", "exp"]},
        )
        user_id = int(payload["sub"])
    except (jwt.InvalidTokenError, TypeError, ValueError):
        raise HTTPException(status_code=401, detail="Please log in to continue") from None

    with factory() as session:
        user = session.get(User, user_id)
        if user is None:
            raise HTTPException(status_code=401, detail="Please log in to continue")
        session.expunge(user)
        return user


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(
    body: RegisterRequest,
    response: Response,
    factory=Depends(_session_factory),
):
    with factory() as session:
        if session.scalar(select(User.id).where(User.email == body.email)) is not None:
            raise HTTPException(status_code=409, detail="An account with this email already exists")
        user = User(
            name=body.name,
            email=body.email,
            password_hash=_password_hash(body.password),
        )
        session.add(user)
        try:
            session.commit()
        except IntegrityError:
            session.rollback()
            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists",
            ) from None
        session.refresh(user)
        user_data = _user_data(user)
        user_id = user.id

    _set_session_cookie(response, user_id)
    return {"user": user_data}


@router.post("/login")
def login(
    body: LoginRequest,
    response: Response,
    factory=Depends(_session_factory),
):
    with factory() as session:
        user = session.scalar(select(User).where(User.email == body.email))
        stored_hash = user.password_hash if user else (
            f"{b'codecourt-dummy-salt'.hex()}:{_DUMMY_PASSWORD_HASH}"
        )
        password_matches = _password_matches(body.password, stored_hash)
        if user is None or not password_matches:
            raise HTTPException(status_code=401, detail="Email or password is incorrect")
        user_data = _user_data(user)
        user_id = user.id

    _set_session_cookie(response, user_id)
    return {"user": user_data}


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response):
    response.delete_cookie(
        key=SESSION_COOKIE,
        path=SESSION_COOKIE_PATH,
        httponly=True,
        secure=settings.AUTH_COOKIE_SECURE,
        samesite="lax",
    )


@router.get("/me")
def get_me(user: User = Depends(_authenticated_user)):
    return {"user": _user_data(user)}


@router.put("/me")
def update_me(
    body: ProfileUpdateRequest,
    user: User = Depends(_authenticated_user),
    factory=Depends(_session_factory),
):
    with factory() as session:
        current_user = session.get(User, user.id)
        email_owner = session.scalar(
            select(User.id).where(User.email == body.email, User.id != user.id)
        )
        if email_owner is not None:
            raise HTTPException(status_code=409, detail="An account with this email already exists")
        current_user.name = body.name
        current_user.email = body.email
        current_user.avatar = body.avatar
        try:
            session.commit()
        except IntegrityError:
            session.rollback()
            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists",
            ) from None
        session.refresh(current_user)
        return {"user": _user_data(current_user)}
