"""API dependency accessors."""

from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.auth import decode_access_token
from app.db.models import User

def get_service(request: Request):
    return request.app.state.analysis_service


def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(
        HTTPBearer(auto_error=False)
    ),
) -> User:
    token = request.cookies.get("codecourt_access_token")
    if not token and credentials:
        token = credentials.credentials
    user_id = decode_access_token(token) if token else None
    if not user_id:
        raise HTTPException(
            status_code=401,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    session = request.app.state.session_factory()
    try:
        user = session.get(User, user_id)
        if user is None:
            raise HTTPException(
                status_code=401,
                detail="Authentication required.",
                headers={"WWW-Authenticate": "Bearer"},
            )
        return user
    finally:
        session.close()
