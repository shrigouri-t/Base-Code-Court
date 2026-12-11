"""Analysis API contract tests."""

def _sign_up(client):
    response = client.post("/auth/signup", json={
        "name": "Test User",
        "email": "test@example.com",
        "password": "test-password-long-enough",
    })
    assert response.status_code == 201


def test_health_and_validation_error_format(api_client):
    assert api_client.get("/health").json() == {"status": "ok", "service": "codecourt"}
    _sign_up(api_client)
    response = api_client.post(
        "/analyze", json={"repo_url": "not-a-url", "unexpected": True}
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] in {"validation_error", "invalid_url"}


def test_unknown_analysis_is_not_found(api_client):
    _sign_up(api_client)
    response = api_client.get("/analyses/does-not-exist")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "analysis_not_found"


def test_analysis_endpoints_require_authentication(api_client):
    response = api_client.get("/analyses")
    assert response.status_code == 401
