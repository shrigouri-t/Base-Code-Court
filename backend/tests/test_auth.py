from app.db import crud
from app.db.models import User


def _signup(client, email="person@example.com", password="a-very-long-password"):
    return client.post(
        "/auth/signup",
        json={"name": "Test Person", "email": email, "password": password},
    )


def test_signup_login_and_logout_use_http_only_session(api_client):
    signup = _signup(api_client, email=" PERSON@Example.com ")
    assert signup.status_code == 201
    assert signup.json()["email"] == "person@example.com"
    assert "password" not in signup.json()
    assert api_client.cookies.get("codecourt_access_token")
    cookie = next(
        item for item in signup.headers.get_list("set-cookie")
        if item.startswith("codecourt_access_token=")
    )
    assert "httponly" in cookie.lower()
    assert "samesite=lax" in cookie.lower()
    assert api_client.get("/auth/me").json()["name"] == "Test Person"

    with api_client.app.state.session_factory() as session:
        user = session.get(User, signup.json()["id"])
        assert user.password_hash != "a-very-long-password"
        assert user.password_hash.startswith("pbkdf2_sha256$")

    assert api_client.post("/auth/logout").status_code == 204
    assert api_client.get("/auth/me").status_code == 401

    login = api_client.post(
        "/auth/login",
        json={"email": "person@example.com", "password": "a-very-long-password"},
    )
    assert login.status_code == 200
    assert api_client.get("/auth/me").status_code == 200


def test_duplicate_signup_and_invalid_login_are_rejected(api_client):
    assert _signup(api_client).status_code == 201
    duplicate = _signup(api_client, email="PERSON@example.com")
    assert duplicate.status_code == 409

    api_client.post("/auth/logout")
    invalid_login = api_client.post(
        "/auth/login",
        json={"email": "person@example.com", "password": "incorrect-password"},
    )
    assert invalid_login.status_code == 401
    assert invalid_login.json()["detail"] == "Invalid email or password."


def test_analysis_history_and_results_are_private_to_account(api_client):
    owner = _signup(api_client)
    assert owner.status_code == 201
    owner_id = owner.json()["id"]

    with api_client.app.state.session_factory() as session:
        repository = crud.get_or_create_repository(session, "owner", "repo")
        analysis = crud.create_analysis(
            session,
            repository.id,
            "a" * 40,
            {},
            "b" * 64,
            "1",
            owner_id,
        )
        session.commit()
        analysis_id = analysis.id

    other = _signup(
        api_client,
        email="other@example.com",
        password="another-long-password",
    )
    assert other.status_code == 201
    assert api_client.get(f"/analyses/{analysis_id}").status_code == 404
    assert api_client.get("/analyses").json() == {"analyses": []}
