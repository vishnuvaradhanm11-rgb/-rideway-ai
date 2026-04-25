-- RideWay Database Seed Data
-- Sample drivers, rides, and bookings for testing
-- Run after database tables are created

INSERT OR IGNORE INTO drivers (name, phone, vehicle_type, driver_verified)
VALUES 
  ('Dheeraj P', '9876543210', 'Car', 1),
  ('Rajan Kumar', '9876543211', 'SUV', 1),
  ('Priya Sharma', '9876543212', 'Car', 1);

INSERT OR IGNORE INTO rides (driver_name, pickup, dropoff, total_seats, available_seats, 
  departure_time, fare_estimate, status, vehicle_type)
VALUES
  ('Dheeraj P', 'Chennai', 'Madurai', 4, 4, '2026-05-01 10:00:00', 350, 'scheduled', 'Car'),
  ('Rajan Kumar', 'Coimbatore', 'Chennai', 3, 3, '2026-05-02 08:00:00', 450, 'scheduled', 'SUV'),
  ('Priya Sharma', 'Madurai', 'Trichy', 2, 2, '2026-05-02 09:30:00', 200, 'scheduled', 'Car');

INSERT OR IGNORE INTO ride_bookings (ride_id, user_name, pickup, dropoff, payment_status, ride_status)
VALUES
  (1, 'Vishnu', 'Chennai', 'Madurai', 'paid', 'booked'),
  (1, 'Gopi', 'Chennai', 'Madurai', 'paid', 'booked');
