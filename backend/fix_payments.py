import sqlite3

conn = sqlite3.connect('rideway.db')
cursor = conn.cursor()

# Update payments table
cursor.execute('''
UPDATE payments SET amount = (
    SELECT r.fare_estimate
    FROM ride_bookings b JOIN rides r ON b.ride_id = r.id
    WHERE b.id = payments.booking_id
)
WHERE EXISTS (
    SELECT 1 FROM ride_bookings b JOIN rides r ON b.ride_id = r.id
    WHERE b.id = payments.booking_id AND r.fare_estimate IS NOT NULL
)
''')

# Update ride_bookings table payment_amount
cursor.execute('''
UPDATE ride_bookings SET payment_amount = (
    SELECT r.fare_estimate
    FROM rides r
    WHERE r.id = ride_bookings.ride_id
)
WHERE EXISTS (
    SELECT 1 FROM rides r
    WHERE r.id = ride_bookings.ride_id AND r.fare_estimate IS NOT NULL
)
''')

conn.commit()
print('Database updated successfully')
conn.close()