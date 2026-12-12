from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from models import base


def mark_lab_completed_for_scan(db: Session, scan: base.Scan) -> bool:
    """Record the scan's lab as completed for its owner.

    Idempotent: returns True only when a new completion row was created.
    Only successful scans ("completed") count; stopped or failed scans do not.
    """
    if scan is None or scan.status != "completed":
        return False

    existing = (
        db.query(base.LabCompletion)
        .filter(
            base.LabCompletion.user_id == scan.user_id,
            base.LabCompletion.lab_id == scan.lab_id,
        )
        .first()
    )
    if existing:
        return False

    db.add(base.LabCompletion(user_id=scan.user_id, lab_id=scan.lab_id))
    try:
        db.commit()
    except IntegrityError:
        # Another worker recorded the same completion first.
        db.rollback()
        return False
    return True
