from datetime import datetime, date
from enum import Enum as PyEnum

from sqlalchemy import (
    Column, Integer, String, DateTime, Date, Float, ForeignKey, Enum, Text, Boolean
)
from sqlalchemy.orm import relationship

from .database import Base


class RoleEnum(str, PyEnum):
    employee = "employee"
    team_lead = "team_lead"
    admin = "admin"


class LeaveStatusEnum(str, PyEnum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"


class LeaveTypeEnum(str, PyEnum):
    """Per Parabola9 leave policy."""
    casual = "CL"        # Casual Leave  - 12/yr
    sick = "SL"          # Sick Leave    - 12/yr  (>3 days needs medical certificate)
    earned = "EL"        # Earned Leave  - 15/yr  (min 3 consecutive days)
    comp_off = "C_OFF"   # Compensatory Off - credited per work, valid 30 days, can combine with CL
    combo_off = "COMBO_OFF"  # Combo Off - >7h on holiday/weekly off, cannot combine with other leaves


class Pod(Base):
    __tablename__ = "pods"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False)
    description = Column(String(255), default="")
    lead_id = Column(Integer, ForeignKey("employees.id", use_alter=True), nullable=True)

    employees = relationship(
        "Employee", back_populates="pod", foreign_keys="Employee.pod_id"
    )
    lead = relationship("Employee", foreign_keys=[lead_id], post_update=True)


class Employee(Base):
    __tablename__ = "employees"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(120), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(Enum(RoleEnum), nullable=False, default=RoleEnum.employee)
    pod_id = Column(Integer, ForeignKey("pods.id"), nullable=True)
    manager_id = Column(Integer, ForeignKey("employees.id"), nullable=True)
    designation = Column(String(120), default="")
    # Per-policy entitlements
    cl_total = Column(Integer, default=12)   # Casual
    sl_total = Column(Integer, default=12)   # Sick
    el_total = Column(Integer, default=15)   # Earned
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    pod = relationship("Pod", back_populates="employees", foreign_keys=[pod_id])
    manager = relationship("Employee", remote_side=[id], foreign_keys=[manager_id])
    leaves = relationship(
        "Leave", back_populates="employee",
        cascade="all, delete-orphan", foreign_keys="Leave.employee_id",
    )
    attendance = relationship("Attendance", back_populates="employee", cascade="all, delete-orphan")
    comp_credits = relationship(
        "CompOffCredit", back_populates="employee",
        cascade="all, delete-orphan", foreign_keys="CompOffCredit.employee_id",
    )


class Leave(Base):
    __tablename__ = "leaves"
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    leave_type = Column(Enum(LeaveTypeEnum), default=LeaveTypeEnum.casual, nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    days = Column(Integer, nullable=False)
    reason = Column(Text, default="")
    medical_cert_url = Column(String(500), default="")  # required for SL > 3 days
    status = Column(Enum(LeaveStatusEnum), default=LeaveStatusEnum.pending, nullable=False)
    decided_by_id = Column(Integer, ForeignKey("employees.id"), nullable=True)
    decided_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    employee = relationship("Employee", back_populates="leaves", foreign_keys=[employee_id])
    decided_by = relationship("Employee", foreign_keys=[decided_by_id])


class CompOffCredit(Base):
    """C-Off / Combo-Off credits granted by Delivery Manager via HR."""
    __tablename__ = "comp_off_credits"
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    credit_type = Column(Enum(LeaveTypeEnum), nullable=False)  # comp_off or combo_off
    days = Column(Integer, default=1)
    earned_on = Column(Date, nullable=False)
    expires_on = Column(Date, nullable=False)
    reason = Column(Text, default="")
    consumed = Column(Boolean, default=False)
    granted_by_id = Column(Integer, ForeignKey("employees.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    employee = relationship("Employee", back_populates="comp_credits", foreign_keys=[employee_id])
    granted_by = relationship("Employee", foreign_keys=[granted_by_id])


class Attendance(Base):
    __tablename__ = "attendance"
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"), nullable=False)
    work_date = Column(Date, default=date.today, index=True)
    check_in = Column(DateTime, nullable=True)
    check_out = Column(DateTime, nullable=True)
    check_in_lat = Column(Float, nullable=True)
    check_in_lng = Column(Float, nullable=True)
    check_out_lat = Column(Float, nullable=True)
    check_out_lng = Column(Float, nullable=True)
    late = Column(Boolean, default=False)  # late by > 15 min vs. 09:00

    employee = relationship("Employee", back_populates="attendance")
