from .database import SessionLocal
from .models import Employee, Pod, RoleEnum
from .security import hash_password


def seed_if_empty():
    db = SessionLocal()
    try:
        if db.query(Employee).count() > 0:
            return

        pod_alpha = Pod(name="Alpha", description="Backend & Platform")
        pod_beta = Pod(name="Beta", description="Frontend & UX")
        db.add_all([pod_alpha, pod_beta])
        db.flush()

        admin = Employee(
            name="Aditi Admin",
            email="admin@parabola9.com",
            password_hash=hash_password("admin123"),
            role=RoleEnum.admin,
            designation="Head of People",
        )
        lead_a = Employee(
            name="Liam Lead",
            email="lead.alpha@parabola9.com",
            password_hash=hash_password("lead123"),
            role=RoleEnum.team_lead,
            pod_id=pod_alpha.id,
            designation="Engineering Manager",
        )
        lead_b = Employee(
            name="Leah Lead",
            email="lead.beta@parabola9.com",
            password_hash=hash_password("lead123"),
            role=RoleEnum.team_lead,
            pod_id=pod_beta.id,
            designation="Design Lead",
        )
        db.add_all([admin, lead_a, lead_b])
        db.flush()

        pod_alpha.lead_id = lead_a.id
        pod_beta.lead_id = lead_b.id

        members = [
            Employee(
                name="Eve Engineer",
                email="eve@parabola9.com",
                password_hash=hash_password("emp123"),
                role=RoleEnum.employee,
                pod_id=pod_alpha.id,
                manager_id=lead_a.id,
                designation="Backend Engineer",
            ),
            Employee(
                name="Ravi Reddy",
                email="ravi@parabola9.com",
                password_hash=hash_password("emp123"),
                role=RoleEnum.employee,
                pod_id=pod_alpha.id,
                manager_id=lead_a.id,
                designation="Data Engineer",
            ),
            Employee(
                name="Mia Maker",
                email="mia@parabola9.com",
                password_hash=hash_password("emp123"),
                role=RoleEnum.employee,
                pod_id=pod_beta.id,
                manager_id=lead_b.id,
                designation="Frontend Engineer",
            ),
            Employee(
                name="Noah Nguyen",
                email="noah@parabola9.com",
                password_hash=hash_password("emp123"),
                role=RoleEnum.employee,
                pod_id=pod_beta.id,
                manager_id=lead_b.id,
                designation="UX Designer",
            ),
        ]
        db.add_all(members)
        db.commit()
    finally:
        db.close()
