import sqlite3

conn = sqlite3.connect('rideway.db')
cursor = conn.cursor()

# Update rides with NULL status to default 'active'
cursor.execute('UPDATE rides SET status = ? WHERE status IS NULL', ('active',))
count1 = cursor.rowcount
print(f'Updated {count1} rides with status = "active"')

conn.commit()
conn.close()
