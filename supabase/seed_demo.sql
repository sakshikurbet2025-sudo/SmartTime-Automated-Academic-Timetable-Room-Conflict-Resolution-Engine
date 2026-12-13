-- =============================================================================
-- SmartTime (JCET) — Seed Institutional Sample Data
-- Run AFTER 001_smarttime_schema.sql and 002_rls_policies.sql
--
-- HOW TO PROVISION INITIAL ADMIN ACCOUNT:
-- 1. Create your Admin user in Supabase Dashboard -> Authentication -> Users -> Add User.
-- 2. Immediately elevate that user's role in SQL Editor:
--      UPDATE public.profiles
--      SET role = 'Admin', full_name = 'Aarav Mehta', initials = 'AM'
--      WHERE LOWER(email) = '<your-admin-email>';
-- 3. Once signed in as Admin, use People -> Create Account to create/invite Faculty & Student accounts,
--    or allow students to self-register from the Student Login page.
-- =============================================================================

INSERT INTO public.directory_people (id, name, email, type, department, faculty_id, status) VALUES
  ('1', 'Dr. Ananya Rao', 'ananya.rao@jcet.edu', 'Faculty', 'Electronics', 'FAC101', 'Active'),
  ('2', 'Prof. Kiran Rao', 'kiran.rao@jcet.edu', 'Faculty', 'Electronics', 'FAC102', 'Active'),
  ('3', 'Prof. Neha Kulkarni', 'neha.k@jcet.edu', 'Faculty', 'Computer Science', 'FAC103', 'Active'),
  ('4', 'Pranav Shah', 'pranav.shah@jcet.edu', 'Student', 'ECE · Semester 3', '', 'Active'),
  ('5', 'Ishita Desai', 'ishita.desai@jcet.edu', 'Student', 'ECE · Semester 3', '', 'Active')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.subjects (id, code, name, faculty, hours, department, batches) VALUES
  ('1', 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', 4, 'Electronics', ARRAY['ECE-A']),
  ('2', 'EC302', 'Signals & Systems', 'Prof. Kiran Rao', 3, 'Electronics', ARRAY['ECE-A']),
  ('3', 'EC304', 'Analog Electronics', 'Dr. Ananya Rao', 3, 'Electronics', ARRAY['ECE-A']),
  ('4', 'CS303', 'Data Structures', 'Prof. Neha Kulkarni', 3, 'Computer Science', ARRAY['ECE-A', 'CSE-A']),
  ('5', 'EC306', 'Computer Organization', 'Prof. Neha Kulkarni', 3, 'Electronics', ARRAY['ECE-A'])
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.students (id, name, usn, email, department, section, batch, semester) VALUES
  ('STU-1', 'Pranav Shah', '1ST24EC001', 'pranav.shah@jcet.edu', 'Electronics', 'A', 'ECE-A', 'Semester 3'),
  ('STU-2', 'Ishita Desai', '1ST24EC002', 'ishita.desai@jcet.edu', 'Electronics', 'A', 'ECE-A', 'Semester 3'),
  ('STU-3', 'Rohan Verma', '1ST24EC003', 'rohan.verma@jcet.edu', 'Electronics', 'A', 'ECE-A', 'Semester 3'),
  ('STU-4', 'Meera Nair', '1ST24EC004', 'meera.nair@jcet.edu', 'Electronics', 'A', 'ECE-A', 'Semester 3'),
  ('STU-5', 'Kabir Joshi', '1ST24EC005', 'kabir.joshi@jcet.edu', 'Electronics', 'A', 'ECE-A', 'Semester 3'),
  ('STU-6', 'Aarohi Iyer', '1ST24CS001', 'aarohi.iyer@jcet.edu', 'Computer Science', 'A', 'CSE-A', 'Semester 3'),
  ('STU-7', 'Vivaan Patel', '1ST24CS002', 'vivaan.patel@jcet.edu', 'Computer Science', 'A', 'CSE-A', 'Semester 3')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.timetable_events (id, day, start_time, end_time, subject, code, faculty, room, batch, color) VALUES
  ('1', 'Monday', '09:00', '10:00', 'Digital Electronics', 'EC301', 'Dr. Ananya Rao', 'Block A · 204', 'ECE-A', 'violet'),
  ('2', 'Tuesday', '10:15', '11:15', 'Signals & Systems', 'EC302', 'Prof. Kiran Rao', 'Block B · 105', 'ECE-A', 'blue'),
  ('3', 'Wednesday', '09:00', '10:00', 'Data Structures', 'CS303', 'Prof. Neha Kulkarni', 'Lab · 02', 'ECE-A', 'mint'),
  ('4', 'Thursday', '11:30', '12:30', 'Analog Electronics', 'EC304', 'Dr. Ananya Rao', 'Block A · 204', 'ECE-A', 'amber'),
  ('5', 'Friday', '09:00', '10:00', 'Digital Electronics', 'EC301', 'Dr. Ananya Rao', 'Lab · 01', 'ECE-A', 'violet'),
  ('6', 'Monday', '14:00', '15:00', 'Computer Organization', 'EC306', 'Prof. Neha Kulkarni', 'Block A · 301', 'ECE-A', 'blue')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.exam_halls (id, name, hall_number, building, capacity, rows, cols, usable_seats) VALUES
  ('HALL-101', 'Hall 101', '101', 'Academic Block A', 60, 6, 10, 60),
  ('HALL-102', 'Hall 102', '102', 'Academic Block B', 50, 5, 10, 50),
  ('HALL-103', 'Hall 103', '103', 'Engineering Science Block', 40, 5, 8, 40)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.examinations (id, name, departments, semester, subject_code, subject_name, faculty_name, date, start_time, end_time, eligible_student_ids, allocation_status) VALUES
  ('EXAM-101', 'Internal Assessment 1', ARRAY['Electronics', 'Computer Science'], 'Semester 3', 'EC301', 'Digital Electronics & Core Computing', 'Dr. Ananya Rao', '2026-12-18', '09:30', '11:30', ARRAY['STU-1', 'STU-2', 'STU-3', 'STU-4', 'STU-5', 'STU-6', 'STU-7'], 'Pending'),
  ('EXAM-102', 'Semester Examination · Signals & Systems', ARRAY['Electronics'], 'Semester 3', 'EC302', 'Signals & Systems', 'Prof. Kiran Rao', '2026-12-21', '14:00', '17:00', ARRAY['STU-1', 'STU-2', 'STU-3', 'STU-4', 'STU-5'], 'Pending')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.app_settings (key, value) VALUES
  ('invigilator_ratio', '30'::jsonb)
ON CONFLICT (key) DO NOTHING;
