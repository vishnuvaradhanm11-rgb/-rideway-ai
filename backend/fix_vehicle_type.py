import sqlite3

conn = sqlite3.connect('rideway.db')
cursor = conn.cursor()

# Update rides with NULL vehicle_type to default 'Car'
cursor.execute('UPDATE rides SET vehicle_type = ? WHERE vehicle_type IS NULL', ('Car',))
updated_count = cursor.rowcount

conn.commit()
print(f'Updated {updated_count} rides with default vehicle_type')
conn.close()
