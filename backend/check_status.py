import sqlite3
conn = sqlite3.connect('rideway.db')
cursor = conn.cursor()
cursor.execute('SELECT COUNT(*) FROM rides WHERE status IS NULL')
null_count = cursor.fetchone()[0]
cursor.execute('SELECT COUNT(*) FROM rides')
total = cursor.fetchone()[0]
print(f'Rides with NULL status: {null_count}/{total}')
conn.close()
