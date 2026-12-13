-- =============================================================================
-- SmartTime (JCET) — 001 Relational PostgreSQL Schema & Multi-User Auth Triggers
-- Safe to run once or re-run idempotently on your Supabase project
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. User Profiles (1:1 with auth.users via UUID)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Student' CHECK (role IN ('Student', 'Faculty', 'Admin')),
  initials TEXT NOT NULL DEFAULT 'ST',
  department TEXT NOT NULL DEFAULT 'Electronics',
  semester TEXT NOT NULL DEFAULT 'Semester 3',
  section TEXT NOT NULL DEFAULT '',
  batch TEXT NOT NULL DEFAULT '',
  usn TEXT UNIQUE,
  faculty_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure column exists if upgrading from earlier schema
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS section TEXT NOT NULL DEFAULT '';

-- 2. Admin-Issued Faculty Invitations (only Admins can insert/manage via RLS)
CREATE TABLE IF NOT EXISTS public.faculty_invitations (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  faculty_id TEXT NOT NULL UNIQUE,
  department TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Activated', 'Revoked')),
  invited_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  activated_at TIMESTAMPTZ
);

-- 3. Institutional People Directory (Faculty & Student roster metadata)
CREATE TABLE IF NOT EXISTS public.directory_people (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('Faculty', 'Student')),
  department TEXT NOT NULL,
  faculty_id TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.directory_people ADD COLUMN IF NOT EXISTS faculty_id TEXT DEFAULT '';

-- 4. Subjects
CREATE TABLE IF NOT EXISTS public.subjects (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  faculty TEXT NOT NULL,
  hours INTEGER NOT NULL DEFAULT 3 CHECK (hours > 0),
  department TEXT NOT NULL,
  batches TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Students Registry
CREATE TABLE IF NOT EXISTS public.students (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  usn TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  department TEXT NOT NULL,
  section TEXT NOT NULL DEFAULT 'A',
  batch TEXT NOT NULL,
  semester TEXT NOT NULL DEFAULT 'Semester 3',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS section TEXT NOT NULL DEFAULT 'A';

-- 6. Trigger: Provision profile & role securely on auth.users signup
-- SECURITY GUARANTEE:
--   - Public signups NEVER receive Admin or Faculty role from client metadata.
--   - Faculty role is granted ONLY if an authenticated Admin pre-created a Pending row in public.faculty_invitations.
--   - All other signups receive Student role and automatically register in public.students (if USN provided).
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inv RECORD;
  safe_role TEXT := 'Student';
  computed_name TEXT;
  computed_initials TEXT;
  clean_email TEXT;
  clean_dept TEXT;
  clean_sem TEXT;
  clean_sec TEXT;
  clean_batch TEXT;
  clean_usn TEXT;
  clean_fac_id TEXT;
BEGIN
  clean_email := LOWER(TRIM(NEW.email));

  -- Check for a trusted Admin-created Faculty invitation
  SELECT * INTO inv
  FROM public.faculty_invitations
  WHERE LOWER(email) = clean_email
    AND status = 'Pending'
  LIMIT 1;

  IF FOUND THEN
    safe_role := 'Faculty';
    computed_name := COALESCE(NULLIF(TRIM(inv.full_name), ''), split_part(clean_email, '@', 1));
    clean_dept := COALESCE(NULLIF(TRIM(inv.department), ''), 'Electronics');
    clean_fac_id := NULLIF(TRIM(inv.faculty_id), '');
    clean_sem := '';
    clean_sec := '';
    clean_batch := '';
    clean_usn := NULL;

    UPDATE public.faculty_invitations
    SET status = 'Activated', activated_at = NOW()
    WHERE id = inv.id;
  ELSE
    safe_role := 'Student';
    computed_name := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''), split_part(clean_email, '@', 1));
    clean_dept := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'department'), ''), 'Electronics');
    clean_sem := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'semester'), ''), 'Semester 3');
    clean_sec := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'section'), ''), 'A');
    clean_batch := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'batch'), ''), '');
    clean_usn := NULLIF(UPPER(TRIM(COALESCE(NEW.raw_user_meta_data->>'usn', ''))), '');
    clean_fac_id := NULL;
  END IF;

  computed_initials := UPPER(LEFT(regexp_replace(computed_name, '^(Dr\.|Prof\.)\s*', '', 'i'), 2));
  IF LENGTH(computed_initials) < 2 THEN
    computed_initials := UPPER(LEFT(computed_name, 2));
  END IF;

  INSERT INTO public.profiles (
    id, email, full_name, role, initials, department, semester, section, batch, usn, faculty_id, status
  )
  VALUES (
    NEW.id,
    clean_email,
    computed_name,
    safe_role,
    computed_initials,
    clean_dept,
    clean_sem,
    clean_sec,
    clean_batch,
    clean_usn,
    clean_fac_id,
    'Active'
  )
  ON CONFLICT (id) DO NOTHING;

  -- Sync Faculty into directory_people
  IF safe_role = 'Faculty' THEN
    INSERT INTO public.directory_people (id, name, email, type, department, faculty_id, status)
    VALUES ('FAC-' || SUBSTRING(NEW.id::text, 1, 8), computed_name, clean_email, 'Faculty', clean_dept, COALESCE(clean_fac_id, ''), 'Active')
    ON CONFLICT (email) DO UPDATE
      SET name = EXCLUDED.name,
          department = EXCLUDED.department,
          faculty_id = EXCLUDED.faculty_id,
          status = 'Active';
  END IF;

  -- Sync Student into students registry if USN provided
  IF safe_role = 'Student' AND clean_usn IS NOT NULL THEN
    INSERT INTO public.students (id, name, usn, email, department, section, batch, semester)
    VALUES (
      'STU-' || SUBSTRING(NEW.id::text, 1, 8),
      computed_name,
      clean_usn,
      clean_email,
      clean_dept,
      COALESCE(NULLIF(clean_sec, ''), 'A'),
      COALESCE(NULLIF(clean_batch, ''), 'ECE-A'),
      COALESCE(NULLIF(clean_sem, ''), 'Semester 3')
    )
    ON CONFLICT (email) DO UPDATE
      SET name = EXCLUDED.name,
          usn = EXCLUDED.usn,
          department = EXCLUDED.department,
          section = EXCLUDED.section,
          batch = EXCLUDED.batch,
          semester = EXCLUDED.semester;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. Guard: block non-Admin users from escalating their own role column
CREATE OR REPLACE FUNCTION public.prevent_non_admin_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  actor_role TEXT;
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    SELECT role INTO actor_role FROM public.profiles WHERE id = auth.uid();
    IF actor_role IS DISTINCT FROM 'Admin' THEN
      RAISE EXCEPTION 'Only an Admin can modify user roles.';
    END IF;
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_profile_role_update ON public.profiles;
CREATE TRIGGER guard_profile_role_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_non_admin_role_escalation();

-- 8. Safe login identifier resolver (allows Student USN or Faculty ID login without exposing profiles table)
CREATE OR REPLACE FUNCTION public.resolve_portal_login_email(p_identifier TEXT, p_role TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cleaned TEXT := LOWER(TRIM(COALESCE(p_identifier, '')));
  found_email TEXT;
BEGIN
  IF cleaned = '' THEN
    RETURN NULL;
  END IF;

  IF POSITION('@' IN cleaned) > 0 THEN
    RETURN cleaned;
  END IF;

  IF p_role = 'Student' THEN
    SELECT p.email INTO found_email
    FROM public.profiles p
    WHERE LOWER(COALESCE(p.usn, '')) = cleaned
      AND p.role = 'Student'
      AND p.status = 'Active'
    LIMIT 1;

    IF found_email IS NULL THEN
      SELECT LOWER(s.email) INTO found_email
      FROM public.students s
      WHERE LOWER(COALESCE(s.usn, '')) = cleaned
      LIMIT 1;
    END IF;
    RETURN found_email;
  ELSIF p_role = 'Faculty' THEN
    SELECT p.email INTO found_email
    FROM public.profiles p
    WHERE LOWER(COALESCE(p.faculty_id, '')) = cleaned
      AND p.role = 'Faculty'
      AND p.status = 'Active'
    LIMIT 1;
    RETURN found_email;
  END IF;

  RETURN NULL;
END;
$$;

GRANT EXECUTE ON FUNCTION public.resolve_portal_login_email(TEXT, TEXT) TO anon, authenticated;

-- 9. Weekly Timetable Events
CREATE TABLE IF NOT EXISTS public.timetable_events (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  day TEXT NOT NULL CHECK (day IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday')),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  subject TEXT NOT NULL,
  code TEXT NOT NULL,
  faculty TEXT NOT NULL,
  room TEXT NOT NULL,
  batch TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT 'violet',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_timetable_order CHECK (start_time < end_time)
);

-- 10. Attendance Records
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  student_id TEXT NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  usn TEXT NOT NULL,
  department TEXT NOT NULL,
  batch TEXT NOT NULL,
  subject_code TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  faculty_name TEXT NOT NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Present', 'Absent', 'On Duty')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_attendance_slot UNIQUE (student_id, subject_code, batch, date)
);

-- 11. Announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('General', 'Academic', 'Examination', 'Events', 'Urgent')),
  audience TEXT NOT NULL CHECK (audience IN ('Everyone', 'Students', 'Faculty', 'Department', 'Class')),
  target_department TEXT NOT NULL DEFAULT '',
  target_batch TEXT NOT NULL DEFAULT '',
  priority TEXT NOT NULL DEFAULT 'Normal' CHECK (priority IN ('Low', 'Normal', 'High', 'Urgent')),
  publish_date TEXT NOT NULL,
  expiry_date TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Published' CHECK (status IN ('Published', 'Draft')),
  author_name TEXT NOT NULL,
  author_email TEXT NOT NULL DEFAULT '',
  author_role TEXT NOT NULL CHECK (author_role IN ('Admin', 'Faculty')),
  read_by TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  dedupe_key TEXT UNIQUE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  target_roles TEXT[] NOT NULL DEFAULT '{}',
  target_emails TEXT[] NOT NULL DEFAULT '{}',
  target_batch TEXT NOT NULL DEFAULT '',
  target_department TEXT NOT NULL DEFAULT '',
  read_by TEXT[] NOT NULL DEFAULT '{}'
);

-- 13. Academic Tasks (Faculty Monitoring)
CREATE TABLE IF NOT EXISTS public.academic_tasks (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  department TEXT NOT NULL,
  semester TEXT NOT NULL,
  subject_code TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  faculty_name TEXT NOT NULL,
  faculty_email TEXT NOT NULL,
  deadline TEXT NOT NULL,
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  status TEXT NOT NULL CHECK (status IN ('Pending', 'In Progress', 'Completed')),
  notes JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- 14. Campus Lost & Found Reports and Claims
CREATE TABLE IF NOT EXISTS public.lost_found_reports (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  report_type TEXT NOT NULL CHECK (report_type IN ('Lost', 'Found')),
  item_name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  date TEXT NOT NULL,
  reporter_name TEXT NOT NULL,
  reporter_email TEXT NOT NULL,
  reporter_role TEXT NOT NULL CHECK (reporter_role IN ('Student', 'Faculty', 'Admin')),
  private_contact TEXT NOT NULL,
  safe_contact_note TEXT NOT NULL DEFAULT 'Contact via SmartTime Verified Claim Desk',
  photo_data_url TEXT NOT NULL DEFAULT '',
  photo_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('Pending Approval', 'Published', 'Claim Requested', 'Recovered', 'Rejected', 'Closed')),
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.lost_found_claims (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  report_id TEXT NOT NULL REFERENCES public.lost_found_reports(id) ON DELETE CASCADE,
  claimant_name TEXT NOT NULL,
  claimant_email TEXT NOT NULL,
  claimant_role TEXT NOT NULL CHECK (claimant_role IN ('Student', 'Faculty', 'Admin')),
  proof_description TEXT NOT NULL,
  safe_contact_handle TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

-- 15. Examination Halls
CREATE TABLE IF NOT EXISTS public.exam_halls (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  hall_number TEXT NOT NULL UNIQUE,
  building TEXT NOT NULL DEFAULT 'Academic Block A',
  capacity INTEGER NOT NULL CHECK (capacity > 0),
  rows INTEGER NOT NULL CHECK (rows > 0),
  cols INTEGER NOT NULL CHECK (cols > 0),
  usable_seats INTEGER NOT NULL CHECK (usable_seats > 0 AND usable_seats <= capacity AND usable_seats <= rows * cols),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. Examinations
CREATE TABLE IF NOT EXISTS public.examinations (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  departments TEXT[] NOT NULL DEFAULT '{}',
  semester TEXT NOT NULL,
  subject_code TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  faculty_name TEXT NOT NULL,
  date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  eligible_student_ids TEXT[] NOT NULL DEFAULT '{}',
  allocation_status TEXT NOT NULL DEFAULT 'Pending' CHECK (allocation_status IN ('Pending', 'Allocated', 'Partial', 'Unallocated', 'Cancelled', 'Completed')),
  allocation_summary JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_exam_time_order CHECK (start_time < end_time)
);

-- 17. Student Examination Hall Seat Allocations
CREATE TABLE IF NOT EXISTS public.exam_allocations (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  exam_id TEXT NOT NULL REFERENCES public.examinations(id) ON DELETE CASCADE,
  exam_name TEXT NOT NULL,
  subject_code TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  student_id TEXT NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  usn TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  department TEXT NOT NULL,
  batch TEXT NOT NULL,
  section TEXT NOT NULL,
  section_key TEXT NOT NULL,
  semester TEXT NOT NULL,
  hall_id TEXT NOT NULL REFERENCES public.exam_halls(id) ON DELETE RESTRICT,
  hall_name TEXT NOT NULL,
  hall_number TEXT NOT NULL,
  building TEXT NOT NULL DEFAULT 'Academic Block A',
  row_num INTEGER NOT NULL CHECK (row_num > 0),
  col_num INTEGER NOT NULL CHECK (col_num > 0),
  seat_number TEXT NOT NULL,
  seat_index INTEGER NOT NULL CHECK (seat_index > 0),
  CONSTRAINT uq_exam_student_once UNIQUE (exam_id, student_id),
  CONSTRAINT uq_exam_hall_coord_once UNIQUE (exam_id, hall_id, row_num, col_num)
);

-- 18. Faculty Examination Invigilation Assignments & History
CREATE TABLE IF NOT EXISTS public.exam_invigilation_assignments (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  exam_id TEXT NOT NULL REFERENCES public.examinations(id) ON DELETE CASCADE,
  exam_name TEXT NOT NULL,
  subject_code TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  reporting_time TEXT NOT NULL,
  hall_id TEXT NOT NULL REFERENCES public.exam_halls(id) ON DELETE CASCADE,
  hall_name TEXT NOT NULL,
  hall_number TEXT NOT NULL,
  building TEXT NOT NULL DEFAULT 'Academic Block A',
  student_count INTEGER NOT NULL DEFAULT 0 CHECK (student_count >= 0),
  hall_departments TEXT[] NOT NULL DEFAULT '{}',
  faculty_id TEXT NOT NULL,
  faculty_name TEXT NOT NULL,
  faculty_email TEXT NOT NULL DEFAULT '',
  faculty_all_emails TEXT[] NOT NULL DEFAULT '{}',
  faculty_department TEXT NOT NULL DEFAULT '',
  same_department_assigned BOOLEAN NOT NULL DEFAULT FALSE,
  role_label TEXT NOT NULL DEFAULT 'Chief Invigilator',
  assigned_by TEXT NOT NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  assignment_mode TEXT NOT NULL DEFAULT 'auto' CHECK (assignment_mode IN ('auto', 'manual')),
  CONSTRAINT uq_invig_faculty_hall UNIQUE (exam_id, hall_id, faculty_name)
);

CREATE TABLE IF NOT EXISTS public.invigilation_history (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  action TEXT NOT NULL,
  exam_id TEXT NOT NULL,
  exam_name TEXT NOT NULL,
  hall_number TEXT NOT NULL,
  details TEXT NOT NULL,
  actor TEXT NOT NULL
);

-- 19. Application Settings
CREATE TABLE IF NOT EXISTS public.app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_usn ON public.profiles(usn);
CREATE INDEX IF NOT EXISTS idx_profiles_faculty_id ON public.profiles(faculty_id);
CREATE INDEX IF NOT EXISTS idx_faculty_invitations_email ON public.faculty_invitations(email);
CREATE INDEX IF NOT EXISTS idx_timetable_faculty_day ON public.timetable_events(faculty, day);
CREATE INDEX IF NOT EXISTS idx_attendance_student_date ON public.attendance_records(student_id, date);
CREATE INDEX IF NOT EXISTS idx_attendance_subject_batch ON public.attendance_records(subject_code, batch);
CREATE INDEX IF NOT EXISTS idx_announcements_publish ON public.announcements(publish_date);
CREATE INDEX IF NOT EXISTS idx_notifications_timestamp ON public.notifications(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_tasks_faculty_deadline ON public.academic_tasks(faculty_email, deadline);
CREATE INDEX IF NOT EXISTS idx_lf_reports_status ON public.lost_found_reports(status, category);
CREATE INDEX IF NOT EXISTS idx_lf_claims_report ON public.lost_found_claims(report_id);
CREATE INDEX IF NOT EXISTS idx_exam_allocations_exam_hall ON public.exam_allocations(exam_id, hall_id);
CREATE INDEX IF NOT EXISTS idx_exam_allocations_student ON public.exam_allocations(student_id);
CREATE INDEX IF NOT EXISTS idx_invig_exam_faculty ON public.exam_invigilation_assignments(exam_id, faculty_email);

-- Backfill profiles safely for any pre-existing auth.users rows lacking a linked profile
-- Strictly assigns 'Student' role unless an active Pending Faculty invitation exists; NEVER auto-assigns Admin.
INSERT INTO public.profiles (id, email, full_name, role, initials, department, status)
SELECT
  u.id,
  LOWER(TRIM(u.email)),
  COALESCE(NULLIF(TRIM(fi.full_name), ''), NULLIF(TRIM(u.raw_user_meta_data->>'full_name'), ''), split_part(LOWER(TRIM(u.email)), '@', 1)),
  CASE WHEN fi.id IS NOT NULL THEN 'Faculty' ELSE 'Student' END,
  UPPER(LEFT(COALESCE(NULLIF(TRIM(fi.full_name), ''), NULLIF(TRIM(u.raw_user_meta_data->>'full_name'), ''), u.email), 2)),
  COALESCE(NULLIF(TRIM(fi.department), ''), NULLIF(TRIM(u.raw_user_meta_data->>'department'), ''), 'Electronics'),
  'Active'
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
LEFT JOIN public.faculty_invitations fi ON LOWER(fi.email) = LOWER(TRIM(u.email)) AND fi.status = 'Pending'
WHERE p.id IS NULL AND u.email IS NOT NULL
ON CONFLICT (id) DO NOTHING;
