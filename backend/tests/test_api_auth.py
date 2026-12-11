"""Authentication API tests."""

import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.api import routes_auth
from app.config import settings
from app.db.models import User
from app.main import app


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "DATABASE_URL", f"sqlite:///{tmp_path / 'auth.db'}")
    monkeypatch.setattr(settings, "AUTH_SECRET_KEY", "test-secret-key-with-at-least-32-bytes")
    monkeypatch.setattr(routes_auth, "PASSWORD_ITERATIONS", 10)
    with TestClient(app) as test_client:
        yield test_client


def test_register_persists_hashed_password_and_authenticates(client):
    response = client.post(
        "/auth/register",
        json={"name": "  Ada Lovelace ", "email": "ADA@example.com", "password": "secure-pass"},
    )

    assert response.status_code == 201
    assert response.json()["user"]["name"] == "Ada Lovelace"
    assert response.json()["user"]["email"] == "ada@example.com"
    cookie = response.cookies.get("codecourt_session")
    assert cookie
    payload = jwt.decode(
        cookie,
        "test-secret-key-with-at-least-32-bytes",
        algorithms=["HS256"],
    )
    assert payload["sub"] == str(response.json()["user"]["id"])
    assert client.get("/auth/me").json()["user"]["email"] == "ada@example.com"

    factory = app.state.session_factory
    with factory() as session:
        user = session.scalar(select(User).where(User.email == "ada@example.com"))
        assert user.password_hash != "secure-pass"
        assert ":" in user.password_hash


def test_login_rejects_bad_credentials_and_register_rejects_duplicate(client):
    payload = {"name": "Ada", "email": "ada@example.com", "password": "secure-pass"}
    assert client.post("/auth/register", json=payload).status_code == 201
    assert client.post(
        "/auth/register", json={**payload, "name": "Another Ada"}
    ).status_code == 409
    assert client.post(
        "/auth/login", json={"email": payload["email"], "password": "wrong-pass"}
    ).status_code == 401
    assert client.post(
        "/auth/login", json={"email": payload["email"], "password": payload["password"]}
    ).status_code == 200


def test_authenticated_profile_update_and_logout(client):
    response = client.post(
        "/auth/register",
        json={"name": "Ada", "email": "ada@example.com", "password": "secure-pass"},
    )
    assert response.status_code == 201

    updated = client.put(
        "/auth/me",
        json={
            "name": "Ada Lovelace",
            "email": "ada@example.com",
            "avatar": "data:image/png;base64,abc",
        },
    )
    assert updated.status_code == 200
    assert updated.json()["user"]["name"] == "Ada Lovelace"
    assert updated.json()["user"]["avatar"] == "data:image/png;base64,abc"

    assert client.post("/auth/logout").status_code == 204
    assert client.get("/auth/me").status_code == 401


def test_authentication_requires_session_and_rejects_weak_password(client):
    assert client.get("/auth/me").status_code == 401
    response = client.post(
        "/auth/register",
        json={"name": "Ada", "email": "ada@example.com", "password": "short"},
    )
    assert response.status_code == 422
    invalid_email = client.post(
        "/auth/register",
        json={"name": "Ada", "email": "not-an-email", "password": "secure-pass"},
    )
    assert invalid_email.status_code == 422
