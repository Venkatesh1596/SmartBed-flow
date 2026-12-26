from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session, joinedload
from pydantic import BaseModel, ConfigDict

from app.api import deps
from app.core import security
from app.core.config import settings
from app.models.user import User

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
