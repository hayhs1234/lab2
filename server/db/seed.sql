-- RoomBook Seed Data (3 default rooms)

INSERT INTO rooms (id, name, capacity, location)
VALUES
  ('a', 'Phòng A', 6, 'Tầng 2'),
  ('b', 'Phòng B', 10, 'Tầng 2'),
  ('c', 'Phòng C', 4, 'Tầng 3')
ON CONFLICT (id) DO UPDATE
SET
  name = EXCLUDED.name,
  capacity = EXCLUDED.capacity,
  location = EXCLUDED.location;
