from flask import Flask, render_template, request, redirect, url_for, jsonify, flash
from datetime import date
from db_connection import get_connection
from allocation import is_theatre_available, find_conflicting_surgeries, find_next_free_slot
from deadlock_detection import find_conflicts
from recovery import resolve_conflict
from opd_allocation import add_opd_appointment, fetch_all_opd
from psycopg2.extras import RealDictCursor

app = Flask(__name__,
            template_folder="../frontend/templates",
            static_folder="../frontend/static")
app.secret_key = "surgiflow_secret"

# ---------- Fetch all surgeries ----------
def fetch_all_surgeries():
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    # Ensure table exists (idempotent)
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS hospital_schedule (
          id SERIAL PRIMARY KEY,
          surgeon_name TEXT,
          surgery_type TEXT,
          operation_theatre_id TEXT,
          date DATE,
          start_time TIME,
          end_time TIME,
          priority TEXT
        )
        """
    )
    cur.execute("SELECT * FROM hospital_schedule ORDER BY date, start_time")
    surgeries = cur.fetchall()
    conn.close()
    return surgeries

# ---------- Home page ----------
@app.route('/')
def index():
    return redirect(url_for('surgiflow_app'))

# ---------- Add surgery ----------
@app.route('/add_surgery', methods=['GET', 'POST'])
def add_surgery():
    if request.method == 'POST':
        surgeon_name = request.form.get('surgeon_name')
        surgery_type = request.form.get('surgery_type')
        theatre_id = request.form.get('operation_theatre_id')
        date = request.form.get('date')
        start_time = request.form.get('start_time')
        end_time = request.form.get('end_time')
        priority = request.form.get('priority')
        app.logger.info(f"/add_surgery POST payload: surgeon={surgeon_name}, type={surgery_type}, theatre={theatre_id}, date={date}, start={start_time}, end={end_time}, priority={priority}")

        conn = get_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute("SELECT * FROM hospital_schedule WHERE date=%s", (date,))
        existing = cur.fetchall()

        new_surgery = {
            'operation_theatre_id': theatre_id,
            'start_time': start_time,
            'end_time': end_time,
            'priority': priority
        }

        # Convert strings to time objects for allocation helpers
        from datetime import datetime
        def to_time(tstr):
            return datetime.strptime(tstr, "%H:%M").time() if isinstance(tstr, str) else tstr

        # Normalize existing rows' times (psycopg2 returns time already, but tolerate strings)
        for row in existing:
            if isinstance(row['start_time'], str):
                row['start_time'] = to_time(row['start_time'])
            if isinstance(row['end_time'], str):
                row['end_time'] = to_time(row['end_time'])

        trial = {
            'operation_theatre_id': theatre_id,
            'start_time': to_time(start_time),
            'end_time': to_time(end_time)
        }

        if not is_theatre_available(existing, trial):
            # Conflict detected
            if priority and priority.lower() == 'emergency':
                # 1) Try alternate OTs at same time
                all_ots = ['OT-1','OT-2','OT-3','OT-4']
                for alt in all_ots:
                    trial_alt = { 'operation_theatre_id': alt, 'start_time': trial['start_time'], 'end_time': trial['end_time'] }
                    if is_theatre_available(existing, trial_alt):
                        theatre_id = alt
                        new_surgery['operation_theatre_id'] = alt
                        flash(f"⚠️ Requested OT busy. Assigned {alt} to Emergency case.")
                        app.logger.info(f"Reassigned Emergency to alternate OT: {alt}")
                        break
                else:
                    # 2) No OT free at same time - preempt lower-priority conflicting surgery in requested OT
                    conflicts = find_conflicting_surgeries(existing, theatre_id, trial['start_time'], trial['end_time'])
                    # Pick a conflict with lower priority if available, else first
                    def pr_value(p):
                        return {'emergency':3,'urgent':2,'elective':1}.get((p or '').lower(),0)
                    conflicts_sorted = sorted(conflicts, key=lambda r: pr_value(r.get('priority')))
                    moved = False
                    if conflicts_sorted:
                        victim = conflicts_sorted[0]
                        # duration minutes of victim
                        dur = (datetime.combine(datetime.today(), victim['end_time']) - datetime.combine(datetime.today(), victim['start_time'])).seconds // 60
                        # Try to move victim in same OT later
                        new_start, new_end = find_next_free_slot(existing_surgeries=existing, theatre_id=theatre_id,
                                                                 desired_start=victim['end_time'], duration_minutes=dur)
                        if new_start and new_end:
                            # Update victim timing
                            cur.execute("""
                                UPDATE hospital_schedule
                                SET start_time=%s, end_time=%s
                                WHERE id=%s
                            """, (new_start, new_end, victim['id']))
                            flash("🚑 Emergency preemption: moved an existing lower-priority surgery to free the slot.")
                            moved = True
                            app.logger.info(f"Preempted surgery id={victim['id']} to {new_start}-{new_end} to free Emergency slot")
                            # Reflect the move in memory for subsequent checks
                            for row in existing:
                                if row['id'] == victim['id']:
                                    row['start_time'] = new_start
                                    row['end_time'] = new_end
                                    break
                    if not moved:
                        conn.close()
                        flash("❌ Conflict detected and no resources available even after preemption attempts.")
                        return redirect(url_for('index'))
            else:
                # Non-emergency: try to auto-resolve without preemption
                all_ots = ['OT-1','OT-2','OT-3','OT-4']
                reassigned = False
                for alt in all_ots:
                    if alt == theatre_id:
                        continue
                    trial_alt = { 'operation_theatre_id': alt, 'start_time': trial['start_time'], 'end_time': trial['end_time'] }
                    if is_theatre_available(existing, trial_alt):
                        theatre_id = alt
                        new_surgery['operation_theatre_id'] = alt
                        reassigned = True
                        app.logger.info(f"Reassigned Non-Emergency to alternate OT: {alt}")
                        break
                if not reassigned:
                    # Try to find next free slot in the requested OT after desired end
                    dur_minutes = (datetime.combine(datetime.today(), trial['end_time']) - datetime.combine(datetime.today(), trial['start_time'])).seconds // 60
                    new_start, new_end = find_next_free_slot(existing_surgeries=existing, theatre_id=theatre_id,
                                                             desired_start=trial['end_time'], duration_minutes=dur_minutes)
                    if new_start and new_end:
                        start_time = new_start
                        end_time = new_end
                        app.logger.info(f"Rescheduled Non-Emergency in same OT to next free slot: {start_time}-{end_time}")
                    else:
                        # Proceed with requested slot even if conflicting (per user requirement to allow all records)
                        flash("⚠️ Conflict detected: proceeding with requested slot.")
                        app.logger.info("Proceeding with requested slot despite conflict (Non-Emergency)")

        # Insert surgery and return id
        app.logger.info(f"Inserting surgery -> theatre={theatre_id}, date={date}, start={start_time}, end={end_time}, priority={priority}")
        cur.execute("""
            INSERT INTO hospital_schedule
            (surgeon_name, surgery_type, operation_theatre_id, date, start_time, end_time, priority)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            RETURNING id
        """, (surgeon_name, surgery_type, theatre_id, date, start_time, end_time, priority))
        new_id = cur.fetchone()['id']
        app.logger.info(f"Inserted surgery id={new_id}")

        # Optional equipment linkage if provided (expects comma-separated equipment names)
        eq_str = request.form.get('equipment')
        if eq_str:
            names = [x.strip() for x in eq_str.split(',') if x.strip()]
            if names:
                # Fetch equipment IDs by name
                cur.execute("SELECT id, name FROM equipment WHERE name = ANY(%s)", (names,))
                eq_ids = [row['id'] for row in cur.fetchall()]
                if eq_ids:
                    # Ensure link table exists (idempotent)
                    cur.execute("""
                        CREATE TABLE IF NOT EXISTS surgery_equipment (
                          id SERIAL PRIMARY KEY,
                          surgery_id INT NOT NULL REFERENCES hospital_schedule(id) ON DELETE CASCADE,
                          equipment_id INT NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT
                        )
                    """)
                    # Insert links
                    for eq_id in eq_ids:
                        cur.execute(
                            "INSERT INTO surgery_equipment (surgery_id, equipment_id) VALUES (%s, %s)",
                            (new_id, eq_id)
                        )

        conn.commit()
        conn.close()
        flash("✅ Surgery added successfully!")
        return redirect(url_for('index'))

    return render_template('add_surgery.html')

# ---------- Edit Surgery ----------
@app.route('/edit_surgery/<int:id>', methods=['GET', 'POST'])
def edit_surgery(id):
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)

    if request.method == 'POST':
        surgeon_name = request.form.get('surgeon_name')
        surgery_type = request.form.get('surgery_type')
        theatre_id = request.form.get('operation_theatre_id')
        date = request.form.get('date')
        start_time = request.form.get('start_time')
        end_time = request.form.get('end_time')
        priority = request.form.get('priority')

        cur.execute("""
            UPDATE hospital_schedule
            SET surgeon_name=%s, surgery_type=%s, operation_theatre_id=%s,
                date=%s, start_time=%s, end_time=%s, priority=%s
            WHERE id=%s
        """, (surgeon_name, surgery_type, theatre_id, date, start_time, end_time, priority, id))
        conn.commit()
        conn.close()
        flash("✅ Surgery updated successfully!")
        return redirect(url_for('index'))

    cur.execute("SELECT * FROM hospital_schedule WHERE id=%s", (id,))
    surgery = cur.fetchone()
    conn.close()
    return render_template('edit_surgery.html', surgery=surgery)

# ---------- Delete Surgery ----------
@app.route('/delete_surgery/<int:id>')
def delete_surgery(id):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM hospital_schedule WHERE id=%s", (id,))
    conn.commit()
    conn.close()
    flash("🗑️ Surgery deleted successfully!")
    return redirect(url_for('index'))

# ---------- OPD ----------
@app.route('/opd', methods=['GET', 'POST'])
def opd():
    if request.method == 'POST':
        patient_name = request.form.get('patient_name')
        doctor_name = request.form.get('doctor_name')
        department = request.form.get('department')
        date = request.form.get('date')
        start_time = request.form.get('start_time')
        end_time = request.form.get('end_time')
        priority = request.form.get('priority')

        msg = add_opd_appointment(patient_name, doctor_name, department, date, start_time, end_time, priority)
        flash(msg)
        return redirect(url_for('opd'))

    opd_list = fetch_all_opd()
    return render_template('opd.html', opd_list=opd_list)

# ---------- Dashboard ----------
@app.route('/dashboard')
def dashboard():
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    # Ensure table exists to avoid COUNT on missing relation
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS hospital_schedule (
          id SERIAL PRIMARY KEY,
          surgeon_name TEXT,
          surgery_type TEXT,
          operation_theatre_id TEXT,
          date DATE,
          start_time TIME,
          end_time TIME,
          priority TEXT
        )
        """
    )
    cur.execute("SELECT COUNT(*) FROM hospital_schedule")
    total = cur.fetchone()['count']
    cur.execute("SELECT COUNT(*) FROM hospital_schedule WHERE priority='Emergency'")
    emergencies = cur.fetchone()['count']
    cur.execute("SELECT COUNT(*) FROM hospital_schedule WHERE priority='Elective'")
    electives = cur.fetchone()['count']
    conn.close()
    return render_template('dashboard.html', total=total, emergencies=emergencies, electives=electives)

# ---------- React SPA (SurgiFlow UI) ----------
@app.route('/surgiflow')
def surgiflow_app():
    return render_template('react_app.html')

# ---------- DB Health Check ----------
@app.route('/db/health')
def db_health():
    try:
        conn = get_connection()
        cur = conn.cursor()
        cur.execute('SELECT 1')
        row = cur.fetchone()
        conn.close()
        return jsonify(ok=True, result=row[0])
    except Exception as e:
        return jsonify(ok=False, error=str(e)), 500

# ---------- Simple Surgeries API (read-only) ----------
@app.route('/api/surgeries')
def api_surgeries():
    try:
        rows = fetch_all_surgeries()
        def to_jsonable(r):
            out = dict(r)
            d = out.get('date')
            if d is not None:
                try:
                    out['date'] = d.isoformat()
                except Exception:
                    out['date'] = str(d)
            for k in ('start_time','end_time'):
                t = out.get(k)
                if t is not None:
                    try:
                        out[k] = t.strftime('%H:%M')
                    except Exception:
                        out[k] = str(t)
            return out
        data = [to_jsonable(r) for r in rows]
        return jsonify(data)
    except Exception as e:
        return jsonify(error=str(e)), 500

# ---------- JSON Add Surgery (no auto-resolve) ----------
@app.route('/api/add_surgery', methods=['POST'])
def api_add_surgery():
    try:
        payload = request.get_json(force=True, silent=False)
        app.logger.info(f"/api/add_surgery payload: {payload}")
        surgeon_name = payload.get('surgeon_name')
        surgery_type = payload.get('surgery_type')
        theatre_id = (payload.get('operation_theatre_id') or '').strip()
        date_val = payload.get('date')  # YYYY-MM-DD
        start_time = payload.get('start_time')  # HH:MM or HH:MM:SS
        end_time = payload.get('end_time')
        priority = (payload.get('priority') or '').strip() or None

        if not all([surgeon_name, surgery_type, theatre_id, date_val, start_time, end_time]):
            app.logger.error(f"Missing fields - surgeon_name:{surgeon_name}, surgery_type:{surgery_type}, theatre_id:{theatre_id}, date:{date_val}, start:{start_time}, end:{end_time}")
            return jsonify(ok=False, error='missing_fields', details={
                'surgeon_name': surgeon_name,
                'surgery_type': surgery_type,
                'theatre_id': theatre_id,
                'date': date_val,
                'start_time': start_time,
                'end_time': end_time
            }), 400

        conn = get_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        # Ensure table exists
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS hospital_schedule (
              id SERIAL PRIMARY KEY,
              surgeon_name TEXT,
              surgery_type TEXT,
              operation_theatre_id TEXT,
              date DATE,
              start_time TIME,
              end_time TIME,
              priority TEXT
            )
            """
        )
        # Parse date/time into Python objects
        from datetime import datetime, time as dtime, date as ddate
        def parse_time(s):
            if s is None:
                return None
            # Normalize to HH:MM:SS by manual split to tolerate 'H:M'
            if isinstance(s, str):
                parts = s.split(':')
                if len(parts) == 2:
                    h, m = parts
                    h = int(h)
                    m = int(m)
                    return dtime(h, m, 0)
                if len(parts) == 3:
                    h, m, sec = parts
                    h = int(h)
                    m = int(m)
                    sec = int(sec)
                    return dtime(h, m, sec)
            # Fallback to strptime if not a simple string
            try:
                return datetime.strptime(s, '%H:%M').time()
            except Exception:
                return datetime.strptime(s, '%H:%M:%S').time()
        def parse_date(s):
            if isinstance(s, ddate):
                return s
            return datetime.strptime(s, '%Y-%m-%d').date()

        try:
            parsed_date = parse_date(date_val)
            parsed_start = parse_time(start_time)
            parsed_end = parse_time(end_time)
        except Exception as pe:
            app.logger.exception(f"/api/add_surgery datetime parse error: {pe}")
            conn.close()
            return jsonify(ok=False, error=f'invalid_datetime:{pe}'), 400

        if parsed_start >= parsed_end:
            app.logger.info(f"/api/add_surgery invalid range: start={parsed_start}, end={parsed_end}")
            conn.close()
            return jsonify(ok=False, error='invalid_time_range'), 400

        # Load same-day surgeries
        cur.execute("SELECT * FROM hospital_schedule WHERE date=%s", (parsed_date,))
        existing = cur.fetchall()
        app.logger.info(f"/api/add_surgery existing count for {parsed_date}: {len(existing)}")
        trial = { 'operation_theatre_id': theatre_id, 'start_time': parsed_start, 'end_time': parsed_end }
        
        # Check for force parameter
        force = payload.get('force', False)
        
        if not is_theatre_available(existing, trial) and not force:
            # Build conflict details and return 409
            conflicting = find_conflicting_surgeries(existing, theatre_id, parsed_start, parsed_end)
            app.logger.info(f"/api/add_surgery conflict detected with {len(conflicting)} rows")
            # serialize
            def to_jsonable(r):
                o = dict(r)
                d = o.get('date')
                if d is not None:
                    try: o['date'] = d.isoformat()
                    except Exception: o['date'] = str(d)
                for k in ('start_time','end_time'):
                    t = o.get(k)
                    if t is not None:
                        try: o[k] = t.strftime('%H:%M')
                        except Exception: o[k] = str(t)
                return o
            return jsonify(ok=False, conflict=True, conflicts=[to_jsonable(x) for x in conflicting]), 409
        
        # If force=true, proceed despite conflict
        if force:
            app.logger.info(f"/api/add_surgery FORCE SAVE despite conflict")

        # Insert when no conflict
        cur.execute(
            """
            INSERT INTO hospital_schedule
            (surgeon_name, surgery_type, operation_theatre_id, date, start_time, end_time, priority)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            RETURNING id
            """,
            (surgeon_name, surgery_type, theatre_id, parsed_date, parsed_start, parsed_end, priority)
        )
        new_id = cur.fetchone()['id']
        app.logger.info(f"/api/add_surgery inserted id={new_id}")
        conn.commit()
        conn.close()
        return jsonify(ok=True, id=new_id), 201
    except Exception as e:
        app.logger.exception(f"/api/add_surgery unexpected error: {e}")
        try:
            conn.rollback()
        except Exception:
            pass
        try:
            conn.close()
        except Exception:
            pass
        app.logger.exception(f"Exception in /api/add_surgery: {e}")
        import traceback
        return jsonify(ok=False, error=str(e), traceback=traceback.format_exc()), 500

# ---------- Conflict resolution API ----------
@app.route('/api/resolve_surgery/<int:surgery_id>', methods=['POST'])
def api_resolve_surgery(surgery_id):
    try:
        conn = get_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        # get target surgery
        cur.execute("SELECT * FROM hospital_schedule WHERE id=%s", (surgery_id,))
        s = cur.fetchone()
        if not s:
            conn.close()
            return jsonify(ok=False, error='not_found'), 404
        # load all surgeries on same date
        cur.execute("SELECT * FROM hospital_schedule WHERE date=%s", (s['date'],))
        existing = cur.fetchall()
        # try alternate OTs at same time
        all_ots = ['OT-1','OT-2','OT-3','OT-4']
        for alt in all_ots:
            if alt == s['operation_theatre_id']:
                continue
            trial = { 'operation_theatre_id': alt, 'start_time': s['start_time'], 'end_time': s['end_time'] }
            if is_theatre_available(existing, trial):
                cur.execute("UPDATE hospital_schedule SET operation_theatre_id=%s WHERE id=%s", (alt, surgery_id))
                conn.commit()
                conn.close()
                return jsonify(ok=True, reassigned_to=alt)
        conn.close()
        return jsonify(ok=False, error='no_alternate_available'), 409
    except Exception as e:
        return jsonify(ok=False, error=str(e)), 500

# ---------- Conflicts API (today) ----------
@app.route('/api/conflicts')
def api_conflicts():
    try:
        conn = get_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        # Fetch all surgeries so conflicts can be detected for future dates as well
        cur.execute("SELECT * FROM hospital_schedule ORDER BY date, operation_theatre_id, start_time")
        rows = cur.fetchall()
        conn.close()
        conflicts = find_conflicts(rows)
        def to_jsonable_row(r):
            o = dict(r)
            d = o.get('date')
            if d is not None:
                try:
                    o['date'] = d.isoformat()
                except Exception:
                    o['date'] = str(d)
            for k in ('start_time','end_time'):
                t = o.get(k)
                if t is not None:
                    try:
                        o[k] = t.strftime('%H:%M')
                    except Exception:
                        o[k] = str(t)
            return o
        out = [{ 'a': to_jsonable_row(c[0]), 'b': to_jsonable_row(c[1]) } for c in conflicts]
        return jsonify(out)
    except Exception as e:
        return jsonify(error=str(e)), 500

# ---------- Masters APIs ----------
@app.route('/api/surgeons')
def api_surgeons():
    try:
        conn = get_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute("SELECT id, surgeon_code, name, specialization, contact FROM surgeons ORDER BY name")
        rows = cur.fetchall()
        conn.close()
        return jsonify(rows)
    except Exception as e:
        return jsonify(error=str(e)), 500

# ---------- Debug: force-insert a sample surgery (temporary) ----------
@app.route('/debug/seed_sample')
def debug_seed_sample():
    try:
        conn = get_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        # Ensure table exists
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS hospital_schedule (
              id SERIAL PRIMARY KEY,
              surgeon_name TEXT,
              surgery_type TEXT,
              operation_theatre_id TEXT,
              date DATE,
              start_time TIME,
              end_time TIME,
              priority TEXT
            )
            """
        )
        # Insert a simple sample for today 10:00-11:00
        cur.execute(
            """
            INSERT INTO hospital_schedule
            (surgeon_name, surgery_type, operation_theatre_id, date, start_time, end_time, priority)
            VALUES (%s, %s, %s, CURRENT_DATE, %s, %s, %s)
            RETURNING id
            """,
            ("Debug Surgeon", "General", "OT-1", "10:00", "11:00", "Elective"),
        )
        new_id = cur.fetchone()['id']
        conn.commit()
        conn.close()
        app.logger.info(f"[DEBUG] Seeded sample surgery id={new_id}")
        return jsonify(ok=True, id=new_id)
    except Exception as e:
        return jsonify(ok=False, error=str(e)), 500

@app.route('/api/theatres')
def api_theatres():
    try:
        conn = get_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        cur.execute(
            """
            SELECT t.id, t.code, t.name, t.department, t.available,
                   s.id AS surgeon_id, s.surgeon_code, s.name AS surgeon_name, s.contact AS surgeon_contact
            FROM theatres t
            LEFT JOIN surgeons s ON s.id = t.default_surgeon_id
            ORDER BY t.code
            """
        )
        rows = cur.fetchall()
        conn.close()
        return jsonify(rows)
    except Exception as e:
        return jsonify(error=str(e)), 500

@app.route('/api/equipment')
def api_equipment():
    try:
        conn = get_connection()
        cur = conn.cursor(cursor_factory=RealDictCursor)
        # Compute dynamic in_use_now based on overlapping surgeries today
        cur.execute(
            """
            CREATE TABLE IF NOT EXISTS surgery_equipment (
              id SERIAL PRIMARY KEY,
              surgery_id INT NOT NULL REFERENCES hospital_schedule(id) ON DELETE CASCADE,
              equipment_id INT NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT
            );
            """
        )
        cur.execute(
            """
            SELECT e.id, e.name, e.status, e.notes,
                   EXISTS (
                     SELECT 1
                     FROM hospital_schedule s
                     JOIN surgery_equipment se ON se.surgery_id = s.id
                     WHERE se.equipment_id = e.id
                       AND s.date = CURRENT_DATE
                       AND s.start_time < CURRENT_TIME
                       AND s.end_time > CURRENT_TIME
                   ) AS in_use_now
            FROM equipment e
            ORDER BY e.name
            """
        )
        rows = cur.fetchall()
        conn.close()
        return jsonify(rows)
    except Exception as e:
        return jsonify(error=str(e)), 500

if __name__ == '__main__':
    app.run(debug=True)
