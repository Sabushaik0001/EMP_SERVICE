from datetime import datetime, date, timedelta
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import (
    Employee, Leave, LeaveStatusEnum, LeaveTypeEnum, RoleEnum, CompOffCredit,
)
from ..schemas import (
    LeaveCreate, LeaveOut, LeaveDecision, LeaveBalance, LeaveBucket,
    CompOffGrant, CompOffOut,
)
from ..security import get_current_user, require_roles

router = APIRouter(prefix="/api/leaves", tags=["leaves"])


def _serialize(leave: Leave) -> dict:
    return {
        "id": leave.id,
        "employee_id": leave.employee_id,
        "employee_name": leave.employee.name if leave.employee else None,
        "leave_type": leave.leave_type,
        "start_date": leave.start_date,
        "end_date": leave.end_date,
        "days": leave.days,
        "reason": leave.reason or "",
        "medical_cert_url": leave.medical_cert_url or "",
        "status": leave.status,
        "decided_by_id": leave.decided_by_id,
        "decided_at": leave.decided_at,
        "created_at": leave.created_at,
    }


def _entitlement_for(emp: Employee, lt: LeaveTypeEnum) -> int:
    return {
        LeaveTypeEnum.casual: emp.cl_total,
        LeaveTypeEnum.sick: emp.sl_total,
        LeaveTypeEnum.earned: emp.el_total,
    }.get(lt, 0)


def _comp_balance(emp: Employee, lt: LeaveTypeEnum) -> int:
    today = date.today()
    return sum(
        c.days for c in emp.comp_credits
        if c.credit_type == lt and not c.consumed and c.expires_on >= today
    )


def _bucket(emp: Employee, lt: LeaveTypeEnum) -> LeaveBucket:
    used = sum(l.days for l in emp.leaves if l.leave_type == lt and l.status == LeaveStatusEnum.approved)
    pending = sum(l.days for l in emp.leaves if l.leave_type == lt and l.status == LeaveStatusEnum.pending)
    if lt in (LeaveTypeEnum.comp_off, LeaveTypeEnum.combo_off):
        total = used + pending + _comp_balance(emp, lt)
    else:
        total = _entitlement_for(emp, lt)
    return LeaveBucket(total=total, used=used, pending=pending, remaining=max(0, total - used - pending))


@router.post("/apply", response_model=LeaveOut, status_code=201)
def apply_leave(
    payload: LeaveCreate,
    db: Session = Depends(get_db),
    current: Employee = Depends(get_current_user),
):
    if payload.end_date < payload.start_date:
        raise HTTPException(status_code=400, detail="end_date must be on/after start_date")
    days = (payload.end_date - payload.start_date).days + 1

    lt = payload.leave_type

    # Earned Leave: minimum 3 consecutive days, cannot be intermittent/single
    if lt == LeaveTypeEnum.earned and days < 3:
        raise HTTPException(
            status_code=400,
            detail="Earned Leave must be a minimum block of 3 consecutive days.",
        )

    # Sick Leave > 3 days requires medical certificate
    if lt == LeaveTypeEnum.sick and days > 3 and not (payload.medical_cert_url or "").strip():
        raise HTTPException(
            status_code=400,
            detail="Sick Leave for more than 3 consecutive days requires a Medical Fitness Certificate.",
        )

    # Combo Off cannot be combined and is single-shot; allow up to credit only
    bucket = _bucket(current, lt)
    if days > bucket.remaining:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient {lt.value} balance ({bucket.remaining} remaining).",
        )

    leave = Leave(
        employee_id=current.id,
        leave_type=lt,
        start_date=payload.start_date,
        end_date=payload.end_date,
        days=days,
        reason=payload.reason or "",
        medical_cert_url=payload.medical_cert_url or "",
        status=LeaveStatusEnum.pending,
    )
    db.add(leave)
    db.commit()
    db.refresh(leave)
    return _serialize(leave)


@router.get("", response_model=List[LeaveOut])
def list_leaves(
    db: Session = Depends(get_db),
    current: Employee = Depends(get_current_user),
):
    q = db.query(Leave).join(Employee, Leave.employee_id == Employee.id)
    if current.role == RoleEnum.employee:
        q = q.filter(Leave.employee_id == current.id)
    elif current.role == RoleEnum.team_lead:
        q = q.filter(Employee.pod_id == current.pod_id)
    leaves = q.order_by(Leave.created_at.desc()).all()
    return [_serialize(l) for l in leaves]


@router.get("/balance", response_model=LeaveBalance)
def my_balance(current: Employee = Depends(get_current_user)):
    return LeaveBalance(
        CL=_bucket(current, LeaveTypeEnum.casual),
        SL=_bucket(current, LeaveTypeEnum.sick),
        EL=_bucket(current, LeaveTypeEnum.earned),
        C_OFF=_bucket(current, LeaveTypeEnum.comp_off),
        COMBO_OFF=_bucket(current, LeaveTypeEnum.combo_off),
    )


@router.put("/{leave_id}/decision", response_model=LeaveOut)
def decide_leave(
    leave_id: int,
    payload: LeaveDecision,
    db: Session = Depends(get_db),
    current: Employee = Depends(require_roles(RoleEnum.team_lead, RoleEnum.admin)),
):
    leave = db.query(Leave).get(leave_id)
    if not leave:
        raise HTTPException(status_code=404, detail="Leave not found")
    if payload.status not in (LeaveStatusEnum.approved, LeaveStatusEnum.rejected):
        raise HTTPException(status_code=400, detail="Invalid status")
    if current.role == RoleEnum.team_lead:
        if not leave.employee or leave.employee.pod_id != current.pod_id or leave.employee_id == current.id:
            raise HTTPException(status_code=403, detail="Cannot decide on this leave")
    leave.status = payload.status
    leave.decided_by_id = current.id
    leave.decided_at = datetime.utcnow()

    # Consume comp credits FIFO if approved
    if payload.status == LeaveStatusEnum.approved and leave.leave_type in (
        LeaveTypeEnum.comp_off, LeaveTypeEnum.combo_off
    ):
        remaining = leave.days
        credits = [
            c for c in leave.employee.comp_credits
            if c.credit_type == leave.leave_type and not c.consumed and c.expires_on >= date.today()
        ]
        credits.sort(key=lambda c: c.expires_on)
        for c in credits:
            if remaining <= 0:
                break
            if c.days <= remaining:
                remaining -= c.days
                c.consumed = True
            else:
                # split: shrink existing and stop
                c.days -= remaining
                remaining = 0

    db.commit()
    db.refresh(leave)
    return _serialize(leave)


# --- Comp Off / Combo Off credits (admin only — proxy for HR/Delivery Manager) ---

@router.post("/comp-off/grant", response_model=CompOffOut, status_code=201)
def grant_comp_off(
    payload: CompOffGrant,
    db: Session = Depends(get_db),
    current: Employee = Depends(require_roles(RoleEnum.admin)),
):
    if payload.credit_type not in (LeaveTypeEnum.comp_off, LeaveTypeEnum.combo_off):
        raise HTTPException(status_code=400, detail="credit_type must be C_OFF or COMBO_OFF")
    emp = db.query(Employee).get(payload.employee_id)
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    # Combo Off must be availed before the *immediately following weekly off* — approximate as 7 days.
    # C-Off must be availed within 30 days from credit date.
    expiry_days = 7 if payload.credit_type == LeaveTypeEnum.combo_off else 30
    credit = CompOffCredit(
        employee_id=emp.id,
        credit_type=payload.credit_type,
        days=payload.days,
        earned_on=payload.earned_on,
        expires_on=payload.earned_on + timedelta(days=expiry_days),
        reason=payload.reason or "",
        granted_by_id=current.id,
    )
    db.add(credit)
    db.commit()
    db.refresh(credit)
    return credit


@router.get("/comp-off", response_model=List[CompOffOut])
def list_my_comp_off(current: Employee = Depends(get_current_user)):
    return list(current.comp_credits)
