from datetime import datetime, date
from typing import Optional, List, Dict
from pydantic import BaseModel, EmailStr, ConfigDict

from .models import RoleEnum, LeaveStatusEnum, LeaveTypeEnum


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "EmployeeOut"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class PodBase(BaseModel):
    name: str
    description: Optional[str] = ""


class PodCreate(PodBase):
    lead_id: Optional[int] = None


class PodOut(PodBase):
    id: int
    lead_id: Optional[int]
    model_config = ConfigDict(from_attributes=True)


class EmployeeBase(BaseModel):
    name: str
    email: EmailStr
    role: RoleEnum = RoleEnum.employee
    pod_id: Optional[int] = None
    manager_id: Optional[int] = None
    designation: Optional[str] = ""
    cl_total: int = 12
    sl_total: int = 12
    el_total: int = 15


class EmployeeCreate(EmployeeBase):
    password: str


class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[RoleEnum] = None
    pod_id: Optional[int] = None
    manager_id: Optional[int] = None
    designation: Optional[str] = None
    cl_total: Optional[int] = None
    sl_total: Optional[int] = None
    el_total: Optional[int] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None


class EmployeeOut(EmployeeBase):
    id: int
    is_active: bool
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class LeaveCreate(BaseModel):
    leave_type: LeaveTypeEnum = LeaveTypeEnum.casual
    start_date: date
    end_date: date
    reason: Optional[str] = ""
    medical_cert_url: Optional[str] = ""


class LeaveDecision(BaseModel):
    status: LeaveStatusEnum  # approved or rejected


class LeaveOut(BaseModel):
    id: int
    employee_id: int
    employee_name: Optional[str] = None
    leave_type: LeaveTypeEnum
    start_date: date
    end_date: date
    days: int
    reason: str
    medical_cert_url: Optional[str] = ""
    status: LeaveStatusEnum
    decided_by_id: Optional[int]
    decided_at: Optional[datetime]
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class LeaveBucket(BaseModel):
    total: int
    used: int
    pending: int
    remaining: int


class LeaveBalance(BaseModel):
    CL: LeaveBucket
    SL: LeaveBucket
    EL: LeaveBucket
    C_OFF: LeaveBucket
    COMBO_OFF: LeaveBucket


class CompOffGrant(BaseModel):
    employee_id: int
    credit_type: LeaveTypeEnum  # comp_off or combo_off
    days: int = 1
    earned_on: date
    reason: Optional[str] = ""


class CompOffOut(BaseModel):
    id: int
    employee_id: int
    credit_type: LeaveTypeEnum
    days: int
    earned_on: date
    expires_on: date
    reason: str
    consumed: bool
    model_config = ConfigDict(from_attributes=True)


class AttendancePunch(BaseModel):
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class AttendanceOut(BaseModel):
    id: int
    employee_id: int
    work_date: date
    check_in: Optional[datetime]
    check_out: Optional[datetime]
    check_in_lat: Optional[float]
    check_in_lng: Optional[float]
    check_out_lat: Optional[float]
    check_out_lng: Optional[float]
    late: bool
    model_config = ConfigDict(from_attributes=True)


class DashboardStats(BaseModel):
    total_employees: int
    total_pods: int
    present_today: int
    pending_leaves: int


Token.model_rebuild()
