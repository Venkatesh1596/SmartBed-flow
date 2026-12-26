import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.db.base import Base
from app.api.deps import get_db

SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(scope="module", autouse=True)
def setup_overrides():
    app.dependency_overrides[get_db] = override_get_db
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    app.dependency_overrides.clear()


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def test_register_assigns_staff_and_allows_login(client):
    resp = client.post(
        "/api/auth/register",
        json={
            "username": "newstaff",
            "email": "newstaff@hospital.org",
            "password": "StrongPassword123",
            "role": "ADMIN",  # must be ignored
        },
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["username"] == "newstaff"
    assert data["role"]["name"] == "STAFF"
    assert "hashed_password" not in data

    # Duplicate username rejected
    dup = client.post(
        "/api/auth/register",
        json={"username": "newstaff", "email": "other@hospital.org", "password": "StrongPassword123"},
    )
    assert dup.status_code == 409

    # Login works with newly created account
    login_resp = client.post(
        "/api/auth/login",
        data={"username": "newstaff", "password": "StrongPassword123"},
    )
    assert login_resp.status_code == 200
    assert login_resp.json()["user"]["role"]["name"] == "STAFF"
    assert "access_token" in login_resp.json()


def test_register_validation_errors(client):
    bad = client.post(
        "/api/auth/register",
        json={"username": "ab", "email": "not-an-email", "password": "123"},
    )
    assert bad.status_code == 422
