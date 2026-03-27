-- Sample bookings for development
INSERT INTO bookings (date, start_time, duration, guests, booking_type, name, email, phone, notes, status, locale)
VALUES
  ('2026-04-01', '10:00', 60, 4, 'standard', 'Jane Doe', 'jane@example.com', '+1234567890', 'Window seat preferred', 'confirmed', 'en'),
  ('2026-04-01', '14:00', 60, 2, 'standard', 'John Smith', 'john@example.com', '+1987654321', NULL, 'pending', 'en'),
  ('2026-04-02', '11:00', 60, 6, 'standard', 'Marie Dupont', 'marie@example.com', '+33612345678', 'Anniversaire', 'pending', 'fr');
