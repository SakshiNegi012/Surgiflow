from datetime import datetime, timedelta, time as dtime

TIME_FMT = "%H:%M:%S"  # psycopg2 returns time objects; keep helpers tolerant

def _overlaps(a_start, a_end, b_start, b_end):
    return a_start < b_end and b_start < a_end

def is_theatre_available(existing_surgeries, new_surgery):
    """
    Check if the operation theatre is free for the given time slot.
    existing_surgeries: list of dict rows with keys: operation_theatre_id, start_time, end_time
    new_surgery: dict with same keys
    """
    for surgery in existing_surgeries:
        if surgery['operation_theatre_id'] == new_surgery['operation_theatre_id']:
            if _overlaps(new_surgery['start_time'], new_surgery['end_time'],
                         surgery['start_time'], surgery['end_time']):
                return False
    return True

def find_conflicting_surgeries(existing_surgeries, theatre_id, start_time, end_time):
    """Return list of surgeries in the same theatre that overlap the given window."""
    conflicts = []
    for s in existing_surgeries:
        if s['operation_theatre_id'] == theatre_id and _overlaps(start_time, end_time, s['start_time'], s['end_time']):
            conflicts.append(s)
    return conflicts

def find_next_free_slot(existing_surgeries, theatre_id, desired_start, duration_minutes,
                        day_start=dtime(7,0), day_end=dtime(22,0), step_minutes=30):
    """
    Greedy search forward for the next non-overlapping slot in a theatre on the same date.
    Returns (start_time, end_time) as time objects or (None, None) if none within day window.
    """
    # Normalize to datetime on arbitrary date; only compare times within the day
    def to_dt(t):
        return datetime.combine(datetime.today().date(), t if isinstance(t, dtime) else t)

    step = timedelta(minutes=step_minutes)
    dur = timedelta(minutes=duration_minutes)

    cur_start = desired_start
    # clamp to at least day_start
    if cur_start < day_start:
        cur_start = day_start

    while cur_start < day_end:
        cur_end = (datetime.combine(datetime.today().date(), cur_start) + dur).time()
        # stop if exceeds day_end
        if cur_end > day_end:
            break
        trial = { 'operation_theatre_id': theatre_id, 'start_time': cur_start, 'end_time': cur_end }
        if is_theatre_available(existing_surgeries, trial):
            return cur_start, cur_end
        # move forward
        cur_start = (datetime.combine(datetime.today().date(), cur_start) + step).time()
    return None, None
