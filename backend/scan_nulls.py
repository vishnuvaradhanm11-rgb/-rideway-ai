import sqlite3

conn = sqlite3.connect('rideway.db')
cursor = conn.cursor()

# Check for NULL values in critical fields across all tables
tables = ['rides', 'ride_bookings', 'drivers', 'payments', 'ride_reviews']

print("=" * 60)
print("DATABASE NULL VALUE SCAN")
print("=" * 60)

for table in tables:
    try:
        # Get all columns for the table
        cursor.execute(f"PRAGMA table_info({table})")
        columns = cursor.fetchall()
        
        print(f"\n📊 Table: {table}")
        print("-" * 60)
        
        for col in columns:
            col_name = col[1]
            # Skip primary keys and datetime fields
            if col_name in ['id', 'created_at', 'booked_at', 'released_at', 'settled_at', 'last_location_update']:
                continue
                
            # Count NULL values
            cursor.execute(f"SELECT COUNT(*) FROM {table} WHERE {col_name} IS NULL")
            null_count = cursor.fetchone()[0]
            
            if null_count > 0:
                cursor.execute(f"SELECT COUNT(*) FROM {table}")
                total_count = cursor.fetchone()[0]
                print(f"  ⚠️  {col_name}: {null_count}/{total_count} rows are NULL")
    except Exception as e:
        print(f"  Error scanning {table}: {str(e)}")

print("\n" + "=" * 60)
conn.close()
