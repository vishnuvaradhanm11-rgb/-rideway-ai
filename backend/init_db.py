from database import engine
from models import Base
import sqlite3

Base.metadata.create_all(bind=engine)
print("All tables created")

conn = sqlite3.connect("rideway.db")
tables = conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()

print("Tables:", [t[0] for t in tables])
conn.close()