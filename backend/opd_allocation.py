from db_connection import get_connection
from psycopg2.extras import RealDictCursor

def add_opd_appointment(patient_name, doctor_name, department, date, start_time, end_time, priority):
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("""
        INSERT INTO opd_schedule (patient_name, doctor_name, department, appointment_date, start_time, end_time, priority)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
    """, (patient_name, doctor_name, department, date, start_time, end_time, priority))
    conn.commit()
    conn.close()
    return "✅ OPD appointment added successfully!"

def fetch_all_opd():
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM opd_schedule ORDER BY appointment_date, start_time")
    data = cur.fetchall()
    conn.close()
    return data
