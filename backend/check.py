import sqlite3

conn = sqlite3.connect("rideway.db")  # <-- fix path if needed
cursor = conn.cursor()

cursor.execute("""
UPDATE users
SET hashed_password = ?
WHERE email = ?
""", (
    "$2b$12$CNK4ZFieqgnJX1/vQgRkQucEtjrizWBSX4r9HHKkZeb0pmVst9oT2",
    "admin@rideway.ai"
))

conn.commit()
conn.close()

print("Password updated successfully")