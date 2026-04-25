import sqlite3

conn = sqlite3.connect("rideway.db")

conn.execute("""
UPDATE users
SET hashed_password = '$2b$12$93fjcGMbdbcHh/bOfyUp6OmA3lI1iVcOX9NKmi.4ruOUusHLZuO/G'
WHERE email = 'admin@rideway.ai'
""")

conn.commit()
print("Updated successfully")
conn.close()