"""Password hashing and signed access-token helpers."""

import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone

import jwt

from app.config import settings

_PASSWORD_ITERATIONS = 600_000
_MIN_PASSWORD_ITERATIONS = 100_000
_MAX_PASSWORD_ITERATIONS = 1_000_000
_TOKEN_ISSUER = "codecourt"


def validate_auth_secret() -> None:
    if len(settings.AUTH_SECRET.encode("utf-8")) < 32:
        raise RuntimeError("AUTH_SECRET must contain at least 32 characters.")


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, _PASSWORD_ITERATIONS
    )
    return f"pbkdf2_sha256${_PASSWORD_ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, encoded: str) -> bool:
    try:
        algorithm, raw_iterations, salt_hex, digest_hex = encoded.split("$")
        iterations = int(raw_iterations)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(digest_hex)
    except (AttributeError, TypeError, ValueError):
        return False
    if (
        algorithm != "pbkdf2_sha256"
        or not _MIN_PASSWORD_ITERATIONS <= iterations <= _MAX_PASSWORD_ITERATIONS
        or len(salt) != 16
        or len(expected) != 32
    ):
        return False
    actual = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, iterations
    )
    return hmac.compare_digest(actual, expected)


def create_access_token(user_id: str) -> str:
    validate_auth_secret()
    now = datetime.now(timezone.utc)
    expires = now + timedelta(hours=settings.AUTH_TOKEN_TTL_HOURS)
    return jwt.encode(
        {"sub": user_id, "iss": _TOKEN_ISSUER, "iat": now, "exp": expires},
        settings.AUTH_SECRET,
        algorithm="HS256",
    )


def decode_access_token(token: str) -> str | None:
    try:
        validate_auth_secret()
        payload = jwt.decode(
            token,
            settings.AUTH_SECRET,
            algorithms=["HS256"],
            issuer=_TOKEN_ISSUER,
            options={"require": ["sub", "exp", "iat", "iss"]},
        )
    except (jwt.InvalidTokenError, RuntimeError):
        return None
    subject = payload.get("sub")
    return subject if isinstance(subject, str) and subject else None


_DUMMY_PASSWORD_HASH = hash_password("codecourt-invalid-login-timing-check")


def verify_password_or_dummy(password: str, encoded: str | None) -> bool:
    """Run one password derivation for both known and unknown email addresses."""
    valid = verify_password(password, encoded or _DUMMY_PASSWORD_HASH)
    return bool(encoded) and valid
