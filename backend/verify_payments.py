import sqlite3

conn = sqlite3.connect('rideway.db')
cursor = conn.cursor()

# Check a few payment records
cursor.execute('''
SELECT p.id, p.amount, r.fare_estimate, rb.payment_amount
FROM payments p
JOIN ride_bookings rb ON p.booking_id = rb.id
JOIN rides r ON rb.ride_id = r.id
LIMIT 5
''')

rows = cursor.fetchall()
print('Payment verification:')
for row in rows:
    print(f'Payment ID: {row[0]}, Amount: {row[1]}, Fare Estimate: {row[2]}, Booking Payment: {row[3]}')

conn.close()