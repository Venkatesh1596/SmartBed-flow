from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel, ConfigDict, field_validator

from app.api import deps
from app.core import security
from app.core.config import settings
from app.models.user import User, Role
from app.services.audit_service import create_audit_log

router = APIRouter()

class RoleResponse(BaseModel):
    id: int
    name: str
    model_config = ConfigDict(from_attributes=True)

class UserResponse(BaseModel):
    id: int
    username: str
    role_id: int
    role: RoleResponse
    model_config = ConfigDict(from_attributes=True)

class RegisterRequest(BaseModel):
    username: str
    email: str
    password: str

    @field_validator("username")
    @classmethod
    def validate_username(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 3:
            raise ValueError("Username must be at least 3 characters")
        if " " in v:
            raise ValueError("Username must not contain spaces")
        return v

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        v = v.strip().lower()
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Please provide a valid email address")
        return v

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register_user(req: RegisterRequest, db: Session = Depends(deps.get_db)):
    """
    Public self-registration endpoint.
    Always assigns the lowest-privilege STAFF role to prevent privilege escalation.
    Elevated roles (ADMIN, FACILITY_MANAGER) must be assigned by an administrator.
    """
    if db.query(User).filter(User.username == req.username).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Username already exists",
        )
    if db.query(User).filter(User.email == req.email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    staff_role = db.query(Role).filter(Role.name == "STAFF").first()
    if not staff_role:
        staff_role = Role(name="STAFF")
        db.add(staff_role)
        db.flush()

    user = User(
        username=req.username,
        email=req.email,
        hashed_password=security.get_password_hash(req.password),
        role_id=staff_role.id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    try:
        create_audit_log(
            db=db,
            user_id=user.id,
            action="REGISTER_USER",
            entity_type="USER",
            entity_id=str(user.id),
            module="AUTH",
            new_state={"username": user.username, "role": "STAFF"},
        )
    except Exception:
        # Registration succeeded even if optional audit write fails on minimal schemas.
        db.rollback()

    return db.query(User).options(joinedload(User.role)).filter(User.id == user.id).first()

@router.post("/login")
def login_access_token(
    db: Session = Depends(deps.get_db), form_data: OAuth2PasswordRequestForm = Depends()
):
    """
    OAuth2 compatible token login, get an access token for future requests
    """
    user = (
        db.query(User)
        .options(joinedload(User.role))
        .filter(User.username == form_data.username)
        .first()
    )
    if not user or not user.hashed_password or user.hashed_password.startswith("LOCKED:"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
        )
    try:
        valid = security.verify_password(form_data.password, user.hashed_password)
    except Exception:
        valid = False
    if not valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
        )
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return {
        "access_token": security.create_access_token(
            user.username, expires_delta=access_token_expires
        ),
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "role_id": user.role_id,
            "role": {"id": user.role.id, "name": user.role.name} if user.role else None,
        },
    }

@router.get("/me", response_model=UserResponse)
def read_users_me(
    current_user: User = Depends(deps.get_current_user)
):
    """
    Get current user.
    """
    return current_user
