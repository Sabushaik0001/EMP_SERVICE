from datetime import date

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .database import Base, engine, get_db
from .models import Employee, Pod, Leave, LeaveStatusEnum, Attendance, RoleEnum
from .routers import auth as auth_router
from .routers import employees as employees_router
from .routers import leaves as leaves_router
from .routers import attendance as attendance_router
from .schemas import DashboardStats
from .security import get_current_user
from .seed import seed_if_empty

app = FastAPI(title="Parabola9 Employment Portal API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(employees_router.router)
app.include_router(leaves_router.router)
app.include_router(attendance_router.router)


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    seed_if_empty()


@app.get("/")
def root():
    return {"app": "Parabola9 Employment Portal", "status": "ok"}


@app.get("/api/dashboard/stats", response_model=DashboardStats)
def stats(db: Session = Depends(get_db), current: Employee = Depends(get_current_user)):
    total_emp = db.query(Employee).count()
    total_pods = db.query(Pod).count()
    present_today = (
        db.query(Attendance)
        .filter(Attendance.work_date == date.today(), Attendance.check_in.isnot(None))
        .count()
    )
    pending = db.query(Leave).filter(Leave.status == LeaveStatusEnum.pending).count()
    return DashboardStats(
        total_employees=total_emp,
        total_pods=total_pods,
        present_today=present_today,
        pending_leaves=pending,
    )
