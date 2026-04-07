from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import Employee, RoleEnum, Pod
from ..schemas import EmployeeCreate, EmployeeOut, EmployeeUpdate, PodCreate, PodOut
from ..security import get_current_user, require_roles, hash_password

router = APIRouter(prefix="/api", tags=["employees"])


@router.get("/employees", response_model=List[EmployeeOut])
def list_employees(
    db: Session = Depends(get_db),
    current: Employee = Depends(get_current_user),
):
    q = db.query(Employee)
    if current.role == RoleEnum.team_lead:
        q = q.filter((Employee.pod_id == current.pod_id) | (Employee.id == current.id))
    elif current.role == RoleEnum.employee:
        q = q.filter(Employee.id == current.id)
    return q.order_by(Employee.name).all()


@router.post("/employees", response_model=EmployeeOut, status_code=201)
def create_employee(
    payload: EmployeeCreate,
    db: Session = Depends(get_db),
    _: Employee = Depends(require_roles(RoleEnum.admin)),
):
    if db.query(Employee).filter(Employee.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    emp = Employee(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        pod_id=payload.pod_id,
        manager_id=payload.manager_id,
        designation=payload.designation or "",
        total_leaves=payload.total_leaves,
    )
    db.add(emp)
    db.commit()
    db.refresh(emp)
    return emp


@router.put("/employees/{emp_id}", response_model=EmployeeOut)
def update_employee(
    emp_id: int,
    payload: EmployeeUpdate,
    db: Session = Depends(get_db),
    _: Employee = Depends(require_roles(RoleEnum.admin)),
):
    emp = db.query(Employee).get(emp_id)
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    data = payload.model_dump(exclude_unset=True)
    if "password" in data and data["password"]:
        emp.password_hash = hash_password(data.pop("password"))
    elif "password" in data:
        data.pop("password")
    for k, v in data.items():
        setattr(emp, k, v)
    db.commit()
    db.refresh(emp)
    return emp


@router.delete("/employees/{emp_id}", status_code=204)
def delete_employee(
    emp_id: int,
    db: Session = Depends(get_db),
    _: Employee = Depends(require_roles(RoleEnum.admin)),
):
    emp = db.query(Employee).get(emp_id)
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found")
    db.delete(emp)
    db.commit()


@router.get("/pods", response_model=List[PodOut])
def list_pods(db: Session = Depends(get_db), _: Employee = Depends(get_current_user)):
    return db.query(Pod).order_by(Pod.name).all()


@router.post("/pods", response_model=PodOut, status_code=201)
def create_pod(
    payload: PodCreate,
    db: Session = Depends(get_db),
    _: Employee = Depends(require_roles(RoleEnum.admin)),
):
    if db.query(Pod).filter(Pod.name == payload.name).first():
        raise HTTPException(status_code=400, detail="POD already exists")
    pod = Pod(name=payload.name, description=payload.description or "", lead_id=payload.lead_id)
    db.add(pod)
    db.commit()
    db.refresh(pod)
    return pod


@router.delete("/pods/{pod_id}", status_code=204)
def delete_pod(
    pod_id: int,
    db: Session = Depends(get_db),
    _: Employee = Depends(require_roles(RoleEnum.admin)),
):
    pod = db.query(Pod).get(pod_id)
    if not pod:
        raise HTTPException(status_code=404, detail="POD not found")
    db.delete(pod)
    db.commit()
