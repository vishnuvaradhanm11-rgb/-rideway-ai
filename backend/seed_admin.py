import sqlite3

conn = sqlite3.connect("rideway.db")
cursor = conn.cursor()

with open("seed_admin.sql", "r") as f:
    sql_script = f.read()

cursor.executescript(sql_script)

conn.commit()
conn.close()

print("Admin user seeded successfully.")