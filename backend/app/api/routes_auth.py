"""Account registration and session endpoints."""

from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.api.dependencies import get_current_user
from app.api.schemas import LoginRequestModel, SignupRequestModel, UserResponseModel
from app.config import settings
from app.core.auth import (
    create_access_token,
    hash_password,
    verify_password_or_dummy,
)
from app.db.models import User

router = APIRouter(prefix="/auth", tags=["authentication"])
_COOKIE_NAME = "codecourt_access_token"


def _check_rate_limit(request: Request) -> None:
    client_ip = request.client.host if request.client else "unknown"
    if not request.app.state.auth_limiter.allow(client_ip):
        raise HTTPException(
            status_code=429,
            detail="Too many authentication attempts. Try again shortly.",
            headers={"Retry-After": "60"},
        )


def _issue_session(response: Response, user: User) -> UserResponseModel:
    token = create_access_token(user.id)
    response.set_cookie(
        key=_COOKIE_NAME,
        value=token,
        max_age=settings.AUTH_TOKEN_TTL_HOURS * 60 * 60,
        httponly=True,
        secure=settings.AUTH_COOKIE_SECURE,
        samesite="lax",
        path="/",
    )
    return UserResponseModel(id=user.id, name=user.name, email=user.email)


@router.post("/signup", response_model=UserResponseModel, status_code=status.HTTP_201_CREATED)
def signup(
    payload: SignupRequestModel,
    request: Request,
    response: Response,
) -> UserResponseModel:
    _check_rate_limit(request)
    session = request.app.state.session_factory()
    try:
        user = User(
            id=uuid4().hex,
            name=payload.name,
            email=payload.email,
            password_hash=hash_password(payload.password),
            created_at=datetime.now(timezone.utc),
        )
        session.add(user)
        try:
            session.commit()
        except IntegrityError as error:
            session.rollback()
            raise HTTPException(
                status_code=409,
                detail="An account with this email already exists.",
            ) from error
        session.refresh(user)
        return _issue_session(response, user)
    finally:
        session.close()


@router.post("/login", response_model=UserResponseModel)
def login(
    payload: LoginRequestModel,
    request: Request,
    response: Response,
) -> UserResponseModel:
    _check_rate_limit(request)
    session = request.app.state.session_factory()
    try:
        user = session.scalar(select(User).where(User.email == payload.email))
        password_hash = user.password_hash if user else None
        valid_password = verify_password_or_dummy(payload.password, password_hash)
        if user is None or not valid_password:
            raise HTTPException(status_code=401, detail="Invalid email or password.")
        return _issue_session(response, user)
    finally:
        session.close()


@router.get("/me", response_model=UserResponseModel)
def current_user(user: User = Depends(get_current_user)) -> UserResponseModel:
    return UserResponseModel(id=user.id, name=user.name, email=user.email)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> Response:
    response.status_code = status.HTTP_204_NO_CONTENT
    response.delete_cookie(
        key=_COOKIE_NAME,
        httponly=True,
        secure=settings.AUTH_COOKIE_SECURE,
        samesite="lax",
        path="/",
    )
    return response
