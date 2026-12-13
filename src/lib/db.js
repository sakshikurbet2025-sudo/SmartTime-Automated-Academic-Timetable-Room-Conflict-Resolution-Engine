import { supabase, getSupabaseEnvStatus, createEphemeralAuthClient } from './supabase.js';

export const SMARTTIME_TABLES = [
  'profiles',
  'faculty_invitations',
  'directory_people',
  'subjects',
  'students',
  'timetable_events',
  'attendance_records',
  'announcements',
  'notifications',
  'academic_tasks',
  'lost_found_reports',
  'lost_found_claims',
  'exam_halls',
  'examinations',
  'exam_allocations',
  'exam_invigilation_assignments',
  'invigilation_history',
  'app_settings'
];

function isMissingTableError(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '').toLowerCase();
  return code === '42P01' || code === 'PGRST205' || msg.includes('could not find the table') || msg.includes('does not exist');
}

// ---------------------------------------------------------------------------
// Generic Reusable CRUD Operations
// ---------------------------------------------------------------------------
export async function fetchRows(table, { orderBy = null, ascending = true, match = null } = {}) {
  if (!supabase) return { ok: false, data: null, error: 'Supabase not configured', missingTable: false };
  try {
    let q = supabase.from(table).select('*');
    if (match && typeof match === 'object') {
      Object.entries(match).forEach(([k, v]) => {
        q = q.eq(k, v);
      });
    }
    if (orderBy) {
      q = q.order(orderBy, { ascending });
    }
    const { data, error } = await q;
    if (error) {
      return { ok: false, data: null, error: error.message, missingTable: isMissingTableError(error) };
    }
    return { ok: true, data: Array.isArray(data) ? data : [], error: null, missingTable: false };
  } catch (err) {
    return { ok: false, data: null, error: err?.message || `Failed reading ${table}`, missingTable: false };
  }
}

export async function insertRow(table, row) {
  if (!supabase) return { ok: false, data: null, error: 'Supabase not configured' };
  try {
    const { data, error } = await supabase.from(table).insert(row).select().single();
    if (error) return { ok: false, data: null, error: error.message, missingTable: isMissingTableError(error) };
    return { ok: true, data, error: null };
  } catch (err) {
    return { ok: false, data: null, error: err?.message || `Failed inserting into ${table}` };
  }
}

export async function upsertRows(table, rows, onConflict = 'id') {
  if (!supabase) return { ok: false, data: null, error: 'Supabase not configured' };
  const list = Array.isArray(rows) ? rows : [rows];
  if (list.length === 0) return { ok: true, data: [], error: null };
  try {
    const { data, error } = await supabase.from(table).upsert(list, { onConflict }).select();
    if (error) return { ok: false, data: null, error: error.message, missingTable: isMissingTableError(error) };
    return { ok: true, data: Array.isArray(data) ? data : [], error: null };
  } catch (err) {
    return { ok: false, data: null, error: err?.message || `Failed upserting ${table}` };
  }
}

export async function updateRow(table, id, patch, idColumn = 'id') {
  if (!supabase) return { ok: false, data: null, error: 'Supabase not configured' };
  try {
    const { data, error } = await supabase.from(table).update(patch).eq(idColumn, id).select().single();
    if (error) return { ok: false, data: null, error: error.message, missingTable: isMissingTableError(error) };
    return { ok: true, data, error: null };
  } catch (err) {
    return { ok: false, data: null, error: err?.message || `Failed updating ${table}` };
  }
}

export async function deleteRow(table, id, idColumn = 'id') {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  try {
    const { error } = await supabase.from(table).delete().eq(idColumn, id);
    if (error) return { ok: false, error: error.message, missingTable: isMissingTableError(error) };
    return { ok: true, error: null };
  } catch (err) {
    return { ok: false, error: err?.message || `Failed deleting from ${table}` };
  }
}

export async function deleteWhere(table, match) {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  try {
    let q = supabase.from(table).delete();
    Object.entries(match || {}).forEach(([k, v]) => {
      q = q.eq(k, v);
    });
    const { error } = await q;
    if (error) return { ok: false, error: error.message, missingTable: isMissingTableError(error) };
    return { ok: true, error: null };
  } catch (err) {
    return { ok: false, error: err?.message || `Failed deleting rows from ${table}` };
  }
}

// ---------------------------------------------------------------------------
// Schema Mappers (DB snake_case <-> App camelCase)
// ---------------------------------------------------------------------------
export const dbMappers = {
  profileFromDb: (r) => ({
    id: r.id,
    email: r.email,
    name: r.full_name,
    role: r.role,
    initials: r.initials || String(r.full_name || 'ST').slice(0, 2).toUpperCase(),
    department: r.department || 'Electronics',
    semester: r.semester || 'Semester 3',
    section: r.section || '',
    batch: r.batch || '',
    usn: r.usn || '',
    facultyId: r.faculty_id || '',
    status: r.status || 'Active',
    createdAt: r.created_at
  }),

  personFromDb: (r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    type: r.type,
    department: r.department,
    facultyId: r.faculty_id || '',
    status: r.status
  }),
  personToDb: (p) => ({
    id: String(p.id),
    name: p.name,
    email: p.email,
    type: p.type,
    department: p.department,
    faculty_id: p.facultyId || '',
    status: p.status || 'Active'
  }),

  subjectFromDb: (r) => ({
    id: r.id,
    code: r.code,
    name: r.name,
    faculty: r.faculty,
    hours: r.hours,
    department: r.department,
    batches: r.batches || []
  }),
  subjectToDb: (s) => ({
    id: String(s.id),
    code: s.code,
    name: s.name,
    faculty: s.faculty,
    hours: Number(s.hours) || 3,
    department: s.department,
    batches: Array.isArray(s.batches) ? s.batches : []
  }),

  studentFromDb: (r) => ({
    id: r.id,
    name: r.name,
    usn: r.usn,
    email: r.email,
    department: r.department,
    section: r.section || 'A',
    batch: r.batch,
    semester: r.semester
  }),
  studentToDb: (s) => ({
    id: String(s.id),
    name: s.name,
    usn: s.usn,
    email: s.email,
    department: s.department,
    section: s.section || 'A',
    batch: s.batch,
    semester: s.semester || 'Semester 3'
  }),

  eventFromDb: (r) => ({
    id: Number.isFinite(Number(r.id)) ? Number(r.id) : r.id,
    day: r.day,
    start: r.start_time,
    end: r.end_time,
    subject: r.subject,
    code: r.code,
    faculty: r.faculty,
    room: r.room,
    batch: r.batch,
    color: r.color || 'violet'
  }),
  eventToDb: (e) => ({
    id: String(e.id),
    day: e.day,
    start_time: e.start,
    end_time: e.end,
    subject: e.subject,
    code: e.code,
    faculty: e.faculty,
    room: e.room,
    batch: e.batch,
    color: e.color || 'violet'
  }),

  attendanceFromDb: (r) => ({
    id: r.id,
    studentId: r.student_id,
    studentName: r.student_name,
    usn: r.usn,
    department: r.department,
    batch: r.batch,
    subjectCode: r.subject_code,
    subjectName: r.subject_name,
    facultyName: r.faculty_name,
    date: r.date,
    status: r.status
  }),
  attendanceToDb: (a) => ({
    id: String(a.id),
    student_id: String(a.studentId),
    student_name: a.studentName,
    usn: a.usn,
    department: a.department,
    batch: a.batch,
    subject_code: a.subjectCode,
    subject_name: a.subjectName,
    faculty_name: a.facultyName,
    date: a.date,
    status: a.status
  }),

  announcementFromDb: (r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    audience: r.audience,
    targetDepartment: r.target_department || '',
    targetBatch: r.target_batch || '',
    priority: r.priority || 'Normal',
    publishDate: r.publish_date,
    expiryDate: r.expiry_date || '',
    status: r.status || 'Published',
    authorName: r.author_name,
    authorEmail: r.author_email || '',
    authorRole: r.author_role,
    createdAt: r.created_at,
    readBy: r.read_by || []
  }),
  announcementToDb: (a) => ({
    id: String(a.id),
    title: a.title,
    description: a.description,
    category: a.category,
    audience: a.audience,
    target_department: a.targetDepartment || '',
    target_batch: a.targetBatch || '',
    priority: a.priority || 'Normal',
    publish_date: a.publishDate,
    expiry_date: a.expiryDate || '',
    status: a.status || 'Published',
    author_name: a.authorName,
    author_email: a.authorEmail || '',
    author_role: a.authorRole,
    read_by: Array.isArray(a.readBy) ? a.readBy : [],
    created_at: a.createdAt || new Date().toISOString()
  }),

  notificationFromDb: (r) => ({
    id: r.id,
    dedupeKey: r.dedupe_key,
    type: r.type,
    title: r.title,
    description: r.description,
    timestamp: r.timestamp,
    targetRoles: r.target_roles || [],
    targetEmails: r.target_emails || [],
    targetBatch: r.target_batch || '',
    targetDepartment: r.target_department || '',
    readBy: r.read_by || []
  }),
  notificationToDb: (n) => ({
    id: String(n.id),
    dedupe_key: n.dedupeKey || String(n.id),
    type: n.type,
    title: n.title,
    description: n.description,
    timestamp: n.timestamp || new Date().toISOString(),
    target_roles: Array.isArray(n.targetRoles) ? n.targetRoles : [],
    target_emails: Array.isArray(n.targetEmails) ? n.targetEmails : [],
    target_batch: n.targetBatch || '',
    target_department: n.targetDepartment || '',
    read_by: Array.isArray(n.readBy) ? n.readBy : []
  }),

  taskFromDb: (r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    department: r.department,
    semester: r.semester,
    subjectCode: r.subject_code,
    subjectName: r.subject_name,
    facultyName: r.faculty_name,
    facultyEmail: r.faculty_email,
    deadline: r.deadline,
    progress: r.progress,
    status: r.status,
    notes: Array.isArray(r.notes) ? r.notes : [],
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    completedAt: r.completed_at
  }),
  taskToDb: (t) => ({
    id: String(t.id),
    title: t.title,
    description: t.description,
    category: t.category,
    department: t.department,
    semester: t.semester,
    subject_code: t.subjectCode,
    subject_name: t.subjectName,
    faculty_name: t.facultyName,
    faculty_email: t.facultyEmail,
    deadline: t.deadline,
    progress: Number(t.progress) || 0,
    status: t.status,
    notes: Array.isArray(t.notes) ? t.notes : [],
    created_at: t.createdAt || new Date().toISOString(),
    updated_at: t.updatedAt || new Date().toISOString(),
    completed_at: t.completedAt || null
  }),

  lfReportFromDb: (r) => ({
    id: r.id,
    reportType: r.report_type,
    itemName: r.item_name,
    description: r.description,
    category: r.category,
    location: r.location,
    date: r.date,
    reporterName: r.reporter_name,
    reporterEmail: r.reporter_email,
    reporterRole: r.reporter_role,
    privateContact: r.private_contact,
    safeContactNote: r.safe_contact_note,
    photoDataUrl: r.photo_data_url || '',
    photoName: r.photo_name || '',
    status: r.status,
    adminNote: r.admin_note || '',
    createdAt: r.created_at,
    updatedAt: r.updated_at
  }),
  lfReportToDb: (r) => ({
    id: String(r.id),
    report_type: r.reportType,
    item_name: r.itemName,
    description: r.description,
    category: r.category,
    location: r.location,
    date: r.date,
    reporter_name: r.reporterName,
    reporter_email: r.reporterEmail,
    reporter_role: r.reporterRole,
    private_contact: r.privateContact,
    safe_contact_note: r.safeContactNote || '',
    photo_data_url: r.photoDataUrl || '',
    photo_name: r.photoName || '',
    status: r.status,
    admin_note: r.adminNote || '',
    created_at: r.createdAt || new Date().toISOString(),
    updated_at: r.updatedAt || new Date().toISOString()
  }),

  lfClaimFromDb: (r) => ({
    id: r.id,
    reportId: r.report_id,
    claimantName: r.claimant_name,
    claimantEmail: r.claimant_email,
    claimantRole: r.claimant_role,
    proofDescription: r.proof_description,
    safeContactHandle: r.safe_contact_handle,
    status: r.status,
    adminNote: r.admin_note || '',
    createdAt: r.created_at,
    reviewedAt: r.reviewed_at
  }),
  lfClaimToDb: (c) => ({
    id: String(c.id),
    report_id: String(c.reportId),
    claimant_name: c.claimantName,
    claimant_email: c.claimantEmail,
    claimant_role: c.claimantRole,
    proof_description: c.proofDescription,
    safe_contact_handle: c.safeContactHandle,
    status: c.status,
    admin_note: c.adminNote || '',
    created_at: c.createdAt || new Date().toISOString(),
    reviewed_at: c.reviewedAt || null
  }),

  examHallFromDb: (r) => ({
    id: r.id,
    name: r.name,
    hallNumber: r.hall_number,
    building: r.building || 'Academic Block A',
    capacity: r.capacity,
    rows: r.rows,
    cols: r.cols,
    usableSeats: r.usable_seats
  }),
  examHallToDb: (h) => ({
    id: String(h.id),
    name: h.name,
    hall_number: String(h.hallNumber),
    building: h.building || 'Academic Block A',
    capacity: Number(h.capacity),
    rows: Number(h.rows),
    cols: Number(h.cols),
    usable_seats: Number(h.usableSeats)
  }),

  examFromDb: (r) => ({
    id: r.id,
    name: r.name,
    departments: r.departments || [],
    semester: r.semester,
    subjectCode: r.subject_code,
    subjectName: r.subject_name,
    facultyName: r.faculty_name,
    date: r.date,
    startTime: r.start_time,
    endTime: r.end_time,
    eligibleStudentIds: r.eligible_student_ids || [],
    allocationStatus: r.allocation_status || 'Pending',
    allocationSummary: r.allocation_summary || undefined,
    createdAt: r.created_at
  }),
  examToDb: (ex) => ({
    id: String(ex.id),
    name: ex.name,
    departments: Array.isArray(ex.departments) ? ex.departments : [],
    semester: ex.semester,
    subject_code: ex.subjectCode,
    subject_name: ex.subjectName,
    faculty_name: ex.facultyName,
    date: ex.date,
    start_time: ex.startTime,
    end_time: ex.endTime,
    eligible_student_ids: Array.isArray(ex.eligibleStudentIds) ? ex.eligibleStudentIds : [],
    allocation_status: ex.allocationStatus || 'Pending',
    allocation_summary: ex.allocationSummary || null,
    created_at: ex.createdAt || new Date().toISOString()
  }),

  examAllocFromDb: (r) => ({
    id: r.id,
    examId: r.exam_id,
    examName: r.exam_name,
    subjectCode: r.subject_code,
    subjectName: r.subject_name,
    date: r.date,
    startTime: r.start_time,
    endTime: r.end_time,
    studentId: r.student_id,
    studentName: r.student_name,
    usn: r.usn,
    email: r.email || '',
    department: r.department,
    batch: r.batch,
    section: r.section,
    sectionKey: r.section_key,
    semester: r.semester,
    hallId: r.hall_id,
    hallName: r.hall_name,
    hallNumber: r.hall_number,
    building: r.building || 'Academic Block A',
    row: r.row_num,
    col: r.col_num,
    seatNumber: r.seat_number,
    seatIndex: r.seat_index
  }),
  examAllocToDb: (a) => ({
    id: String(a.id),
    exam_id: String(a.examId),
    exam_name: a.examName,
    subject_code: a.subjectCode,
    subject_name: a.subjectName,
    date: a.date,
    start_time: a.startTime,
    end_time: a.endTime,
    student_id: String(a.studentId),
    student_name: a.studentName,
    usn: a.usn,
    email: a.email || '',
    department: a.department,
    batch: a.batch,
    section: a.section || a.batch,
    section_key: a.sectionKey || `${a.department}::${a.semester}::${a.section || a.batch}`.toLowerCase(),
    semester: a.semester,
    hall_id: String(a.hallId),
    hall_name: a.hallName,
    hall_number: String(a.hallNumber),
    building: a.building || 'Academic Block A',
    row_num: Number(a.row),
    col_num: Number(a.col),
    seat_number: a.seatNumber,
    seat_index: Number(a.seatIndex) || 1
  }),

  invigFromDb: (r) => ({
    id: r.id,
    examId: r.exam_id,
    examName: r.exam_name,
    subjectCode: r.subject_code,
    subjectName: r.subject_name,
    date: r.date,
    startTime: r.start_time,
    endTime: r.end_time,
    reportingTime: r.reporting_time,
    hallId: r.hall_id,
    hallName: r.hall_name,
    hallNumber: r.hall_number,
    building: r.building || 'Academic Block A',
    studentCount: r.student_count,
    hallDepartments: r.hall_departments || [],
    facultyId: r.faculty_id,
    facultyName: r.faculty_name,
    facultyEmail: r.faculty_email || '',
    facultyAllEmails: r.faculty_all_emails || [],
    facultyDepartment: r.faculty_department || '',
    sameDepartmentAssigned: Boolean(r.same_department_assigned),
    roleLabel: r.role_label || 'Chief Invigilator',
    assignedBy: r.assigned_by,
    assignedAt: r.assigned_at,
    assignmentMode: r.assignment_mode || 'auto'
  }),
  invigToDb: (d) => ({
    id: String(d.id),
    exam_id: String(d.examId),
    exam_name: d.examName,
    subject_code: d.subjectCode,
    subject_name: d.subjectName,
    date: d.date,
    start_time: d.startTime,
    end_time: d.endTime,
    reporting_time: d.reportingTime,
    hall_id: String(d.hallId),
    hall_name: d.hallName,
    hall_number: String(d.hallNumber),
    building: d.building || 'Academic Block A',
    student_count: Number(d.studentCount) || 0,
    hall_departments: Array.isArray(d.hallDepartments) ? d.hallDepartments : [],
    faculty_id: String(d.facultyId),
    faculty_name: d.facultyName,
    faculty_email: d.facultyEmail || '',
    faculty_all_emails: Array.isArray(d.facultyAllEmails) ? d.facultyAllEmails : [],
    faculty_department: d.facultyDepartment || '',
    same_department_assigned: Boolean(d.sameDepartmentAssigned),
    role_label: d.roleLabel || 'Chief Invigilator',
    assigned_by: d.assignedBy || 'Admin',
    assigned_at: d.assignedAt || new Date().toISOString(),
    assignment_mode: d.assignmentMode || 'auto'
  }),

  invigHistoryFromDb: (r) => ({
    id: r.id,
    timestamp: r.timestamp,
    action: r.action,
    examId: r.exam_id,
    examName: r.exam_name,
    hallNumber: r.hall_number,
    details: r.details,
    actor: r.actor
  }),
  invigHistoryToDb: (h) => ({
    id: String(h.id),
    timestamp: h.timestamp || new Date().toISOString(),
    action: h.action,
    exam_id: String(h.examId),
    exam_name: h.examName,
    hall_number: String(h.hallNumber),
    details: h.details,
    actor: h.actor
  })
};

// ---------------------------------------------------------------------------
// Multi-User Supabase Authentication & Role Profile Helpers
// ---------------------------------------------------------------------------
export async function fetchProfileForAuthUser(authUser) {
  if (!supabase || !authUser?.id) return { ok: false, profile: null, reason: 'missing_auth_user' };
  const res = await fetchRows('profiles', { match: { id: authUser.id } });
  if (!res.ok) {
    return {
      ok: false,
      profile: null,
      reason: res.missingTable ? 'missing_table' : 'query_error',
      error: res.missingTable
        ? 'The public.profiles table is not initialized in Supabase. Run supabase/migrations/001_smarttime_schema.sql and 002_rls_policies.sql first.'
        : res.error
    };
  }
  if (res.data.length === 0) {
    return {
      ok: false,
      profile: null,
      reason: 'missing_profile',
      error: 'No linked SmartTime profile record exists for this account. Run 001_smarttime_schema.sql or ask your JCET administrator to create your profile.'
    };
  }
  const p = res.data[0];
  if (!['Student', 'Faculty', 'Admin'].includes(p.role)) {
    return { ok: false, profile: null, reason: 'invalid_role', error: 'Account has an unrecognized role.' };
  }
  if (String(p.status || 'Active').toLowerCase() !== 'active') {
    return { ok: false, profile: null, reason: 'inactive', error: 'This account is currently deactivated. Contact your JCET administrator.' };
  }
  return {
    ok: true,
    profile: {
      ...dbMappers.profileFromDb(p),
      authProvider: 'supabase'
    }
  };
}

export async function resolvePortalLoginEmail({ portalRole, identifier }) {
  const cleaned = String(identifier || '').trim();
  if (!cleaned) return { ok: false, email: '', error: 'Please enter your email or ID.' };
  if (cleaned.includes('@')) return { ok: true, email: cleaned.toLowerCase() };
  if (portalRole === 'Admin') {
    return { ok: false, email: '', error: 'Please enter your administrator email address.' };
  }
  if (!supabase) {
    return { ok: false, email: '', error: 'Supabase client is not configured.' };
  }
  try {
    const { data, error } = await supabase.rpc('resolve_portal_login_email', {
      p_identifier: cleaned,
      p_role: portalRole
    });
    if (error || !data) {
      const idLabel = portalRole === 'Student' ? 'USN' : 'Faculty ID';
      return {
        ok: false,
        email: '',
        error: `No active ${portalRole} account found for that ${idLabel}. Try signing in with your email address.`
      };
    }
    return { ok: true, email: String(data).toLowerCase() };
  } catch {
    return { ok: false, email: '', error: 'Unable to look up account identifier. Please use your email address.' };
  }
}

export async function signInWithSupabasePortal({ portalRole, identifier, password }) {
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.' };
  }
  const resolved = await resolvePortalLoginEmail({ portalRole, identifier });
  if (!resolved.ok) {
    return { ok: false, field: 'identifier', error: resolved.error };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: resolved.email,
      password
    });
    if (error) {
      const msg = String(error.message || '');
      if (/invalid login credentials/i.test(msg)) {
        return {
          ok: false,
          error: portalRole === 'Student'
            ? 'No registered student account matched those credentials, or the password is incorrect. Create a new student account below or check your email/password.'
            : portalRole === 'Faculty'
              ? 'No registered faculty account matched those credentials, or the password is incorrect. Contact your JCET administrator if you do not have an account.'
              : 'Administrator account not found or incorrect password.'
        };
      }
      if (/email not confirmed/i.test(msg)) {
        return {
          ok: false,
          field: 'identifier',
          error: 'Your email address is not confirmed yet. Please open the confirmation link sent to your email before signing in.'
        };
      }
      return { ok: false, error: msg || 'Unable to sign in with Supabase Authentication.' };
    }
    const profileRes = await fetchProfileForAuthUser(data.user);
    if (!profileRes.ok || !profileRes.profile) {
      await supabase.auth.signOut();
      return {
        ok: false,
        error: profileRes.error || 'User profile could not be verified. Please contact your JCET administrator.'
      };
    }
    if (profileRes.profile.role !== portalRole) {
      await supabase.auth.signOut();
      return {
        ok: false,
        roleMismatch: true,
        error: `Access denied: this account belongs to the ${profileRes.profile.role} Portal. Please use the ${profileRes.profile.role} Login page.`
      };
    }
    return { ok: true, user: profileRes.profile };
  } catch (err) {
    return { ok: false, error: err?.message || 'Unable to sign in via Supabase Authentication.' };
  }
}

export async function signUpStudentWithSupabase({
  portalRole,
  fullName,
  usn,
  department,
  semester,
  section,
  batch,
  email,
  password
}) {
  // Strict enforcement: public signup is strictly restricted to Student accounts only
  if (portalRole && portalRole !== 'Student') {
    return {
      ok: false,
      error: `Public ${portalRole} registration is disabled. Only Student self-registration is allowed.`
    };
  }
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured in environment variables.' };
  }

  const cleanName = String(fullName || '').trim();
  const cleanUsn = String(usn || '').trim().toUpperCase();
  const cleanDept = String(department || '').trim();
  const cleanSem = String(semester || '').trim();
  const cleanSec = String(section || '').trim().toUpperCase();
  const cleanBatch = String(batch || '').trim().toUpperCase();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (!cleanName) return { ok: false, error: 'Please enter your full name.' };
  if (!cleanUsn) return { ok: false, error: 'Please enter your USN.' };
  if (!cleanDept) return { ok: false, error: 'Please select your department.' };
  if (!cleanSem) return { ok: false, error: 'Please select your semester.' };
  if (!cleanSec) return { ok: false, error: 'Please enter your section (e.g., A).' };
  if (!cleanBatch) return { ok: false, error: 'Please enter your batch (e.g., ECE-A).' };
  if (!cleanEmail || !cleanEmail.includes('@')) return { ok: false, error: 'Please enter a valid email address.' };
  if (!password || password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };

  try {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: typeof window !== 'undefined' ? `${window.location.origin}/login/student` : undefined,
        data: {
          full_name: cleanName,
          role: 'Student',
          usn: cleanUsn,
          department: cleanDept,
          semester: cleanSem,
          section: cleanSec,
          batch: cleanBatch
        }
      }
    });
    if (error) return { ok: false, error: error.message };
    let signedInProfile = null;
    if (data?.session && data?.user) {
      const profileRes = await fetchProfileForAuthUser(data.user);
      if (profileRes.ok && profileRes.profile?.role === 'Student') {
        signedInProfile = profileRes.profile;
      } else if (!profileRes.ok || profileRes.profile?.role !== 'Student') {
        await supabase.auth.signOut();
      }
    }
    return {
      ok: true,
      needsEmailConfirmation: !data.session,
      signedInProfile,
      user: data.user
    };
  } catch (err) {
    return { ok: false, error: err?.message || 'Student registration failed.' };
  }
}

export async function adminProvisionAccountWithSupabase({
  actorUser,
  accountRole,
  fullName,
  email,
  password,
  department,
  codeId,
  semester = 'Semester 3',
  section = 'A',
  batch = 'ECE-A'
}) {
  if (!actorUser || actorUser.role !== 'Admin') {
    return { ok: false, error: 'Permission denied: only administrators can create Faculty or Student accounts.' };
  }
  if (!['Faculty', 'Student'].includes(accountRole)) {
    return { ok: false, error: 'Admin account provisioning only creates Faculty or Student accounts.' };
  }
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const cleanName = String(fullName || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanDept = String(department || '').trim();
  const cleanCode = String(codeId || '').trim().toUpperCase();

  if (!cleanName) return { ok: false, error: 'Full name is required.' };
  if (!cleanEmail || !cleanEmail.includes('@')) return { ok: false, error: 'Valid email is required.' };
  if (!cleanDept) return { ok: false, error: 'Department is required.' };
  if (!cleanCode) return { ok: false, error: accountRole === 'Faculty' ? 'Faculty ID is required.' : 'Student USN is required.' };
  if (!password || password.length < 6) return { ok: false, error: 'Temporary password must be at least 6 characters.' };

  // Step 1 for Faculty: insert into Admin-only faculty_invitations table so DB trigger grants Faculty role
  if (accountRole === 'Faculty') {
    const inviteRes = await upsertRows(
      'faculty_invitations',
      [
        {
          id: `INV-${Date.now()}`,
          email: cleanEmail,
          full_name: cleanName,
          faculty_id: cleanCode,
          department: cleanDept,
          status: 'Pending',
          invited_by: actorUser.email
        }
      ],
      'email'
    );
    if (!inviteRes.ok) {
      return { ok: false, error: inviteRes.error || 'Failed creating Faculty invitation record in database.' };
    }
  }

  // Step 2: create the Auth user with an isolated non-persisted client so Admin's session stays intact
  const provClient = createEphemeralAuthClient();
  if (!provClient) return { ok: false, error: 'Unable to initialize provisioning client.' };

  try {
    const { data, error } = await provClient.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
          role: accountRole,
          department: cleanDept,
          faculty_id: accountRole === 'Faculty' ? cleanCode : '',
          usn: accountRole === 'Student' ? cleanCode : '',
          semester: accountRole === 'Student' ? semester : '',
          section: accountRole === 'Student' ? section : '',
          batch: accountRole === 'Student' ? batch : ''
        }
      }
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return {
      ok: true,
      authUser: data.user,
      needsEmailConfirmation: !data.session,
      role: accountRole
    };
  } catch (err) {
    return { ok: false, error: err?.message || 'Unable to provision account.' };
  }
}

export async function requestSupabasePasswordReset({ portalRole, identifier }) {
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  const resolved = await resolvePortalLoginEmail({ portalRole, identifier });
  if (!resolved.ok) {
    return { ok: false, error: resolved.error || 'Please enter a valid email address to reset your password.' };
  }
  try {
    const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/login/${portalRole.toLowerCase()}` : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(resolved.email, { redirectTo });
    if (error) return { ok: false, error: error.message };
    return { ok: true, email: resolved.email };
  } catch (err) {
    return { ok: false, error: err?.message || 'Failed sending password reset email.' };
  }
}

export async function updateSupabasePassword(newPassword) {
  if (!supabase) return { ok: false, error: 'Supabase is not configured.' };
  if (!newPassword || newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }
  try {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'Unable to update password.' };
  }
}

export async function signOutSupabase() {
  if (!supabase) return { ok: true };
  try {
    await supabase.auth.signOut();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message };
  }
}

// ---------------------------------------------------------------------------
// Workspace Hydration & Non-Destructive Migration
// ---------------------------------------------------------------------------
export async function loadSmartTimeDatabaseWorkspace({ role }) {
  const envStatus = getSupabaseEnvStatus();
  if (!envStatus.configured || !supabase) {
    return { ok: false, configured: false, schemaReady: false, tables: {}, errors: [envStatus.reason] };
  }

  const queries = {
    people: fetchRows('directory_people'),
    subjects: fetchRows('subjects'),
    students: fetchRows('students'),
    events: fetchRows('timetable_events'),
    attendanceRecords: fetchRows('attendance_records'),
    announcements: fetchRows('announcements', { orderBy: 'created_at', ascending: false }),
    notifications: fetchRows('notifications', { orderBy: 'timestamp', ascending: false }),
    lostFoundReports: fetchRows('lost_found_reports', { orderBy: 'created_at', ascending: false }),
    lostFoundClaims: fetchRows('lost_found_claims', { orderBy: 'created_at', ascending: false }),
    examHalls: fetchRows('exam_halls', { orderBy: 'hall_number', ascending: true }),
    exams: fetchRows('examinations', { orderBy: 'date', ascending: true }),
    examAllocations: fetchRows('exam_allocations'),
    appSettings: fetchRows('app_settings')
  };

  if (role === 'Admin' || role === 'Faculty') {
    queries.tasks = fetchRows('academic_tasks', { orderBy: 'deadline', ascending: true });
    queries.invigilationAssignments = fetchRows('exam_invigilation_assignments');
  }
  if (role === 'Admin') {
    queries.profiles = fetchRows('profiles', { orderBy: 'created_at', ascending: false });
    queries.facultyInvitations = fetchRows('faculty_invitations', { orderBy: 'created_at', ascending: false });
    queries.invigilationHistory = fetchRows('invigilation_history', { orderBy: 'timestamp', ascending: false });
  }

  const keys = Object.keys(queries);
  const results = await Promise.all(keys.map(k => queries[k]));

  const tablesStatus = {};
  const data = {};
  const errors = [];
  let missingCount = 0;

  keys.forEach((k, idx) => {
    const res = results[idx];
    tablesStatus[k] = { ok: res.ok, missingTable: res.missingTable, count: res.data?.length ?? 0, error: res.error };
    if (res.missingTable) missingCount += 1;
    if (!res.ok && res.error) errors.push(`${k}: ${res.error}`);
    if (res.ok) data[k] = res.data;
  });

  const mapped = {
    profiles: data.profiles ? data.profiles.map(dbMappers.profileFromDb) : null,
    facultyInvitations: data.facultyInvitations || null,
    people: data.people ? data.people.map(dbMappers.personFromDb) : null,
    subjects: data.subjects ? data.subjects.map(dbMappers.subjectFromDb) : null,
    students: data.students ? data.students.map(dbMappers.studentFromDb) : null,
    events: data.events ? data.events.map(dbMappers.eventFromDb) : null,
    attendanceRecords: data.attendanceRecords ? data.attendanceRecords.map(dbMappers.attendanceFromDb) : null,
    announcements: data.announcements ? data.announcements.map(dbMappers.announcementFromDb) : null,
    notifications: data.notifications ? data.notifications.map(dbMappers.notificationFromDb) : null,
    tasks: data.tasks ? data.tasks.map(dbMappers.taskFromDb) : null,
    lostFoundReports: data.lostFoundReports ? data.lostFoundReports.map(dbMappers.lfReportFromDb) : null,
    lostFoundClaims: data.lostFoundClaims ? data.lostFoundClaims.map(dbMappers.lfClaimFromDb) : null,
    examHalls: data.examHalls ? data.examHalls.map(dbMappers.examHallFromDb) : null,
    exams: data.exams ? data.exams.map(dbMappers.examFromDb) : null,
    examAllocations: data.examAllocations ? data.examAllocations.map(dbMappers.examAllocFromDb) : null,
    invigilationAssignments: data.invigilationAssignments ? data.invigilationAssignments.map(dbMappers.invigFromDb) : null,
    invigilationHistory: data.invigilationHistory ? data.invigilationHistory.map(dbMappers.invigHistoryFromDb) : null,
    invigilatorRatio: data.appSettings?.find(s => s.key === 'invigilator_ratio')?.value ?? null
  };

  return {
    ok: missingCount === 0 && errors.length === 0,
    configured: true,
    schemaReady: missingCount === 0,
    tablesStatus,
    mapped,
    errors
  };
}

export async function migrateLocalDataToSupabase({ snapshot, actorUser }) {
  if (!actorUser || actorUser.role !== 'Admin') {
    return { ok: false, error: 'Only an authenticated Admin can migrate data to Supabase.' };
  }
  if (!supabase) {
    return { ok: false, error: 'Supabase client is not configured.' };
  }

  const steps = [
    ['directory_people', (snapshot.people || []).map(dbMappers.personToDb), 'id'],
    ['subjects', (snapshot.subjects || []).map(dbMappers.subjectToDb), 'id'],
    ['students', (snapshot.students || []).map(dbMappers.studentToDb), 'id'],
    ['exam_halls', (snapshot.examHalls || []).map(dbMappers.examHallToDb), 'id'],
    ['timetable_events', (snapshot.events || []).map(dbMappers.eventToDb), 'id'],
    ['attendance_records', (snapshot.attendanceRecords || []).map(dbMappers.attendanceToDb), 'id'],
    ['announcements', (snapshot.announcements || []).map(dbMappers.announcementToDb), 'id'],
    ['notifications', (snapshot.notifications || []).map(dbMappers.notificationToDb), 'id'],
    ['academic_tasks', (snapshot.tasks || []).map(dbMappers.taskToDb), 'id'],
    ['lost_found_reports', (snapshot.lostFoundReports || []).map(dbMappers.lfReportToDb), 'id'],
    ['lost_found_claims', (snapshot.lostFoundClaims || []).map(dbMappers.lfClaimToDb), 'id'],
    ['examinations', (snapshot.exams || []).map(dbMappers.examToDb), 'id'],
    ['exam_allocations', (snapshot.examAllocations || []).map(dbMappers.examAllocToDb), 'id'],
    ['exam_invigilation_assignments', (snapshot.invigilationAssignments || []).map(dbMappers.invigToDb), 'id'],
    ['invigilation_history', (snapshot.invigilationHistory || []).map(dbMappers.invigHistoryToDb), 'id'],
    ['app_settings', [{ key: 'invigilator_ratio', value: Number(snapshot.invigilatorRatio) || 30 }], 'key']
  ];

  const report = [];
  for (const [table, rows, conflictKey] of steps) {
    if (!rows.length) {
      report.push({ table, count: 0, ok: true });
      continue;
    }
    const res = await upsertRows(table, rows, conflictKey);
    report.push({ table, count: rows.length, ok: res.ok, error: res.error, missingTable: res.missingTable });
  }

  const failures = report.filter(r => !r.ok);
  return {
    ok: failures.length === 0,
    report,
    error: failures.length > 0 ? failures.map(f => `${f.table}: ${f.error}`).join(' | ') : null
  };
}
