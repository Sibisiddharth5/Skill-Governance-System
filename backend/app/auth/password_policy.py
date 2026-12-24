"""Server-side password policy: minimum length + common-password blocklist."""

MIN_PASSWORD_LENGTH = 10

_COMMON_PASSWORDS = {
    "password", "password1", "password123", "123456", "12345678", "123456789",
    "1234567890", "qwerty", "qwerty123", "admin", "admin123", "administrator",
    "letmein", "welcome", "welcome1", "iloveyou", "monkey", "dragon", "football",
    "baseball", "abc123", "passw0rd", "p@ssw0rd", "changeme", "default", "secret",
    "sgs", "sgs123", "kambaa", "kambaa123", "test", "test123", "demo", "demo123",
}


def validate_password_strength(password: str, email: str | None = None) -> str:
    """Raise ValueError if the password is too weak. Returns the password unchanged."""
    if not password or len(password) < MIN_PASSWORD_LENGTH:
        raise ValueError(f"Password must be at least {MIN_PASSWORD_LENGTH} characters long")
    lowered = password.lower()
    if lowered in _COMMON_PASSWORDS:
        raise ValueError("Password is too common — choose a less guessable password")
    if email:
        local = email.split("@")[0].lower()
        if local and local in lowered:
            raise ValueError("Password must not contain your email name")
    if len(set(lowered)) < 4:
        raise ValueError("Password is too repetitive — add more variety")
    return password
