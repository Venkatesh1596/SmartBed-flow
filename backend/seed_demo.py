"""Idempotent synthetic demo seed script for SmartBed Flow.

Populates a realistic, privacy-safe operational dataset in PostgreSQL without
overwriting existing user passwords or duplicating records on re-runs.

Usage:
    cd backend
    venv\\Scripts\\python.exe seed_demo.py
"""
from datetime import datetime, timedelta, timezone

from app.db.session import SessionLocal
from app.models.core_models import (
    Equipment,
    EquipmentState,
    Facility,
    Incident,
    IncidentStatus,
)
from app.models.encounter import Encounter
from app.models.enums import BedState, EncounterStatus
from app.models.event import BedStateEvent, DischargeEvent
from app.models.facility import Bed, Ward
from app.models.user import Role


def ensure_role(db, name: str) -> Role:
    role = db.query(Role).filter(Role.name == name).first()
    if not role:
        role = Role(name=name)
        db.add(role)
        db.flush()
    return role


def ensure_facility(db, code: str, name: str) -> Facility:
    fac = db.query(Facility).filter(Facility.code == code).first()
    if not fac:
        fac = Facility(code=code, name=name, is_active=True)
        db.add(fac)
        db.flush()
    return fac


def ensure_ward(db, name: str) -> Ward:
    ward = db.query(Ward).filter(Ward.name == name).first()
    if not ward:
        ward = Ward(name=name)
        db.add(ward)
        db.flush()
    return ward


def ensure_bed(db, name: str, ward: Ward, state: BedState, updated_at: datetime) -> Bed:
    bed = db.query(Bed).filter(Bed.name == name, Bed.ward_id == ward.id).first()
    if not bed:
        bed = Bed(name=name, ward_id=ward.id, state=state, updated_at=updated_at)
        db.add(bed)
        db.flush()
        db.add(
            BedStateEvent(
                bed_id=bed.id,
                old_state=BedState.AVAILABLE,
                new_state=state,
                type="bed_state_event",
                timestamp=updated_at,
                details={"source": "demo_seed", "bed": name},
            )
        )
    return bed


def ensure_encounter(db, patient_name: str, bed: Bed, status: EncounterStatus, created_at: datetime):
    existing = (
        db.query(Encounter)
        .filter(Encounter.patient_name == patient_name, Encounter.bed_id == bed.id)
        .first()
    )
    if not existing:
        enc = Encounter(
            patient_name=patient_name,
            bed_id=bed.id,
            status=status,
            created_at=created_at,
            discharged_at=created_at + timedelta(hours=36) if status == EncounterStatus.DISCHARGED else None,
        )
        db.add(enc)
        db.flush()
        if status == EncounterStatus.DISCHARGED:
            db.add(
                DischargeEvent(
                    encounter_id=enc.id,
                    readiness_score=100,
                    type="discharge_event",
                    timestamp=enc.discharged_at,
                    details={"source": "demo_seed", "patient": patient_name},
                )
            )
    return existing


def seed():
    db = SessionLocal()
    now = datetime.now(timezone.utc)
    try:
        for role_name in ("ADMIN", "FACILITY_MANAGER", "NURSE", "STAFF"):
            ensure_role(db, role_name)

        facility = ensure_facility(db, "DEMO-FACILITY-001", "Central Hospital")

        wards = {
            "ICU": ensure_ward(db, "ICU"),
            "General Ward A": ensure_ward(db, "General Ward A"),
            "Cardiology": ensure_ward(db, "Cardiology"),
            "Emergency Observation": ensure_ward(db, "Emergency Observation"),
        }

        bed_specs = [
            ("ICU-101", "ICU", BedState.OCCUPIED, 10),
            ("ICU-102", "ICU", BedState.OCCUPIED, 20),
            ("ICU-103", "ICU", BedState.DISCHARGE_PREP, 12),
            ("ICU-104", "ICU", BedState.AVAILABLE, 5),
            ("GWA-201", "General Ward A", BedState.OCCUPIED, 30),
            ("GWA-202", "General Ward A", BedState.CLEANING, 18),
            ("GWA-203", "General Ward A", BedState.AVAILABLE, 4),
            ("CAR-301", "Cardiology", BedState.OCCUPIED, 15),
            ("CAR-302", "Cardiology", BedState.CLINICAL_REVIEW, 25),
            ("CAR-303", "Cardiology", BedState.AVAILABLE, 6),
            ("ED-401", "Emergency Observation", BedState.CLEANING, 45),
            ("ED-402", "Emergency Observation", BedState.AVAILABLE, 3),
        ]

        beds = {}
        for name, ward_name, state, mins_ago in bed_specs:
            beds[name] = ensure_bed(
                db, name, wards[ward_name], state, now - timedelta(minutes=mins_ago)
            )

        ensure_encounter(db, "SIM-PATIENT-001", beds["ICU-101"], EncounterStatus.ACTIVE, now - timedelta(hours=18))
        ensure_encounter(db, "SIM-PATIENT-002", beds["ICU-102"], EncounterStatus.ACTIVE, now - timedelta(hours=12))
        ensure_encounter(db, "SIM-PATIENT-003", beds["GWA-201"], EncounterStatus.ACTIVE, now - timedelta(hours=30))
        ensure_encounter(db, "SIM-PATIENT-004", beds["CAR-301"], EncounterStatus.ACTIVE, now - timedelta(hours=9))
        ensure_encounter(db, "SIM-PATIENT-005", beds["GWA-202"], EncounterStatus.DISCHARGED, now - timedelta(days=2))

        for eq_name, eq_state in [
            ("Ventilator V-100", EquipmentState.IN_USE),
            ("Cardiac Monitor M-204", EquipmentState.AVAILABLE),
            ("Infusion Pump P-301", EquipmentState.CLEANING),
            ("Portable Oxygen O-12", EquipmentState.AVAILABLE),
        ]:
            if not db.query(Equipment).filter(Equipment.name == eq_name, Equipment.facility_id == facility.id).first():
                db.add(Equipment(name=eq_name, facility_id=facility.id, state=eq_state))

        if not db.query(Incident).filter(Incident.description == "ED Observation turnover surge drill", Incident.facility_id == facility.id).first():
            db.add(
                Incident(
                    type="SURGE_DRILL",
                    priority="MEDIUM",
                    description="ED Observation turnover surge drill",
                    facility_id=facility.id,
                    status=IncidentStatus.ACTIVE,
                )
            )

        db.commit()
        print("Demo seed complete (idempotent).")
        print(f"Facilities: {db.query(Facility).count()} | Wards: {db.query(Ward).count()} | Beds: {db.query(Bed).count()} | Encounters: {db.query(Encounter).count()}")
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
