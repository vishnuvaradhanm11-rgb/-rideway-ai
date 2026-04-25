import sqlite3

conn = sqlite3.connect("rideway.db")

print("Driver records:")
drivers = conn.execute("""
SELECT id, name, phone, is_approved 
FROM drivers 
WHERE name LIKE '%dheeraj%' OR name LIKE '%Dheeraj%'
""").fetchall()

for d in drivers:
    print(" ", d)

print("User records:")
users = conn.execute("""
SELECT id, name, email, role, is_approved 
FROM users 
WHERE name LIKE '%dheeraj%' OR email LIKE '%dheeraj%'
""").fetchall()

for u in users:
    print(" ", u)

# Fix approvals
conn.execute("UPDATE drivers SET is_approved=1 WHERE name LIKE '%dheeraj%'")
conn.execute("UPDATE users SET is_approved=1 WHERE email LIKE '%dheeraj%'")

conn.commit()
print("Fixed. Both records approved.")
conn.close()