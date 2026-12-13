-- =============================================================================
-- SmartTime (JCET) — 002 Row Level Security (RLS) Policies
-- Run AFTER 001_smarttime_schema.sql
-- =============================================================================

-- Security-definer role/identity lookup helpers
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_email()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT LOWER(COALESCE(email, '')) FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_name()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(full_name, '') FROM public.profiles WHERE id = auth.uid();
$$;

-- Enable RLS across all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.directory_people ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lost_found_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lost_found_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_halls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.examinations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_invigilation_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invigilation_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- 1. Profiles
DROP POLICY IF EXISTS profiles_select_policy ON public.profiles;
CREATE POLICY profiles_select_policy ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.current_user_role() IN ('Admin', 'Faculty'));

DROP POLICY IF EXISTS profiles_update_self_policy ON public.profiles;
CREATE POLICY profiles_update_self_policy ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.current_user_role() = 'Admin')
  WITH CHECK (id = auth.uid() OR public.current_user_role() = 'Admin');

DROP POLICY IF EXISTS profiles_admin_insert_policy ON public.profiles;
CREATE POLICY profiles_admin_insert_policy ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() = 'Admin'
    OR (id = auth.uid() AND role = 'Student')
  );

-- 1b. Admin-Only Faculty Invitations
DROP POLICY IF EXISTS faculty_invitations_admin_only ON public.faculty_invitations;
CREATE POLICY faculty_invitations_admin_only ON public.faculty_invitations
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'Admin')
  WITH CHECK (public.current_user_role() = 'Admin');

-- 2. Directory People
DROP POLICY IF EXISTS directory_select_auth ON public.directory_people;
CREATE POLICY directory_select_auth ON public.directory_people
  FOR SELECT TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS directory_admin_write ON public.directory_people;
CREATE POLICY directory_admin_write ON public.directory_people
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'Admin')
  WITH CHECK (public.current_user_role() = 'Admin');

-- 3. Subjects
DROP POLICY IF EXISTS subjects_select_auth ON public.subjects;
CREATE POLICY subjects_select_auth ON public.subjects
  FOR SELECT TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS subjects_admin_write ON public.subjects;
CREATE POLICY subjects_admin_write ON public.subjects
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'Admin')
  WITH CHECK (public.current_user_role() = 'Admin');

-- 4. Students Registry (Students see only themselves; Faculty & Admin see roster)
DROP POLICY IF EXISTS students_select_policy ON public.students;
CREATE POLICY students_select_policy ON public.students
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('Admin', 'Faculty')
    OR LOWER(email) = public.current_user_email()
  );

DROP POLICY IF EXISTS students_admin_write ON public.students;
CREATE POLICY students_admin_write ON public.students
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'Admin')
  WITH CHECK (public.current_user_role() = 'Admin');

-- 5. Timetable Events
DROP POLICY IF EXISTS timetable_select_auth ON public.timetable_events;
CREATE POLICY timetable_select_auth ON public.timetable_events
  FOR SELECT TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS timetable_write_policy ON public.timetable_events;
CREATE POLICY timetable_write_policy ON public.timetable_events
  FOR ALL TO authenticated
  USING (
    public.current_user_role() = 'Admin'
    OR (public.current_user_role() = 'Faculty' AND faculty = public.current_user_name())
  )
  WITH CHECK (
    public.current_user_role() = 'Admin'
    OR (public.current_user_role() = 'Faculty' AND faculty = public.current_user_name())
  );

-- 6. Attendance Records (Students read own only; Faculty & Admin manage)
DROP POLICY IF EXISTS attendance_select_policy ON public.attendance_records;
CREATE POLICY attendance_select_policy ON public.attendance_records
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('Admin', 'Faculty')
    OR EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = attendance_records.student_id
        AND LOWER(s.email) = public.current_user_email()
    )
  );

DROP POLICY IF EXISTS attendance_write_policy ON public.attendance_records;
CREATE POLICY attendance_write_policy ON public.attendance_records
  FOR ALL TO authenticated
  USING (public.current_user_role() IN ('Admin', 'Faculty'))
  WITH CHECK (public.current_user_role() IN ('Admin', 'Faculty'));

-- 7. Announcements (Students cannot create/delete; Faculty cannot create institution-wide)
DROP POLICY IF EXISTS announcements_select_policy ON public.announcements;
CREATE POLICY announcements_select_policy ON public.announcements
  FOR SELECT TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS announcements_insert_policy ON public.announcements;
CREATE POLICY announcements_insert_policy ON public.announcements
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_user_role() = 'Admin'
    OR (
      public.current_user_role() = 'Faculty'
      AND author_role = 'Faculty'
      AND audience IN ('Class', 'Department')
    )
  );

DROP POLICY IF EXISTS announcements_update_policy ON public.announcements;
CREATE POLICY announcements_update_policy ON public.announcements
  FOR UPDATE TO authenticated
  USING (TRUE)
  WITH CHECK (
    public.current_user_role() = 'Admin'
    OR (public.current_user_role() = 'Faculty' AND (LOWER(author_email) = public.current_user_email() OR author_name = public.current_user_name()))
    OR public.current_user_role() IN ('Student', 'Faculty')
  );

DROP POLICY IF EXISTS announcements_delete_policy ON public.announcements;
CREATE POLICY announcements_delete_policy ON public.announcements
  FOR DELETE TO authenticated
  USING (
    public.current_user_role() = 'Admin'
    OR (public.current_user_role() = 'Faculty' AND (LOWER(author_email) = public.current_user_email() OR author_name = public.current_user_name()))
  );

-- 8. Notifications
DROP POLICY IF EXISTS notifications_select_policy ON public.notifications;
CREATE POLICY notifications_select_policy ON public.notifications
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'Admin'
    OR public.current_user_role() = ANY(target_roles)
    OR public.current_user_email() = ANY(target_emails)
  );

DROP POLICY IF EXISTS notifications_insert_policy ON public.notifications;
CREATE POLICY notifications_insert_policy ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('Admin', 'Faculty', 'Student'));

DROP POLICY IF EXISTS notifications_update_policy ON public.notifications;
CREATE POLICY notifications_update_policy ON public.notifications
  FOR UPDATE TO authenticated
  USING (
    public.current_user_role() = 'Admin'
    OR public.current_user_role() = ANY(target_roles)
    OR public.current_user_email() = ANY(target_emails)
  );

-- 9. Academic Tasks (Admin sees all; Faculty manages own; Students have NO access)
DROP POLICY IF EXISTS tasks_select_policy ON public.academic_tasks;
CREATE POLICY tasks_select_policy ON public.academic_tasks
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'Admin'
    OR (
      public.current_user_role() = 'Faculty'
      AND (LOWER(faculty_email) = public.current_user_email() OR faculty_name = public.current_user_name())
    )
  );

DROP POLICY IF EXISTS tasks_write_policy ON public.academic_tasks;
CREATE POLICY tasks_write_policy ON public.academic_tasks
  FOR ALL TO authenticated
  USING (
    public.current_user_role() = 'Admin'
    OR (
      public.current_user_role() = 'Faculty'
      AND (LOWER(faculty_email) = public.current_user_email() OR faculty_name = public.current_user_name())
    )
  )
  WITH CHECK (
    public.current_user_role() = 'Admin'
    OR (
      public.current_user_role() = 'Faculty'
      AND (LOWER(faculty_email) = public.current_user_email() OR faculty_name = public.current_user_name())
    )
  );

-- 10. Lost & Found Reports & Claims
DROP POLICY IF EXISTS lf_reports_select_policy ON public.lost_found_reports;
CREATE POLICY lf_reports_select_policy ON public.lost_found_reports
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'Admin'
    OR status IN ('Published', 'Claim Requested', 'Recovered')
    OR LOWER(reporter_email) = public.current_user_email()
  );

DROP POLICY IF EXISTS lf_reports_insert_policy ON public.lost_found_reports;
CREATE POLICY lf_reports_insert_policy ON public.lost_found_reports
  FOR INSERT TO authenticated
  WITH CHECK (
    LOWER(reporter_email) = public.current_user_email()
    AND (public.current_user_role() = 'Admin' OR status = 'Pending Approval')
  );

DROP POLICY IF EXISTS lf_reports_admin_update_delete ON public.lost_found_reports;
CREATE POLICY lf_reports_admin_update_delete ON public.lost_found_reports
  FOR UPDATE TO authenticated
  USING (public.current_user_role() = 'Admin')
  WITH CHECK (public.current_user_role() = 'Admin');

DROP POLICY IF EXISTS lf_reports_admin_delete ON public.lost_found_reports;
CREATE POLICY lf_reports_admin_delete ON public.lost_found_reports
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'Admin');

DROP POLICY IF EXISTS lf_claims_select_policy ON public.lost_found_claims;
CREATE POLICY lf_claims_select_policy ON public.lost_found_claims
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'Admin'
    OR LOWER(claimant_email) = public.current_user_email()
  );

DROP POLICY IF EXISTS lf_claims_insert_policy ON public.lost_found_claims;
CREATE POLICY lf_claims_insert_policy ON public.lost_found_claims
  FOR INSERT TO authenticated
  WITH CHECK (LOWER(claimant_email) = public.current_user_email());

DROP POLICY IF EXISTS lf_claims_admin_update ON public.lost_found_claims;
CREATE POLICY lf_claims_admin_update ON public.lost_found_claims
  FOR UPDATE TO authenticated
  USING (public.current_user_role() = 'Admin')
  WITH CHECK (public.current_user_role() = 'Admin');

-- 11. Examination Halls & Examinations (Read by authenticated; Write Admin only)
DROP POLICY IF EXISTS exam_halls_select_auth ON public.exam_halls;
CREATE POLICY exam_halls_select_auth ON public.exam_halls
  FOR SELECT TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS exam_halls_admin_write ON public.exam_halls;
CREATE POLICY exam_halls_admin_write ON public.exam_halls
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'Admin')
  WITH CHECK (public.current_user_role() = 'Admin');

DROP POLICY IF EXISTS exams_select_auth ON public.examinations;
CREATE POLICY exams_select_auth ON public.examinations
  FOR SELECT TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS exams_admin_write ON public.examinations;
CREATE POLICY exams_admin_write ON public.examinations
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'Admin')
  WITH CHECK (public.current_user_role() = 'Admin');

-- 12. Exam Seat Allocations (Students see ONLY own seat; Faculty read; Admin full)
DROP POLICY IF EXISTS exam_allocations_select_policy ON public.exam_allocations;
CREATE POLICY exam_allocations_select_policy ON public.exam_allocations
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() IN ('Admin', 'Faculty')
    OR LOWER(email) = public.current_user_email()
    OR EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = exam_allocations.student_id
        AND LOWER(s.email) = public.current_user_email()
    )
  );

DROP POLICY IF EXISTS exam_allocations_admin_write ON public.exam_allocations;
CREATE POLICY exam_allocations_admin_write ON public.exam_allocations
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'Admin')
  WITH CHECK (public.current_user_role() = 'Admin');

-- 13. Faculty Invigilation Assignments & History (Faculty see ONLY own duties; Admin full)
DROP POLICY IF EXISTS invig_select_policy ON public.exam_invigilation_assignments;
CREATE POLICY invig_select_policy ON public.exam_invigilation_assignments
  FOR SELECT TO authenticated
  USING (
    public.current_user_role() = 'Admin'
    OR (
      public.current_user_role() = 'Faculty'
      AND (
        LOWER(faculty_email) = public.current_user_email()
        OR public.current_user_email() = ANY(faculty_all_emails)
        OR faculty_name = public.current_user_name()
      )
    )
  );

DROP POLICY IF EXISTS invig_admin_write ON public.exam_invigilation_assignments;
CREATE POLICY invig_admin_write ON public.exam_invigilation_assignments
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'Admin')
  WITH CHECK (public.current_user_role() = 'Admin');

DROP POLICY IF EXISTS invig_history_admin_select ON public.invigilation_history;
CREATE POLICY invig_history_admin_select ON public.invigilation_history
  FOR SELECT TO authenticated
  USING (public.current_user_role() = 'Admin');

DROP POLICY IF EXISTS invig_history_admin_write ON public.invigilation_history;
CREATE POLICY invig_history_admin_write ON public.invigilation_history
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'Admin')
  WITH CHECK (public.current_user_role() = 'Admin');

-- 14. App Settings
DROP POLICY IF EXISTS app_settings_select_auth ON public.app_settings;
CREATE POLICY app_settings_select_auth ON public.app_settings
  FOR SELECT TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS app_settings_admin_write ON public.app_settings;
CREATE POLICY app_settings_admin_write ON public.app_settings
  FOR ALL TO authenticated
  USING (public.current_user_role() = 'Admin')
  WITH CHECK (public.current_user_role() = 'Admin');
