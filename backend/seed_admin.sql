-- Default admin user (password: Admin@123)
INSERT OR IGNORE INTO users 
(name, email, phone, hashed_password, role, is_active, is_approved)
VALUES 
('Admin', 'admin@rideway.ai', '6382412424', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TqxX1sG5s7jS8qF3bMvNfQEZ9jOa', 'admin', 1, 1);