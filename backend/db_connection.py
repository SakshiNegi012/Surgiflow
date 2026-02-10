import psycopg2
from psycopg2.extras import RealDictCursor

def get_connection():
    """
    Connect to PostgreSQL database.
    Change password and DB name as per your setup.
    """
    try:
        conn = psycopg2.connect(
            host="localhost",
            database="surgeries",   # your database name
            user="postgres",        # your username
            password="S@kshi123" # change to your password
        )
        return conn
    except Exception as e:
        print("❌ Database connection failed:", e)
        raise
