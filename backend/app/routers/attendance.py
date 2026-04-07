from datetime import datetime, date, timedelta, timezone
from math import radians, sin, cos, asin, sqrt

IST = timezone(timedelta(hours=5, minutes=30))


def _is_late(now_utc: datetime) -> bool:
    """Per policy: working hours start 09:00 IST; late if >15 min after."""
    local = now_utc.replace(tzinfo=timezone.utc).astimezone(IST)
    cutoff = local.replace(hour=9, minute=15, second=0, microsecond=0)
    return local > cutoff
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import Employee, Attendance, RoleEnum
from ..schemas import AttendancePunch, AttendanceOut
from ..security import get_current_user

router = APIRouter(prefix="/api/attendance", tags=["attendance"])


def _haversine_m(lat1, lng1, lat2, lng2) -> float:
    r = 6371000.0
    p1, p2 = radians(lat1), radians(lat2)
    dphi = radians(lat2 - lat1)
    dlmb = radians(lng2 - lng1)
    a = sin(dphi / 2) ** 2 + cos(p1) * cos(p2) * sin(dlmb / 2) ** 2
    return 2 * r * asin(sqrt(a))


def _enforce_geofence(lat: Optional[float], lng: Optional[float]):
    if not settings.geofence_enabled:
        return
    if lat is None or lng is None:
        raise HTTPException(status_code=400, detail="Location required")
    dist = _haversine_m(lat, lng, settings.office_lat, settings.office_lng)
    if dist > settings.office_radius_m:
        raise HTTPException(
            status_code=403,
            detail=f"Outside office geofence (~{int(dist)}m away, allowed {settings.office_radius_m}m)",
        )


@router.post("/checkin", response_model=AttendanceOut)
def checkin(
    payload: AttendancePunch,
    db: Session = Depends(get_db),
    current: Employee = Depends(get_current_user),
):
    _enforce_geofence(payload.latitude, payload.longitude)
    today = date.today()
    rec = (
        db.query(Attendance)
        .filter(Attendance.employee_id == current.id, Attendance.work_date == today)
        .first()
    )
    if rec and rec.check_in:
        raise HTTPException(status_code=400, detail="Already checked in today")
    if not rec:
        rec = Attendance(employee_id=current.id, work_date=today)
        db.add(rec)
    now = datetime.utcnow()
    rec.check_in = now
    rec.check_in_lat = payload.latitude
    rec.check_in_lng = payload.longitude
    rec.late = _is_late(now)
    db.commit()
    db.refresh(rec)
    return rec


@router.post("/checkout", response_model=AttendanceOut)
def checkout(
    payload: AttendancePunch,
    db: Session = Depends(get_db),
    current: Employee = Depends(get_current_user),
):
    _enforce_geofence(payload.latitude, payload.longitude)
    today = date.today()
    rec = (
        db.query(Attendance)
        .filter(Attendance.employee_id == current.id, Attendance.work_date == today)
        .first()
    )
    if not rec or not rec.check_in:
        raise HTTPException(status_code=400, detail="Check-in required first")
    if rec.check_out:
        raise HTTPException(status_code=400, detail="Already checked out today")
    rec.check_out = datetime.utcnow()
    rec.check_out_lat = payload.latitude
    rec.check_out_lng = payload.longitude
    db.commit()
    db.refresh(rec)
    return rec


@router.get("/me", response_model=List[AttendanceOut])
def my_attendance(
    db: Session = Depends(get_db),
    current: Employee = Depends(get_current_user),
):
    return (
        db.query(Attendance)
        .filter(Attendance.employee_id == current.id)
        .order_by(Attendance.work_date.desc())
        .limit(60)
        .all()
    )


@router.get("/today", response_model=Optional[AttendanceOut])
def today_attendance(
    db: Session = Depends(get_db),
    current: Employee = Depends(get_current_user),
):
    return (
        db.query(Attendance)
        .filter(Attendance.employee_id == current.id, Attendance.work_date == date.today())
        .first()
    )


@router.get("", response_model=List[AttendanceOut])
def list_attendance(
    employee_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
    current: Employee = Depends(get_current_user),
):
    q = db.query(Attendance).join(Employee, Employee.id == Attendance.employee_id)
    if current.role == RoleEnum.employee:
        q = q.filter(Attendance.employee_id == current.id)
    elif current.role == RoleEnum.team_lead:
        q = q.filter(Employee.pod_id == current.pod_id)
    if employee_id:
        q = q.filter(Attendance.employee_id == employee_id)
    return q.order_by(Attendance.work_date.desc()).limit(500).all()
