import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard, CalendarDays, Users, GraduationCap, BookOpen, DoorOpen,
  Search, Plus, Download, Sparkles, Clock3, AlertTriangle,
  CheckCircle2, Menu, X, LogOut, ChevronDown, MoreHorizontal,
  CalendarCheck, Building2, BarChart3, WandSparkles, Trash2, Pencil, Save,
  ShieldCheck, ArrowUpRight, Sun, Moon, Eye, EyeOff, ArrowLeft,
  Bell, Lock, UserCheck, BookOpenCheck, Compass, ClipboardCheck,
  Megaphone, CheckCheck, CalendarRange, AlertCircle, Info, Send,
  Filter, TrendingUp, History, Check, XCircle, ListChecks,
  PackageSearch, Upload, Image, MapPin, Tag, ShieldAlert, FileCheck2, MessageSquare,
  LayoutGrid, Printer, Loader2, FileSpreadsheet, Award, Shuffle, Database
} from 'lucide-react';
import { supabase, getSupabaseEnvStatus, verifySupabaseSession } from './lib/supabase.js';
import {
  dbMappers,
  upsertRows,
  updateRow,
  deleteRow,
  deleteWhere,
  fetchProfileForAuthUser,
  signInWithSupabasePortal,
  signUpStudentWithSupabase,
  adminProvisionAccountWithSupabase,
  requestSupabasePasswordReset,
  updateSupabasePassword,
  signOutSupabase,
  loadSmartTimeDatabaseWorkspace,
  migrateLocalDataToSupabase
} from './lib/db.js';

const ROLE_PATHS = {
  Student: '/student/dashboard',
  Faculty: '/faculty/dashboard',
  Admin: '/admin/dashboard'
};

const LOGIN_PATHS = {
  student: '/login/student',
  faculty: '/login/faculty',
  admin: '/login/admin'
};

const ROLE_ALLOWED_PAGES = {
  Student: ['Overview', 'Timetable', 'Attendance', 'My Examination Details', 'Announcements', 'Lost & Found', 'Notifications'],
  Faculty: ['Overview', 'Timetable', 'Attendance', 'Examinations', 'My Examination Duties', 'Academic Tasks', 'Announcements', 'Lost & Found', 'Notifications', 'Subjects'],
  Admin: ['Overview', 'Timetable', 'Schedule builder', 'People', 'Subjects', 'Classrooms', 'Attendance', 'Examination Management', 'Academic Tasks', 'Announcements', 'Lost & Found', 'Notifications', 'Reports']
};

const PORTAL_CONFIG = {
  student: {
    key: 'student',
    role: 'Student',
    accent: 'blue',
    portalTitle: 'Student Portal',
    portalDescription: 'Access your weekly class schedule, room allocations, and academic updates.',
    portalHighlights: ['Weekly Timetable', 'Batch Schedule'],
    loginHeading: 'Student Login',
    loginSubtitle: 'Sign in with your student email or USN to view your timetable.',
    identifierLabel: 'Student email or USN',
    identifierPlaceholder: 'name@jcet.edu or 1ST24EC001',
    identifierType: 'emailOrUsn',
    heroEyebrow: 'STUDENT ACADEMIC PORTAL',
    heroTitle: 'Your learning week,',
    heroAccent: 'at a glance.',
    heroBody: 'Stay on top of lectures, lab sessions, and classroom changes across the semester.',
    icon: GraduationCap,
    previewTitle: 'ECE · Semester 3 · Batch A',
    previewRows: [
      { label: '09:00', title: 'Digital Electronics', meta: 'Block A · 204' },
      { label: '10:15', title: 'Signals & Systems', meta: 'Block B · 105' },
      { label: '11:30', title: 'Data Structures', meta: 'Lab · 02' }
    ]
  },
  faculty: {
    key: 'faculty',
    role: 'Faculty',
    accent: 'violet',
    portalTitle: 'Faculty Portal',
    portalDescription: 'Review your teaching timetable, assigned subjects, and lecture rooms.',
    portalHighlights: ['Teaching Hours', 'Assigned Subjects'],
    loginHeading: 'Faculty Login',
    loginSubtitle: 'Sign in with your faculty email or Faculty ID to view your teaching schedule.',
    identifierLabel: 'Faculty email or Faculty ID',
    identifierPlaceholder: 'name@jcet.edu or FAC101',
    identifierType: 'emailOrFacultyId',
    heroEyebrow: 'FACULTY TEACHING PORTAL',
    heroTitle: 'Your teaching day,',
    heroAccent: 'perfectly aligned.',
    heroBody: 'View your weekly lecture slots, laboratory hours, and assigned curriculum in one place.',
    icon: BookOpenCheck,
    previewTitle: 'Department of Electronics',
    previewRows: [
      { label: 'EC301', title: 'Digital Electronics', meta: '4 hrs / week' },
      { label: 'EC304', title: 'Analog Electronics', meta: '3 hrs / week' },
      { label: 'ECE-A', title: 'Block A · 204', meta: 'Mon & Thu' }
    ]
  },
  admin: {
    key: 'admin',
    role: 'Admin',
    accent: 'navy',
    portalTitle: 'Admin Portal',
    portalDescription: 'Manage timetables, faculty, students, classrooms, and conflict reports.',
    portalHighlights: ['Schedule Builder', 'Full Governance'],
    loginHeading: 'Administrator Login',
    loginSubtitle: 'Sign in with your administrator email to manage the SmartTime workspace.',
    identifierLabel: 'Admin email',
    identifierPlaceholder: 'admin@jcet.edu',
    identifierType: 'emailOnly',
    heroEyebrow: 'INSTITUTION ADMINISTRATION',
    heroTitle: 'Complete control,',
    heroAccent: 'zero conflicts.',
    heroBody: 'Orchestrate institution-wide schedules, resolve overlaps, and oversee academic resources.',
    icon: ShieldCheck,
    previewTitle: 'JCET Academic Suite',
    previewRows: [
      { label: '98/100', title: 'Schedule Health', meta: 'Zero clashes' },
      { label: '18', title: 'Classrooms Tracked', meta: '12 allocated' },
      { label: '24', title: 'Active Faculty', meta: 'Across departments' }
    ]
  }
};

const initialEvents = [
  { id: 1, day: 'Monday', start: '09:00', end: '10:00', subject: 'Digital Electronics', code: 'EC301', faculty: 'Dr. Ananya Rao', room: 'Block A · 204', batch: 'ECE-A', color: 'violet' },
  { id: 2, day: 'Monday', start: '10:15', end: '11:15', subject: 'Signals & Systems', code: 'EC302', faculty: 'Prof. Kiran Rao', room: 'Block B · 105', batch: 'ECE-A', color: 'blue' },
  { id: 3, day: 'Monday', start: '11:30', end: '12:30', subject: 'Data Structures', code: 'CS303', faculty: 'Prof. Neha Kulkarni', room: 'Lab · 02', batch: 'ECE-A', color: 'mint' },
  { id: 4, day: 'Tuesday', start: '09:00', end: '10:00', subject: 'Analog Electronics', code: 'EC304', faculty: 'Dr. Ananya Rao', room: 'Block A · 204', batch: 'ECE-A', color: 'amber' },
  { id: 5, day: 'Tuesday', start: '10:15', end: '11:15', subject: 'Probability & Random Process', code: 'EC305', faculty: 'Prof. Kiran Rao', room: 'Block B · 105', batch: 'ECE-A', color: 'blue' },
  { id: 6, day: 'Wednesday', start: '09:00', end: '10:00', subject: 'Computer Organization', code: 'EC306', faculty: 'Prof. Neha Kulkarni', room: 'Block A · 204', batch: 'ECE-A', color: 'mint' },
  { id: 7, day: 'Wednesday', start: '10:15', end: '11:15', subject: 'Digital Electronics', code: 'EC301', faculty: 'Dr. Ananya Rao', room: 'Block A · 204', batch: 'ECE-A', color: 'violet' },
  { id: 8, day: 'Thursday', start: '09:00', end: '10:00', subject: 'Signals & Systems', code: 'EC302', faculty: 'Prof. Kiran Rao', room: 'Block B · 105', batch: 'ECE-A', color: 'blue' },
  { id: 9, day: 'Thursday', start: '10:15', end: '11:15', subject: 'Analog Electronics', code: 'EC304', faculty: 'Dr. Ananya Rao', room: 'Block A · 204', batch: 'ECE-A', color: 'amber' },
  { id: 10, day: 'Friday', start: '09:00', end: '10:00', subject: 'Data Structures', code: 'CS303', faculty: 'Prof. Neha Kulkarni', room: 'Lab · 02', batch: 'ECE-A', color: 'mint' },
  { id: 11, day: 'Friday', start: '10:15', end: '11:15', subject: 'Computer Organization', code: 'EC306', faculty: 'Prof. Neha Kulkarni', room: 'Block A · 204', batch: 'ECE-A', color: 'mint' }
];
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const slots = ['09:00', '10:15', '11:30', '12:30', '14:00', '15:15'];
const CLASSROOM_OPTIONS = ['Block A · 204', 'Block B · 105', 'Lab · 02', 'Block A · 102', 'Lab · 01', 'Block B · 202'];
const CLASSROOM_META = {
  'Block A · 204': { capacity: 60, isLab: false },
  'Block B · 202': { capacity: 55, isLab: false },
  'Block B · 105': { capacity: 45, isLab: false },
  'Block A · 102': { capacity: 35, isLab: false },
  'Lab · 02': { capacity: 30, isLab: true },
  'Lab · 01': { capacity: 28, isLab: true }
};
const COLOR_OPTIONS = [
  { value: 'violet', label: 'Violet' },
  { value: 'blue', label: 'Blue' },
  { value: 'mint', label: 'Mint' },
  { value: 'amber', label: 'Amber' }
];

let uidSeq = 0;
function makeUniqueId(prefix) {
  uidSeq += 1;
  return `${prefix}-${Date.now()}-${uidSeq}`;
}

function toMinutes(hhmm) {
  const parts = String(hhmm || '').split(':').map(Number);
  if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return NaN;
  return parts[0] * 60 + parts[1];
}

function formatMinutesToHHMM(totalMin) {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function getCompatibleRooms(originalRoom) {
  const origMeta = CLASSROOM_META[originalRoom] || { capacity: 30, isLab: false };
  return CLASSROOM_OPTIONS
    .filter(r => r !== originalRoom)
    .sort((a, b) => {
      const ma = CLASSROOM_META[a] || { capacity: 30, isLab: false };
      const mb = CLASSROOM_META[b] || { capacity: 30, isLab: false };
      const aScore = (ma.isLab === origMeta.isLab ? 100 : 0) + (ma.capacity >= origMeta.capacity ? 50 : 0) + ma.capacity;
      const bScore = (mb.isLab === origMeta.isLab ? 100 : 0) + (mb.capacity >= origMeta.capacity ? 50 : 0) + mb.capacity;
      return bScore - aScore;
    });
}

function isCandidateSlotFree(candidate, workingEvents, excludeId) {
  const candStart = toMinutes(candidate.start);
  const candEnd = toMinutes(candidate.end);
  if (Number.isNaN(candStart) || Number.isNaN(candEnd) || candStart >= candEnd) return false;

  const candRoom = String(candidate.room || '').trim().toLowerCase();
  const candFaculty = String(candidate.faculty || '').trim().toLowerCase();
  const candBatch = String(candidate.batch || '').trim().toLowerCase();

  for (const other of workingEvents) {
    if (other.id === excludeId) continue;
    if (other.day !== candidate.day) continue;
    const oStart = toMinutes(other.start);
    const oEnd = toMinutes(other.end);
    if (!(candStart < oEnd && oStart < candEnd)) continue;

    if (String(other.room || '').trim().toLowerCase() === candRoom) return false;
    if (String(other.faculty || '').trim().toLowerCase() === candFaculty) return false;
    if (candBatch && String(other.batch || '').trim().toLowerCase() === candBatch) return false;
  }
  return true;
}

function planAutomaticConflictResolution(allEvents, actorUser) {
  if (!actorUser || (actorUser.role !== 'Admin' && actorUser.role !== 'Faculty')) {
    return { ok: false, error: 'Permission denied: only administrators or faculty can resolve timetable conflicts.' };
  }

  const initialConflicts = findConflicts(allEvents);
  if (initialConflicts.length === 0) {
    return {
      ok: true,
      changes: [],
      nextEvents: allEvents.map(e => ({ ...e })),
      initialConflictCount: 0,
      remainingConflicts: [],
      unresolvedReasons: []
    };
  }

  const workingEvents = allEvents.map(e => ({ ...e }));
  const originalSnapshot = new Map(allEvents.map(e => [e.id, { ...e }]));
  const changeReasons = new Map();
  const unmovableIds = new Set();

  const canMoveEvent = (ev) => actorUser.role === 'Admin' || ev.faculty === actorUser.name;

  for (let step = 0; step < workingEvents.length * 3; step += 1) {
    const currentConflicts = findConflicts(workingEvents);
    if (currentConflicts.length === 0) break;

    let chosenEvent = null;
    let relatedConflicts = [];

    for (const conflict of currentConflicts) {
      const candidates = [conflict.b, conflict.a].filter(ev => canMoveEvent(ev) && !unmovableIds.has(ev.id));
      if (candidates.length > 0) {
        chosenEvent = workingEvents.find(e => e.id === candidates[0].id) || null;
        if (chosenEvent) {
          relatedConflicts = currentConflicts.filter(c => c.eventIds.includes(chosenEvent.id));
          break;
        }
      }
    }

    if (!chosenEvent) break;

    const conflictTypes = Array.from(new Set(relatedConflicts.map(c => c.type)));
    const hasFacultyOrSectionOverlap = relatedConflicts.some(
      c => c.type === 'Faculty Conflict' || c.type === 'Section Conflict'
    );

    let resolvedCandidate = null;
    let reason = '';

    // 1. Pure Room Conflict -> keep day & time slot, move to compatible available classroom
    if (!hasFacultyOrSectionOverlap) {
      for (const altRoom of getCompatibleRooms(chosenEvent.room)) {
        const candidate = { ...chosenEvent, room: altRoom };
        if (isCandidateSlotFree(candidate, workingEvents, chosenEvent.id)) {
          resolvedCandidate = candidate;
          reason = `Room conflict at ${chosenEvent.day} ${chosenEvent.start}–${chosenEvent.end}; moved from ${chosenEvent.room} to available classroom ${altRoom}.`;
          break;
        }
      }
    }

    // 2. Faculty / Section / Time Slot Conflict (or no free room at original time) -> find free slot same day first, then other days
    if (!resolvedCandidate) {
      const origStart = toMinutes(chosenEvent.start);
      const origEnd = toMinutes(chosenEvent.end);
      const duration = Math.max(30, (!Number.isNaN(origStart) && !Number.isNaN(origEnd) && origEnd > origStart) ? (origEnd - origStart) : 60);
      const dayOrder = [chosenEvent.day, ...days.filter(d => d !== chosenEvent.day)];
      const roomOrder = [chosenEvent.room, ...getCompatibleRooms(chosenEvent.room)];

      outer:
      for (const candDay of dayOrder) {
        for (const slotStart of slots) {
          const sMin = toMinutes(slotStart);
          const eMin = sMin + duration;
          // Respect lunch break (13:30-14:00) and college closing hour (17:00)
          if (eMin > 17 * 60) continue;
          if (sMin < 14 * 60 && eMin > 13 * 60 + 30) continue;

          const candEnd = formatMinutesToHHMM(eMin);
          if (candDay === chosenEvent.day && slotStart === chosenEvent.start && candEnd === chosenEvent.end) {
            continue;
          }

          for (const candRoom of roomOrder) {
            const candidate = {
              ...chosenEvent,
              day: candDay,
              start: slotStart,
              end: candEnd,
              room: candRoom
            };
            if (isCandidateSlotFree(candidate, workingEvents, chosenEvent.id)) {
              resolvedCandidate = candidate;
              const orig = originalSnapshot.get(chosenEvent.id);
              const movedDayLabel = candDay === orig.day ? 'same day' : candDay;
              const roomNote = candRoom !== orig.room ? ` in ${candRoom}` : '';
              reason = `${conflictTypes.join(' & ')} on ${orig.day} ${orig.start}–${orig.end}; moved to open slot (${movedDayLabel} ${slotStart}–${candEnd}${roomNote}).`;
              break outer;
            }
          }
        }
      }
    }

    if (!resolvedCandidate) {
      unmovableIds.add(chosenEvent.id);
      continue;
    }

    const idx = workingEvents.findIndex(e => e.id === chosenEvent.id);
    if (idx !== -1) {
      workingEvents[idx] = resolvedCandidate;
      changeReasons.set(chosenEvent.id, {
        conflictTypes,
        reason
      });
    }
  }

  const changes = [];
  for (const [eventId, meta] of changeReasons.entries()) {
    const orig = originalSnapshot.get(eventId);
    const next = workingEvents.find(e => e.id === eventId);
    if (!orig || !next) continue;
    if (orig.day === next.day && orig.start === next.start && orig.end === next.end && orig.room === next.room) {
      continue;
    }
    changes.push({
      eventId,
      subject: next.subject,
      code: next.code,
      faculty: next.faculty,
      batch: next.batch,
      conflictTypes: meta.conflictTypes,
      original: { day: orig.day, start: orig.start, end: orig.end, room: orig.room },
      suggested: { day: next.day, start: next.start, end: next.end, room: next.room },
      reason: meta.reason
    });
  }

  const remainingConflicts = findConflicts(workingEvents);
  const unresolvedReasons = remainingConflicts.map(c => {
    const involvesActor = actorUser.role === 'Admin' || c.a.faculty === actorUser.name || c.b.faculty === actorUser.name;
    return {
      id: c.id,
      type: c.type,
      subjects: c.subjects,
      day: c.day,
      timeSlot: c.timeSlot,
      reason: involvesActor
        ? 'No conflict-free time slot or compatible classroom is available within working hours.'
        : `Requires Admin permission (involves ${c.facultyNames}).`
    };
  });

  return {
    ok: true,
    changes,
    nextEvents: workingEvents,
    initialConflictCount: initialConflicts.length,
    remainingConflicts,
    unresolvedReasons
  };
}

function validateClassEventChange(candidate, allEvents, actorUser, excludeId = null) {
  if (!actorUser || (actorUser.role !== 'Admin' && actorUser.role !== 'Faculty')) {
    return { ok: false, error: 'Permission denied: you do not have permission to modify timetables.' };
  }

  let existingTarget = null;
  if (excludeId !== null) {
    existingTarget = allEvents.find(e => e.id === excludeId) || null;
    if (!existingTarget) {
      return { ok: false, error: 'Selected class could not be found.' };
    }
    if (actorUser.role === 'Faculty' && existingTarget.faculty !== actorUser.name) {
      return { ok: false, error: 'Permission denied: you can only edit classes on your own timetable.' };
    }
  }

  const subject = String(candidate.subject || '').trim();
  const code = String(candidate.code || '').trim() || 'CLASS';
  const batch = String(candidate.batch || '').trim();
  const room = String(candidate.room || '').trim();
  const day = candidate.day;
  const start = String(candidate.start || '').trim();
  const end = String(candidate.end || '').trim();
  const faculty = actorUser.role === 'Faculty'
    ? actorUser.name
    : String(candidate.faculty || existingTarget?.faculty || 'Dr. Ananya Rao').trim();
  const color = candidate.color || existingTarget?.color || 'violet';

  if (!subject) return { ok: false, error: 'Please enter a subject name.' };
  if (!days.includes(day)) return { ok: false, error: 'Please select a valid day.' };
  if (!room) return { ok: false, error: 'Please select a classroom.' };
  if (!batch) return { ok: false, error: 'Please enter a class or section (e.g. ECE-A).' };

  const startMin = toMinutes(start);
  const endMin = toMinutes(end);
  if (Number.isNaN(startMin) || Number.isNaN(endMin)) {
    return { ok: false, error: 'Please provide valid start and end times.' };
  }
  if (startMin >= endMin) {
    return { ok: false, error: 'End time must be later than start time.' };
  }

  return {
    ok: true,
    event: {
      id: excludeId !== null ? excludeId : Date.now(),
      day,
      start,
      end,
      subject,
      code,
      faculty,
      room,
      batch,
      color
    }
  };
}
const seedPeople = [
  { id: 1, name: 'Dr. Ananya Rao', email: 'ananya.rao@jcet.edu', type: 'Faculty', facultyId: 'FAC101', department: 'Electronics', status: 'Active' },
  { id: 2, name: 'Prof. Kiran Rao', email: 'kiran.rao@jcet.edu', type: 'Faculty', facultyId: 'FAC102', department: 'Electronics', status: 'Active' },
  { id: 3, name: 'Prof. Neha Kulkarni', email: 'neha.k@jcet.edu', type: 'Faculty', facultyId: 'FAC103', department: 'Computer Science', status: 'Active' },
  { id: 4, name: 'Pranav Shah', email: 'pranav.shah@jcet.edu', type: 'Student', department: 'ECE · Semester 3', status: 'Active' },
  { id: 5, name: 'Ishita Desai', email: 'ishita.desai@jcet.edu', type: 'Student', department: 'ECE · Semester 3', status: 'Active' }
];
const seedSubjects = [
  { id: 1, code: 'EC301', name: 'Digital Electronics', faculty: 'Dr. Ananya Rao', hours: 4, department: 'Electronics', batches: ['ECE-A'] },
  { id: 2, code: 'EC302', name: 'Signals & Systems', faculty: 'Prof. Kiran Rao', hours: 3, department: 'Electronics', batches: ['ECE-A'] },
  { id: 3, code: 'EC304', name: 'Analog Electronics', faculty: 'Dr. Ananya Rao', hours: 3, department: 'Electronics', batches: ['ECE-A'] },
  { id: 4, code: 'CS303', name: 'Data Structures', faculty: 'Prof. Neha Kulkarni', hours: 3, department: 'Computer Science', batches: ['ECE-A', 'CSE-A'] },
  { id: 5, code: 'EC306', name: 'Computer Organization', faculty: 'Prof. Neha Kulkarni', hours: 3, department: 'Electronics', batches: ['ECE-A'] }
];

// Clearly identified sample student-to-class dataset for frontend demonstration
const seedStudents = [
  { id: 'STU-1', name: 'Pranav Shah', usn: '1ST24EC001', email: 'pranav.shah@jcet.edu', department: 'Electronics', section: 'A', batch: 'ECE-A', semester: 'Semester 3' },
  { id: 'STU-2', name: 'Ishita Desai', usn: '1ST24EC002', email: 'ishita.desai@jcet.edu', department: 'Electronics', section: 'A', batch: 'ECE-A', semester: 'Semester 3' },
  { id: 'STU-3', name: 'Rohan Verma', usn: '1ST24EC003', email: 'rohan.verma@jcet.edu', department: 'Electronics', section: 'A', batch: 'ECE-A', semester: 'Semester 3' },
  { id: 'STU-4', name: 'Meera Nair', usn: '1ST24EC004', email: 'meera.nair@jcet.edu', department: 'Electronics', section: 'A', batch: 'ECE-A', semester: 'Semester 3' },
  { id: 'STU-5', name: 'Kabir Joshi', usn: '1ST24EC005', email: 'kabir.joshi@jcet.edu', department: 'Electronics', section: 'A', batch: 'ECE-A', semester: 'Semester 3' },
  { id: 'STU-6', name: 'Aarohi Iyer', usn: '1ST24CS001', email: 'aarohi.iyer@jcet.edu', department: 'Computer Science', section: 'A', batch: 'CSE-A', semester: 'Semester 3' },
  { id: 'STU-7', name: 'Vivaan Patel', usn: '1ST24CS002', email: 'vivaan.patel@jcet.edu', department: 'Computer Science', section: 'A', batch: 'CSE-A', semester: 'Semester 3' }
];

const ATTENDANCE_STATUSES = ['Present', 'Absent', 'On Duty'];
const ATTENDANCE_THRESHOLD = 75;
const ANNOUNCEMENT_CATEGORIES = ['General', 'Academic', 'Examination', 'Events', 'Urgent'];
const ANNOUNCEMENT_PRIORITIES = ['Low', 'Normal', 'High', 'Urgent'];
const ANNOUNCEMENT_AUDIENCES = ['Everyone', 'Students', 'Faculty', 'Department', 'Class'];

function buildAttendanceId(studentId, subjectCode, batch, date) {
  return `${studentId}__${subjectCode}__${batch}__${date}`;
}

function makeSeedAttendanceRecord(student, subjectCode, subjectName, faculty, date, status) {
  return {
    id: buildAttendanceId(student.id, subjectCode, student.batch, date),
    studentId: student.id,
    studentName: student.name,
    usn: student.usn,
    department: student.department,
    batch: student.batch,
    subjectCode,
    subjectName,
    faculty,
    date,
    status,
    updatedAt: `${date}T10:30:00.000Z`,
    updatedBy: faculty
  };
}

const seedAttendance = [
  // EC301 - Digital Electronics (Dr. Ananya Rao)
  makeSeedAttendanceRecord(seedStudents[0], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-08', 'Present'),
  makeSeedAttendanceRecord(seedStudents[1], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-08', 'Present'),
  makeSeedAttendanceRecord(seedStudents[2], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-08', 'Absent'),
  makeSeedAttendanceRecord(seedStudents[3], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-08', 'Present'),
  makeSeedAttendanceRecord(seedStudents[4], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-08', 'Present'),

  makeSeedAttendanceRecord(seedStudents[0], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-10', 'Present'),
  makeSeedAttendanceRecord(seedStudents[1], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-10', 'Present'),
  makeSeedAttendanceRecord(seedStudents[2], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-10', 'Absent'),
  makeSeedAttendanceRecord(seedStudents[3], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-10', 'On Duty'),
  makeSeedAttendanceRecord(seedStudents[4], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-10', 'Present'),

  makeSeedAttendanceRecord(seedStudents[0], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-11', 'Present'),
  makeSeedAttendanceRecord(seedStudents[1], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-11', 'Absent'),
  makeSeedAttendanceRecord(seedStudents[2], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-11', 'Present'),
  makeSeedAttendanceRecord(seedStudents[3], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-11', 'Present'),
  makeSeedAttendanceRecord(seedStudents[4], 'EC301', 'Digital Electronics', 'Dr. Ananya Rao', '2026-12-11', 'Present'),

  // EC304 - Analog Electronics (Dr. Ananya Rao)
  makeSeedAttendanceRecord(seedStudents[0], 'EC304', 'Analog Electronics', 'Dr. Ananya Rao', '2026-12-09', 'Absent'),
  makeSeedAttendanceRecord(seedStudents[1], 'EC304', 'Analog Electronics', 'Dr. Ananya Rao', '2026-12-09', 'Present'),
  makeSeedAttendanceRecord(seedStudents[2], 'EC304', 'Analog Electronics', 'Dr. Ananya Rao', '2026-12-09', 'Present'),
  makeSeedAttendanceRecord(seedStudents[3], 'EC304', 'Analog Electronics', 'Dr. Ananya Rao', '2026-12-09', 'Present'),
  makeSeedAttendanceRecord(seedStudents[4], 'EC304', 'Analog Electronics', 'Dr. Ananya Rao', '2026-12-09', 'Absent'),

  makeSeedAttendanceRecord(seedStudents[0], 'EC304', 'Analog Electronics', 'Dr. Ananya Rao', '2026-12-11', 'Present'),
  makeSeedAttendanceRecord(seedStudents[1], 'EC304', 'Analog Electronics', 'Dr. Ananya Rao', '2026-12-11', 'Present'),
  makeSeedAttendanceRecord(seedStudents[2], 'EC304', 'Analog Electronics', 'Dr. Ananya Rao', '2026-12-11', 'Absent'),
  makeSeedAttendanceRecord(seedStudents[3], 'EC304', 'Analog Electronics', 'Dr. Ananya Rao', '2026-12-11', 'Present'),
  makeSeedAttendanceRecord(seedStudents[4], 'EC304', 'Analog Electronics', 'Dr. Ananya Rao', '2026-12-11', 'Present'),

  // EC302 - Signals & Systems (Prof. Kiran Rao)
  makeSeedAttendanceRecord(seedStudents[0], 'EC302', 'Signals & Systems', 'Prof. Kiran Rao', '2026-12-08', 'Present'),
  makeSeedAttendanceRecord(seedStudents[1], 'EC302', 'Signals & Systems', 'Prof. Kiran Rao', '2026-12-08', 'Present'),
  makeSeedAttendanceRecord(seedStudents[2], 'EC302', 'Signals & Systems', 'Prof. Kiran Rao', '2026-12-08', 'Present'),
  makeSeedAttendanceRecord(seedStudents[3], 'EC302', 'Signals & Systems', 'Prof. Kiran Rao', '2026-12-08', 'Absent'),
  makeSeedAttendanceRecord(seedStudents[4], 'EC302', 'Signals & Systems', 'Prof. Kiran Rao', '2026-12-08', 'Present'),

  makeSeedAttendanceRecord(seedStudents[0], 'EC302', 'Signals & Systems', 'Prof. Kiran Rao', '2026-12-10', 'Present'),
  makeSeedAttendanceRecord(seedStudents[1], 'EC302', 'Signals & Systems', 'Prof. Kiran Rao', '2026-12-10', 'Present'),
  makeSeedAttendanceRecord(seedStudents[2], 'EC302', 'Signals & Systems', 'Prof. Kiran Rao', '2026-12-10', 'Absent'),
  makeSeedAttendanceRecord(seedStudents[3], 'EC302', 'Signals & Systems', 'Prof. Kiran Rao', '2026-12-10', 'Present'),
  makeSeedAttendanceRecord(seedStudents[4], 'EC302', 'Signals & Systems', 'Prof. Kiran Rao', '2026-12-10', 'Present'),

  // CS303 - Data Structures (Prof. Neha Kulkarni)
  makeSeedAttendanceRecord(seedStudents[0], 'CS303', 'Data Structures', 'Prof. Neha Kulkarni', '2026-12-08', 'Present'),
  makeSeedAttendanceRecord(seedStudents[1], 'CS303', 'Data Structures', 'Prof. Neha Kulkarni', '2026-12-08', 'Present'),
  makeSeedAttendanceRecord(seedStudents[2], 'CS303', 'Data Structures', 'Prof. Neha Kulkarni', '2026-12-08', 'Present'),
  makeSeedAttendanceRecord(seedStudents[3], 'CS303', 'Data Structures', 'Prof. Neha Kulkarni', '2026-12-08', 'Present'),
  makeSeedAttendanceRecord(seedStudents[4], 'CS303', 'Data Structures', 'Prof. Neha Kulkarni', '2026-12-08', 'Absent'),
  makeSeedAttendanceRecord(seedStudents[5], 'CS303', 'Data Structures', 'Prof. Neha Kulkarni', '2026-12-09', 'Present'),
  makeSeedAttendanceRecord(seedStudents[6], 'CS303', 'Data Structures', 'Prof. Neha Kulkarni', '2026-12-09', 'Present'),

  // EC306 - Computer Organization (Prof. Neha Kulkarni)
  makeSeedAttendanceRecord(seedStudents[0], 'EC306', 'Computer Organization', 'Prof. Neha Kulkarni', '2026-12-09', 'On Duty'),
  makeSeedAttendanceRecord(seedStudents[0], 'EC306', 'Computer Organization', 'Prof. Neha Kulkarni', '2026-12-11', 'Present'),
  makeSeedAttendanceRecord(seedStudents[1], 'EC306', 'Computer Organization', 'Prof. Neha Kulkarni', '2026-12-11', 'Present'),
  makeSeedAttendanceRecord(seedStudents[2], 'EC306', 'Computer Organization', 'Prof. Neha Kulkarni', '2026-12-11', 'Absent')
];

const seedAnnouncements = [
  {
    id: 'ANN-101',
    title: 'Mid-Semester Examination Schedule Released',
    description: 'Detailed seating arrangements and subject-wise exam slots for Semester 3 are now published. Carry your JCET ID card to all sessions.',
    category: 'Examination',
    audience: 'Everyone',
    targetDepartment: '',
    targetBatch: '',
    priority: 'High',
    publishDate: '2026-12-10',
    expiryDate: '2026-12-30',
    status: 'Published',
    authorName: 'Aarav Mehta',
    authorRole: 'Admin',
    createdAt: '2026-12-10T09:00:00.000Z',
    readBy: []
  },
  {
    id: 'ANN-102',
    title: 'Digital Electronics Lab Assignment 3 Due',
    description: 'Submit the Verilog simulation report for synchronous counters in Block A · 204 before Friday 4:00 PM.',
    category: 'Academic',
    audience: 'Class',
    targetDepartment: '',
    targetBatch: 'ECE-A',
    priority: 'Normal',
    publishDate: '2026-12-11',
    expiryDate: '2026-12-22',
    status: 'Published',
    authorName: 'Dr. Ananya Rao',
    authorRole: 'Faculty',
    createdAt: '2026-12-11T11:30:00.000Z',
    readBy: []
  },
  {
    id: 'ANN-103',
    title: 'Annual Tech Symposium Call for Projects',
    description: 'Department of Electronics and Computer Science at JCET invites project abstracts for the January innovation showcase.',
    category: 'Events',
    audience: 'Students',
    targetDepartment: '',
    targetBatch: '',
    priority: 'Normal',
    publishDate: '2026-12-09',
    expiryDate: '',
    status: 'Published',
    authorName: 'Aarav Mehta',
    authorRole: 'Admin',
    createdAt: '2026-12-09T14:00:00.000Z',
    readBy: []
  }
];

const seedNotifications = [
  {
    id: 'NOTIF-101',
    dedupeKey: 'seed-ann-101',
    type: 'announcement',
    title: 'New Examination Announcement',
    description: 'Mid-Semester Examination Schedule Released for Semester 3.',
    timestamp: '2026-12-10T09:00:00.000Z',
    targetRoles: ['Student', 'Faculty', 'Admin'],
    targetEmails: [],
    targetBatch: '',
    targetDepartment: '',
    readBy: []
  },
  {
    id: 'NOTIF-102',
    dedupeKey: 'seed-ann-102',
    type: 'academic',
    title: 'Assignment Reminder · EC301',
    description: 'Dr. Ananya Rao posted "Digital Electronics Lab Assignment 3 Due" for ECE-A.',
    timestamp: '2026-12-11T11:30:00.000Z',
    targetRoles: ['Student', 'Faculty'],
    targetEmails: [],
    targetBatch: 'ECE-A',
    targetDepartment: '',
    readBy: []
  },
  {
    id: 'NOTIF-103',
    dedupeKey: 'seed-shortage-pranav-ec304',
    type: 'attendance_warning',
    title: 'Attendance Shortage Warning · EC304',
    description: 'Your Analog Electronics (EC304) attendance is 50%, below the 75% threshold.',
    timestamp: '2026-12-11T16:00:00.000Z',
    targetRoles: ['Student'],
    targetEmails: ['pranav.shah@jcet.edu'],
    targetBatch: 'ECE-A',
    targetDepartment: 'Electronics',
    readBy: []
  }
];

function getTodayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function formatDateTimeLabel(isoString) {
  if (!isoString) return { date: '', time: '' };
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return { date: String(isoString), time: '' };
  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  return { date, time };
}

function calcAttendanceStats(records) {
  const total = records.length;
  const present = records.filter(r => r.status === 'Present').length;
  const absent = records.filter(r => r.status === 'Absent').length;
  const onDuty = records.filter(r => r.status === 'On Duty').length;
  const hasRecords = total > 0;
  const percentage = hasRecords ? Math.round((present / total) * 100) : 0;
  const tone = !hasRecords
    ? 'neutral'
    : percentage >= ATTENDANCE_THRESHOLD
      ? 'green'
      : percentage >= 65
        ? 'yellow'
        : 'red';
  const isWarning = hasRecords && percentage < ATTENDANCE_THRESHOLD;
  return { total, present, absent, onDuty, hasRecords, percentage, tone, isWarning };
}

function getFacultyAssignedSubjects(facultyName, subjectsList, eventsList) {
  const map = new Map();
  subjectsList
    .filter(s => s.faculty === facultyName)
    .forEach(s => map.set(s.code, {
      code: s.code,
      name: s.name,
      department: s.department || 'Electronics',
      batches: Array.isArray(s.batches) && s.batches.length ? [...s.batches] : ['ECE-A']
    }));
  eventsList
    .filter(e => e.faculty === facultyName)
    .forEach(e => {
      const code = e.code || 'CLASS';
      const batch = e.batch || 'ECE-A';
      if (!map.has(code)) {
        map.set(code, { code, name: e.subject, department: 'Electronics', batches: [batch] });
      } else {
        const entry = map.get(code);
        if (!entry.batches.includes(batch)) entry.batches.push(batch);
      }
    });
  return Array.from(map.values());
}

function getFacultyAssignedBatches(facultyName, subjectsList, eventsList) {
  const batches = new Set();
  getFacultyAssignedSubjects(facultyName, subjectsList, eventsList).forEach(s => {
    s.batches.forEach(b => batches.add(b));
  });
  return Array.from(batches);
}

function upsertAttendanceRecords({
  records,
  actorUser,
  subjectCode,
  subjectName,
  batch,
  date,
  entries,
  subjectsList,
  eventsList
}) {
  if (!actorUser || (actorUser.role !== 'Admin' && actorUser.role !== 'Faculty')) {
    return { ok: false, error: 'Permission denied: students cannot mark or modify attendance.' };
  }
  if (!subjectCode || !batch || !date) {
    return { ok: false, error: 'Please select a subject, class/section, and date.' };
  }

  if (actorUser.role === 'Faculty') {
    const assigned = getFacultyAssignedSubjects(actorUser.name, subjectsList, eventsList);
    const match = assigned.find(s => s.code === subjectCode && s.batches.includes(batch));
    if (!match) {
      return { ok: false, error: 'Permission denied: you can only mark attendance for your assigned subjects and classes.' };
    }
  }

  if (!Array.isArray(entries) || entries.length === 0) {
    return { ok: false, error: 'No students found for the selected class.' };
  }

  for (const entry of entries) {
    if (!ATTENDANCE_STATUSES.includes(entry.status)) {
      return { ok: false, error: `Invalid attendance status for ${entry.studentName || 'student'}.` };
    }
  }

  const nowIso = new Date().toISOString();
  const byId = new Map();
  records.forEach(r => byId.set(buildAttendanceId(r.studentId, r.subjectCode, r.batch, r.date), r));

  let updatedExisting = false;
  entries.forEach(entry => {
    const id = buildAttendanceId(entry.studentId, subjectCode, batch, date);
    if (byId.has(id)) updatedExisting = true;
    byId.set(id, {
      id,
      studentId: entry.studentId,
      studentName: entry.studentName,
      usn: entry.usn,
      department: entry.department,
      batch,
      subjectCode,
      subjectName,
      faculty: actorUser.role === 'Faculty' ? actorUser.name : (entry.faculty || actorUser.name),
      date,
      status: entry.status,
      updatedAt: nowIso,
      updatedBy: actorUser.name
    });
  });

  return {
    ok: true,
    nextRecords: Array.from(byId.values()),
    updatedExisting
  };
}

function validateAndSaveAnnouncement({ draft, existingList, actorUser, subjectsList, eventsList }) {
  if (!actorUser || (actorUser.role !== 'Admin' && actorUser.role !== 'Faculty')) {
    return { ok: false, error: 'Permission denied: students cannot create or edit announcements.' };
  }

  const isEditing = Boolean(draft.id);
  const existingTarget = isEditing ? existingList.find(a => a.id === draft.id) : null;
  if (isEditing && !existingTarget) {
    return { ok: false, error: 'Announcement not found.' };
  }
  if (isEditing && actorUser.role === 'Faculty' && existingTarget.authorName !== actorUser.name) {
    return { ok: false, error: 'Permission denied: faculty can only edit their own announcements.' };
  }

  const title = String(draft.title || '').trim();
  const description = String(draft.description || '').trim();
  const category = draft.category || 'General';
  const priority = draft.priority || 'Normal';
  const publishDate = String(draft.publishDate || getTodayIsoDate()).trim();
  const expiryDate = String(draft.expiryDate || '').trim();
  const status = draft.status === 'Draft' && actorUser.role === 'Admin' ? 'Draft' : 'Published';

  if (!title) return { ok: false, error: 'Please enter an announcement title.' };
  if (!description) return { ok: false, error: 'Please enter an announcement description.' };
  if (!ANNOUNCEMENT_CATEGORIES.includes(category)) return { ok: false, error: 'Please select a valid category.' };
  if (!ANNOUNCEMENT_PRIORITIES.includes(priority)) return { ok: false, error: 'Please select a valid priority.' };
  if (!publishDate) return { ok: false, error: 'Please select a publication date.' };
  if (expiryDate && expiryDate < publishDate) {
    return { ok: false, error: 'Expiry date cannot be earlier than the publication date.' };
  }

  let audience = draft.audience || 'Everyone';
  let targetDepartment = String(draft.targetDepartment || '').trim();
  let targetBatch = String(draft.targetBatch || '').trim();

  if (actorUser.role === 'Faculty') {
    const allowedBatches = getFacultyAssignedBatches(actorUser.name, subjectsList, eventsList);
    if (audience !== 'Class') {
      return { ok: false, error: 'Permission denied: faculty can only publish announcements for their assigned classes.' };
    }
    if (!targetBatch || !allowedBatches.includes(targetBatch)) {
      return { ok: false, error: 'Permission denied: please select one of your assigned classes.' };
    }
    targetDepartment = '';
  } else {
    if (!ANNOUNCEMENT_AUDIENCES.includes(audience)) {
      return { ok: false, error: 'Please select a valid target audience.' };
    }
    if (audience === 'Department' && !targetDepartment) {
      return { ok: false, error: 'Please select a target department.' };
    }
    if (audience === 'Class' && !targetBatch) {
      return { ok: false, error: 'Please select a target class or section.' };
    }
  }

  const savedItem = {
    id: isEditing ? existingTarget.id : makeUniqueId('ANN'),
    title,
    description,
    category,
    audience,
    targetDepartment: audience === 'Department' ? targetDepartment : '',
    targetBatch: audience === 'Class' ? targetBatch : '',
    priority,
    publishDate,
    expiryDate,
    status,
    authorName: existingTarget?.authorName || actorUser.name,
    authorRole: existingTarget?.authorRole || actorUser.role,
    createdAt: existingTarget?.createdAt || new Date().toISOString(),
    readBy: existingTarget?.readBy || []
  };

  const nextList = isEditing
    ? existingList.map(a => (a.id === savedItem.id ? savedItem : a))
    : [savedItem, ...existingList];

  return { ok: true, announcement: savedItem, nextList, isEditing };
}

function isAnnouncementVisibleToUser(announcement, actorUser, studentsList, subjectsList = [], eventsList = []) {
  if (!actorUser) return false;
  if (actorUser.role === 'Admin') return true;
  if (announcement.authorName === actorUser.name) return true;
  if (announcement.status !== 'Published') return false;

  const today = getTodayIsoDate();
  if (announcement.expiryDate && announcement.expiryDate < today) return false;

  if (announcement.audience === 'Everyone') return true;
  if (announcement.audience === 'Students') return actorUser.role === 'Student';
  if (announcement.audience === 'Faculty') return actorUser.role === 'Faculty';

  if (actorUser.role === 'Student') {
    const student = studentsList.find(s => s.email.toLowerCase() === actorUser.email.toLowerCase()) || studentsList[0];
    if (!student) return false;
    if (announcement.audience === 'Department') return announcement.targetDepartment === student.department;
    if (announcement.audience === 'Class') return announcement.targetBatch === student.batch;
  }

  if (actorUser.role === 'Faculty') {
    const assigned = getFacultyAssignedSubjects(actorUser.name, subjectsList, eventsList);
    if (announcement.audience === 'Department') {
      return assigned.some(s => s.department === announcement.targetDepartment);
    }
    if (announcement.audience === 'Class') {
      return assigned.some(s => s.batches.includes(announcement.targetBatch));
    }
  }
  return false;
}

function isNotificationRelevant(notif, actorUser, studentsList) {
  if (!actorUser || !notif) return false;
  const emailLower = actorUser.email.toLowerCase();
  if (Array.isArray(notif.targetEmails) && notif.targetEmails.length > 0) {
    return notif.targetEmails.some(em => String(em).toLowerCase() === emailLower);
  }
  if (Array.isArray(notif.targetRoles) && notif.targetRoles.length > 0) {
    if (!notif.targetRoles.includes(actorUser.role)) return false;
  }
  if (actorUser.role === 'Student') {
    const student = studentsList.find(s => s.email.toLowerCase() === emailLower) || studentsList[0];
    if (notif.targetBatch && student && notif.targetBatch !== student.batch) return false;
    if (notif.targetDepartment && student && notif.targetDepartment !== student.department) return false;
  }
  return true;
}

function createNotificationRecord({
  dedupeKey,
  type,
  title,
  description,
  targetRoles = ['Student', 'Faculty', 'Admin'],
  targetEmails = [],
  targetBatch = '',
  targetDepartment = ''
}) {
  return {
    id: makeUniqueId('NOTIF'),
    dedupeKey,
    type,
    title,
    description,
    timestamp: new Date().toISOString(),
    targetRoles,
    targetEmails,
    targetBatch,
    targetDepartment,
    readBy: []
  };
}

function appendNotificationsUnique(existingList, newItems) {
  const existingKeys = new Set(existingList.map(n => n.dedupeKey).filter(Boolean));
  const additions = [];
  for (const item of newItems) {
    if (item.dedupeKey && existingKeys.has(item.dedupeKey)) continue;
    if (item.dedupeKey) existingKeys.add(item.dedupeKey);
    additions.push(item);
  }
  return [...additions, ...existingList];
}

const TASK_CATEGORIES = [
  'Syllabus Completion',
  'Attendance Submission',
  'Internal Marks Submission',
  'Assignment Evaluation',
  'Lab Record Verification',
  'Examination Preparation',
  'Question Paper Submission',
  'Other Academic Tasks'
];

const LOST_FOUND_CATEGORIES = [
  'Electronics',
  'ID Cards',
  'Books and Notes',
  'Bags',
  'Water Bottles',
  'Accessories',
  'Clothing',
  'Other'
];

const LOST_FOUND_STATUSES = [
  'Pending Approval',
  'Published',
  'Claim Requested',
  'Recovered',
  'Rejected',
  'Closed'
];

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const seedTasks = [
  {
    id: 'TASK-101',
    title: 'Complete Unit 4 Sequential Circuits',
    description: 'Wrap up synchronous counters and state diagram lectures for ECE-A.',
    category: 'Syllabus Completion',
    department: 'Electronics',
    semester: 'Semester 3',
    subjectCode: 'EC301',
    subjectName: 'Digital Electronics',
    facultyName: 'Dr. Ananya Rao',
    facultyEmail: 'ananya.rao@jcet.edu',
    deadline: '2026-12-10',
    progress: 70,
    status: 'In Progress',
    notes: [
      { id: 'NOTE-1', text: 'Completed flip-flop excitation tables.', createdAt: '2026-12-09T14:00:00.000Z' }
    ],
    createdAt: '2026-12-02T09:00:00.000Z',
    updatedAt: '2026-12-09T14:00:00.000Z',
    completedAt: null
  },
  {
    id: 'TASK-102',
    title: 'Submit Internal Assessment 2 Marks',
    description: 'Verify and upload IA-2 evaluation marks for Analog Electronics.',
    category: 'Internal Marks Submission',
    department: 'Electronics',
    semester: 'Semester 3',
    subjectCode: 'EC304',
    subjectName: 'Analog Electronics',
    facultyName: 'Dr. Ananya Rao',
    facultyEmail: 'ananya.rao@jcet.edu',
    deadline: '2026-12-18',
    progress: 45,
    status: 'In Progress',
    notes: [],
    createdAt: '2026-12-05T10:30:00.000Z',
    updatedAt: '2026-12-10T11:00:00.000Z',
    completedAt: null
  },
  {
    id: 'TASK-103',
    title: 'Upload Mid-Sem Attendance Sheet',
    description: 'Finalize and submit consolidated attendance register for Signals & Systems.',
    category: 'Attendance Submission',
    department: 'Electronics',
    semester: 'Semester 3',
    subjectCode: 'EC302',
    subjectName: 'Signals & Systems',
    facultyName: 'Prof. Kiran Rao',
    facultyEmail: 'kiran.rao@college.edu',
    deadline: '2026-12-09',
    progress: 40,
    status: 'Pending',
    notes: [],
    createdAt: '2026-12-03T08:30:00.000Z',
    updatedAt: '2026-12-08T16:00:00.000Z',
    completedAt: null
  },
  {
    id: 'TASK-104',
    title: 'Evaluate Lab Assignment 2',
    description: 'Grade linked list and stack lab submissions for Batch ECE-A.',
    category: 'Assignment Evaluation',
    department: 'Computer Science',
    semester: 'Semester 3',
    subjectCode: 'CS303',
    subjectName: 'Data Structures',
    facultyName: 'Prof. Neha Kulkarni',
    facultyEmail: 'neha.k@college.edu',
    deadline: '2026-12-11',
    progress: 100,
    status: 'Completed',
    notes: [
      { id: 'NOTE-2', text: 'All 42 submissions graded and published.', createdAt: '2026-12-11T17:00:00.000Z' }
    ],
    createdAt: '2026-12-04T09:00:00.000Z',
    updatedAt: '2026-12-11T17:00:00.000Z',
    completedAt: '2026-12-11T17:00:00.000Z'
  }
];

const seedLostFoundReports = [
  {
    id: 'LF-101',
    reportType: 'Found',
    itemName: 'Casio FX-991EX Scientific Calculator',
    description: 'Black and silver scientific calculator found on the front bench after the morning Signals & Systems lecture.',
    category: 'Electronics',
    location: 'Block B · Room 105',
    date: '2026-12-10',
    reporterName: 'Dr. Ananya Rao',
    reporterEmail: 'ananya.rao@jcet.edu',
    reporterRole: 'Faculty',
    privateContact: 'ananya.rao@jcet.edu · Block A Cabin 12',
    safeContactNote: 'Verified via SmartTime Campus Desk',
    photoDataUrl: '',
    photoName: '',
    status: 'Published',
    adminNote: 'Approved for campus listing.',
    createdAt: '2026-12-10T11:30:00.000Z',
    updatedAt: '2026-12-10T12:00:00.000Z'
  },
  {
    id: 'LF-102',
    reportType: 'Lost',
    itemName: 'Navy Blue Laptop Backpack',
    description: 'Contains Digital Electronics spiral notebook and a USB-C charger.',
    category: 'Bags',
    location: 'Computer Lab 02',
    date: '2026-12-11',
    reporterName: 'Pranav Shah',
    reporterEmail: 'pranav.shah@jcet.edu',
    reporterRole: 'Student',
    privateContact: 'pranav.shah@jcet.edu',
    safeContactNote: 'Contact via SmartTime Claim Process',
    photoDataUrl: '',
    photoName: '',
    status: 'Published',
    adminNote: 'Approved for campus listing.',
    createdAt: '2026-12-11T15:00:00.000Z',
    updatedAt: '2026-12-11T15:30:00.000Z'
  },
  {
    id: 'LF-103',
    reportType: 'Found',
    itemName: 'Student ID Card (ECE Semester 3)',
    description: 'Found near Central Library entrance turnstile.',
    category: 'ID Cards',
    location: 'Central Library',
    date: '2026-12-12',
    reporterName: 'Ishita Desai',
    reporterEmail: 'ishita.desai@student.edu',
    reporterRole: 'Student',
    privateContact: 'ishita.desai@student.edu',
    safeContactNote: 'Contact via SmartTime Claim Process',
    photoDataUrl: '',
    photoName: '',
    status: 'Pending Approval',
    adminNote: '',
    createdAt: '2026-12-12T09:15:00.000Z',
    updatedAt: '2026-12-12T09:15:00.000Z'
  }
];

const seedLostFoundClaims = [];

function getEffectiveTaskStatus(task, todayStr = getTodayIsoDate()) {
  if (!task) return 'Pending';
  if (task.status === 'Completed') return 'Completed';
  if (task.deadline && task.deadline < todayStr) return 'Overdue';
  if (task.status === 'In Progress' || Number(task.progress) > 0) return 'In Progress';
  return 'Pending';
}

function getTaskStatusTone(effectiveStatus) {
  if (effectiveStatus === 'Completed') return 'green';
  if (effectiveStatus === 'Overdue') return 'red';
  if (effectiveStatus === 'In Progress') return 'blue';
  return 'yellow';
}

function validateAndSaveTask({ draft, existingTasks, actorUser, subjectsList }) {
  if (!actorUser || actorUser.role !== 'Faculty') {
    return { ok: false, error: 'Permission denied: only faculty members can create or edit academic tasks.' };
  }

  const isEditing = Boolean(draft.id);
  const existing = isEditing ? existingTasks.find(t => t.id === draft.id) : null;
  if (isEditing && !existing) {
    return { ok: false, error: 'Task not found.' };
  }
  if (isEditing && existing.facultyName !== actorUser.name) {
    return { ok: false, error: 'Permission denied: you can only manage your own assigned tasks.' };
  }

  const title = String(draft.title || '').trim();
  const description = String(draft.description || '').trim();
  const category = draft.category || TASK_CATEGORIES[0];
  const deadline = String(draft.deadline || '').trim();
  const subjectCode = String(draft.subjectCode || '').trim();
  const matchedSubject = subjectsList.find(s => s.code === subjectCode);
  const subjectName = matchedSubject?.name || String(draft.subjectName || 'General Academic').trim();
  const department = matchedSubject?.department || String(draft.department || 'Electronics').trim();
  const semester = String(draft.semester || 'Semester 3').trim();

  if (!title) return { ok: false, error: 'Please enter a task title.' };
  if (!description) return { ok: false, error: 'Please enter a task description.' };
  if (!TASK_CATEGORIES.includes(category)) return { ok: false, error: 'Please select a valid task category.' };
  if (!deadline) return { ok: false, error: 'Please set a task deadline.' };

  let progress = Number(draft.progress);
  if (Number.isNaN(progress)) progress = 0;
  progress = Math.max(0, Math.min(100, Math.round(progress)));

  let status = draft.status || (progress >= 100 ? 'Completed' : progress > 0 ? 'In Progress' : 'Pending');
  if (status === 'Completed') progress = 100;
  else if (progress === 100 && draft.status !== 'In Progress' && draft.status !== 'Pending') status = 'Completed';

  const nowIso = new Date().toISOString();
  let notes = Array.isArray(existing?.notes) ? [...existing.notes] : [];
  const newNoteText = String(draft.newNote || '').trim();
  if (newNoteText) {
    notes = [
      { id: makeUniqueId('NOTE'), text: newNoteText, createdAt: nowIso },
      ...notes
    ];
  }

  const savedTask = {
    id: isEditing ? existing.id : makeUniqueId('TASK'),
    title,
    description,
    category,
    department,
    semester,
    subjectCode: subjectCode || existing?.subjectCode || 'GENERAL',
    subjectName,
    facultyName: actorUser.name,
    facultyEmail: actorUser.email,
    deadline,
    progress,
    status,
    notes,
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
    completedAt: status === 'Completed' ? (existing?.completedAt || nowIso) : null
  };

  const nextTasks = isEditing
    ? existingTasks.map(t => (t.id === savedTask.id ? savedTask : t))
    : [savedTask, ...existingTasks];

  const wasAlreadyCompleted = existing?.status === 'Completed';
  const newlyCompleted = savedTask.status === 'Completed' && !wasAlreadyCompleted;

  return { ok: true, task: savedTask, nextTasks, isEditing, newlyCompleted };
}

function buildOverdueTaskNotifications(tasksList, existingNotifications, todayStr = getTodayIsoDate()) {
  const existingKeys = new Set(existingNotifications.map(n => n.dedupeKey).filter(Boolean));
  const pendingAlerts = [];
  tasksList.forEach(task => {
    const effective = getEffectiveTaskStatus(task, todayStr);
    if (effective !== 'Overdue') return;
    const dedupeKey = `task-overdue-${task.id}-${task.deadline}`;
    if (existingKeys.has(dedupeKey)) return;
    existingKeys.add(dedupeKey);
    pendingAlerts.push(
      createNotificationRecord({
        dedupeKey,
        type: 'task_overdue',
        title: `Overdue Task Alert · ${task.subjectCode}`,
        description: `${task.facultyName} (${task.department}) has an overdue task "${task.title}" (deadline ${task.deadline}).`,
        targetRoles: ['Admin'],
        targetDepartment: task.department
      })
    );
  });
  return pendingAlerts;
}

function validateImageFile(file) {
  if (!file) return { ok: false, error: 'No image file selected.' };
  const fileType = String(file.type || '').toLowerCase();
  const fileName = String(file.name || '').toLowerCase();
  const hasAllowedExt = /\.(jpg|jpeg|png|webp)$/i.test(fileName);
  if (!ALLOWED_IMAGE_TYPES.includes(fileType) && !hasAllowedExt) {
    return { ok: false, error: 'Invalid image format. Please select a JPG, JPEG, PNG, or WEBP file.' };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: 'Image is too large. Maximum allowed size is 5 MB.' };
  }
  return { ok: true };
}

function validateAndCreateLostFoundReport({ draft, existingReports, actorUser }) {
  if (!actorUser || !['Student', 'Faculty', 'Admin'].includes(actorUser.role)) {
    return { ok: false, error: 'Permission denied: please sign in to submit a report.' };
  }

  const reportType = draft.reportType === 'Found' ? 'Found' : 'Lost';
  const itemName = String(draft.itemName || '').trim();
  const description = String(draft.description || '').trim();
  const category = draft.category || 'Other';
  const location = String(draft.location || '').trim();
  const date = String(draft.date || getTodayIsoDate()).trim();
  const privateContact = String(draft.privateContact || '').trim();
  const safeContactNote = String(draft.safeContactNote || '').trim() || 'Contact via SmartTime Verified Claim Desk';
  const photoDataUrl = String(draft.photoDataUrl || '');
  const photoName = String(draft.photoName || '');

  if (!itemName) return { ok: false, error: 'Please enter the item name.' };
  if (!description) return { ok: false, error: 'Please enter an item description.' };
  if (!LOST_FOUND_CATEGORIES.includes(category)) return { ok: false, error: 'Please select a valid category.' };
  if (!location) return { ok: false, error: 'Please enter the location where the item was lost or found.' };
  if (!date) return { ok: false, error: 'Please select the date.' };
  if (!privateContact) return { ok: false, error: 'Please provide contact details (kept private for Admin claim verification).' };

  if (photoDataUrl && !photoDataUrl.startsWith('data:image/')) {
    return { ok: false, error: 'Invalid uploaded image data. Please select a JPG, PNG, or WEBP image.' };
  }

  const nowIso = new Date().toISOString();
  const report = {
    id: makeUniqueId('LF'),
    reportType,
    itemName,
    description,
    category,
    location,
    date,
    reporterName: actorUser.name,
    reporterEmail: actorUser.email,
    reporterRole: actorUser.role,
    privateContact,
    safeContactNote,
    photoDataUrl,
    photoName,
    status: actorUser.role === 'Admin' ? 'Published' : 'Pending Approval',
    adminNote: '',
    createdAt: nowIso,
    updatedAt: nowIso
  };

  return {
    ok: true,
    report,
    nextReports: [report, ...existingReports]
  };
}

function submitLostFoundClaim({ reportId, proofDescription, safeContactHandle, existingReports, existingClaims, actorUser }) {
  if (!actorUser || !['Student', 'Faculty', 'Admin'].includes(actorUser.role)) {
    return { ok: false, error: 'Permission denied: please sign in to submit a claim.' };
  }

  const report = existingReports.find(r => r.id === reportId);
  if (!report) return { ok: false, error: 'Item report not found.' };
  if (report.status !== 'Published' && report.status !== 'Claim Requested') {
    return { ok: false, error: 'Claims can only be submitted for published items.' };
  }
  if (report.reporterEmail.toLowerCase() === actorUser.email.toLowerCase()) {
    return { ok: false, error: 'You cannot submit a claim on your own report.' };
  }

  const proof = String(proofDescription || '').trim();
  if (!proof || proof.length < 6) {
    return { ok: false, error: 'Please provide clear verification details (e.g. unique marks, contents, or serial info).' };
  }

  const duplicatePending = existingClaims.some(
    c => c.reportId === reportId &&
      c.claimantEmail.toLowerCase() === actorUser.email.toLowerCase() &&
      c.status === 'Pending'
  );
  if (duplicatePending) {
    return { ok: false, error: 'You already have a pending claim for this item.' };
  }

  const nowIso = new Date().toISOString();
  const claim = {
    id: makeUniqueId('CLAIM'),
    reportId,
    claimantName: actorUser.name,
    claimantEmail: actorUser.email,
    claimantRole: actorUser.role,
    proofDescription: proof,
    safeContactHandle: String(safeContactHandle || '').trim() || 'SmartTime Verified Desk',
    status: 'Pending',
    reviewedBy: '',
    reviewedAt: '',
    createdAt: nowIso
  };

  const nextReports = existingReports.map(r =>
    r.id === reportId ? { ...r, status: 'Claim Requested', updatedAt: nowIso } : r
  );

  return {
    ok: true,
    claim,
    report,
    nextReports,
    nextClaims: [claim, ...existingClaims]
  };
}

function updateLostFoundReportStatus({ reportId, nextStatus, adminNote = '', existingReports, actorUser }) {
  if (!actorUser || actorUser.role !== 'Admin') {
    return { ok: false, error: 'Permission denied: only administrators can review or update report statuses.' };
  }
  const target = existingReports.find(r => r.id === reportId);
  if (!target) return { ok: false, error: 'Report not found.' };
  if (!LOST_FOUND_STATUSES.includes(nextStatus)) {
    return { ok: false, error: 'Invalid Lost & Found status.' };
  }

  const nowIso = new Date().toISOString();
  const updated = {
    ...target,
    status: nextStatus,
    adminNote: String(adminNote || target.adminNote || '').trim(),
    updatedAt: nowIso
  };
  return {
    ok: true,
    report: updated,
    nextReports: existingReports.map(r => (r.id === reportId ? updated : r))
  };
}

function reviewLostFoundClaimAction({ claimId, decision, existingClaims, existingReports, actorUser }) {
  if (!actorUser || actorUser.role !== 'Admin') {
    return { ok: false, error: 'Permission denied: only administrators can approve or reject claims.' };
  }
  const claim = existingClaims.find(c => c.id === claimId);
  if (!claim) return { ok: false, error: 'Claim not found.' };
  if (decision !== 'Approved' && decision !== 'Rejected') {
    return { ok: false, error: 'Invalid claim decision.' };
  }

  const nowIso = new Date().toISOString();
  const nextClaims = existingClaims.map(c =>
    c.id === claimId
      ? { ...c, status: decision, reviewedBy: actorUser.name, reviewedAt: nowIso }
      : c
  );

  const report = existingReports.find(r => r.id === claim.reportId);
  let nextReports = existingReports;
  if (report) {
    if (decision === 'Approved') {
      nextReports = existingReports.map(r =>
        r.id === report.id ? { ...r, status: 'Recovered', updatedAt: nowIso } : r
      );
    } else {
      const hasOtherPending = nextClaims.some(c => c.reportId === report.id && c.status === 'Pending');
      if (!hasOtherPending && report.status === 'Claim Requested') {
        nextReports = existingReports.map(r =>
          r.id === report.id ? { ...r, status: 'Published', updatedAt: nowIso } : r
        );
      }
    }
  }

  return {
    ok: true,
    decision,
    claim: { ...claim, status: decision },
    report,
    nextClaims,
    nextReports
  };
}

const seedExamHalls = [
  { id: 'HALL-101', name: 'Hall 101', hallNumber: '101', building: 'Academic Block A', capacity: 60, rows: 6, cols: 10, usableSeats: 60 },
  { id: 'HALL-102', name: 'Hall 102', hallNumber: '102', building: 'Academic Block B', capacity: 50, rows: 5, cols: 10, usableSeats: 50 },
  { id: 'HALL-103', name: 'Hall 103', hallNumber: '103', building: 'Engineering Science Block', capacity: 40, rows: 5, cols: 8, usableSeats: 40 }
];

const seedExams = [
  {
    id: 'EXAM-101',
    name: 'Internal Assessment 1',
    departments: ['Electronics', 'Computer Science'],
    semester: 'Semester 3',
    subjectCode: 'EC301',
    subjectName: 'Digital Electronics & Core Computing',
    facultyName: 'Dr. Ananya Rao',
    date: '2026-12-18',
    startTime: '09:30',
    endTime: '11:30',
    eligibleStudentIds: ['STU-1', 'STU-2', 'STU-3', 'STU-4', 'STU-5', 'STU-6', 'STU-7'],
    allocationStatus: 'Pending',
    createdAt: '2026-12-12T10:00:00.000Z'
  },
  {
    id: 'EXAM-102',
    name: 'Semester Examination · Signals & Systems',
    departments: ['Electronics'],
    semester: 'Semester 3',
    subjectCode: 'EC302',
    subjectName: 'Signals & Systems',
    facultyName: 'Prof. Kiran Rao',
    date: '2026-12-21',
    startTime: '14:00',
    endTime: '17:00',
    eligibleStudentIds: ['STU-1', 'STU-2', 'STU-3', 'STU-4', 'STU-5'],
    allocationStatus: 'Pending',
    createdAt: '2026-12-12T10:05:00.000Z'
  }
];

const seedExamAllocations = [];

function getHallUsableCapacity(hall) {
  if (!hall) return 0;
  const rows = Math.max(0, Number(hall.rows) || 0);
  const cols = Math.max(0, Number(hall.cols) || 0);
  const cap = Math.max(0, Number(hall.capacity) || 0);
  const usable = Math.max(0, Number(hall.usableSeats) || 0);
  return Math.min(usable, cap, rows * cols);
}

function extractTrailingRollNumber(usn) {
  const match = String(usn || '').match(/(\d+)$/);
  return match ? Number(match[1]) : NaN;
}

function areConsecutiveRollNumbers(usnA, usnB) {
  const numA = extractTrailingRollNumber(usnA);
  const numB = extractTrailingRollNumber(usnB);
  if (Number.isNaN(numA) || Number.isNaN(numB)) return false;
  return Math.abs(numA - numB) === 1;
}

function validateExamHall({ draft, existingHalls, actorUser }) {
  if (!actorUser || actorUser.role !== 'Admin') {
    return { ok: false, error: 'Permission denied: only administrators can manage examination halls.' };
  }
  const name = String(draft.name || '').trim();
  const hallNumber = String(draft.hallNumber || '').trim();
  const building = String(draft.building || 'Academic Block A').trim();
  const capacity = Number(draft.capacity);
  const rows = Number(draft.rows);
  const cols = Number(draft.cols);
  const usableSeats = Number(draft.usableSeats);

  if (!name) return { ok: false, error: 'Please enter the hall name.' };
  if (!hallNumber) return { ok: false, error: 'Please enter the hall number.' };
  if (!building) return { ok: false, error: 'Please enter the building / block name.' };
  if (!Number.isFinite(capacity) || capacity <= 0) return { ok: false, error: 'Seating capacity must be greater than 0.' };
  if (!Number.isFinite(rows) || rows <= 0 || !Number.isFinite(cols) || cols <= 0) {
    return { ok: false, error: 'Rows and columns must both be greater than 0.' };
  }
  if (!Number.isFinite(usableSeats) || usableSeats <= 0) {
    return { ok: false, error: 'Usable seats must be greater than 0.' };
  }
  if (usableSeats > capacity) {
    return { ok: false, error: 'Usable seats cannot exceed hall seating capacity.' };
  }
  if (usableSeats > rows * cols) {
    return { ok: false, error: `Usable seats (${usableSeats}) cannot exceed grid size (${rows} × ${cols} = ${rows * cols}).` };
  }

  const isEditing = Boolean(draft.id);
  const duplicateHall = existingHalls.some(
    h => h.id !== draft.id && String(h.hallNumber || '').trim().toLowerCase() === hallNumber.toLowerCase()
  );
  if (duplicateHall) {
    return { ok: false, error: `Hall number ${hallNumber} already exists.` };
  }

  const savedHall = {
    id: isEditing ? draft.id : makeUniqueId('HALL'),
    name,
    hallNumber,
    building,
    capacity: Math.round(capacity),
    rows: Math.round(rows),
    cols: Math.round(cols),
    usableSeats: Math.round(usableSeats)
  };

  const nextHalls = isEditing
    ? existingHalls.map(h => (h.id === savedHall.id ? savedHall : h))
    : [...existingHalls, savedHall];

  return { ok: true, hall: savedHall, nextHalls, isEditing };
}

function validateExamRecord({ draft, existingExams, actorUser, subjectsList }) {
  if (!actorUser || actorUser.role !== 'Admin') {
    return { ok: false, error: 'Permission denied: only administrators can manage examinations.' };
  }
  const name = String(draft.name || '').trim();
  const departments = Array.isArray(draft.departments) ? draft.departments.filter(Boolean) : [];
  const semester = String(draft.semester || '').trim();
  const subjectCode = String(draft.subjectCode || '').trim();
  const matchedSub = subjectsList.find(s => s.code === subjectCode);
  const subjectName = matchedSub?.name || String(draft.subjectName || '').trim();
  const facultyName = String(draft.facultyName || matchedSub?.faculty || 'Dr. Ananya Rao').trim();
  const date = String(draft.date || '').trim();
  const startTime = String(draft.startTime || '').trim();
  const endTime = String(draft.endTime || '').trim();
  const eligibleStudentIds = Array.from(new Set(Array.isArray(draft.eligibleStudentIds) ? draft.eligibleStudentIds : []));

  if (!name) return { ok: false, error: 'Please enter the examination name.' };
  if (departments.length === 0) return { ok: false, error: 'Please select at least one department.' };
  if (!semester) return { ok: false, error: 'Please select a semester.' };
  if (!subjectCode || !subjectName) return { ok: false, error: 'Please select or enter the examination subject.' };
  if (!date) return { ok: false, error: 'Please select the examination date.' };
  const sMin = toMinutes(startTime);
  const eMin = toMinutes(endTime);
  if (Number.isNaN(sMin) || Number.isNaN(eMin) || sMin >= eMin) {
    return { ok: false, error: 'End time must be later than start time.' };
  }
  if (eligibleStudentIds.length === 0) {
    return { ok: false, error: 'Please select at least one eligible student.' };
  }

  const isEditing = Boolean(draft.id);
  const existing = isEditing ? existingExams.find(ex => ex.id === draft.id) : null;
  if (isEditing && !existing) return { ok: false, error: 'Examination not found.' };

  const savedExam = {
    id: isEditing ? existing.id : makeUniqueId('EXAM'),
    name,
    departments,
    semester,
    subjectCode,
    subjectName,
    facultyName,
    date,
    startTime,
    endTime,
    eligibleStudentIds,
    allocationStatus: existing?.allocationStatus || 'Pending',
    createdAt: existing?.createdAt || new Date().toISOString()
  };

  const nextExams = isEditing
    ? existingExams.map(ex => (ex.id === savedExam.id ? savedExam : ex))
    : [savedExam, ...existingExams];

  return { ok: true, exam: savedExam, nextExams, isEditing };
}

function findOverlappingExamHallIds(targetExam, allExams, allAllocations) {
  if (!targetExam) return new Set();
  const tStart = toMinutes(targetExam.startTime);
  const tEnd = toMinutes(targetExam.endTime);
  const overlappingExamIds = new Set();

  allExams.forEach(other => {
    if (other.id === targetExam.id) return;
    if (other.allocationStatus === 'Cancelled' || other.allocationStatus === 'Completed') return;
    if (other.date !== targetExam.date) return;
    const oStart = toMinutes(other.startTime);
    const oEnd = toMinutes(other.endTime);
    if (tStart < oEnd && oStart < tEnd) {
      overlappingExamIds.add(other.id);
    }
  });

  const reservedHallIds = new Set();
  allAllocations.forEach(alloc => {
    if (overlappingExamIds.has(alloc.examId)) {
      reservedHallIds.add(alloc.hallId);
    }
  });
  return reservedHallIds;
}

function getOccupancyTone(occupancyPct, availableSeats) {
  if (availableSeats <= 0 || occupancyPct >= 100) {
    return { key: 'red', label: 'Hall Full' };
  }
  if (occupancyPct >= 75) {
    return { key: 'yellow', label: 'High Occupancy' };
  }
  return { key: 'green', label: 'Low Occupancy' };
}

function deduplicateExamAllocations(allocationsForExam, hallsList = []) {
  const seenStudents = new Set();
  const seenSeats = new Set();
  const hallCount = new Map();
  const clean = [];

  allocationsForExam.forEach(a => {
    if (!a || !a.studentId || !a.hallId) return;
    const seatKey = `${a.hallId}__R${a.row}-C${a.col}`;
    if (seenStudents.has(a.studentId) || seenSeats.has(seatKey)) return;
    const hall = hallsList.find(h => h.id === a.hallId);
    const cap = hall ? getHallUsableCapacity(hall) : Infinity;
    const usedSoFar = hallCount.get(a.hallId) || 0;
    if (usedSoFar >= cap) return;
    seenStudents.add(a.studentId);
    seenSeats.add(seatKey);
    hallCount.set(a.hallId, usedSoFar + 1);
    clean.push(a);
  });

  return clean;
}

function calculateExaminationCapacityOverview({ halls = [], exams = [], examAllocations = [], selectedExamId = '' }) {
  const activeExam = exams.find(e => e.id === selectedExamId) || exams[0] || null;
  const isSelectedCancelled = activeExam?.allocationStatus === 'Cancelled';
  const rawAllocsForSelected = activeExam && !isSelectedCancelled
    ? examAllocations.filter(a => a.examId === activeExam.id)
    : [];
  const cleanAllocsForSelected = deduplicateExamAllocations(rawAllocsForSelected, halls);
  const reservedHallIds = activeExam && !isSelectedCancelled
    ? findOverlappingExamHallIds(activeExam, exams, examAllocations)
    : new Set();

  const perHall = halls.map(hall => {
    const totalCapacity = getHallUsableCapacity(hall);
    const allocsInHall = cleanAllocsForSelected.filter(a => a.hallId === hall.id);
    const occupiedSeats = Math.min(totalCapacity, allocsInHall.length);
    const availableSeats = Math.max(0, totalCapacity - occupiedSeats);
    const occupancyPct = totalCapacity > 0
      ? Math.round((occupiedSeats / totalCapacity) * 1000) / 10
      : 0;
    const tone = getOccupancyTone(occupancyPct, availableSeats);
    const isReservedOther = reservedHallIds.has(hall.id);

    // Multi-exam usage list for this hall (only non-cancelled exams)
    const scheduledExamsUsage = exams
      .filter(ex => ex.allocationStatus !== 'Cancelled')
      .map(ex => {
        const exAllocsInHall = deduplicateExamAllocations(
          examAllocations.filter(a => a.examId === ex.id && a.hallId === hall.id),
          halls
        );
        if (exAllocsInHall.length === 0) return null;
        const occ = Math.min(totalCapacity, exAllocsInHall.length);
        const avail = Math.max(0, totalCapacity - occ);
        const pct = totalCapacity > 0 ? Math.round((occ / totalCapacity) * 1000) / 10 : 0;
        return {
          examId: ex.id,
          examName: ex.name,
          subjectCode: ex.subjectCode,
          date: ex.date,
          startTime: ex.startTime,
          endTime: ex.endTime,
          status: ex.allocationStatus || 'Pending',
          occupiedSeats: occ,
          availableSeats: avail,
          occupancyPct: pct
        };
      })
      .filter(Boolean);

    return {
      hall,
      totalCapacity,
      occupiedSeats,
      availableSeats,
      occupancyPct,
      tone,
      isReservedOther,
      scheduledExamsUsage
    };
  });

  const totalHalls = halls.length;
  const totalCapacityAllHalls = perHall.reduce((sum, h) => sum + h.totalCapacity, 0);
  const totalOccupiedAllHalls = perHall.reduce((sum, h) => sum + h.occupiedSeats, 0);
  const totalAvailableAllHalls = Math.max(0, totalCapacityAllHalls - totalOccupiedAllHalls);
  const overallOccupancyPct = totalCapacityAllHalls > 0
    ? Math.round((totalOccupiedAllHalls / totalCapacityAllHalls) * 1000) / 10
    : 0;
  const overallTone = getOccupancyTone(overallOccupancyPct, totalAvailableAllHalls);

  const eligibleForSelected = activeExam && !isSelectedCancelled
    ? new Set(activeExam.eligibleStudentIds || []).size
    : 0;
  const unallocatedForSelected = Math.max(0, eligibleForSelected - cleanAllocsForSelected.length);

  return {
    activeExam,
    perHall,
    totalHalls,
    totalCapacityAllHalls,
    totalOccupiedAllHalls,
    totalAvailableAllHalls,
    overallOccupancyPct,
    overallTone,
    eligibleForSelected,
    allocatedForSelected: cleanAllocsForSelected.length,
    unallocatedForSelected
  };
}

function validateExamAllocationCapacity({ exam, allExams, halls, allAllocations, studentsList }) {
  if (!exam) {
    return { ok: false, error: 'Examination not found.', totalEligible: 0, totalAvailableSeats: 0, seatsRequired: 0, seatShortage: 0 };
  }
  if (exam.allocationStatus === 'Cancelled') {
    return { ok: false, error: `"${exam.name}" has been cancelled and cannot be allocated.`, totalEligible: 0, totalAvailableSeats: 0, seatsRequired: 0, seatShortage: 0 };
  }

  // Deduplicate eligible students by ID and USN so no student is counted or seated twice
  const seenIds = new Set();
  const seenUsns = new Set();
  const eligibleStudents = [];
  (exam.eligibleStudentIds || []).forEach(id => {
    const stu = studentsList.find(s => s.id === id);
    if (!stu) return;
    const usnKey = String(stu.usn || '').toLowerCase();
    if (seenIds.has(stu.id) || (usnKey && seenUsns.has(usnKey))) return;
    seenIds.add(stu.id);
    if (usnKey) seenUsns.add(usnKey);
    eligibleStudents.push(stu);
  });

  if (eligibleStudents.length === 0) {
    return {
      ok: false,
      error: 'No eligible students found for this examination.',
      totalEligible: 0,
      totalAvailableSeats: 0,
      seatsRequired: 0,
      seatShortage: 0,
      eligibleStudents: [],
      availableHalls: [],
      reservedHallIds: new Set()
    };
  }

  const reservedHallIds = findOverlappingExamHallIds(exam, allExams, allAllocations);
  const availableHalls = halls.filter(h => !reservedHallIds.has(h.id) && getHallUsableCapacity(h) > 0);
  const totalAvailableSeats = availableHalls.reduce((sum, h) => sum + getHallUsableCapacity(h), 0);
  const totalEligible = eligibleStudents.length;
  const seatsRequired = totalEligible;
  const seatShortage = Math.max(0, seatsRequired - totalAvailableSeats);

  if (seatShortage > 0) {
    return {
      ok: false,
      insufficientCapacity: true,
      error: `Insufficient examination seating capacity. ${seatShortage} additional seats are required.`,
      totalEligible,
      totalAvailableSeats,
      seatsRequired,
      seatShortage,
      eligibleStudents,
      availableHalls,
      reservedHallIds
    };
  }

  return {
    ok: true,
    insufficientCapacity: false,
    error: '',
    totalEligible,
    totalAvailableSeats,
    seatsRequired,
    seatShortage: 0,
    eligibleStudents,
    availableHalls,
    reservedHallIds
  };
}

function getStudentSectionInfo(student) {
  const department = String(student?.department || 'General').trim();
  const semester = String(student?.semester || 'Semester 1').trim();
  const section = String(student?.section || student?.batch || 'A').trim();
  const key = `${department.toLowerCase()}::${semester.toLowerCase()}::${section.toLowerCase()}`;
  const label = `${section} (${department} · ${semester})`;
  return { department, semester, section, key, label };
}

function shuffleArrayFairly(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function getValidSeatsForHall(hall) {
  const rows = Math.max(0, Number(hall?.rows) || 0);
  const cols = Math.max(0, Number(hall?.cols) || 0);
  const usableCap = getHallUsableCapacity(hall);
  const seats = [];
  let seatIndex = 0;
  for (let r = 1; r <= rows; r += 1) {
    for (let c = 1; c <= cols; c += 1) {
      seatIndex += 1;
      if (seatIndex > usableCap) return seats;
      seats.push({ r, c, seatIndex });
    }
  }
  return seats;
}

function getMaxNonAdjacentSeatCount(hall) {
  const seats = getValidSeatsForHall(hall);
  let parity0 = 0;
  let parity1 = 0;
  seats.forEach(s => {
    if ((s.r + s.c) % 2 === 0) parity0 += 1;
    else parity1 += 1;
  });
  return Math.max(parity0, parity1);
}

function validateExamSeatingAdjacency(examAllocations, hallsList = []) {
  const byHall = new Map();
  examAllocations.forEach(alloc => {
    if (!byHall.has(alloc.hallId)) byHall.set(alloc.hallId, new Map());
    byHall.get(alloc.hallId).set(`${alloc.row}-${alloc.col}`, alloc);
  });

  const sameSectionConflicts = [];
  const conflictSeatKeys = new Set();

  byHall.forEach((coordMap, hallId) => {
    coordMap.forEach((allocA) => {
      const secA = getStudentSectionInfo(allocA);
      const checks = [
        { nr: allocA.row, nc: allocA.col + 1, direction: 'Horizontal' },
        { nr: allocA.row + 1, nc: allocA.col, direction: 'Vertical' }
      ];
      checks.forEach(({ nr, nc, direction }) => {
        const allocB = coordMap.get(`${nr}-${nc}`);
        if (!allocB) return;
        const secB = getStudentSectionInfo(allocB);
        if (secA.key === secB.key) {
          conflictSeatKeys.add(`${hallId}__${allocA.row}-${allocA.col}`);
          conflictSeatKeys.add(`${hallId}__${allocB.row}-${allocB.col}`);
          sameSectionConflicts.push({
            id: `${hallId}-${allocA.row}-${allocA.col}-${direction}`,
            hallId,
            hallNumber: allocA.hallNumber,
            hallName: allocA.hallName,
            direction,
            section: secA.section,
            sectionLabel: secA.label,
            seatA: allocA.seatNumber,
            seatB: allocB.seatNumber,
            studentA: `${allocA.studentName} (${allocA.usn})`,
            studentB: `${allocB.studentName} (${allocB.usn})`
          });
        }
      });
    });
  });

  const usedHallIds = Array.from(byHall.keys());
  const usedHallsCap = usedHallIds.reduce((sum, hid) => {
    const h = hallsList.find(item => item.id === hid);
    return sum + (h ? getHallUsableCapacity(h) : 0);
  }, 0);

  return {
    totalAllocated: examAllocations.length,
    totalSeatsOccupied: examAllocations.length,
    hallsUsedCount: usedHallIds.length,
    emptySeats: Math.max(0, usedHallsCap - examAllocations.length),
    sameSectionConflictCount: sameSectionConflicts.length,
    sameSectionConflicts,
    conflictSeatKeys: Array.from(conflictSeatKeys)
  };
}

function optimizeHallSeatingLayout(hallGrid, validSeats, hall) {
  const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  const keyOf = (r, c) => `${r}-${c}`;

  const computeGridScore = () => {
    let sameSecPairs = 0;
    let consecRollPairs = 0;
    const rowSecCounts = new Map();
    const colSecCounts = new Map();

    hallGrid.forEach((stu, posKey) => {
      const [rStr, cStr] = posKey.split('-');
      const r = Number(rStr);
      const c = Number(cStr);
      const secKey = getStudentSectionInfo(stu).key;

      const rKey = `${r}::${secKey}`;
      rowSecCounts.set(rKey, (rowSecCounts.get(rKey) || 0) + 1);
      const cKey = `${c}::${secKey}`;
      colSecCounts.set(cKey, (colSecCounts.get(cKey) || 0) + 1);

      // Right and bottom orthogonal checks (each pair counted once)
      const right = hallGrid.get(keyOf(r, c + 1));
      if (right) {
        if (getStudentSectionInfo(right).key === secKey) sameSecPairs += 1;
        if (areConsecutiveRollNumbers(stu.usn, right.usn)) consecRollPairs += 1;
      }
      const down = hallGrid.get(keyOf(r + 1, c));
      if (down) {
        if (getStudentSectionInfo(down).key === secKey) sameSecPairs += 1;
        if (areConsecutiveRollNumbers(stu.usn, down.usn)) consecRollPairs += 1;
      }
    });

    let rowSpreadPenalty = 0;
    rowSecCounts.forEach(cnt => {
      if (cnt > 1) rowSpreadPenalty += (cnt - 1) * (cnt - 1);
    });
    let colSpreadPenalty = 0;
    colSecCounts.forEach(cnt => {
      if (cnt > 1) colSpreadPenalty += (cnt - 1) * (cnt - 1);
    });

    // Near-consecutive horizontal row check (two seats apart in same row, same section)
    let nearSameRowPenalty = 0;
    hallGrid.forEach((stu, posKey) => {
      const [rStr, cStr] = posKey.split('-');
      const r = Number(rStr);
      const c = Number(cStr);
      const rightTwo = hallGrid.get(keyOf(r, c + 2));
      if (rightTwo && getStudentSectionInfo(rightTwo).key === getStudentSectionInfo(stu).key) {
        nearSameRowPenalty += 1;
      }
    });

    return (
      sameSecPairs * 100000 +
      rowSpreadPenalty * 600 +
      colSpreadPenalty * 150 +
      consecRollPairs * 90 +
      nearSameRowPenalty * 25
    );
  };

  let bestScore = computeGridScore();
  const maxPasses = 12;
  for (let pass = 0; pass < maxPasses; pass += 1) {
    let improved = false;
    const occupiedKeys = Array.from(hallGrid.keys());

    // 1. Try relocating any seat involved in a conflict or tight row to an empty usable seat
    for (const posKey of occupiedKeys) {
      const stu = hallGrid.get(posKey);
      if (!stu) continue;
      const [rStr, cStr] = posKey.split('-');
      const r = Number(rStr);
      const c = Number(cStr);
      const secKey = getStudentSectionInfo(stu).key;
      const hasAdjConflict = dirs.some(([dr, dc]) => {
        const nb = hallGrid.get(keyOf(r + dr, c + dc));
        return nb && getStudentSectionInfo(nb).key === secKey;
      });
      if (!hasAdjConflict && validSeats.length === occupiedKeys.length) continue;

      let bestEmpty = null;
      let bestMoveScore = bestScore;
      for (const emptySeat of validSeats) {
        const eKey = keyOf(emptySeat.r, emptySeat.c);
        if (hallGrid.has(eKey)) continue;
        hallGrid.delete(posKey);
        hallGrid.set(eKey, stu);
        const candScore = computeGridScore();
        if (candScore < bestMoveScore) {
          bestMoveScore = candScore;
          bestEmpty = eKey;
        }
        hallGrid.delete(eKey);
        hallGrid.set(posKey, stu);
      }
      if (bestEmpty) {
        hallGrid.delete(posKey);
        hallGrid.set(bestEmpty, stu);
        bestScore = bestMoveScore;
        improved = true;
        break;
      }
    }
    if (improved) continue;

    // 2. Try pairwise swaps between occupied seats from different sections
    for (let i = 0; i < occupiedKeys.length && !improved; i += 1) {
      for (let j = i + 1; j < occupiedKeys.length; j += 1) {
        const kA = occupiedKeys[i];
        const kB = occupiedKeys[j];
        const sA = hallGrid.get(kA);
        const sB = hallGrid.get(kB);
        if (!sA || !sB) continue;
        hallGrid.set(kA, sB);
        hallGrid.set(kB, sA);
        const candScore = computeGridScore();
        if (candScore < bestScore) {
          bestScore = candScore;
          improved = true;
          break;
        }
        hallGrid.set(kA, sA);
        hallGrid.set(kB, sB);
      }
    }
    if (!improved) break;
  }

  return hallGrid;
}

function allocateStudentsToExamHalls({ exam, allExams, halls, allAllocations, studentsList, actorUser }) {
  if (!actorUser || actorUser.role !== 'Admin') {
    return { ok: false, error: 'Permission denied: only administrators can allocate examination halls.' };
  }
  if (!exam) return { ok: false, error: 'Examination not found.' };

  const capacityCheck = validateExamAllocationCapacity({ exam, allExams, halls, allAllocations, studentsList });
  if (!capacityCheck.ok) {
    if (capacityCheck.insufficientCapacity) {
      const failSummary = {
        totalEligible: capacityCheck.totalEligible,
        totalAllocated: 0,
        hallsUsedCount: 0,
        totalSeatsOccupied: 0,
        emptySeats: capacityCheck.totalAvailableSeats,
        totalAvailableCapacity: capacityCheck.totalAvailableSeats,
        remainingSeats: capacityCheck.totalAvailableSeats,
        unallocatedCount: capacityCheck.totalEligible,
        unallocatedStudents: capacityCheck.eligibleStudents,
        additionalSeatsRequired: capacityCheck.seatShortage,
        reservedHallsSkipped: capacityCheck.reservedHallIds.size,
        sameSectionConflictCount: 0,
        sameSectionConflicts: [],
        sectionSeparationSatisfied: true,
        separationWarning: '',
        capacityError: capacityCheck.error
      };
      return {
        ok: false,
        insufficientCapacity: true,
        error: capacityCheck.error,
        capacityCheck,
        summary: failSummary
      };
    }
    return { ok: false, error: capacityCheck.error };
  }

  const { eligibleStudents, availableHalls, reservedHallIds, totalAvailableSeats: totalAvailableCapacity } = capacityCheck;

  // 1. Group eligible students by Department + Semester + Section and fairly shuffle within each section
  const groupsMap = new Map();
  eligibleStudents.forEach(stu => {
    const sec = getStudentSectionInfo(stu);
    if (!groupsMap.has(sec.key)) groupsMap.set(sec.key, []);
    groupsMap.get(sec.key).push(stu);
  });

  // Fairly shuffle each section while avoiding back-to-back consecutive roll numbers inside queues
  const sectionQueues = Array.from(groupsMap.entries()).map(([secKey, group]) => {
    const shuffled = shuffleArrayFairly(group);
    const ordered = [];
    const pool = [...shuffled];
    while (pool.length > 0) {
      const prev = ordered[ordered.length - 1];
      let pick = prev ? pool.findIndex(cand => !areConsecutiveRollNumbers(prev.usn, cand.usn)) : 0;
      if (pick === -1) pick = 0;
      ordered.push(pool.splice(pick, 1)[0]);
    }
    return { secKey, items: ordered };
  });

  // Sort sections largest-first so dominant sections get widest non-adjacent spread across the hall
  sectionQueues.sort((a, b) => b.items.length - a.items.length);

  // Assign parity preference per section (0 vs 1) for tight bipartite checkerboard layouts
  const sectionParityMap = new Map();
  sectionQueues.forEach((sq, idx) => {
    sectionParityMap.set(sq.secKey, idx % 2);
  });

  // Determine how many halls to open: enough to seat all students AND avoid forcing same-section adjacency when another hall has room
  const largestSectionCount = sectionQueues[0]?.items.length || 0;
  const hallsToUse = [];
  let accumCap = 0;
  let accumNonAdjCap = 0;
  for (const hall of availableHalls) {
    const cap = getHallUsableCapacity(hall);
    const nonAdjCap = getMaxNonAdjacentSeatCount(hall);
    hallsToUse.push(hall);
    accumCap += cap;
    accumNonAdjCap += nonAdjCap;
    if (accumCap >= eligibleStudents.length && accumNonAdjCap >= largestSectionCount) {
      break;
    }
  }

  // Distribute students across chosen halls fairly while mixing sections proportionally in every hall
  const hallBuckets = hallsToUse.map(hall => ({ hall, cap: getHallUsableCapacity(hall), students: [] }));
  let lastPickedSecKey = null;
  let cursor = 0;

  while (true) {
    // Pick section with most remaining students, preferring one different from previous pick
    const activeQueues = sectionQueues.filter(sq => sq.items.length > 0);
    if (activeQueues.length === 0) break;
    activeQueues.sort((a, b) => b.items.length - a.items.length);
    const chosenQueue =
      activeQueues.find(q => q.secKey !== lastPickedSecKey) || activeQueues[0];

    // Find next hall with remaining capacity (spread proportionally across opened halls)
    let targetBucket = null;
    for (let step = 0; step < hallBuckets.length; step += 1) {
      const idx = (cursor + step) % hallBuckets.length;
      if (hallBuckets[idx].students.length < hallBuckets[idx].cap) {
        targetBucket = hallBuckets[idx];
        cursor = (idx + 1) % hallBuckets.length;
        break;
      }
    }
    if (!targetBucket) break;

    const stu = chosenQueue.items.shift();
    targetBucket.students.push(stu);
    lastPickedSecKey = chosenQueue.secKey;
  }

  const remainingUnallocated = sectionQueues.flatMap(sq => sq.items);
  const newExamAllocations = [];
  const assignedStudentIds = new Set();
  const occupiedSeatKeys = new Set();
  const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];

  for (const bucket of hallBuckets) {
    const { hall, students: hallStudents } = bucket;
    if (hallStudents.length === 0) continue;

    const validSeats = getValidSeatsForHall(hall);
    const hallGrid = new Map();
    const rowCountsBySec = new Map();
    const colCountsBySec = new Map();
    const placedCoordsBySec = new Map();
    const uniqueSectionsInHall = new Set(hallStudents.map(s => getStudentSectionInfo(s).key));
    const hasMultiSections = uniqueSectionsInHall.size > 1;

    // Order students in hall so largest sections place interleaved with smaller sections
    for (const stu of hallStudents) {
      const secKey = getStudentSectionInfo(stu).key;
      const prefParity = sectionParityMap.get(secKey) ?? 0;
      const sameSecPlaced = placedCoordsBySec.get(secKey) || [];

      let bestSeat = null;
      let bestCost = Infinity;

      for (const seat of validSeats) {
        const posKey = `${seat.r}-${seat.c}`;
        if (hallGrid.has(posKey)) continue;

        let sameSecAdj = 0;
        let diffSecAdj = 0;
        let consecRollAdj = 0;

        for (const [dr, dc] of dirs) {
          const nb = hallGrid.get(`${seat.r + dr}-${seat.c + dc}`);
          if (!nb) continue;
          const nbSecKey = getStudentSectionInfo(nb).key;
          if (nbSecKey === secKey) sameSecAdj += 1;
          else diffSecAdj += 1;
          if (areConsecutiveRollNumbers(nb.usn, stu.usn)) consecRollAdj += 1;
        }

        const sameSecInRow = rowCountsBySec.get(`${seat.r}::${secKey}`) || 0;
        const sameSecInCol = colCountsBySec.get(`${seat.c}::${secKey}`) || 0;
        const parityMismatch = hasMultiSections && ((seat.r + seat.c) % 2 !== prefParity) ? 1 : 0;

        // Minimum Manhattan distance to any already-placed student of the same section
        let minDistSameSec = 0;
        if (sameSecPlaced.length > 0) {
          minDistSameSec = sameSecPlaced.reduce((bestD, pt) => {
            const d = Math.abs(pt.r - seat.r) + Math.abs(pt.c - seat.c);
            return d < bestD ? d : bestD;
          }, Infinity);
        }

        // Check if within 2 seats in the same row of another same-section student
        const sameRowNear = sameSecPlaced.some(pt => pt.r === seat.r && Math.abs(pt.c - seat.c) <= 2) ? 1 : 0;

        // When single-section or sparse, prefer spreading far from existing same-section seats across rows & cols
        const distReward = sameSecPlaced.length > 0 ? minDistSameSec * 22 : 0;
        const diffNeighborBonus = hasMultiSections ? diffSecAdj * 70 : 0;

        const cost =
          sameSecAdj * 100000 +
          sameSecInRow * 2500 +
          sameRowNear * 600 +
          sameSecInCol * 300 +
          consecRollAdj * 150 +
          parityMismatch * 90 -
          diffNeighborBonus -
          distReward +
          seat.seatIndex * 0.01;

        if (cost < bestCost) {
          bestCost = cost;
          bestSeat = seat;
        }
      }

      if (!bestSeat) continue;
      const chosenPosKey = `${bestSeat.r}-${bestSeat.c}`;
      hallGrid.set(chosenPosKey, stu);
      rowCountsBySec.set(`${bestSeat.r}::${secKey}`, (rowCountsBySec.get(`${bestSeat.r}::${secKey}`) || 0) + 1);
      colCountsBySec.set(`${bestSeat.c}::${secKey}`, (colCountsBySec.get(`${bestSeat.c}::${secKey}`) || 0) + 1);
      if (!placedCoordsBySec.has(secKey)) placedCoordsBySec.set(secKey, []);
      placedCoordsBySec.get(secKey).push({ r: bestSeat.r, c: bestSeat.c });
    }

    // Refine with local relocations and pairwise swaps to eliminate any remaining avoidable adjacency
    optimizeHallSeatingLayout(hallGrid, validSeats, hall);

    // Emit final sorted allocations for this hall
    const orderedSeats = validSeats.filter(seat => hallGrid.has(`${seat.r}-${seat.c}`));
    orderedSeats.forEach((seat, idx) => {
      const chosen = hallGrid.get(`${seat.r}-${seat.c}`);
      if (!chosen || assignedStudentIds.has(chosen.id)) return;
      const seatKey = `${hall.id}__R${seat.r}-C${seat.c}`;
      if (occupiedSeatKeys.has(seatKey)) return;

      assignedStudentIds.add(chosen.id);
      occupiedSeatKeys.add(seatKey);
      const secInfo = getStudentSectionInfo(chosen);

      newExamAllocations.push({
        id: `${exam.id}__${chosen.id}`,
        examId: exam.id,
        examName: exam.name,
        subjectCode: exam.subjectCode,
        subjectName: exam.subjectName,
        date: exam.date,
        startTime: exam.startTime,
        endTime: exam.endTime,
        studentId: chosen.id,
        studentName: chosen.name,
        usn: chosen.usn,
        email: chosen.email,
        department: secInfo.department,
        batch: chosen.batch || secInfo.section,
        section: secInfo.section,
        sectionKey: secInfo.key,
        semester: secInfo.semester,
        hallId: hall.id,
        hallName: hall.name,
        hallNumber: hall.hallNumber,
        building: hall.building || 'Academic Block A',
        row: seat.r,
        col: seat.c,
        seatNumber: `R${seat.r}-S${seat.c}`,
        seatIndex: idx + 1
      });
    });
  }

  const otherAllocations = allAllocations.filter(a => a.examId !== exam.id);
  const nextAllAllocations = [...otherAllocations, ...newExamAllocations];

  const validation = validateExamSeatingAdjacency(newExamAllocations, halls);
  const totalEligible = eligibleStudents.length;
  const totalAllocated = newExamAllocations.length;
  const additionalSeatsRequired = Math.max(0, totalEligible - totalAvailableCapacity);
  const remainingSeats = Math.max(0, totalAvailableCapacity - totalAllocated);

  const status = totalAllocated === 0
    ? 'Unallocated'
    : remainingUnallocated.length > 0
      ? 'Partial'
      : 'Allocated';

  const separationWarning = validation.sameSectionConflictCount > 0
    ? `Perfect same-section separation was mathematically impossible with the current hall grid/student ratio: ${validation.sameSectionConflictCount} adjacent same-section pair(s) remain (minimized across rows/halls).`
    : '';

  const summary = {
    totalEligible,
    totalAllocated,
    hallsUsedCount: validation.hallsUsedCount,
    totalSeatsOccupied: totalAllocated,
    emptySeats: validation.emptySeats,
    totalAvailableCapacity,
    remainingSeats,
    unallocatedCount: remainingUnallocated.length,
    unallocatedStudents: remainingUnallocated,
    additionalSeatsRequired,
    reservedHallsSkipped: reservedHallIds.size,
    sameSectionConflictCount: validation.sameSectionConflictCount,
    sameSectionConflicts: validation.sameSectionConflicts,
    sectionSeparationSatisfied: validation.sameSectionConflictCount === 0,
    separationWarning
  };

  const nextExams = allExams.map(ex =>
    ex.id === exam.id ? { ...ex, allocationStatus: status, allocationSummary: summary } : ex
  );

  return {
    ok: true,
    exam: { ...exam, allocationStatus: status, allocationSummary: summary },
    status,
    allocationsForExam: newExamAllocations,
    nextAllAllocations,
    nextExams,
    summary
  };
}

function buildUpdatedExamAfterMutation({ exam, examAllocs, allExams, halls, allAllocations }) {
  const cleanAllocs = deduplicateExamAllocations(examAllocs, halls);
  const validation = validateExamSeatingAdjacency(cleanAllocs, halls);
  const reservedHallIds = findOverlappingExamHallIds(exam, allExams, allAllocations);
  const availableHalls = halls.filter(h => !reservedHallIds.has(h.id) && getHallUsableCapacity(h) > 0);
  const totalAvailableCapacity = availableHalls.reduce((sum, h) => sum + getHallUsableCapacity(h), 0);
  const totalEligible = new Set(exam.eligibleStudentIds || []).size;
  const totalAllocated = cleanAllocs.length;
  const unallocatedCount = Math.max(0, totalEligible - totalAllocated);
  const additionalSeatsRequired = Math.max(0, totalEligible - totalAvailableCapacity);
  const remainingSeats = Math.max(0, totalAvailableCapacity - totalAllocated);

  const nextStatus = exam.allocationStatus === 'Cancelled'
    ? 'Cancelled'
    : exam.allocationStatus === 'Completed'
      ? 'Completed'
      : totalAllocated === 0
        ? 'Pending'
        : unallocatedCount > 0
          ? 'Partial'
          : 'Allocated';

  const separationWarning = validation.sameSectionConflictCount > 0
    ? `Perfect same-section separation was mathematically impossible with the current hall grid/student ratio: ${validation.sameSectionConflictCount} adjacent same-section pair(s) remain.`
    : '';

  const summary = {
    totalEligible,
    totalAllocated,
    hallsUsedCount: validation.hallsUsedCount,
    totalSeatsOccupied: totalAllocated,
    emptySeats: validation.emptySeats,
    totalAvailableCapacity,
    remainingSeats,
    unallocatedCount,
    unallocatedStudents: [],
    additionalSeatsRequired,
    reservedHallsSkipped: reservedHallIds.size,
    sameSectionConflictCount: validation.sameSectionConflictCount,
    sameSectionConflicts: validation.sameSectionConflicts,
    sectionSeparationSatisfied: validation.sameSectionConflictCount === 0,
    separationWarning
  };

  return { ...exam, allocationStatus: nextStatus, allocationSummary: summary };
}

function reassignStudentExamSeat({ examId, studentId, targetHallId, targetRow, targetCol, allExams, halls, allAllocations, actorUser }) {
  if (!actorUser || actorUser.role !== 'Admin') {
    return { ok: false, error: 'Permission denied: only administrators can modify student hall or seat assignments.' };
  }
  const exam = allExams.find(e => e.id === examId);
  if (!exam) return { ok: false, error: 'Examination not found.' };
  if (exam.allocationStatus === 'Cancelled' || exam.allocationStatus === 'Completed') {
    return { ok: false, error: `Cannot modify seats for a ${exam.allocationStatus.toLowerCase()} examination.` };
  }

  const targetHall = halls.find(h => h.id === targetHallId);
  if (!targetHall) return { ok: false, error: 'Selected examination hall not found.' };

  const reservedHallIds = findOverlappingExamHallIds(exam, allExams, allAllocations);
  if (reservedHallIds.has(targetHallId)) {
    return { ok: false, error: `Hall ${targetHall.hallNumber} is reserved for an overlapping examination on ${exam.date}.` };
  }

  const row = Number(targetRow);
  const col = Number(targetCol);
  if (!Number.isInteger(row) || row < 1 || row > targetHall.rows || !Number.isInteger(col) || col < 1 || col > targetHall.cols) {
    return { ok: false, error: `Row must be 1–${targetHall.rows} and Column must be 1–${targetHall.cols} for Hall ${targetHall.hallNumber}.` };
  }

  const seatIndex = (row - 1) * targetHall.cols + col;
  const usableCap = getHallUsableCapacity(targetHall);
  if (seatIndex > usableCap) {
    return { ok: false, error: `Seat R${row}-S${col} exceeds Hall ${targetHall.hallNumber}'s usable capacity of ${usableCap} seats.` };
  }

  const examAllocs = allAllocations.filter(a => a.examId === examId);
  const currentAlloc = examAllocs.find(a => a.studentId === studentId);
  if (!currentAlloc) {
    return { ok: false, error: 'Existing student seat allocation not found.' };
  }

  const seatConflict = examAllocs.find(
    a => a.studentId !== studentId && a.hallId === targetHallId && a.row === row && a.col === col
  );
  if (seatConflict) {
    return { ok: false, error: `Seat R${row}-S${col} in Hall ${targetHall.hallNumber} is already occupied by ${seatConflict.studentName}.` };
  }

  const targetHallCountOther = examAllocs.filter(a => a.hallId === targetHallId && a.studentId !== studentId).length;
  if (targetHallCountOther >= usableCap) {
    return { ok: false, error: `Hall ${targetHall.hallNumber} has reached its maximum usable capacity (${usableCap} seats).` };
  }

  const updatedAlloc = {
    ...currentAlloc,
    hallId: targetHall.id,
    hallName: targetHall.name,
    hallNumber: targetHall.hallNumber,
    building: targetHall.building || 'Academic Block A',
    row,
    col,
    seatNumber: `R${row}-S${col}`
  };

  const nextExamAllocs = examAllocs.map(a => (a.studentId === studentId ? updatedAlloc : a));
  const nextAllAllocations = [...allAllocations.filter(a => a.examId !== examId), ...nextExamAllocs];
  const updatedExam = buildUpdatedExamAfterMutation({ exam, examAllocs: nextExamAllocs, allExams, halls, allAllocations: nextAllAllocations });
  const nextExams = allExams.map(e => (e.id === examId ? updatedExam : e));

  return { ok: true, allocation: updatedAlloc, exam: updatedExam, nextExams, nextAllAllocations };
}

function removeStudentFromExamination({ examId, studentId, allExams, halls, allAllocations, actorUser }) {
  if (!actorUser || actorUser.role !== 'Admin') {
    return { ok: false, error: 'Permission denied: only administrators can remove students from an examination.' };
  }
  const exam = allExams.find(e => e.id === examId);
  if (!exam) return { ok: false, error: 'Examination not found.' };

  const nextEligible = (exam.eligibleStudentIds || []).filter(id => id !== studentId);
  const nextAllAllocations = allAllocations.filter(a => !(a.examId === examId && a.studentId === studentId));
  const nextExamAllocs = nextAllAllocations.filter(a => a.examId === examId);
  const baseExam = { ...exam, eligibleStudentIds: nextEligible };
  const updatedExam = buildUpdatedExamAfterMutation({ exam: baseExam, examAllocs: nextExamAllocs, allExams, halls, allAllocations: nextAllAllocations });
  const nextExams = allExams.map(e => (e.id === examId ? updatedExam : e));

  return { ok: true, exam: updatedExam, nextExams, nextAllAllocations };
}

function updateExaminationLifecycleStatus({ examId, nextStatus, allExams, halls, allAllocations, actorUser }) {
  if (!actorUser || actorUser.role !== 'Admin') {
    return { ok: false, error: 'Permission denied: only administrators can update examination status.' };
  }
  if (!['Cancelled', 'Completed', 'Pending'].includes(nextStatus)) {
    return { ok: false, error: 'Invalid examination status.' };
  }
  const exam = allExams.find(e => e.id === examId);
  if (!exam) return { ok: false, error: 'Examination not found.' };

  if (nextStatus === 'Cancelled') {
    const removedAllocs = allAllocations.filter(a => a.examId === examId);
    const nextAllAllocations = allAllocations.filter(a => a.examId !== examId);
    const updatedExam = buildUpdatedExamAfterMutation({
      exam: { ...exam, allocationStatus: 'Cancelled' },
      examAllocs: [],
      allExams,
      halls,
      allAllocations: nextAllAllocations
    });
    const nextExams = allExams.map(e => (e.id === examId ? updatedExam : e));
    return { ok: true, exam: updatedExam, removedAllocations: removedAllocs, nextExams, nextAllAllocations };
  }

  const nextExamAllocs = allAllocations.filter(a => a.examId === examId);
  const updatedExam = buildUpdatedExamAfterMutation({
    exam: { ...exam, allocationStatus: nextStatus },
    examAllocs: nextExamAllocs,
    allExams,
    halls,
    allAllocations
  });
  const nextExams = allExams.map(e => (e.id === examId ? updatedExam : e));
  return { ok: true, exam: updatedExam, removedAllocations: [], nextExams, nextAllAllocations: allAllocations };
}

function buildAllocationCsv(allocations) {
  const header = ['Student Name', 'USN', 'Department', 'Semester', 'Section', 'Examination', 'Subject', 'Date', 'Time', 'Building', 'Hall Name', 'Hall Number', 'Row', 'Column', 'Seat Number'];
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const rows = allocations.map(a => [
    a.studentName,
    a.usn,
    a.department,
    a.semester,
    a.section || a.batch,
    a.examName,
    `${a.subjectCode} - ${a.subjectName}`,
    a.date,
    `${a.startTime} - ${a.endTime}`,
    a.building || 'Academic Block A',
    a.hallName,
    a.hallNumber,
    a.row,
    a.col,
    a.seatNumber
  ].map(escape).join(','));
  return [header.map(escape).join(','), ...rows].join('\n');
}

const DEFAULT_STUDENTS_PER_INVIGILATOR = 30;
const seedInvigilationAssignments = [];

function computeReportingTime(startTime, offsetMinutes = 20) {
  const mins = toMinutes(startTime);
  if (Number.isNaN(mins)) return startTime || '09:00';
  const target = Math.max(0, mins - offsetMinutes);
  const hh = String(Math.floor(target / 60)).padStart(2, '0');
  const mm = String(target % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function computeRequiredInvigilators(studentCount, studentsPerInvigilator = DEFAULT_STUDENTS_PER_INVIGILATOR) {
  const count = Math.max(0, Number(studentCount) || 0);
  if (count === 0) return 0;
  const ratio = Math.max(1, Number(studentsPerInvigilator) || DEFAULT_STUDENTS_PER_INVIGILATOR);
  return Math.max(1, Math.ceil(count / ratio));
}

function getAvailableFacultyRoster(peopleList = []) {
  const facultyOnly = peopleList.filter(p => p && p.type === 'Faculty');
  return facultyOnly.map(p => {
    const cleanEmail = String(p.email || '').trim();
    return {
      id: p.facultyId || `FAC-${p.id}`,
      personId: p.id,
      name: p.name,
      email: cleanEmail,
      allEmails: cleanEmail ? [cleanEmail] : [],
      department: p.department || 'General',
      status: p.status || 'Active',
      isAvailable: String(p.status || 'Active').toLowerCase() === 'active'
    };
  });
}

function doExamsTimeOverlap(examA, examB) {
  if (!examA || !examB) return false;
  if (examA.allocationStatus === 'Cancelled' || examB.allocationStatus === 'Cancelled') return false;
  if (examA.allocationStatus === 'Completed' || examB.allocationStatus === 'Completed') return false;
  if (examA.date !== examB.date) return false;
  const aStart = toMinutes(examA.startTime);
  const aEnd = toMinutes(examA.endTime);
  const bStart = toMinutes(examB.startTime);
  const bEnd = toMinutes(examB.endTime);
  return aStart < bEnd && bStart < aEnd;
}

function isFacultyDutyMatchingUser(duty, userObj) {
  if (!duty || !userObj) return false;
  const uEmail = String(userObj.email || '').trim().toLowerCase();
  const dEmail = String(duty.facultyEmail || '').trim().toLowerCase();
  const dAlt = Array.isArray(duty.facultyAllEmails)
    ? duty.facultyAllEmails.map(e => String(e).toLowerCase())
    : [];
  if (uEmail && (dEmail === uEmail || dAlt.includes(uEmail))) return true;
  return String(duty.facultyName || '').trim().toLowerCase() === String(userObj.name || '').trim().toLowerCase();
}

function findInvigilationConflicts(assignments = [], exams = []) {
  const examById = new Map(exams.map(e => [e.id, e]));
  const conflicts = [];
  const conflictingSlotKeys = new Set();
  const conflictingAssignmentIds = new Set();

  for (let i = 0; i < assignments.length; i += 1) {
    const a = assignments[i];
    const exA = examById.get(a.examId);
    if (!exA || exA.allocationStatus === 'Cancelled' || exA.allocationStatus === 'Completed') continue;
    for (let j = i + 1; j < assignments.length; j += 1) {
      const b = assignments[j];
      if (String(a.facultyName || '').toLowerCase() !== String(b.facultyName || '').toLowerCase()) continue;
      const exB = examById.get(b.examId);
      if (!exB || exB.allocationStatus === 'Cancelled' || exB.allocationStatus === 'Completed') continue;
      const sameHallAndExam = a.examId === b.examId && a.hallId === b.hallId;
      if (sameHallAndExam) continue;
      if (doExamsTimeOverlap(exA, exB)) {
        conflicts.push({
          id: `${a.id}__${b.id}`,
          facultyName: a.facultyName,
          examA: exA.name,
          hallA: `Hall ${a.hallNumber}`,
          examB: exB.name,
          hallB: `Hall ${b.hallNumber}`,
          date: exA.date,
          timeA: `${exA.startTime}–${exA.endTime}`,
          timeB: `${exB.startTime}–${exB.endTime}`
        });
        conflictingAssignmentIds.add(a.id);
        conflictingAssignmentIds.add(b.id);
        conflictingSlotKeys.add(`${a.examId}__${a.hallId}`);
        conflictingSlotKeys.add(`${b.examId}__${b.hallId}`);
      }
    }
  }

  return { conflicts, conflictingAssignmentIds, conflictingSlotKeys };
}

function isFacultyBusyDuringExam({ facultyName, targetExam, targetHallId, assignments, exams }) {
  const examById = new Map(exams.map(e => [e.id, e]));
  const facLower = String(facultyName || '').trim().toLowerCase();
  return assignments.some(a => {
    if (String(a.facultyName || '').trim().toLowerCase() !== facLower) return false;
    if (a.examId === targetExam.id && a.hallId === targetHallId) return false;
    const otherExam = examById.get(a.examId);
    if (!otherExam) return false;
    return doExamsTimeOverlap(targetExam, otherExam);
  });
}

function getExamHallStaffingSlots({ exams, examHalls, examAllocations, existingAssignments, studentsPerInvigilator }) {
  const slots = [];
  const activeExams = exams.filter(ex => ex.allocationStatus !== 'Cancelled' && ex.allocationStatus !== 'Completed');
  const { conflictingSlotKeys } = findInvigilationConflicts(existingAssignments, exams);

  activeExams.forEach(exam => {
    const cleanAllocs = deduplicateExamAllocations(
      examAllocations.filter(a => a.examId === exam.id),
      examHalls
    );
    if (cleanAllocs.length === 0) return;

    const allocsByHall = new Map();
    cleanAllocs.forEach(a => {
      if (!allocsByHall.has(a.hallId)) allocsByHall.set(a.hallId, []);
      allocsByHall.get(a.hallId).push(a);
    });

    allocsByHall.forEach((hallAllocs, hallId) => {
      const hall = examHalls.find(h => h.id === hallId) || {
        id: hallId,
        name: hallAllocs[0].hallName,
        hallNumber: hallAllocs[0].hallNumber,
        building: hallAllocs[0].building || 'Academic Block A'
      };
      const studentCount = hallAllocs.length;
      const requiredInvigilators = computeRequiredInvigilators(studentCount, studentsPerInvigilator);
      const assigned = existingAssignments.filter(a => a.examId === exam.id && a.hallId === hallId);
      const hallDepartments = new Set(hallAllocs.map(a => a.department).filter(Boolean));
      const slotKey = `${exam.id}__${hallId}`;

      let status = 'Unassigned';
      if (conflictingSlotKeys.has(slotKey)) {
        status = 'Conflict Detected';
      } else if (assigned.length >= requiredInvigilators && requiredInvigilators > 0) {
        status = 'Assigned';
      } else if (assigned.length > 0) {
        status = 'Partially Assigned';
      }

      slots.push({
        slotKey,
        exam,
        hall,
        studentCount,
        hallDepartments: Array.from(hallDepartments),
        requiredInvigilators,
        assignedFaculty: assigned,
        missingCount: Math.max(0, requiredInvigilators - assigned.length),
        status
      });
    });
  });

  return slots;
}

function calculateInvigilationDashboardMetrics({ exams, examHalls, examAllocations, people, assignments, studentsPerInvigilator }) {
  const roster = getAvailableFacultyRoster(people);
  const availableRoster = roster.filter(f => f.isAvailable);
  const slots = getExamHallStaffingSlots({
    exams,
    examHalls,
    examAllocations,
    existingAssignments: assignments,
    studentsPerInvigilator
  });
  const { conflicts } = findInvigilationConflicts(assignments, exams);

  const activeExams = exams.filter(e => e.allocationStatus !== 'Cancelled' && e.allocationStatus !== 'Completed');
  const assignedFacultyNames = new Set(
    assignments
      .filter(a => activeExams.some(ex => ex.id === a.examId))
      .map(a => String(a.facultyName || '').toLowerCase())
  );

  const totalRequiredSlots = slots.reduce((s, slot) => s + slot.requiredInvigilators, 0);
  const filledRequiredSlots = slots.reduce(
    (s, slot) => s + Math.min(slot.requiredInvigilators, slot.assignedFaculty.length),
    0
  );
  const unassignedHallsCount = slots.filter(s => s.assignedFaculty.length === 0).length;
  const completionPercentage = totalRequiredSlots > 0
    ? Math.round((filledRequiredSlots / totalRequiredSlots) * 100)
    : slots.length === 0 ? 0 : 100;

  const workloadByFaculty = roster.map(fac => {
    const duties = assignments.filter(
      a => a.facultyName.toLowerCase() === fac.name.toLowerCase() &&
        activeExams.some(ex => ex.id === a.examId)
    );
    return {
      ...fac,
      dutyCount: duties.length,
      duties
    };
  });

  return {
    totalExaminations: activeExams.length,
    totalHalls: examHalls.length,
    allocatedHallsCount: slots.length,
    totalFacultyAvailable: availableRoster.length,
    totalFacultyAssigned: assignedFacultyNames.size,
    unassignedHallsCount,
    totalRequiredSlots,
    filledRequiredSlots,
    completionPercentage,
    conflicts,
    slots,
    roster: workloadByFaculty
  };
}

function planAutomaticFacultyAssignments({
  exams,
  examHalls,
  examAllocations,
  people,
  existingAssignments = [],
  studentsPerInvigilator = DEFAULT_STUDENTS_PER_INVIGILATOR,
  preserveManual = true,
  actorUser
}) {
  if (!actorUser || actorUser.role !== 'Admin') {
    return { ok: false, error: 'Permission denied: only administrators can run faculty invigilation assignment.' };
  }

  const roster = getAvailableFacultyRoster(people).filter(f => f.isAvailable);
  if (roster.length === 0) {
    return { ok: false, error: 'No active faculty members are available in the institution directory.' };
  }

  const baseSlots = getExamHallStaffingSlots({
    exams,
    examHalls,
    examAllocations,
    existingAssignments: [],
    studentsPerInvigilator
  });

  if (baseSlots.length === 0) {
    return {
      ok: false,
      error: 'No allocated examination halls found. Allocate students to examination halls before assigning invigilators.'
    };
  }

  // Keep assignments belonging to untouched/completed exams, and optionally preserve manual assignments on active slots
  const activeSlotKeySet = new Set(baseSlots.map(s => s.slotKey));
  const keptAssignments = existingAssignments.filter(a => {
    const sk = `${a.examId}__${a.hallId}`;
    if (!activeSlotKeySet.has(sk)) return false;
    return preserveManual && a.assignmentMode === 'manual';
  });

  const existingManualCount = existingAssignments.filter(
    a => activeSlotKeySet.has(`${a.examId}__${a.hallId}`) && a.assignmentMode === 'manual'
  ).length;
  const existingAutoCount = existingAssignments.filter(
    a => activeSlotKeySet.has(`${a.examId}__${a.hallId}`) && a.assignmentMode !== 'manual'
  ).length;

  const workingAssignments = [...keptAssignments];
  const workloadMap = new Map();
  roster.forEach(fac => workloadMap.set(fac.name.toLowerCase(), 0));
  workingAssignments.forEach(a => {
    const key = String(a.facultyName || '').toLowerCase();
    workloadMap.set(key, (workloadMap.get(key) || 0) + 1);
  });

  // Sort larger / constrained slots first (more invigilators needed first)
  const orderedSlots = [...baseSlots].sort((a, b) => {
    if (b.requiredInvigilators !== a.requiredInvigilators) {
      return b.requiredInvigilators - a.requiredInvigilators;
    }
    if (a.exam.date !== b.exam.date) return String(a.exam.date).localeCompare(String(b.exam.date));
    return String(a.exam.startTime).localeCompare(String(b.exam.startTime));
  });

  const addedAssignments = [];
  const shortages = [];
  const slotPreviews = [];

  for (const slot of orderedSlots) {
    const { exam, hall, studentCount, hallDepartments, requiredInvigilators } = slot;
    const deptSet = new Set(hallDepartments.map(d => String(d).toLowerCase()));
    const alreadyAssignedHere = workingAssignments.filter(
      a => a.examId === exam.id && a.hallId === hall.id
    );
    const missingCount = Math.max(0, requiredInvigilators - alreadyAssignedHere.length);
    const newlyPickedHere = [];

    for (let k = 0; k < missingCount; k += 1) {
      const assignedNamesHere = new Set(
        [...alreadyAssignedHere, ...newlyPickedHere].map(a => String(a.facultyName || '').toLowerCase())
      );

      // Filter eligible non-conflicting faculty members
      const candidates = roster.filter(fac => {
        const fKey = fac.name.toLowerCase();
        if (assignedNamesHere.has(fKey)) return false;
        return !isFacultyBusyDuringExam({
          facultyName: fac.name,
          targetExam: exam,
          targetHallId: hall.id,
          assignments: workingAssignments,
          exams
        });
      });

      if (candidates.length === 0) break;

      // Score: prioritize lowest workload for fair distribution, then avoid assigning same department as students in hall
      candidates.sort((a, b) => {
        const wA = workloadMap.get(a.name.toLowerCase()) || 0;
        const wB = workloadMap.get(b.name.toLowerCase()) || 0;
        if (wA !== wB) return wA - wB;
        const sameDeptA = deptSet.has(String(a.department || '').toLowerCase()) ? 1 : 0;
        const sameDeptB = deptSet.has(String(b.department || '').toLowerCase()) ? 1 : 0;
        if (sameDeptA !== sameDeptB) return sameDeptA - sameDeptB;
        return String(a.name).localeCompare(String(b.name));
      });

      const chosen = candidates[0];
      const dutyIndex = alreadyAssignedHere.length + newlyPickedHere.length;
      const newDuty = {
        id: makeUniqueId('INVIG'),
        examId: exam.id,
        examName: exam.name,
        subjectCode: exam.subjectCode,
        subjectName: exam.subjectName,
        date: exam.date,
        startTime: exam.startTime,
        endTime: exam.endTime,
        reportingTime: computeReportingTime(exam.startTime, 20),
        hallId: hall.id,
        hallName: hall.name,
        hallNumber: hall.hallNumber,
        building: hall.building || 'Academic Block A',
        studentCount,
        hallDepartments,
        facultyId: chosen.id,
        facultyName: chosen.name,
        facultyEmail: chosen.email,
        facultyAllEmails: chosen.allEmails,
        facultyDepartment: chosen.department,
        sameDepartmentAssigned: deptSet.has(String(chosen.department || '').toLowerCase()),
        roleLabel: dutyIndex === 0 ? 'Chief Invigilator' : 'Assistant Invigilator',
        assignedBy: actorUser.name,
        assignedAt: new Date().toISOString(),
        assignmentMode: 'auto'
      };

      workingAssignments.push(newDuty);
      newlyPickedHere.push(newDuty);
      addedAssignments.push(newDuty);
      workloadMap.set(chosen.name.toLowerCase(), (workloadMap.get(chosen.name.toLowerCase()) || 0) + 1);
    }

    const totalAssignedHere = alreadyAssignedHere.length + newlyPickedHere.length;
    const deficit = Math.max(0, requiredInvigilators - totalAssignedHere);
    const allAssignedHere = [...alreadyAssignedHere, ...newlyPickedHere];

    let status = 'Unassigned';
    if (totalAssignedHere >= requiredInvigilators) status = 'Assigned';
    else if (totalAssignedHere > 0) status = 'Partially Assigned';

    if (deficit > 0) {
      shortages.push({
        slotKey: slot.slotKey,
        examName: exam.name,
        date: exam.date,
        time: `${exam.startTime}–${exam.endTime}`,
        hallLabel: `Hall ${hall.hallNumber} (${hall.name})`,
        studentCount,
        required: requiredInvigilators,
        assigned: totalAssignedHere,
        shortage: deficit
      });
    }

    slotPreviews.push({
      slotKey: slot.slotKey,
      exam,
      hall,
      studentCount,
      hallDepartments,
      requiredInvigilators,
      assignedFaculty: allAssignedHere,
      newlyAddedCount: newlyPickedHere.length,
      preservedCount: alreadyAssignedHere.length,
      shortage: deficit,
      status
    });
  }

  const conflictCheck = findInvigilationConflicts(workingAssignments, exams);

  return {
    ok: true,
    proposedAssignments: workingAssignments,
    addedAssignments,
    slotPreviews,
    shortages,
    existingManualCount,
    existingAutoCount,
    preserveManual,
    studentsPerInvigilator,
    conflictCount: conflictCheck.conflicts.length
  };
}

function assignManualInvigilatorAction({
  examId,
  hallId,
  facultyPersonId,
  replaceAssignmentId = null,
  allowOverRatio = false,
  exams,
  examHalls,
  examAllocations,
  people,
  existingAssignments,
  studentsPerInvigilator = DEFAULT_STUDENTS_PER_INVIGILATOR,
  actorUser
}) {
  if (!actorUser || actorUser.role !== 'Admin') {
    return { ok: false, error: 'Permission denied: only administrators can assign or change hall invigilators.' };
  }
  const exam = exams.find(e => e.id === examId);
  if (!exam) return { ok: false, error: 'Examination not found.' };
  if (exam.allocationStatus === 'Cancelled' || exam.allocationStatus === 'Completed') {
    return { ok: false, error: `Cannot assign invigilators to a ${exam.allocationStatus.toLowerCase()} examination.` };
  }
  const hall = examHalls.find(h => h.id === hallId);
  if (!hall) return { ok: false, error: 'Examination hall not found.' };

  const roster = getAvailableFacultyRoster(people);
  const chosen = roster.find(f => f.id === facultyPersonId || String(f.personId) === String(facultyPersonId));
  if (!chosen) return { ok: false, error: 'Selected faculty member was not found.' };
  if (!chosen.isAvailable) {
    return { ok: false, error: `${chosen.name} is currently marked unavailable and cannot be assigned.` };
  }

  const hallAllocs = deduplicateExamAllocations(
    examAllocations.filter(a => a.examId === examId && a.hallId === hallId),
    examHalls
  );
  const studentCount = hallAllocs.length;
  const requiredCount = computeRequiredInvigilators(studentCount, studentsPerInvigilator);
  const hallDepartments = Array.from(new Set(hallAllocs.map(a => a.department).filter(Boolean)));

  const otherAssignments = replaceAssignmentId
    ? existingAssignments.filter(a => a.id !== replaceAssignmentId)
    : existingAssignments;

  const duplicateInSameHall = otherAssignments.some(
    a => a.examId === examId && a.hallId === hallId && a.facultyName.toLowerCase() === chosen.name.toLowerCase()
  );
  if (duplicateInSameHall) {
    return { ok: false, error: `${chosen.name} is already assigned to Hall ${hall.hallNumber} for this examination.` };
  }

  if (isFacultyBusyDuringExam({
    facultyName: chosen.name,
    targetExam: exam,
    targetHallId: hallId,
    assignments: otherAssignments,
    exams
  })) {
    return {
      ok: false,
      error: `Timing conflict: ${chosen.name} is already assigned to another examination hall during ${exam.date} (${exam.startTime}–${exam.endTime}).`
    };
  }

  const currentInHallCount = otherAssignments.filter(a => a.examId === examId && a.hallId === hallId).length;
  if (!replaceAssignmentId && requiredCount > 0 && currentInHallCount >= requiredCount && !allowOverRatio) {
    return {
      ok: false,
      needsOverride: true,
      error: `Hall ${hall.hallNumber} already meets its ratio requirement (${requiredCount} invigilator(s) for ${studentCount} student(s)). Enable Admin Override to add extra faculty.`
    };
  }

  const previousDuty = replaceAssignmentId ? existingAssignments.find(a => a.id === replaceAssignmentId) : null;
  const newDuty = {
    id: replaceAssignmentId || makeUniqueId('INVIG'),
    examId: exam.id,
    examName: exam.name,
    subjectCode: exam.subjectCode,
    subjectName: exam.subjectName,
    date: exam.date,
    startTime: exam.startTime,
    endTime: exam.endTime,
    reportingTime: computeReportingTime(exam.startTime, 20),
    hallId: hall.id,
    hallName: hall.name,
    hallNumber: hall.hallNumber,
    building: hall.building || 'Academic Block A',
    studentCount,
    hallDepartments,
    facultyId: chosen.id,
    facultyName: chosen.name,
    facultyEmail: chosen.email,
    facultyAllEmails: chosen.allEmails,
    facultyDepartment: chosen.department,
    sameDepartmentAssigned: hallDepartments.some(d => String(d).toLowerCase() === String(chosen.department || '').toLowerCase()),
    roleLabel: previousDuty?.roleLabel || (currentInHallCount === 0 ? 'Chief Invigilator' : 'Assistant Invigilator'),
    assignedBy: actorUser.name,
    assignedAt: new Date().toISOString(),
    assignmentMode: 'manual'
  };

  const nextAssignments = replaceAssignmentId
    ? existingAssignments.map(a => (a.id === replaceAssignmentId ? newDuty : a))
    : [...existingAssignments, newDuty];

  return { ok: true, duty: newDuty, replacedDuty: previousDuty, nextAssignments };
}

function validateStoredSession(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.authProvider !== 'supabase') return null;
  if (!['Student', 'Faculty', 'Admin'].includes(raw.role)) return null;
  if (!isValidEmail(raw.email)) return null;
  if (raw.status && String(raw.status).toLowerCase() !== 'active') return null;
  return {
    id: raw.id,
    name: String(raw.name || raw.email.split('@')[0]),
    role: raw.role,
    initials: raw.initials || String(raw.name || 'ST').slice(0, 2).toUpperCase(),
    email: raw.email,
    department: raw.department || '',
    semester: raw.semester || '',
    section: raw.section || '',
    batch: raw.batch || '',
    usn: raw.usn || '',
    facultyId: raw.facultyId || '',
    status: raw.status || 'Active',
    authProvider: 'supabase'
  };
}

function loadSessionUser() {
  try {
    const persistent = localStorage.getItem('smarttime-user');
    if (persistent) {
      const valid = validateStoredSession(JSON.parse(persistent));
      if (valid) return valid;
      localStorage.removeItem('smarttime-user');
    }
    const temporary = sessionStorage.getItem('smarttime-user');
    if (temporary) {
      const valid = validateStoredSession(JSON.parse(temporary));
      if (valid) return valid;
      sessionStorage.removeItem('smarttime-user');
    }
  } catch {
    localStorage.removeItem('smarttime-user');
    sessionStorage.removeItem('smarttime-user');
  }
  return null;
}

function parseRoute(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/') return { view: 'landing' };
  if (clean === '/login/student') return { view: 'login', portal: 'student' };
  if (clean === '/login/faculty') return { view: 'login', portal: 'faculty' };
  if (clean === '/login/admin') return { view: 'login', portal: 'admin' };
  if (clean === '/student' || clean.startsWith('/student/')) return { view: 'dashboard', targetRole: 'Student' };
  if (clean === '/faculty' || clean.startsWith('/faculty/')) return { view: 'dashboard', targetRole: 'Faculty' };
  if (clean === '/admin' || clean.startsWith('/admin/')) return { view: 'dashboard', targetRole: 'Admin' };
  return { view: 'unknown' };
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidCodeId(value) {
  return /^[A-Za-z0-9-]{4,20}$/.test(value);
}

function validatePortalInputs(portalKey, identifier, password) {
  const config = PORTAL_CONFIG[portalKey];
  if (!config) return { ok: false, error: 'Invalid login portal selected.' };

  const trimmedId = String(identifier || '').trim();
  if (!trimmedId) {
    return { ok: false, field: 'identifier', error: `Please enter your ${config.identifierLabel.toLowerCase()}.` };
  }

  if (config.identifierType === 'emailOnly') {
    if (!isValidEmail(trimmedId)) {
      return { ok: false, field: 'identifier', error: 'Please enter a valid administrator email address.' };
    }
  } else if (trimmedId.includes('@')) {
    if (!isValidEmail(trimmedId)) {
      return { ok: false, field: 'identifier', error: 'Please enter a valid email address.' };
    }
  } else if (!isValidCodeId(trimmedId)) {
    const idLabel = config.role === 'Student' ? 'USN' : 'Faculty ID';
    return { ok: false, field: 'identifier', error: `Please enter a valid email address or ${idLabel}.` };
  }

  if (!password) {
    return { ok: false, field: 'password', error: 'Please enter your password.' };
  }
  if (password.length < 6) {
    return { ok: false, field: 'password', error: 'Password must be at least 6 characters.' };
  }

  return { ok: true, trimmedId };
}

function App() {
  const [user, setUser] = useState(loadSessionUser);
  const [pathname, setPathname] = useState(() => window.location.pathname || '/');
  const [active, setActive] = useState('Overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [events, setEvents] = useState(() => {
    try { return JSON.parse(localStorage.getItem('smarttime-events')) || initialEvents; } catch { return initialEvents; }
  });
  const [people, setPeople] = useState(seedPeople);
  const [subjects, setSubjects] = useState(seedSubjects);
  const [students, setStudents] = useState(seedStudents);
  const [profiles, setProfiles] = useState([]);
  const [facultyInvitations, setFacultyInvitations] = useState([]);
  const [authInitializing, setAuthInitializing] = useState(() => Boolean(supabase));
  const [passwordRecoveryOpen, setPasswordRecoveryOpen] = useState(false);
  const [attendanceRecords, setAttendanceRecords] = useState(() => {
    try {
      const saved = localStorage.getItem('smarttime-attendance');
      return saved ? JSON.parse(saved) : seedAttendance;
    } catch {
      return seedAttendance;
    }
  });
  const [announcements, setAnnouncements] = useState(() => {
    try {
      const saved = localStorage.getItem('smarttime-announcements');
      return saved ? JSON.parse(saved) : seedAnnouncements;
    } catch {
      return seedAnnouncements;
    }
  });
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem('smarttime-notifications');
      return saved ? JSON.parse(saved) : seedNotifications;
    } catch {
      return seedNotifications;
    }
  });
  const [tasks, setTasks] = useState(() => {
    try {
      const saved = localStorage.getItem('smarttime-tasks');
      return saved ? JSON.parse(saved) : seedTasks;
    } catch {
      return seedTasks;
    }
  });
  const [lostFoundReports, setLostFoundReports] = useState(() => {
    try {
      const saved = localStorage.getItem('smarttime-lost-found');
      return saved ? JSON.parse(saved) : seedLostFoundReports;
    } catch {
      return seedLostFoundReports;
    }
  });
  const [lostFoundClaims, setLostFoundClaims] = useState(() => {
    try {
      const saved = localStorage.getItem('smarttime-lost-found-claims');
      return saved ? JSON.parse(saved) : seedLostFoundClaims;
    } catch {
      return seedLostFoundClaims;
    }
  });
  const [examHalls, setExamHalls] = useState(() => {
    try {
      const saved = localStorage.getItem('smarttime-exam-halls');
      return saved ? JSON.parse(saved) : seedExamHalls;
    } catch {
      return seedExamHalls;
    }
  });
  const [exams, setExams] = useState(() => {
    try {
      const saved = localStorage.getItem('smarttime-exams');
      return saved ? JSON.parse(saved) : seedExams;
    } catch {
      return seedExams;
    }
  });
  const [examAllocations, setExamAllocations] = useState(() => {
    try {
      const saved = localStorage.getItem('smarttime-exam-allocations');
      return saved ? JSON.parse(saved) : seedExamAllocations;
    } catch {
      return seedExamAllocations;
    }
  });
  const [invigilationAssignments, setInvigilationAssignments] = useState(() => {
    try {
      const saved = localStorage.getItem('smarttime-invigilation');
      return saved ? JSON.parse(saved) : seedInvigilationAssignments;
    } catch {
      return seedInvigilationAssignments;
    }
  });
  const [invigilatorRatio, setInvigilatorRatio] = useState(() => {
    try {
      const saved = localStorage.getItem('smarttime-invigilation-ratio');
      const n = Number(saved);
      return Number.isFinite(n) && n > 0 ? n : DEFAULT_STUDENTS_PER_INVIGILATOR;
    } catch {
      return DEFAULT_STUDENTS_PER_INVIGILATOR;
    }
  });
  const [invigilationHistory, setInvigilationHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('smarttime-invigilation-history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [invigilationPreview, setInvigilationPreview] = useState(null);
  const [examAllocating, setExamAllocating] = useState(false);
  const [dbStatus, setDbStatus] = useState(() => {
    const envCheck = getSupabaseEnvStatus();
    return {
      configured: envCheck.configured,
      schemaReady: false,
      loading: false,
      syncing: false,
      migrating: false,
      error: '',
      tablesStatus: {},
      lastSyncedAt: null
    };
  });
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [classModal, setClassModal] = useState(null);
  const [timetableEditMode, setTimetableEditMode] = useState(false);
  const [resolutionPreview, setResolutionPreview] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [toast, setToast] = useState('');
  const [dark, setDark] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notifMenuOpen, setNotifMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const notifMenuRef = useRef(null);

  const notify = (msg) => { setToast(msg); window.setTimeout(() => setToast(''), 2800); };

  const navigatePath = (nextPath, replace = false) => {
    const normalized = nextPath || '/';
    if (window.location.pathname !== normalized) {
      if (replace) window.history.replaceState({}, '', normalized);
      else window.history.pushState({}, '', normalized);
    }
    setPathname(normalized);
  };

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onOutsideClick = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target)) {
        setNotifMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  // Enforce URL & role guards without auto-redirecting away from `/` or `/login/*`
  useEffect(() => {
    const route = parseRoute(pathname);
    if (route.view === 'unknown') {
      navigatePath('/', true);
      return;
    }

    if (authInitializing) {
      return;
    }

    if (!user) {
      if (route.view === 'dashboard') {
        const portalKey = route.targetRole.toLowerCase();
        navigatePath(LOGIN_PATHS[portalKey], true);
      }
      return;
    }

    // Verify stored session integrity
    const verified = validateStoredSession(user);
    if (!verified) {
      localStorage.removeItem('smarttime-user');
      sessionStorage.removeItem('smarttime-user');
      setUser(null);
      navigatePath('/', true);
      return;
    }

    // Keep `/` and `/login/*` accessible even when an existing session is saved
    if (route.view === 'landing' || route.view === 'login') {
      return;
    }

    const expectedDashboard = ROLE_PATHS[verified.role];
    if (route.view === 'dashboard' && route.targetRole !== verified.role) {
      setActive('Overview');
      setShowAdd(false);
      navigatePath(expectedDashboard, true);
      notify(`Access restricted: redirected to your ${verified.role} dashboard.`);
    }
  }, [pathname, user, authInitializing]);

  // Guard active section against unauthorized state manipulation
  useEffect(() => {
    if (!user) return;
    const allowed = ROLE_ALLOWED_PAGES[user.role] || ['Overview'];
    if (!allowed.includes(active)) {
      setActive('Overview');
      setShowAdd(false);
      notify(`Access restricted: "${active}" is not available for ${user.role} accounts.`);
    }
  }, [active, user]);

  const hydrateFromSupabase = async (activeUser) => {
    if (!supabase || !activeUser) return;
    setDbStatus(prev => ({ ...prev, loading: true, error: '' }));
    const res = await loadSmartTimeDatabaseWorkspace({ role: activeUser.role });
    if (!res.configured) {
      setDbStatus(prev => ({ ...prev, configured: false, loading: false, error: res.errors[0] || '' }));
      return;
    }
    if (res.schemaReady && res.mapped) {
      const m = res.mapped;
      if (m.profiles) setProfiles(m.profiles);
      if (m.facultyInvitations) setFacultyInvitations(m.facultyInvitations);
      if (m.people?.length) setPeople(m.people);
      if (m.subjects?.length) setSubjects(m.subjects);
      if (m.students?.length) setStudents(m.students);
      if (m.events?.length) persistEvents(m.events);
      if (m.attendanceRecords?.length) persistAttendance(m.attendanceRecords);
      if (m.announcements?.length) persistAnnouncements(m.announcements);
      if (m.notifications?.length) persistNotifications(m.notifications);
      if (m.tasks?.length) persistTasks(m.tasks);
      if (m.lostFoundReports?.length) persistLostFoundReports(m.lostFoundReports);
      if (m.lostFoundClaims?.length) persistLostFoundClaims(m.lostFoundClaims);
      if (m.examHalls?.length) persistExamHalls(m.examHalls);
      if (m.exams?.length) persistExams(m.exams);
      if (m.examAllocations?.length) persistExamAllocations(m.examAllocations);
      if (m.invigilationAssignments?.length) persistInvigilation(m.invigilationAssignments);
      if (m.invigilationHistory?.length) {
        setInvigilationHistory(m.invigilationHistory);
        localStorage.setItem('smarttime-invigilation-history', JSON.stringify(m.invigilationHistory));
      }
      if (m.invigilatorRatio) {
        const rNum = Number(m.invigilatorRatio);
        if (Number.isFinite(rNum) && rNum > 0) {
          setInvigilatorRatio(rNum);
          localStorage.setItem('smarttime-invigilation-ratio', String(rNum));
        }
      }
    }
    setDbStatus(prev => ({
      ...prev,
      configured: true,
      schemaReady: Boolean(res.schemaReady),
      loading: false,
      error: res.schemaReady
        ? (res.errors.length ? res.errors.join(' | ') : '')
        : 'Supabase environment connected. Run SQL migration scripts to initialize database tables.',
      tablesStatus: res.tablesStatus || {},
      lastSyncedAt: res.schemaReady ? new Date().toISOString() : prev.lastSyncedAt
    }));
  };

  useEffect(() => {
    if (!supabase) {
      setAuthInitializing(false);
      return undefined;
    }
    let mounted = true;
    const persistSessionProfile = (profile) => {
      const hadLocal = Boolean(localStorage.getItem('smarttime-user'));
      localStorage.removeItem('smarttime-user');
      sessionStorage.removeItem('smarttime-user');
      if (hadLocal) localStorage.setItem('smarttime-user', JSON.stringify(profile));
      else sessionStorage.setItem('smarttime-user', JSON.stringify(profile));
    };
    verifySupabaseSession()
      .then(async (res) => {
        if (!mounted) return;
        if (res.ok && res.session?.user) {
          const profileRes = await fetchProfileForAuthUser(res.session.user);
          if (!mounted) return;
          if (profileRes.ok && profileRes.profile) {
            setUser(profileRes.profile);
            persistSessionProfile(profileRes.profile);
            hydrateFromSupabase(profileRes.profile);
          } else {
            localStorage.removeItem('smarttime-user');
            sessionStorage.removeItem('smarttime-user');
            setUser(null);
            await signOutSupabase();
            if (profileRes.error) notify(profileRes.error);
          }
        } else {
          localStorage.removeItem('smarttime-user');
          sessionStorage.removeItem('smarttime-user');
          setUser(null);
        }
      })
      .finally(() => {
        if (mounted) setAuthInitializing(false);
      });
    const { data: authSub } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryOpen(true);
        return;
      }
      if (event === 'SIGNED_OUT') {
        localStorage.removeItem('smarttime-user');
        sessionStorage.removeItem('smarttime-user');
        setUser(null);
        return;
      }
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') && session?.user) {
        const profileRes = await fetchProfileForAuthUser(session.user);
        if (!mounted) return;
        if (profileRes.ok && profileRes.profile) {
          setUser(profileRes.profile);
          persistSessionProfile(profileRes.profile);
          hydrateFromSupabase(profileRes.profile);
        }
      }
    });
    return () => {
      mounted = false;
      authSub?.subscription?.unsubscribe();
    };
  }, []);

  const syncDbWrite = (opPromise) => {
    if (!supabase || user?.authProvider !== 'supabase' || !dbStatus.schemaReady) return;
    setDbStatus(prev => ({ ...prev, syncing: true }));
    Promise.resolve(opPromise)
      .then((res) => {
        if (res && res.ok === false && res.error) {
          setDbStatus(prev => ({ ...prev, syncing: false, error: res.error }));
          notify(`Database sync warning: ${res.error}`);
        } else {
          setDbStatus(prev => ({ ...prev, syncing: false, error: '', lastSyncedAt: new Date().toISOString() }));
        }
      })
      .catch((err) => {
        const msg = err?.message || 'Database write error.';
        setDbStatus(prev => ({ ...prev, syncing: false, error: msg }));
      });
  };

  const handleMigrateLocalToSupabase = async () => {
    const verified = validateStoredSession(user);
    if (!verified || verified.role !== 'Admin') {
      notify('Only an Admin can migrate data to Supabase.');
      return;
    }
    if (verified.authProvider !== 'supabase') {
      notify('Sign in with your Supabase Admin account first so RLS allows database inserts.');
      return;
    }
    setDbStatus(prev => ({ ...prev, migrating: true, error: '' }));
    const res = await migrateLocalDataToSupabase({
      snapshot: {
        people,
        subjects,
        students,
        events,
        attendanceRecords,
        announcements,
        notifications,
        tasks,
        lostFoundReports,
        lostFoundClaims,
        examHalls,
        exams,
        examAllocations,
        invigilationAssignments,
        invigilationHistory,
        invigilatorRatio
      },
      actorUser: verified
    });
    setDbStatus(prev => ({
      ...prev,
      migrating: false,
      schemaReady: res.ok ? true : prev.schemaReady,
      error: res.error || ''
    }));
    if (res.ok) {
      await hydrateFromSupabase(verified);
      notify('Migrated existing SmartTime data to Supabase cleanly (localStorage preserved).');
    } else {
      notify(`Migration incomplete: ${res.error}`);
    }
  };

  const authenticatePortal = async (portalKey, identifier, password, rememberMe) => {
    const config = PORTAL_CONFIG[portalKey];
    if (!config) return { ok: false, error: 'Invalid login portal requested.' };

    const validation = validatePortalInputs(portalKey, identifier, password);
    if (!validation.ok) return validation;

    if (!supabase) {
      return {
        ok: false,
        error: 'Supabase Authentication is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.'
      };
    }

    const supaRes = await signInWithSupabasePortal({
      portalRole: config.role,
      identifier: validation.trimmedId,
      password
    });

    if (!supaRes.ok || !supaRes.user) {
      return {
        ok: false,
        field: supaRes.field,
        error: supaRes.error || `Unable to sign in to ${config.loginHeading}.`
      };
    }

    localStorage.removeItem('smarttime-user');
    sessionStorage.removeItem('smarttime-user');
    if (rememberMe) localStorage.setItem('smarttime-user', JSON.stringify(supaRes.user));
    else sessionStorage.setItem('smarttime-user', JSON.stringify(supaRes.user));

    setUser(supaRes.user);
    setActive('Overview');
    setShowAdd(false);
    setClassModal(null);
    setTimetableEditMode(false);
    setQuery('');
    navigatePath(ROLE_PATHS[supaRes.user.role], false);
    notify(`Signed in as ${supaRes.user.name} (${supaRes.user.role}).`);
    hydrateFromSupabase(supaRes.user);
    return { ok: true };
  };

  const registerPortalAccount = async (portalKey, payload) => {
    const config = PORTAL_CONFIG[portalKey];
    if (!config || config.role !== 'Student') {
      return {
        ok: false,
        error: config?.role === 'Faculty'
          ? 'Faculty accounts are created by the JCET Administrator.'
          : 'Public Administrator registration is not allowed.'
      };
    }
    const res = await signUpStudentWithSupabase({ portalRole: 'Student', ...payload });
    if (res.ok && res.user) {
      const cleanDept = String(payload.department || 'Electronics').trim();
      const cleanBatch = String(payload.batch || 'ECE-A').trim().toUpperCase();
      const cleanSec = String(payload.section || 'A').trim().toUpperCase();
      const cleanUsn = String(payload.usn || '').trim().toUpperCase();
      const cleanEmail = String(payload.email || '').trim().toLowerCase();
      const cleanName = String(payload.fullName || '').trim();
      const cleanSem = String(payload.semester || 'Semester 3').trim();
      setStudents(prev => (
        prev.some(s => s.email?.toLowerCase() === cleanEmail || (cleanUsn && s.usn?.toLowerCase() === cleanUsn.toLowerCase()))
          ? prev
          : [...prev, { id: `STU-${res.user.id || Date.now()}`, name: cleanName, usn: cleanUsn, email: cleanEmail, department: cleanDept, section: cleanSec, batch: cleanBatch, semester: cleanSem }]
      ));
    }
    if (res.ok && res.signedInProfile) {
      localStorage.removeItem('smarttime-user');
      sessionStorage.removeItem('smarttime-user');
      localStorage.setItem('smarttime-user', JSON.stringify(res.signedInProfile));
      setUser(res.signedInProfile);
      setActive('Overview');
      setShowAdd(false);
      setClassModal(null);
      setTimetableEditMode(false);
      setQuery('');
      navigatePath(ROLE_PATHS.Student, false);
      notify(`Student account created and signed in as ${res.signedInProfile.name}.`);
      hydrateFromSupabase(res.signedInProfile);
    }
    return res;
  };

  const resetPortalPassword = async (portalKey, identifier) => {
    const config = PORTAL_CONFIG[portalKey];
    if (!config) return { ok: false, error: 'Invalid login portal selected.' };
    if (!String(identifier || '').trim()) {
      return { ok: false, field: 'identifier', error: `Enter your ${config.identifierLabel.toLowerCase()} first, then click Forgot password.` };
    }
    return requestSupabasePasswordReset({ portalRole: config.role, identifier });
  };

  const completePasswordRecovery = async (newPassword) => {
    const res = await updateSupabasePassword(newPassword);
    if (res.ok) {
      setPasswordRecoveryOpen(false);
      notify('Password updated successfully in Supabase Auth.');
    }
    return res;
  };

  const adminProvisionAccount = async (payload) => {
    const verified = validateStoredSession(user);
    if (!verified || verified.role !== 'Admin') {
      return { ok: false, error: 'Permission denied: only administrators can create Faculty or Student accounts.' };
    }
    const res = await adminProvisionAccountWithSupabase({
      actorUser: verified,
      ...payload
    });
    if (!res.ok) return res;

    const cleanName = String(payload.fullName || '').trim();
    const cleanEmail = String(payload.email || '').trim().toLowerCase();
    const cleanDept = String(payload.department || 'Electronics').trim();
    const cleanCode = String(payload.codeId || '').trim().toUpperCase();
    const personEntry = {
      id: makeUniqueId('PER'),
      name: cleanName,
      email: cleanEmail,
      type: payload.accountRole,
      facultyId: payload.accountRole === 'Faculty' ? cleanCode : '',
      department: payload.accountRole === 'Faculty' ? cleanDept : `${cleanDept} · ${payload.semester || 'Semester 3'}`,
      status: 'Active'
    };
    setPeople(prev => (
      prev.some(p => p.email?.toLowerCase() === cleanEmail)
        ? prev
        : [...prev, personEntry]
    ));
    syncDbWrite(upsertRows('directory_people', [dbMappers.personToDb(personEntry)], 'id'));

    if (payload.accountRole === 'Student') {
      const stuEntry = {
        id: makeUniqueId('STU'),
        name: cleanName,
        usn: cleanCode,
        email: cleanEmail,
        department: cleanDept,
        section: String(payload.section || 'A').trim().toUpperCase(),
        batch: String(payload.batch || 'ECE-A').trim().toUpperCase(),
        semester: payload.semester || 'Semester 3'
      };
      setStudents(prev => (
        prev.some(s => s.email?.toLowerCase() === cleanEmail) ? prev : [...prev, stuEntry]
      ));
    }

    await hydrateFromSupabase(verified);
    notify(
      res.needsEmailConfirmation
        ? `${payload.accountRole} account invited for ${cleanEmail} (confirmation email sent).`
        : `${payload.accountRole} account created cleanly for ${cleanEmail}.`
    );
    return res;
  };

  const adminToggleProfileStatus = async (profileRow) => {
    if (!requireAdminRole('update account status')) return;
    const verified = validateStoredSession(user);
    if (!profileRow?.id) return;
    if (verified && profileRow.email?.toLowerCase() === verified.email.toLowerCase()) {
      notify('You cannot deactivate your own active Admin account.');
      return;
    }
    const nextStatus = String(profileRow.status || 'Active') === 'Active' ? 'Inactive' : 'Active';
    const res = await updateRow('profiles', profileRow.id, { status: nextStatus }, 'id');
    if (res.ok) {
      setProfiles(prev => prev.map(p => (p.id === profileRow.id ? { ...p, status: nextStatus } : p)));
      notify(`${profileRow.name} (${profileRow.role}) marked ${nextStatus}.`);
    } else {
      notify(res.error || 'Unable to update account status.');
    }
  };

  const adminSendPasswordReset = async (profileRow) => {
    if (!requireAdminRole('send password reset links')) return;
    const res = await requestSupabasePasswordReset({
      portalRole: profileRow.role,
      identifier: profileRow.email
    });
    notify(res.ok ? res.message : res.error || 'Unable to send password reset email.');
  };

  const logout = () => {
    signOutSupabase();
    localStorage.removeItem('smarttime-user');
    sessionStorage.removeItem('smarttime-user');
    setUser(null);
    setActive('Overview');
    setShowAdd(false);
    setClassModal(null);
    setResolutionPreview(null);
    setConfirmDialog(null);
    setTimetableEditMode(false);
    setMobileOpen(false);
    setProfileMenuOpen(false);
    setNotifMenuOpen(false);
    setQuery('');
    navigatePath('/', false);
  };

  const requireAdminRole = (actionLabel) => {
    const verified = validateStoredSession(user);
    if (!verified || verified.role !== 'Admin') {
      notify(`Permission denied: only administrators can ${actionLabel}.`);
      return false;
    }
    return true;
  };

  const selectSection = (sectionName) => {
    const allowed = ROLE_ALLOWED_PAGES[user?.role] || [];
    if (!allowed.includes(sectionName)) {
      notify(`Access denied: "${sectionName}" is restricted for ${user?.role || 'your'} accounts.`);
      return;
    }
    setActive(sectionName);
    setMobileOpen(false);
  };

  const persistEvents = (next) => {
    setEvents(next);
    localStorage.setItem('smarttime-events', JSON.stringify(next));
  };

  const persistAttendance = (next) => {
    setAttendanceRecords(next);
    localStorage.setItem('smarttime-attendance', JSON.stringify(next));
  };

  const persistAnnouncements = (next) => {
    setAnnouncements(next);
    localStorage.setItem('smarttime-announcements', JSON.stringify(next));
  };

  const persistNotifications = (next) => {
    setNotifications(next);
    localStorage.setItem('smarttime-notifications', JSON.stringify(next));
  };

  const persistTasks = (next) => {
    setTasks(next);
    localStorage.setItem('smarttime-tasks', JSON.stringify(next));
  };

  const persistLostFoundReports = (next) => {
    try {
      localStorage.setItem('smarttime-lost-found', JSON.stringify(next));
      setLostFoundReports(next);
      return true;
    } catch {
      return false;
    }
  };

  const persistLostFoundClaims = (next) => {
    setLostFoundClaims(next);
    localStorage.setItem('smarttime-lost-found-claims', JSON.stringify(next));
  };

  const persistExamHalls = (next) => {
    setExamHalls(next);
    localStorage.setItem('smarttime-exam-halls', JSON.stringify(next));
  };

  const persistExams = (next) => {
    setExams(next);
    localStorage.setItem('smarttime-exams', JSON.stringify(next));
  };

  const persistExamAllocations = (next) => {
    setExamAllocations(next);
    localStorage.setItem('smarttime-exam-allocations', JSON.stringify(next));
  };

  const persistInvigilation = (next) => {
    setInvigilationAssignments(next);
    localStorage.setItem('smarttime-invigilation', JSON.stringify(next));
  };

  const persistInvigilatorRatio = (nextRatio) => {
    const clean = Math.max(1, Math.min(200, Math.round(Number(nextRatio) || DEFAULT_STUDENTS_PER_INVIGILATOR)));
    setInvigilatorRatio(clean);
    localStorage.setItem('smarttime-invigilation-ratio', String(clean));
    syncDbWrite(upsertRows('app_settings', [{ key: 'invigilator_ratio', value: clean }], 'key'));
    notify(`Invigilator ratio updated to 1 invigilator per ${clean} students.`);
  };

  const appendInvigilationHistory = (entry) => {
    const item = {
      id: makeUniqueId('INVLOG'),
      timestamp: new Date().toISOString(),
      ...entry
    };
    setInvigilationHistory(prev => {
      const next = [item, ...prev].slice(0, 50);
      localStorage.setItem('smarttime-invigilation-history', JSON.stringify(next));
      return next;
    });
    syncDbWrite(upsertRows('invigilation_history', [dbMappers.invigHistoryToDb(item)], 'id'));
  };

  const pushNotifications = (newItems) => {
    if (!newItems || newItems.length === 0) return;
    setNotifications(prev => {
      const next = appendNotificationsUnique(prev, newItems);
      localStorage.setItem('smarttime-notifications', JSON.stringify(next));
      return next;
    });
    syncDbWrite(upsertRows('notifications', newItems.map(dbMappers.notificationToDb), 'id'));
  };

  // Automatic deduplicated overdue task alerts (fires only when new overdue tasks lack an alert)
  useEffect(() => {
    const overdueAlerts = buildOverdueTaskNotifications(tasks, notifications);
    if (overdueAlerts.length > 0) {
      pushNotifications(overdueAlerts);
    }
  }, [tasks]);

  const saveEvents = (next) => {
    if (!requireAdminRole('update timetables')) return;
    persistEvents(next);
  };

  const generate = () => {
    if (!requireAdminRole('generate timetables')) return;
    const generated = [];
    const assignments = [
      ['Digital Electronics', 'EC301', 'Dr. Ananya Rao', 'Block A · 204', 'violet'],
      ['Signals & Systems', 'EC302', 'Prof. Kiran Rao', 'Block B · 105', 'blue'],
      ['Analog Electronics', 'EC304', 'Dr. Ananya Rao', 'Block A · 204', 'amber'],
      ['Data Structures', 'CS303', 'Prof. Neha Kulkarni', 'Lab · 02', 'mint'],
      ['Computer Organization', 'EC306', 'Prof. Neha Kulkarni', 'Block A · 204', 'mint']
    ];
    days.forEach((day, di) => {
      const picks = [assignments[di % 5], assignments[(di + 1) % 5], assignments[(di + 3) % 5]];
      picks.forEach((a, i) => generated.push({
        id: Date.now() + di * 10 + i, day, start: slots[i], end: ['10:00', '11:15', '12:30'][i],
        subject: a[0], code: a[1], faculty: a[2], room: a[3], batch: 'ECE-A', color: a[4]
      }));
    });
    saveEvents(generated);
    syncDbWrite(
      deleteWhere('timetable_events', { batch: 'ECE-A' }).then(() =>
        upsertRows('timetable_events', generated.map(dbMappers.eventToDb), 'id')
      )
    );
    pushNotifications([
      createNotificationRecord({
        dedupeKey: `tt-gen-${Date.now()}`,
        type: 'timetable',
        title: 'New Timetable Published',
        description: 'A new weekly timetable draft for Batch ECE-A has been generated by Admin.',
        targetRoles: ['Student', 'Faculty'],
        targetBatch: 'ECE-A'
      })
    ]);
    notify('A new timetable draft has been generated.');
  };

  const addPerson = (person) => {
    if (!requireAdminRole('add people')) return;
    const created = { ...person, id: makeUniqueId('PER'), status: 'Active' };
    setPeople(p => [...p, created]);
    syncDbWrite(upsertRows('directory_people', [dbMappers.personToDb(created)], 'id'));
    setShowAdd(false);
    notify('Record added successfully.');
  };

  const deletePerson = (id) => {
    if (!requireAdminRole('remove people')) return;
    setPeople(p => p.filter(x => x.id !== id));
    syncDbWrite(deleteRow('directory_people', String(id), 'id'));
    notify('Record removed.');
  };

  const addSubject = (subject) => {
    if (!requireAdminRole('add subjects')) return;
    const created = { ...subject, id: makeUniqueId('SUB') };
    setSubjects(s => [...s, created]);
    syncDbWrite(upsertRows('subjects', [dbMappers.subjectToDb(created)], 'id'));
    setShowAdd(false);
    notify('Subject added successfully.');
  };

  const saveClassEvent = (eventData, excludeId = null) => {
    const verified = validateStoredSession(user);
    const previous = excludeId !== null ? events.find(e => e.id === excludeId) : null;
    const result = validateClassEventChange(eventData, events, verified, excludeId);
    if (!result.ok) {
      return result;
    }

    const next = excludeId !== null
      ? events.map(e => (e.id === excludeId ? result.event : e))
      : [...events, result.event];

    persistEvents(next);
    syncDbWrite(upsertRows('timetable_events', [dbMappers.eventToDb(result.event)], 'id'));
    setClassModal(null);
    setShowAdd(false);

    const ev = result.event;
    const roomChanged = Boolean(previous && previous.room !== ev.room);
    const notifTitle = roomChanged
      ? `Classroom Changed · ${ev.subject}`
      : excludeId !== null
        ? `Timetable Updated · ${ev.subject}`
        : `New Class Scheduled · ${ev.subject}`;
    const notifDesc = roomChanged
      ? `${ev.subject} (${ev.batch}) moved from ${previous.room} to ${ev.room} on ${ev.day} (${ev.start} – ${ev.end}).`
      : `${ev.subject} (${ev.batch}) scheduled on ${ev.day} (${ev.start} – ${ev.end}) in ${ev.room} with ${ev.faculty}.`;

    pushNotifications([
      createNotificationRecord({
        dedupeKey: `tt-${ev.id}-${ev.day}-${ev.start}-${ev.end}-${ev.room}-${Date.now()}`,
        type: roomChanged ? 'classroom' : 'timetable',
        title: notifTitle,
        description: notifDesc,
        targetRoles: ['Student', 'Faculty', 'Admin'],
        targetBatch: ev.batch || 'ECE-A'
      })
    ]);

    const detected = findConflicts(next);
    if (detected.length > 0) {
      notify(`Saved. ${detected.length} timetable ${detected.length === 1 ? 'conflict' : 'conflicts'} detected.`);
    } else {
      notify(excludeId !== null ? 'Timetable class updated.' : 'Class added to timetable.');
    }
    return { ok: true, conflicts: detected };
  };

  const deleteClassEvent = (id) => {
    const verified = validateStoredSession(user);
    if (!verified || (verified.role !== 'Admin' && verified.role !== 'Faculty')) {
      notify('Permission denied: students cannot delete scheduled classes.');
      return false;
    }
    const target = events.find(e => e.id === id);
    if (!target) return false;
    if (verified.role === 'Faculty' && target.faculty !== verified.name) {
      notify('Permission denied: you can only delete classes on your own timetable.');
      return false;
    }
    persistEvents(events.filter(e => e.id !== id));
    syncDbWrite(deleteRow('timetable_events', String(id), 'id'));
    if (classModal?.event?.id === id) setClassModal(null);
    pushNotifications([
      createNotificationRecord({
        dedupeKey: `tt-del-${id}-${Date.now()}`,
        type: 'timetable',
        title: `Class Cancelled · ${target.subject}`,
        description: `${target.subject} on ${target.day} (${target.start} – ${target.end}) in ${target.room} was removed.`,
        targetRoles: ['Student', 'Faculty', 'Admin'],
        targetBatch: target.batch || 'ECE-A'
      })
    ]);
    notify('Class removed from timetable.');
    return true;
  };

  const saveAttendanceBatch = ({ subjectCode, subjectName, batch, date, entries }) => {
    const verified = validateStoredSession(user);
    const res = upsertAttendanceRecords({
      records: attendanceRecords,
      actorUser: verified,
      subjectCode,
      subjectName,
      batch,
      date,
      entries,
      subjectsList: subjects,
      eventsList: events
    });
    if (!res.ok) return res;

    persistAttendance(res.nextRecords);
    const affectedRecords = res.nextRecords.filter(
      r => r.subjectCode === subjectCode && r.batch === batch && r.date === date
    );
    if (affectedRecords.length > 0) {
      syncDbWrite(upsertRows('attendance_records', affectedRecords.map(dbMappers.attendanceToDb), 'id'));
    }

    // Generate attendance shortage warnings (< 75%) only for affected students
    const warnings = [];
    entries.forEach(entry => {
      const studentObj = students.find(s => s.id === entry.studentId);
      if (!studentObj) return;
      const subjectRecs = res.nextRecords.filter(
        r => r.studentId === studentObj.id && r.subjectCode === subjectCode
      );
      const subjectStats = calcAttendanceStats(subjectRecs);
      const overallRecs = res.nextRecords.filter(r => r.studentId === studentObj.id);
      const overallStats = calcAttendanceStats(overallRecs);

      if (subjectStats.isWarning) {
        warnings.push(
          createNotificationRecord({
            dedupeKey: `shortage-${studentObj.id}-${subjectCode}-${date}-${subjectStats.percentage}`,
            type: 'attendance_warning',
            title: `Attendance Shortage Warning · ${subjectCode}`,
            description: `Your attendance in ${subjectName} (${subjectCode}) is ${subjectStats.percentage}%, below the ${ATTENDANCE_THRESHOLD}% requirement.`,
            targetRoles: ['Student'],
            targetEmails: [studentObj.email],
            targetBatch: studentObj.batch,
            targetDepartment: studentObj.department
          })
        );
      } else if (overallStats.isWarning) {
        warnings.push(
          createNotificationRecord({
            dedupeKey: `shortage-overall-${studentObj.id}-${date}-${overallStats.percentage}`,
            type: 'attendance_warning',
            title: 'Overall Attendance Below 75%',
            description: `Your overall attendance dropped to ${overallStats.percentage}%. Attend upcoming sessions to reach ${ATTENDANCE_THRESHOLD}%.`,
            targetRoles: ['Student'],
            targetEmails: [studentObj.email],
            targetBatch: studentObj.batch,
            targetDepartment: studentObj.department
          })
        );
      }
    });

    if (warnings.length > 0) {
      pushNotifications(warnings);
    }

    notify(
      res.updatedExisting
        ? `Updated attendance for ${subjectCode} (${batch}) on ${date}.`
        : `Saved attendance for ${subjectCode} (${batch}) on ${date}.`
    );
    return { ok: true, warningsGenerated: warnings.length };
  };

  const saveAnnouncement = (draft) => {
    const verified = validateStoredSession(user);
    const res = validateAndSaveAnnouncement({
      draft,
      existingList: announcements,
      actorUser: verified,
      subjectsList: subjects,
      eventsList: events
    });
    if (!res.ok) return res;

    persistAnnouncements(res.nextList);
    syncDbWrite(upsertRows('announcements', [dbMappers.announcementToDb(res.announcement)], 'id'));

    if (res.announcement.status === 'Published') {
      const ann = res.announcement;
      let targetRoles = ['Student', 'Faculty', 'Admin'];
      if (ann.audience === 'Students') targetRoles = ['Student', 'Admin'];
      else if (ann.audience === 'Faculty') targetRoles = ['Faculty', 'Admin'];
      else if (ann.audience === 'Class') targetRoles = ['Student', 'Faculty', 'Admin'];

      pushNotifications([
        createNotificationRecord({
          dedupeKey: `ann-${ann.id}-${res.isEditing ? 'edit' : 'pub'}-${Date.now()}`,
          type: ann.category === 'Academic' ? 'academic' : 'announcement',
          title: `${res.isEditing ? 'Updated' : 'New'} ${ann.category} Announcement`,
          description: `${ann.title} — ${ann.authorName} (${ann.audience === 'Class' ? ann.targetBatch : ann.audience === 'Department' ? ann.targetDepartment : ann.audience}).`,
          targetRoles,
          targetBatch: ann.audience === 'Class' ? ann.targetBatch : '',
          targetDepartment: ann.audience === 'Department' ? ann.targetDepartment : ''
        })
      ]);
    }

    notify(res.isEditing ? 'Announcement updated.' : 'Announcement published.');
    return { ok: true, announcement: res.announcement };
  };

  const deleteAnnouncement = (id) => {
    const verified = validateStoredSession(user);
    if (!verified || (verified.role !== 'Admin' && verified.role !== 'Faculty')) {
      notify('Permission denied: you cannot delete announcements.');
      return false;
    }
    const target = announcements.find(a => a.id === id);
    if (!target) return false;
    if (verified.role === 'Faculty' && target.authorName !== verified.name) {
      notify('Permission denied: faculty can only delete their own announcements.');
      return false;
    }
    persistAnnouncements(announcements.filter(a => a.id !== id));
    syncDbWrite(deleteRow('announcements', String(id), 'id'));
    notify('Announcement deleted.');
    return true;
  };

  const requestDeleteAnnouncement = (announcement) => {
    setConfirmDialog({
      title: 'Delete announcement?',
      message: `Are you sure you want to delete "${announcement.title}"? This action cannot be undone.`,
      confirmLabel: 'Delete announcement',
      onConfirm: () => {
        deleteAnnouncement(announcement.id);
        setConfirmDialog(null);
      }
    });
  };

  const markAnnouncementRead = (id) => {
    const verified = validateStoredSession(user);
    if (!verified) return;
    const emailLower = verified.email.toLowerCase();
    const next = announcements.map(a => {
      if (a.id !== id) return a;
      const readBy = Array.isArray(a.readBy) ? a.readBy : [];
      if (readBy.some(em => em.toLowerCase() === emailLower)) return a;
      return { ...a, readBy: [...readBy, verified.email] };
    });
    persistAnnouncements(next);
    const updatedAnn = next.find(a => a.id === id);
    if (updatedAnn) syncDbWrite(upsertRows('announcements', [dbMappers.announcementToDb(updatedAnn)], 'id'));
  };

  const markNotificationRead = (id) => {
    const verified = validateStoredSession(user);
    if (!verified) return;
    const emailLower = verified.email.toLowerCase();
    const next = notifications.map(n => {
      if (n.id !== id) return n;
      const readBy = Array.isArray(n.readBy) ? n.readBy : [];
      if (readBy.some(em => em.toLowerCase() === emailLower)) return n;
      return { ...n, readBy: [...readBy, verified.email] };
    });
    persistNotifications(next);
    const updatedNotif = next.find(n => n.id === id);
    if (updatedNotif) syncDbWrite(upsertRows('notifications', [dbMappers.notificationToDb(updatedNotif)], 'id'));
  };

  const markAllNotificationsRead = () => {
    const verified = validateStoredSession(user);
    if (!verified) return;
    const emailLower = verified.email.toLowerCase();
    const next = notifications.map(n => {
      if (!isNotificationRelevant(n, verified, students)) return n;
      const readBy = Array.isArray(n.readBy) ? n.readBy : [];
      if (readBy.some(em => em.toLowerCase() === emailLower)) return n;
      return { ...n, readBy: [...readBy, verified.email] };
    });
    persistNotifications(next);
    const relevantUpdated = next.filter(n => isNotificationRelevant(n, verified, students));
    if (relevantUpdated.length > 0) {
      syncDbWrite(upsertRows('notifications', relevantUpdated.map(dbMappers.notificationToDb), 'id'));
    }
    notify('All notifications marked as read.');
  };

  const openAddClassModal = () => {
    const verified = validateStoredSession(user);
    if (!verified || (verified.role !== 'Admin' && verified.role !== 'Faculty')) {
      notify('Permission denied: only faculty or administrators can modify timetables.');
      return;
    }
    setClassModal({ mode: 'create', event: null });
  };

  const openEditClassModal = (eventItem) => {
    const verified = validateStoredSession(user);
    if (!verified || (verified.role !== 'Admin' && verified.role !== 'Faculty')) {
      notify('Permission denied: only faculty or administrators can edit classes.');
      return;
    }
    if (verified.role === 'Faculty' && eventItem.faculty !== verified.name) {
      notify('Permission denied: you can only edit classes assigned to you.');
      return;
    }
    setClassModal({ mode: 'edit', event: eventItem });
  };

  const openFacultyEditTimetable = () => {
    const verified = validateStoredSession(user);
    if (!verified || verified.role !== 'Faculty') return;
    setActive('Timetable');
    setTimetableEditMode(true);
  };

  const openAddModal = () => {
    if (!requireAdminRole('manage records')) return;
    setShowAdd(true);
  };

  const openResolveConflictsModal = () => {
    const verified = validateStoredSession(user);
    if (!verified || (verified.role !== 'Admin' && verified.role !== 'Faculty')) {
      notify('Permission denied: only administrators or faculty can resolve timetable conflicts.');
      return;
    }
    const plan = planAutomaticConflictResolution(events, verified);
    if (!plan.ok) {
      notify(plan.error);
      return;
    }
    if (plan.initialConflictCount === 0) {
      notify('No timetable conflicts detected.');
      return;
    }
    setResolutionPreview(plan);
  };

  const applyConflictResolution = () => {
    const verified = validateStoredSession(user);
    if (!verified || (verified.role !== 'Admin' && verified.role !== 'Faculty')) {
      notify('Permission denied: only administrators or faculty can apply timetable resolutions.');
      return;
    }
    if (!resolutionPreview || !resolutionPreview.changes.length) {
      setResolutionPreview(null);
      return;
    }

    // Re-run verification against current events & actor ownership before persisting
    const verifiedPlan = planAutomaticConflictResolution(events, verified);
    if (!verifiedPlan.ok) {
      notify(verifiedPlan.error);
      return;
    }
    if (verified.role === 'Faculty') {
      const unauthorized = verifiedPlan.changes.some(ch => ch.faculty !== verified.name);
      if (unauthorized) {
        notify('Permission denied: faculty can only modify their own assigned classes.');
        return;
      }
    }

    persistEvents(verifiedPlan.nextEvents);
    syncDbWrite(upsertRows('timetable_events', verifiedPlan.nextEvents.map(dbMappers.eventToDb), 'id'));
    const remaining = findConflicts(verifiedPlan.nextEvents);
    setResolutionPreview(null);
    setActive('Timetable');

    if (verifiedPlan.changes.length > 0) {
      pushNotifications([
        createNotificationRecord({
          dedupeKey: `tt-resolve-${Date.now()}`,
          type: 'timetable',
          title: 'Timetable Conflicts Resolved',
          description: `${verifiedPlan.changes.length} scheduled ${verifiedPlan.changes.length === 1 ? 'class was' : 'classes were'} adjusted automatically by ${verified.name}.`,
          targetRoles: ['Student', 'Faculty', 'Admin'],
          targetBatch: verifiedPlan.changes[0]?.batch || 'ECE-A'
        })
      ]);
    }

    if (remaining.length === 0) {
      notify('All Conflicts Resolved Successfully!');
    } else {
      notify(`Applied ${verifiedPlan.changes.length} adjustment(s). ${remaining.length} unresolved conflict(s) still need manual review.`);
    }
  };

  const saveAcademicTask = (draft) => {
    const verified = validateStoredSession(user);
    const res = validateAndSaveTask({
      draft,
      existingTasks: tasks,
      actorUser: verified,
      subjectsList: subjects
    });
    if (!res.ok) return res;

    persistTasks(res.nextTasks);
    syncDbWrite(upsertRows('academic_tasks', [dbMappers.taskToDb(res.task)], 'id'));

    const extraAlerts = buildOverdueTaskNotifications([res.task], notifications);
    if (res.newlyCompleted) {
      extraAlerts.push(
        createNotificationRecord({
          dedupeKey: `task-completed-${res.task.id}-${res.task.completedAt}`,
          type: 'task_completed',
          title: `Academic Task Completed · ${res.task.subjectCode}`,
          description: `${res.task.facultyName} completed "${res.task.title}" (${res.task.department}).`,
          targetRoles: ['Admin'],
          targetDepartment: res.task.department
        })
      );
    }
    if (extraAlerts.length > 0) pushNotifications(extraAlerts);

    notify(res.isEditing ? 'Academic task updated.' : 'Academic task created.');
    return { ok: true, task: res.task };
  };

  const createLostFoundReport = (draft) => {
    const verified = validateStoredSession(user);
    const res = validateAndCreateLostFoundReport({
      draft,
      existingReports: lostFoundReports,
      actorUser: verified
    });
    if (!res.ok) return res;

    const savedOk = persistLostFoundReports(res.nextReports);
    if (!savedOk) {
      return {
        ok: false,
        error: 'Storage limit reached while saving the photo. Please remove the image or use a smaller photo.'
      };
    }
    syncDbWrite(upsertRows('lost_found_reports', [dbMappers.lfReportToDb(res.report)], 'id'));

    pushNotifications([
      createNotificationRecord({
        dedupeKey: `lf-new-${res.report.id}`,
        type: 'lost_found',
        title: `New ${res.report.reportType} Item Report`,
        description: `${res.report.reporterName} reported "${res.report.itemName}" (${res.report.category}) at ${res.report.location}.`,
        targetRoles: ['Admin']
      })
    ]);

    notify(
      res.report.status === 'Pending Approval'
        ? 'Report submitted and awaiting Admin approval.'
        : 'Lost & Found report published.'
    );
    return { ok: true, report: res.report };
  };

  const reviewLostFoundReport = (reportId, nextStatus, adminNote = '') => {
    const verified = validateStoredSession(user);
    const res = updateLostFoundReportStatus({
      reportId,
      nextStatus,
      adminNote,
      existingReports: lostFoundReports,
      actorUser: verified
    });
    if (!res.ok) {
      notify(res.error);
      return res;
    }

    persistLostFoundReports(res.nextReports);
    syncDbWrite(upsertRows('lost_found_reports', [dbMappers.lfReportToDb(res.report)], 'id'));

    const r = res.report;
    const notesToSend = [];
    if (nextStatus === 'Published') {
      notesToSend.push(
        createNotificationRecord({
          dedupeKey: `lf-approved-${r.id}-${r.updatedAt}`,
          type: 'lost_found',
          title: `${r.reportType} Item Approved · ${r.itemName}`,
          description: `Reported at ${r.location} (${r.date}) is now published in Lost & Found.`,
          targetRoles: ['Student', 'Faculty']
        })
      );
    } else if (nextStatus === 'Rejected') {
      notesToSend.push(
        createNotificationRecord({
          dedupeKey: `lf-rejected-${r.id}-${r.updatedAt}`,
          type: 'lost_found',
          title: `Lost & Found Report Rejected`,
          description: `Your report for "${r.itemName}" was rejected by Admin.${adminNote ? ` Note: ${adminNote}` : ''}`,
          targetRoles: [r.reporterRole],
          targetEmails: [r.reporterEmail]
        })
      );
    } else if (nextStatus === 'Recovered') {
      const claimEmails = lostFoundClaims
        .filter(c => c.reportId === r.id)
        .map(c => c.claimantEmail);
      const recipients = Array.from(new Set([r.reporterEmail, ...claimEmails]));
      notesToSend.push(
        createNotificationRecord({
          dedupeKey: `lf-recovered-${r.id}-${r.updatedAt}`,
          type: 'lost_found',
          title: `Item Recovered · ${r.itemName}`,
          description: `"${r.itemName}" (${r.location}) has been marked as Recovered.`,
          targetRoles: ['Student', 'Faculty', 'Admin'],
          targetEmails: recipients
        })
      );
    }
    if (notesToSend.length > 0) pushNotifications(notesToSend);

    notify(`Report status updated to ${nextStatus}.`);
    return { ok: true, report: res.report };
  };

  const requestRemoveLostFoundReport = (report) => {
    if (!requireAdminRole('remove Lost & Found reports')) return;
    setConfirmDialog({
      title: 'Remove Lost & Found report?',
      message: `Are you sure you want to permanently remove "${report.itemName}"?`,
      confirmLabel: 'Remove report',
      onConfirm: () => {
        persistLostFoundReports(lostFoundReports.filter(r => r.id !== report.id));
        persistLostFoundClaims(lostFoundClaims.filter(c => c.reportId !== report.id));
        syncDbWrite(deleteRow('lost_found_reports', String(report.id), 'id'));
        setConfirmDialog(null);
        notify('Lost & Found report removed.');
      }
    });
  };

  const createLostFoundClaim = (reportId, proofDescription, safeContactHandle) => {
    const verified = validateStoredSession(user);
    const res = submitLostFoundClaim({
      reportId,
      proofDescription,
      safeContactHandle,
      existingReports: lostFoundReports,
      existingClaims: lostFoundClaims,
      actorUser: verified
    });
    if (!res.ok) return res;

    persistLostFoundReports(res.nextReports);
    persistLostFoundClaims(res.nextClaims);
    syncDbWrite(
      Promise.all([
        upsertRows('lost_found_reports', [dbMappers.lfReportToDb(res.report)], 'id'),
        upsertRows('lost_found_claims', [dbMappers.lfClaimToDb(res.claim)], 'id')
      ]).then(([r1, r2]) => (r1.ok ? r2 : r1))
    );

    pushNotifications([
      createNotificationRecord({
        dedupeKey: `lf-claim-admin-${res.claim.id}`,
        type: 'lost_found',
        title: `New Item Claim · ${res.report.itemName}`,
        description: `${res.claim.claimantName} (${res.claim.claimantRole}) submitted a claim for "${res.report.itemName}".`,
        targetRoles: ['Admin']
      }),
      createNotificationRecord({
        dedupeKey: `lf-claim-reporter-${res.claim.id}`,
        type: 'lost_found',
        title: `Claim Received · ${res.report.itemName}`,
        description: `Someone submitted a claim for "${res.report.itemName}". Admin is verifying the claim safely.`,
        targetRoles: [res.report.reporterRole],
        targetEmails: [res.report.reporterEmail]
      })
    ]);

    notify('Claim submitted for Admin verification.');
    return { ok: true, claim: res.claim };
  };

  const reviewLostFoundClaim = (claimId, decision) => {
    const verified = validateStoredSession(user);
    const res = reviewLostFoundClaimAction({
      claimId,
      decision,
      existingClaims: lostFoundClaims,
      existingReports: lostFoundReports,
      actorUser: verified
    });
    if (!res.ok) {
      notify(res.error);
      return res;
    }

    persistLostFoundClaims(res.nextClaims);
    persistLostFoundReports(res.nextReports);
    syncDbWrite(
      Promise.all([
        upsertRows('lost_found_claims', [dbMappers.lfClaimToDb(res.claim)], 'id'),
        res.report ? upsertRows('lost_found_reports', [dbMappers.lfReportToDb(res.report)], 'id') : Promise.resolve({ ok: true })
      ]).then(([r1, r2]) => (r1.ok ? r2 : r1))
    );

    const itemTitle = res.report?.itemName || 'Lost & Found item';
    const notes = [
      createNotificationRecord({
        dedupeKey: `lf-claim-dec-${claimId}-${decision}`,
        type: 'lost_found',
        title: `Claim ${decision} · ${itemTitle}`,
        description: decision === 'Approved'
          ? `Your claim for "${itemTitle}" was approved! The item is marked Recovered.`
          : `Your claim for "${itemTitle}" was rejected by Admin.`,
        targetRoles: [res.claim.claimantRole],
        targetEmails: [res.claim.claimantEmail]
      })
    ];
    if (res.report && decision === 'Approved') {
      notes.push(
        createNotificationRecord({
          dedupeKey: `lf-claim-rep-recovered-${res.report.id}-${claimId}`,
          type: 'lost_found',
          title: `Item Recovered · ${itemTitle}`,
          description: `Claim verified for "${itemTitle}". Case marked Recovered.`,
          targetRoles: [res.report.reporterRole],
          targetEmails: [res.report.reporterEmail]
        })
      );
    }
    pushNotifications(notes);
    notify(`Claim ${decision.toLowerCase()}.`);
    return { ok: true };
  };

  const saveExamHall = (draft) => {
    const verified = validateStoredSession(user);
    const res = validateExamHall({ draft, existingHalls: examHalls, actorUser: verified });
    if (!res.ok) return res;
    persistExamHalls(res.nextHalls);
    syncDbWrite(upsertRows('exam_halls', [dbMappers.examHallToDb(res.hall)], 'id'));
    notify(res.isEditing ? `Updated Hall ${res.hall.hallNumber}.` : `Added Examination Hall ${res.hall.hallNumber}.`);
    return res;
  };

  const requestDeleteExamHall = (hall) => {
    if (!requireAdminRole('remove examination halls')) return;
    const activeSeatCount = examAllocations.filter(a => a.hallId === hall.id).length;
    setConfirmDialog({
      title: 'Remove Examination Hall',
      message: activeSeatCount > 0
        ? `Hall ${hall.hallNumber} (${hall.name}) currently holds ${activeSeatCount} allocated seat(s). Removing it will clear those seat assignments and require re-allocation. Continue?`
        : `Are you sure you want to remove Examination Hall ${hall.hallNumber} (${hall.name})?`,
      confirmLabel: 'Remove hall',
      onConfirm: () => {
        const nextHalls = examHalls.filter(h => h.id !== hall.id);
        persistExamHalls(nextHalls);
        if (activeSeatCount > 0) {
          const affectedExamIds = new Set(examAllocations.filter(a => a.hallId === hall.id).map(a => a.examId));
          const nextAllocs = examAllocations.filter(a => a.hallId !== hall.id);
          persistExamAllocations(nextAllocs);
          persistExams(exams.map(ex => {
            if (!affectedExamIds.has(ex.id)) return ex;
            const remainingForExam = nextAllocs.filter(a => a.examId === ex.id);
            const totalEligible = (ex.eligibleStudentIds || []).length;
            const remainingUnallocated = Math.max(0, totalEligible - remainingForExam.length);
            return {
              ...ex,
              allocationStatus: remainingForExam.length === 0 ? 'Pending' : (remainingUnallocated > 0 ? 'Partial' : 'Allocated'),
              allocationSummary: ex.allocationSummary
                ? {
                    ...ex.allocationSummary,
                    totalAllocated: remainingForExam.length,
                    totalSeatsOccupied: remainingForExam.length,
                    unallocatedCount: remainingUnallocated
                  }
                : undefined
            };
          }));
        }
        persistInvigilation(invigilationAssignments.filter(a => a.hallId !== hall.id));
        syncDbWrite(
          deleteWhere('exam_allocations', { hall_id: String(hall.id) })
            .then(() => deleteWhere('exam_invigilation_assignments', { hall_id: String(hall.id) }))
            .then(() => deleteRow('exam_halls', String(hall.id), 'id'))
        );
        setConfirmDialog(null);
        notify(`Hall ${hall.hallNumber} removed.`);
      }
    });
  };

  const saveExamRecord = (draft) => {
    const verified = validateStoredSession(user);
    const res = validateExamRecord({
      draft,
      existingExams: exams,
      actorUser: verified,
      subjectsList: subjects
    });
    if (!res.ok) return res;

    // Sync any existing allocations if eligibleStudentIds changed & recalculate occupancy/summary
    const eligibleSet = new Set(res.exam.eligibleStudentIds || []);
    const nextAllocs = examAllocations.filter(
      a => a.examId !== res.exam.id || eligibleSet.has(a.studentId)
    );
    const allocsForThisExam = nextAllocs.filter(a => a.examId === res.exam.id);
    const syncedExam = buildUpdatedExamAfterMutation({
      exam: res.exam,
      examAllocs: allocsForThisExam,
      allExams: res.nextExams,
      halls: examHalls,
      allAllocations: nextAllocs
    });
    const finalExams = res.nextExams.map(ex => (ex.id === syncedExam.id ? syncedExam : ex));

    persistExamAllocations(nextAllocs);
    persistExams(finalExams);
    syncDbWrite(
      upsertRows('examinations', [dbMappers.examToDb(syncedExam)], 'id').then((r) => {
        if (!r.ok) return r;
        return deleteWhere('exam_allocations', { exam_id: String(syncedExam.id) }).then(() =>
          allocsForThisExam.length > 0
            ? upsertRows('exam_allocations', allocsForThisExam.map(dbMappers.examAllocToDb), 'id')
            : { ok: true }
        );
      })
    );
    notify(res.isEditing ? `Updated "${syncedExam.name}".` : `Scheduled examination "${syncedExam.name}".`);
    return { ...res, exam: syncedExam, nextExams: finalExams };
  };

  const reassignStudentSeat = ({ examId, studentId, targetHallId, targetRow, targetCol }) => {
    const verified = validateStoredSession(user);
    const res = reassignStudentExamSeat({
      examId,
      studentId,
      targetHallId,
      targetRow,
      targetCol,
      allExams: exams,
      halls: examHalls,
      allAllocations: examAllocations,
      actorUser: verified
    });
    if (!res.ok) return res;

    persistExamAllocations(res.nextAllAllocations);
    persistExams(res.nextExams);
    syncDbWrite(
      Promise.all([
        upsertRows('exam_allocations', [dbMappers.examAllocToDb(res.allocation)], 'id'),
        upsertRows('examinations', [dbMappers.examToDb(res.exam)], 'id')
      ]).then(([r1, r2]) => (r1.ok ? r2 : r1))
    );

    const alloc = res.allocation;
    const stu = students.find(s => s.id === alloc.studentId);
    pushNotifications([
      createNotificationRecord({
        dedupeKey: `exam-move-${makeUniqueId('mv')}`,
        type: 'exam',
        title: `Seat Updated · ${alloc.examName}`,
        description: `Your examination seat was updated to ${alloc.building}, Hall ${alloc.hallNumber} (${alloc.hallName}) · Row ${alloc.row}, Col ${alloc.col}, Seat ${alloc.seatNumber}.`,
        targetRoles: ['Student'],
        targetEmails: stu?.email ? [stu.email] : undefined,
        targetDepartment: alloc.department,
        targetBatch: alloc.batch
      })
    ]);
    notify(`Updated seat for ${alloc.studentName} to Hall ${alloc.hallNumber} (${alloc.seatNumber}).`);
    return res;
  };

  const requestRemoveStudentFromExam = (exam, allocOrStudent) => {
    if (!requireAdminRole('remove students from examinations')) return;
    const studentId = allocOrStudent.studentId || allocOrStudent.id;
    const studentName = allocOrStudent.studentName || allocOrStudent.name || 'this student';
    setConfirmDialog({
      title: 'Remove Student From Examination',
      message: `Remove ${studentName} from "${exam.name}"? Any assigned seat will be freed and hall occupancy recalculated immediately.`,
      confirmLabel: 'Remove student',
      onConfirm: () => {
        const res = removeStudentFromExamination({
          examId: exam.id,
          studentId,
          allExams: exams,
          halls: examHalls,
          allAllocations: examAllocations,
          actorUser: validateStoredSession(user)
        });
        setConfirmDialog(null);
        if (!res.ok) {
          notify(res.error);
          return;
        }
        persistExamAllocations(res.nextAllAllocations);
        persistExams(res.nextExams);
        syncDbWrite(
          Promise.all([
            deleteWhere('exam_allocations', { exam_id: String(exam.id), student_id: String(studentId) }),
            upsertRows('examinations', [dbMappers.examToDb(res.exam)], 'id')
          ]).then(([r1, r2]) => (r1.ok ? r2 : r1))
        );
        notify(`Removed ${studentName}. Available hall seats recalculated.`);
      }
    });
  };

  const requestChangeExamStatus = (exam, nextStatus) => {
    if (!requireAdminRole('update examination status')) return;
    const isCancel = nextStatus === 'Cancelled';
    setConfirmDialog({
      title: isCancel ? 'Cancel Examination' : 'Mark Examination Completed',
      message: isCancel
        ? `Cancel "${exam.name}"? All allocated seats in examination halls will be released and marked available immediately.`
        : `Mark "${exam.name}" as Completed? Hall reservations for overlapping future scheduling will be released.`,
      confirmLabel: isCancel ? 'Cancel Exam & Free Seats' : 'Mark Completed',
      onConfirm: () => {
        const res = updateExaminationLifecycleStatus({
          examId: exam.id,
          nextStatus,
          allExams: exams,
          halls: examHalls,
          allAllocations: examAllocations,
          actorUser: validateStoredSession(user)
        });
        setConfirmDialog(null);
        if (!res.ok) {
          notify(res.error);
          return;
        }
        persistExamAllocations(res.nextAllAllocations);
        persistExams(res.nextExams);
        syncDbWrite(
          Promise.all([
            upsertRows('examinations', [dbMappers.examToDb(res.exam)], 'id'),
            isCancel ? deleteWhere('exam_allocations', { exam_id: String(exam.id) }) : Promise.resolve({ ok: true }),
            isCancel ? deleteWhere('exam_invigilation_assignments', { exam_id: String(exam.id) }) : Promise.resolve({ ok: true })
          ]).then(([r1]) => r1)
        );

        const notes = [];
        if (isCancel && res.removedAllocations?.length > 0) {
          const runToken = makeUniqueId('cancel');
          res.removedAllocations.forEach(alloc => {
            const stu = students.find(s => s.id === alloc.studentId);
            notes.push(
              createNotificationRecord({
                dedupeKey: `exam-cancel-${runToken}-${alloc.studentId}`,
                type: 'exam_warning',
                title: `Examination Cancelled · ${exam.name}`,
                description: `${exam.subjectName} (${exam.date}) has been cancelled. Your seat assignment in Hall ${alloc.hallNumber} has been released.`,
                targetRoles: ['Student'],
                targetEmails: stu?.email ? [stu.email] : undefined,
                targetDepartment: alloc.department,
                targetBatch: alloc.batch
              })
            );
          });
        }
        if (isCancel) {
          const cancelledDuties = invigilationAssignments.filter(a => a.examId === exam.id);
          if (cancelledDuties.length > 0) {
            persistInvigilation(invigilationAssignments.filter(a => a.examId !== exam.id));
            const dutyCancelToken = makeUniqueId('invcancel');
            cancelledDuties.forEach(d => {
              notes.push(
                createNotificationRecord({
                  dedupeKey: `invig-cancel-${dutyCancelToken}-${d.id}`,
                  type: 'exam_warning',
                  title: `Invigilation Duty Cancelled · ${exam.name}`,
                  description: `Your invigilation duty in Hall ${d.hallNumber} (${d.hallName}) on ${exam.date} (${exam.startTime}–${exam.endTime}) has been cancelled.`,
                  targetRoles: ['Faculty'],
                  targetEmails: d.facultyAllEmails?.length ? d.facultyAllEmails : (d.facultyEmail ? [d.facultyEmail] : undefined)
                })
              );
            });
            appendInvigilationHistory({
              action: 'Duties Cancelled (Exam Cancelled)',
              examId: exam.id,
              examName: exam.name,
              hallNumber: 'All',
              details: `Released ${cancelledDuties.length} invigilation duty assignment(s).`,
              actor: validateStoredSession(user)?.name || 'Admin'
            });
          }
        }
        if (notes.length > 0) pushNotifications(notes);
        notify(isCancel ? `"${exam.name}" cancelled and seats released.` : `"${exam.name}" marked as Completed.`);
      }
    });
  };

  const requestDeleteExam = (exam) => {
    if (!requireAdminRole('delete examinations')) return;
    setConfirmDialog({
      title: 'Delete Examination',
      message: `Delete "${exam.name}" (${exam.date}) and any associated hall seating allocations?`,
      confirmLabel: 'Delete exam',
      onConfirm: () => {
        persistExams(exams.filter(e => e.id !== exam.id));
        persistExamAllocations(examAllocations.filter(a => a.examId !== exam.id));
        persistInvigilation(invigilationAssignments.filter(a => a.examId !== exam.id));
        syncDbWrite(deleteRow('examinations', String(exam.id), 'id'));
        setConfirmDialog(null);
        notify(`Deleted "${exam.name}".`);
      }
    });
  };

  const executeExamAllocation = (examId, verifiedAdmin) => {
    const targetExam = exams.find(e => e.id === examId);
    if (!targetExam) {
      notify('Examination not found.');
      return;
    }
    setExamAllocating(true);
    window.setTimeout(() => {
      const res = allocateStudentsToExamHalls({
        exam: targetExam,
        allExams: exams,
        halls: examHalls,
        allAllocations: examAllocations,
        studentsList: students,
        actorUser: verifiedAdmin
      });
      setExamAllocating(false);
      if (!res.ok) {
        if (res.insufficientCapacity && res.capacityCheck) {
          const cap = res.capacityCheck;
          pushNotifications([
            createNotificationRecord({
              dedupeKey: `exam-cap-${makeUniqueId('cap')}-${targetExam.id}`,
              type: 'exam_warning',
              title: `Insufficient Hall Capacity · ${targetExam.name}`,
              description: `Eligible students: ${cap.totalEligible} | Available seats: ${cap.totalAvailableSeats} | Shortage: ${cap.seatShortage}. ${res.error}`,
              targetRoles: ['Admin']
            })
          ]);
        }
        notify(res.error || 'Unable to complete examination hall allocation.');
        return;
      }

      persistExamAllocations(res.nextAllAllocations);
      persistExams(res.nextExams);
      syncDbWrite(
        upsertRows('examinations', [dbMappers.examToDb(res.exam)], 'id').then((r) => {
          if (!r.ok) return r;
          return deleteWhere('exam_allocations', { exam_id: String(targetExam.id) }).then(() =>
            upsertRows('exam_allocations', res.allocationsForExam.map(dbMappers.examAllocToDb), 'id')
          );
        })
      );

      const runToken = makeUniqueId('alloc');
      const notes = [];
      res.allocationsForExam.forEach((alloc) => {
        const stu = students.find(s => s.id === alloc.studentId);
        notes.push(
          createNotificationRecord({
            dedupeKey: `exam-seat-${runToken}-${alloc.examId}-${alloc.studentId}`,
            type: 'exam',
            title: `Exam Seat Allocated · ${targetExam.name}`,
            description: `${targetExam.subjectName} (${targetExam.subjectCode}) on ${targetExam.date} (${targetExam.startTime}–${targetExam.endTime}) · ${alloc.building || 'Academic Block A'}, Hall ${alloc.hallNumber} (${alloc.hallName}) · Row ${alloc.row}, Col ${alloc.col}, Seat ${alloc.seatNumber}.`,
            targetRoles: ['Student'],
            targetEmails: stu?.email ? [stu.email] : undefined,
            targetDepartment: alloc.department,
            targetBatch: alloc.batch
          })
        );
      });

      if (res.summary.sameSectionConflictCount > 0) {
        notes.push(
          createNotificationRecord({
            dedupeKey: `exam-sec-warn-${runToken}-${targetExam.id}`,
            type: 'exam_warning',
            title: `Section Separation Warning · ${targetExam.name}`,
            description: res.summary.separationWarning,
            targetRoles: ['Admin']
          })
        );
      }

      if (notes.length > 0) pushNotifications(notes);

      if (res.summary.sameSectionConflictCount === 0) {
        notify('Examination Hall Allocation Completed Successfully!');
      } else {
        notify(`Allocation saved with ${res.summary.sameSectionConflictCount} unavoidable same-section adjacent pair(s). Review warning banner.`);
      }
    }, 450);
  };

  const runExamAllocation = (examId, skipConfirm = false) => {
    const verified = validateStoredSession(user);
    if (!verified || verified.role !== 'Admin') {
      notify('Permission denied: only administrators can allocate examination halls.');
      return { ok: false, error: 'Permission denied' };
    }
    const targetExam = exams.find(e => e.id === examId);
    if (!targetExam) {
      notify('Examination not found.');
      return { ok: false, error: 'Not found' };
    }
    const hasExisting = examAllocations.some(a => a.examId === examId);
    if (hasExisting && !skipConfirm) {
      setConfirmDialog({
        title: 'Regenerate Hall Allocation',
        message: `"${targetExam.name}" already has allocated seats. Regenerating will replace existing seat assignments for all students in this examination. Continue?`,
        confirmLabel: 'Regenerate Allocation',
        onConfirm: () => {
          setConfirmDialog(null);
          executeExamAllocation(examId, verified);
        }
      });
      return { ok: true, pendingConfirmation: true };
    }
    executeExamAllocation(examId, verified);
    return { ok: true };
  };

  const openAutoAssignFacultyPreview = (preserveManual = true) => {
    const verified = validateStoredSession(user);
    const plan = planAutomaticFacultyAssignments({
      exams,
      examHalls,
      examAllocations,
      people,
      existingAssignments: invigilationAssignments,
      studentsPerInvigilator: invigilatorRatio,
      preserveManual,
      actorUser: verified
    });
    if (!plan.ok) {
      notify(plan.error);
      return plan;
    }
    setInvigilationPreview(plan);
    return plan;
  };

  const applyInvigilationPreview = (planToApply) => {
    const verified = validateStoredSession(user);
    if (!verified || verified.role !== 'Admin') {
      notify('Permission denied: only administrators can apply invigilation assignments.');
      return { ok: false };
    }
    if (!planToApply?.ok) return { ok: false };

    persistInvigilation(planToApply.proposedAssignments);
    syncDbWrite(
      Promise.all(
        planToApply.slotPreviews.map(s => deleteWhere('exam_invigilation_assignments', { exam_id: String(s.exam.id), hall_id: String(s.hall.id) }))
      ).then(() =>
        planToApply.proposedAssignments.length > 0
          ? upsertRows('exam_invigilation_assignments', planToApply.proposedAssignments.map(dbMappers.invigToDb), 'id')
          : { ok: true }
      )
    );
    setInvigilationPreview(null);

    const runToken = makeUniqueId('inv');
    const notes = planToApply.addedAssignments.map(d =>
      createNotificationRecord({
        dedupeKey: `invig-auto-${runToken}-${d.id}`,
        type: 'exam',
        title: `Invigilation Duty Assigned · ${d.examName}`,
        description: `${d.subjectCode} (${d.subjectName}) on ${d.date} · Report by ${d.reportingTime} (Exam ${d.startTime}–${d.endTime}) · ${d.building}, Hall ${d.hallNumber} (${d.hallName}) · ${d.studentCount} students (${d.roleLabel}).`,
        targetRoles: ['Faculty'],
        targetEmails: d.facultyAllEmails?.length ? d.facultyAllEmails : (d.facultyEmail ? [d.facultyEmail] : undefined)
      })
    );

    if (planToApply.shortages.length > 0) {
      notes.push(
        createNotificationRecord({
          dedupeKey: `invig-shortage-${runToken}`,
          type: 'exam_warning',
          title: `Invigilator Staffing Shortage (${planToApply.shortages.length} hall slot${planToApply.shortages.length === 1 ? '' : 's'})`,
          description: planToApply.shortages
            .map(s => `${s.examName} · ${s.hallLabel} (${s.assigned}/${s.required} assigned, ${s.shortage} short)`)
            .join('; '),
          targetRoles: ['Admin']
        })
      );
    }

    if (notes.length > 0) pushNotifications(notes);

    appendInvigilationHistory({
      action: planToApply.preserveManual ? 'Auto Assign Faculty' : 'Regenerate All Assignments',
      examId: 'ALL',
      examName: `${planToApply.slotPreviews.length} Hall Slot(s)`,
      hallNumber: 'Multiple',
      details: `Assigned ${planToApply.addedAssignments.length} invigilator slot(s) at 1:${planToApply.studentsPerInvigilator} ratio${planToApply.shortages.length ? ` (${planToApply.shortages.length} shortage notice)` : ''}.`,
      actor: verified.name
    });

    if (planToApply.shortages.length > 0) {
      notify(`Applied ${planToApply.addedAssignments.length} invigilator assignment(s). ${planToApply.shortages.length} hall(s) have staffing shortages.`);
    } else {
      notify('Faculty Invigilation Assignments Applied Successfully!');
    }
    return { ok: true };
  };

  const assignManualInvigilator = (payload) => {
    const verified = validateStoredSession(user);
    const res = assignManualInvigilatorAction({
      ...payload,
      exams,
      examHalls,
      examAllocations,
      people,
      existingAssignments: invigilationAssignments,
      studentsPerInvigilator: invigilatorRatio,
      actorUser: verified
    });
    if (!res.ok) return res;

    persistInvigilation(res.nextAssignments);
    syncDbWrite(upsertRows('exam_invigilation_assignments', [dbMappers.invigToDb(res.duty)], 'id'));
    const d = res.duty;
    const notes = [
      createNotificationRecord({
        dedupeKey: `invig-man-${makeUniqueId('im')}`,
        type: 'exam',
        title: res.replacedDuty ? `Invigilation Duty Updated · ${d.examName}` : `Invigilation Duty Assigned · ${d.examName}`,
        description: `${d.subjectCode} on ${d.date} · Report by ${d.reportingTime} (Exam ${d.startTime}–${d.endTime}) · ${d.building}, Hall ${d.hallNumber} (${d.hallName}) · ${d.studentCount} students.`,
        targetRoles: ['Faculty'],
        targetEmails: d.facultyAllEmails?.length ? d.facultyAllEmails : (d.facultyEmail ? [d.facultyEmail] : undefined)
      })
    ];
    if (res.replacedDuty && res.replacedDuty.facultyName !== d.facultyName) {
      const oldD = res.replacedDuty;
      notes.push(
        createNotificationRecord({
          dedupeKey: `invig-rep-${makeUniqueId('ir')}`,
          type: 'exam_warning',
          title: `Invigilation Duty Reassigned · ${oldD.examName}`,
          description: `Your invigilation duty in Hall ${oldD.hallNumber} on ${oldD.date} (${oldD.startTime}–${oldD.endTime}) was reassigned by Admin.`,
          targetRoles: ['Faculty'],
          targetEmails: oldD.facultyAllEmails?.length ? oldD.facultyAllEmails : (oldD.facultyEmail ? [oldD.facultyEmail] : undefined)
        })
      );
    }
    pushNotifications(notes);

    appendInvigilationHistory({
      action: res.replacedDuty ? 'Faculty Duty Changed' : 'Manual Invigilator Added',
      examId: d.examId,
      examName: d.examName,
      hallNumber: d.hallNumber,
      details: res.replacedDuty
        ? `${res.replacedDuty.facultyName} → ${d.facultyName} in Hall ${d.hallNumber}.`
        : `Assigned ${d.facultyName} (${d.roleLabel}) to Hall ${d.hallNumber}.`,
      actor: verified.name
    });
    notify(`${d.facultyName} assigned to Hall ${d.hallNumber}.`);
    return res;
  };

  const requestRemoveInvigilator = (duty) => {
    if (!requireAdminRole('remove invigilator assignments')) return;
    setConfirmDialog({
      title: 'Remove Invigilator Duty',
      message: `Remove ${duty.facultyName} from Hall ${duty.hallNumber} (${duty.examName} on ${duty.date})?`,
      confirmLabel: 'Remove Duty',
      onConfirm: () => {
        persistInvigilation(invigilationAssignments.filter(a => a.id !== duty.id));
        syncDbWrite(deleteRow('exam_invigilation_assignments', String(duty.id), 'id'));
        setConfirmDialog(null);
        pushNotifications([
          createNotificationRecord({
            dedupeKey: `invig-rm-${makeUniqueId('irm')}`,
            type: 'exam_warning',
            title: `Invigilation Duty Removed · ${duty.examName}`,
            description: `Your invigilation duty for Hall ${duty.hallNumber} (${duty.hallName}) on ${duty.date} (${duty.startTime}–${duty.endTime}) was removed by Admin.`,
            targetRoles: ['Faculty'],
            targetEmails: duty.facultyAllEmails?.length ? duty.facultyAllEmails : (duty.facultyEmail ? [duty.facultyEmail] : undefined)
          })
        ]);
        appendInvigilationHistory({
          action: 'Invigilator Removed',
          examId: duty.examId,
          examName: duty.examName,
          hallNumber: duty.hallNumber,
          details: `Removed ${duty.facultyName} from Hall ${duty.hallNumber}.`,
          actor: validateStoredSession(user)?.name || 'Admin'
        });
        notify(`Removed ${duty.facultyName} from Hall ${duty.hallNumber}.`);
      }
    });
  };

  const route = parseRoute(pathname);
  const verifiedUser = validateStoredSession(user);

  if (passwordRecoveryOpen) {
    return (
      <>
        <PasswordResetModal
          onSubmit={completePasswordRecovery}
          onClose={() => setPasswordRecoveryOpen(false)}
        />
        {toast && <div className="toast"><CheckCircle2 size={17} />{toast}</div>}
      </>
    );
  }

  if (authInitializing && route.view === 'dashboard') {
    return (
      <div className="modal-backdrop" style={{ background: '#f8fafc' }} role="status" aria-live="polite">
        <div className="modal exam-loading-modal">
          <Loader2 size={28} className="spin-icon" />
          <b>Verifying JCET Session...</b>
          <p>Checking your authenticated Supabase profile and role permissions.</p>
        </div>
      </div>
    );
  }

  if (route.view === 'login' && PORTAL_CONFIG[route.portal]) {
    return (
      <PortalLoginPage
        config={PORTAL_CONFIG[route.portal]}
        onSubmit={(id, pwd, remember) => authenticatePortal(route.portal, id, pwd, remember)}
        onRegister={route.portal === 'student' ? (payload) => registerPortalAccount(route.portal, payload) : null}
        onResetPassword={(id) => resetPortalPassword(route.portal, id)}
        supabaseConfigured={dbStatus.configured}
        onBack={() => navigatePath('/', false)}
      />
    );
  }

  if (route.view === 'landing' || !verifiedUser) {
    return (
      <RoleLandingPage
        onSelectPortal={(portalKey) => navigatePath(LOGIN_PATHS[portalKey], false)}
        activeUser={verifiedUser}
        onContinueDashboard={() => verifiedUser && navigatePath(ROLE_PATHS[verifiedUser.role], false)}
        onLogout={logout}
        supabaseConfigured={dbStatus.configured}
      />
    );
  }

  const isAdmin = verifiedUser.role === 'Admin';
  const isFaculty = verifiedUser.role === 'Faculty';
  const isStudent = verifiedUser.role === 'Student';

  const userNotifications = notifications.filter(n => isNotificationRelevant(n, verifiedUser, students));
  const unreadNotifCount = userNotifications.filter(
    n => !(n.readBy || []).some(em => em.toLowerCase() === verifiedUser.email.toLowerCase())
  ).length;

  const userAnnouncements = announcements.filter(a =>
    isAnnouncementVisibleToUser(a, verifiedUser, students, subjects, events)
  );
  const unreadAnnouncementCount = userAnnouncements.filter(
    a => !(a.readBy || []).some(em => em.toLowerCase() === verifiedUser.email.toLowerCase())
  ).length;

  const overdueTasksCount = tasks.filter(t => getEffectiveTaskStatus(t) === 'Overdue').length;
  const pendingLostFoundCount = lostFoundReports.filter(r => r.status === 'Pending Approval' || r.status === 'Claim Requested').length;

  const nav = isAdmin
    ? [
        {
          section: 'WORKSPACE',
          items: [
            { name: 'Overview', label: 'Dashboard', icon: LayoutDashboard },
            { name: 'Timetable', label: 'Timetable', icon: CalendarDays },
            { name: 'Schedule builder', label: 'Schedule builder', icon: WandSparkles }
          ]
        },
        {
          section: 'MANAGEMENT',
          items: [
            { name: 'People', label: 'People', icon: Users },
            { name: 'Subjects', label: 'Subjects', icon: BookOpen },
            { name: 'Classrooms', label: 'Classrooms', icon: DoorOpen },
            { name: 'Attendance', label: 'Student Attendance', icon: ClipboardCheck },
            { name: 'Examination Management', label: 'Examination Management', icon: Award },
            { name: 'Academic Tasks', label: 'Academic Tasks', icon: ListChecks, badge: overdueTasksCount },
            { name: 'Announcements', label: 'Announcements', icon: Megaphone, badge: unreadAnnouncementCount },
            { name: 'Lost & Found', label: 'Lost & Found', icon: PackageSearch, badge: pendingLostFoundCount }
          ]
        },
        {
          section: 'INSIGHTS',
          items: [
            { name: 'Notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount },
            { name: 'Reports', label: 'Reports', icon: BarChart3 }
          ]
        }
      ]
    : isFaculty
      ? [
          {
            section: 'FACULTY PORTAL',
            items: [
              { name: 'Overview', label: 'Dashboard', icon: LayoutDashboard },
              { name: 'Timetable', label: 'My Timetable', icon: CalendarDays },
              { name: 'Attendance', label: 'Student Attendance', icon: ClipboardCheck },
              { name: 'Examinations', label: 'Examinations', icon: Award },
              { name: 'My Examination Duties', label: 'My Examination Duties', icon: UserCheck },
              { name: 'Academic Tasks', label: 'Academic Tasks', icon: ListChecks },
              { name: 'Announcements', label: 'Announcements', icon: Megaphone, badge: unreadAnnouncementCount },
              { name: 'Lost & Found', label: 'Lost & Found', icon: PackageSearch },
              { name: 'Notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount }
            ]
          }
        ]
      : [
          {
            section: 'STUDENT PORTAL',
            items: [
              { name: 'Overview', label: 'Dashboard', icon: LayoutDashboard },
              { name: 'Timetable', label: 'My Timetable', icon: CalendarDays },
              { name: 'Attendance', label: 'My Attendance', icon: ClipboardCheck },
              { name: 'My Examination Details', label: 'My Examination Details', icon: Award },
              { name: 'Announcements', label: 'Announcements', icon: Megaphone, badge: unreadAnnouncementCount },
              { name: 'Lost & Found', label: 'Lost & Found', icon: PackageSearch },
              { name: 'Notifications', label: 'Notifications', icon: Bell, badge: unreadNotifCount }
            ]
          }
        ];

  const visibleNav = ROLE_ALLOWED_PAGES[verifiedUser.role] || ['Overview'];
  const safeActive = visibleNav.includes(active) ? active : 'Overview';
  const activeLabel = nav.flatMap(g => g.items).find(i => i.name === safeActive)?.label || safeActive;

  const currentStudentProfile = isStudent
    ? students.find(
        s =>
          (verifiedUser.email && s.email?.toLowerCase() === verifiedUser.email.toLowerCase()) ||
          (verifiedUser.usn && s.usn?.toLowerCase() === verifiedUser.usn.toLowerCase())
      ) || {
        id: verifiedUser.id || `STU-${verifiedUser.email}`,
        name: verifiedUser.name,
        usn: verifiedUser.usn || 'Unassigned',
        email: verifiedUser.email,
        department: verifiedUser.department || 'Electronics',
        section: verifiedUser.section || 'A',
        batch: verifiedUser.batch || 'ECE-A',
        semester: verifiedUser.semester || 'Semester 3'
      }
    : null;

  const filteredEvents = events.filter(e =>
    verifiedUser.role === 'Faculty'
      ? e.faculty === verifiedUser.name
      : verifiedUser.role === 'Student'
        ? e.batch === (currentStudentProfile?.batch || 'ECE-A')
        : true
  );
  const filteredSubjects = verifiedUser.role === 'Faculty'
    ? subjects.filter(s => s.faculty === verifiedUser.name)
    : subjects;
  const conflicts = findConflicts(events);
  const conflictingEventIds = new Set(conflicts.flatMap(c => c.eventIds));

  return (
    <div className={dark ? 'app dark' : 'app'}>
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><CalendarCheck size={21} /></div>
          <div><strong>smarttime</strong><span>JCET ACADEMIC SUITE</span></div>
          <button className="mobile-close" onClick={() => setMobileOpen(false)}><X /></button>
        </div>
        <div className="workspace-switch" title="Jain College of Engineering and Technology (JCET)">
          <div className="workspace-icon">J</div>
          <div><b>JCET</b><small>{verifiedUser.role} workspace</small></div>
          <ChevronDown size={15} />
        </div>
        {nav.map(group => {
          const items = group.items.filter(item => visibleNav.includes(item.name));
          if (!items.length) return null;
          return (
            <div className="nav-group" key={group.section}>
              <div className="nav-label">{group.section}</div>
              {items.map(item => (
                <button
                  key={item.name}
                  className={`nav-item ${safeActive === item.name ? 'selected' : ''}`}
                  onClick={() => selectSection(item.name)}
                >
                  <item.icon size={18} />
                  <span>{item.label}</span>
                  {item.name === 'Schedule builder' && <span className="new-pill">NEW</span>}
                  {item.badge > 0 && <span className="nav-count-pill">{item.badge}</span>}
                </button>
              ))}
            </div>
          );
        })}
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><Sparkles size={17} /></div>
            <b>Need a hand?</b>
            <p>Explore the SmartTime quick guide to get started.</p>
            <button onClick={() => notify('Quick guide: select a section from the left navigation.')}>
              Open quick guide <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="profile">
            <div className="avatar">{verifiedUser.initials}</div>
            <div className="profile-info"><b>{verifiedUser.name}</b><small>{verifiedUser.role} account</small></div>
            <button className="sidebar-logout-btn" title="Logout" onClick={logout} aria-label="Logout">
              <LogOut size={15} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="top-left">
            <button className="mobile-menu" onClick={() => setMobileOpen(true)}><Menu /></button>
            <div className="breadcrumb">{verifiedUser.role} Workspace <span>/</span> <b>{activeLabel}</b></div>
          </div>
          <div className="top-actions">
            {dbStatus.configured && (
              <span
                className={`soft-badge ${verifiedUser.authProvider === 'supabase' && dbStatus.schemaReady ? 'good' : ''}`}
                title={dbStatus.error || (dbStatus.schemaReady ? 'Connected to Supabase PostgreSQL' : 'Supabase configured')}
              >
                <Database size={12} />
                {dbStatus.loading || dbStatus.syncing
                  ? 'Syncing...'
                  : verifiedUser.authProvider === 'supabase' && dbStatus.schemaReady
                    ? 'Supabase Live'
                    : verifiedUser.authProvider === 'supabase'
                      ? 'SQL Setup Pending'
                      : 'Session Unverified'}
              </span>
            )}
            <div className="searchbox">
              <Search size={16} />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search anything..." />
            </div>
            <button className="icon-btn" onClick={() => setDark(!dark)} title="Toggle theme">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <div className="notif-menu-wrap" ref={notifMenuRef}>
              <button
                type="button"
                className="icon-btn notification"
                onClick={() => setNotifMenuOpen(o => !o)}
                aria-label="Notifications"
                aria-expanded={notifMenuOpen}
                title="Notifications"
              >
                <Bell size={18} />
                {unreadNotifCount > 0 && <span className="notif-count-badge">{unreadNotifCount > 9 ? '9+' : unreadNotifCount}</span>}
              </button>
              {notifMenuOpen && (
                <div className="notif-dropdown" role="dialog" aria-label="Notifications panel">
                  <div className="notif-dropdown-head">
                    <div>
                      <b>Notifications</b>
                      <small>{unreadNotifCount} unread</small>
                    </div>
                    {unreadNotifCount > 0 && (
                      <button type="button" className="text-btn" onClick={markAllNotificationsRead}>
                        <CheckCheck size={13} /> Mark all read
                      </button>
                    )}
                  </div>
                  <div className="notif-dropdown-list">
                    {userNotifications.length === 0 ? (
                      <div className="notif-empty">No notifications yet.</div>
                    ) : (
                      userNotifications.slice(0, 6).map(n => {
                        const isRead = (n.readBy || []).some(em => em.toLowerCase() === verifiedUser.email.toLowerCase());
                        const dt = formatDateTimeLabel(n.timestamp);
                        return (
                          <div className={`notif-item ${isRead ? 'read' : 'unread'}`} key={n.id}>
                            <div className={`notif-type-icon type-${n.type}`}>
                              <NotificationTypeIcon type={n.type} size={15} />
                            </div>
                            <div className="notif-item-body">
                              <b>{n.title}</b>
                              <p>{n.description}</p>
                              <small>{dt.date}{dt.time ? ` · ${dt.time}` : ''}</small>
                            </div>
                            {!isRead && (
                              <button
                                type="button"
                                className="notif-mark-btn"
                                onClick={() => markNotificationRead(n.id)}
                                title="Mark as read"
                              >
                                <Check size={12} />
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div className="notif-dropdown-foot">
                    <button
                      type="button"
                      className="outline-btn full-btn"
                      onClick={() => {
                        setNotifMenuOpen(false);
                        selectSection('Notifications');
                      }}
                    >
                      <History size={13} /> View notification history
                    </button>
                  </div>
                </div>
              )}
            </div>
            <div className="profile-menu-wrap" ref={profileMenuRef}>
              <button
                type="button"
                className="top-profile-trigger"
                onClick={() => setProfileMenuOpen(o => !o)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                title={`${verifiedUser.name} (${verifiedUser.role})`}
              >
                <span className="top-avatar">{verifiedUser.initials}</span>
                <ChevronDown size={14} />
              </button>
              {profileMenuOpen && (
                <div className="profile-dropdown" role="menu">
                  <div className="profile-dropdown-head">
                    <b>{verifiedUser.name}</b>
                    <small>{verifiedUser.email}</small>
                    <span className="profile-role-chip">{verifiedUser.role} account</span>
                  </div>
                  <button
                    type="button"
                    className="profile-menu-item"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigatePath('/', false);
                    }}
                  >
                    <Compass size={14} />
                    <span>Portal landing page</span>
                  </button>
                  <button
                    type="button"
                    className="profile-menu-item danger"
                    role="menuitem"
                    onClick={logout}
                  >
                    <LogOut size={14} />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="page">
          {safeActive === 'Overview' && (
            <Overview
              user={verifiedUser}
              events={filteredEvents}
              conflicts={conflicts}
              conflictingEventIds={conflictingEventIds}
              setActive={selectSection}
              generate={generate}
              onEditTimetable={openFacultyEditTimetable}
              onEditClass={openEditClassModal}
              onResolveConflicts={openResolveConflictsModal}
            />
          )}
          {safeActive === 'Timetable' && (
            <Timetable
              events={filteredEvents}
              user={verifiedUser}
              conflicts={conflicts}
              conflictingEventIds={conflictingEventIds}
              editMode={timetableEditMode}
              setEditMode={setTimetableEditMode}
              onAdd={openAddClassModal}
              onEdit={openEditClassModal}
              onDelete={deleteClassEvent}
              onResolveConflicts={openResolveConflictsModal}
            />
          )}
          {safeActive === 'Schedule builder' && isAdmin && (
            <Builder events={events} generate={generate} conflicts={conflicts} setActive={selectSection} />
          )}
          {safeActive === 'People' && isAdmin && (
            <People
              people={people}
              profiles={profiles}
              facultyInvitations={facultyInvitations}
              currentAdminEmail={verifiedUser.email}
              query={query}
              onAdd={openAddModal}
              onDelete={deletePerson}
              onProvisionAccount={adminProvisionAccount}
              onToggleProfileStatus={adminToggleProfileStatus}
              onSendResetEmail={adminSendPasswordReset}
            />
          )}
          {safeActive === 'Subjects' && (isAdmin || verifiedUser.role === 'Faculty') && (
            <Subjects subjects={filteredSubjects} query={query} onAdd={openAddModal} isAdmin={isAdmin} user={verifiedUser} />
          )}
          {safeActive === 'Classrooms' && isAdmin && <Classrooms />}
          {safeActive === 'Attendance' && isFaculty && (
            <FacultyAttendanceView
              user={verifiedUser}
              subjects={subjects}
              events={events}
              students={students}
              records={attendanceRecords}
              onSaveAttendance={saveAttendanceBatch}
            />
          )}
          {safeActive === 'Attendance' && isStudent && (
            <StudentAttendanceView
              user={verifiedUser}
              student={currentStudentProfile}
              records={attendanceRecords}
              subjects={subjects}
            />
          )}
          {safeActive === 'Attendance' && isAdmin && (
            <AdminAttendanceView
              students={students}
              subjects={subjects}
              records={attendanceRecords}
              query={query}
            />
          )}
          {safeActive === 'Academic Tasks' && isAdmin && (
            <AcademicTasksAdminView
              tasks={tasks}
              subjects={subjects}
              query={query}
            />
          )}
          {safeActive === 'Academic Tasks' && isFaculty && (
            <AcademicTasksFacultyView
              user={verifiedUser}
              tasks={tasks}
              subjects={subjects}
              events={events}
              onSaveTask={saveAcademicTask}
            />
          )}
          {safeActive === 'Announcements' && (
            <AnnouncementsView
              user={verifiedUser}
              announcements={userAnnouncements}
              subjects={subjects}
              events={events}
              students={students}
              query={query}
              onSave={saveAnnouncement}
              onDelete={requestDeleteAnnouncement}
              onMarkRead={markAnnouncementRead}
            />
          )}
          {safeActive === 'Lost & Found' && (
            <LostFoundView
              user={verifiedUser}
              reports={lostFoundReports}
              claims={lostFoundClaims}
              query={query}
              onCreateReport={createLostFoundReport}
              onReviewReport={reviewLostFoundReport}
              onRemoveReport={requestRemoveLostFoundReport}
              onSubmitClaim={createLostFoundClaim}
              onReviewClaim={reviewLostFoundClaim}
            />
          )}
          {safeActive === 'Notifications' && (
            <NotificationsView
              user={verifiedUser}
              notifications={userNotifications}
              onMarkRead={markNotificationRead}
              onMarkAllRead={markAllNotificationsRead}
            />
          )}
          {safeActive === 'Examination Management' && isAdmin && (
            <AdminExaminationView
              exams={exams}
              examHalls={examHalls}
              examAllocations={examAllocations}
              students={students}
              subjects={subjects}
              people={people}
              invigilationAssignments={invigilationAssignments}
              invigilatorRatio={invigilatorRatio}
              invigilationHistory={invigilationHistory}
              query={query}
              examAllocating={examAllocating}
              onSaveExam={saveExamRecord}
              onDeleteExam={requestDeleteExam}
              onSaveHall={saveExamHall}
              onDeleteHall={requestDeleteExamHall}
              onRunAllocation={runExamAllocation}
              onReassignSeat={reassignStudentSeat}
              onRemoveStudent={requestRemoveStudentFromExam}
              onChangeExamStatus={requestChangeExamStatus}
              onUpdateInvigilatorRatio={persistInvigilatorRatio}
              onOpenAutoAssignFaculty={openAutoAssignFacultyPreview}
              onAssignManualInvigilator={assignManualInvigilator}
              onRemoveInvigilator={requestRemoveInvigilator}
              onNotify={notify}
            />
          )}
          {safeActive === 'Examinations' && isFaculty && (
            <FacultyExaminationView
              user={verifiedUser}
              exams={exams}
              examHalls={examHalls}
              examAllocations={examAllocations}
              subjects={subjects}
              people={people}
              query={query}
            />
          )}
          {safeActive === 'My Examination Duties' && isFaculty && (
            <FacultyDutiesView
              user={verifiedUser}
              exams={exams}
              examHalls={examHalls}
              examAllocations={examAllocations}
              invigilationAssignments={invigilationAssignments}
            />
          )}
          {safeActive === 'My Examination Details' && isStudent && (
            <StudentExaminationView
              user={verifiedUser}
              student={currentStudentProfile}
              exams={exams}
              examHalls={examHalls}
              examAllocations={examAllocations}
            />
          )}
          {safeActive === 'Reports' && isAdmin && (
            <Reports
              events={events}
              conflicts={conflicts}
              dbStatus={dbStatus}
              user={verifiedUser}
              onRefreshDb={() => hydrateFromSupabase(verifiedUser)}
              onMigrateToSupabase={handleMigrateLocalToSupabase}
            />
          )}
        </div>
      </main>
      {examAllocating && (
        <div className="modal-backdrop" role="status" aria-live="polite">
          <div className="modal exam-loading-modal">
            <Loader2 size={28} className="spin-icon" />
            <b>Allocating students to examination halls...</b>
            <p>Balancing departments, separating consecutive roll numbers, and checking overlapping exam schedules.</p>
          </div>
        </div>
      )}
      {invigilationPreview && isAdmin && (
        <InvigilationPreviewModal
          plan={invigilationPreview}
          onTogglePreserve={(nextVal) => openAutoAssignFacultyPreview(nextVal)}
          onClose={() => setInvigilationPreview(null)}
          onConfirm={() => applyInvigilationPreview(invigilationPreview)}
        />
      )}
      {showAdd && isAdmin && (
        <AddModal
          type={safeActive}
          onClose={() => setShowAdd(false)}
          onPerson={addPerson}
          onSubject={addSubject}
        />
      )}
      {classModal && (isAdmin || verifiedUser.role === 'Faculty') && (
        <ClassEventModal
          user={verifiedUser}
          initialEvent={classModal.event}
          onClose={() => setClassModal(null)}
          onSave={saveClassEvent}
          onDelete={deleteClassEvent}
        />
      )}
      {resolutionPreview && (isAdmin || isFaculty) && (
        <ConflictResolutionModal
          plan={resolutionPreview}
          onClose={() => setResolutionPreview(null)}
          onApply={applyConflictResolution}
        />
      )}
      {confirmDialog && (
        <ConfirmModal
          title={confirmDialog.title}
          message={confirmDialog.message}
          confirmLabel={confirmDialog.confirmLabel}
          onCancel={() => setConfirmDialog(null)}
          onConfirm={confirmDialog.onConfirm}
        />
      )}
      {toast && <div className="toast"><CheckCircle2 size={17} />{toast}</div>}
    </div>
  );
}

function RoleLandingPage({ onSelectPortal, activeUser, onContinueDashboard, onLogout, supabaseConfigured }) {
  const portals = [PORTAL_CONFIG.student, PORTAL_CONFIG.faculty, PORTAL_CONFIG.admin];

  return (
    <div className="portal-landing">
      <div className="portal-ambient ambient-one" />
      <div className="portal-ambient ambient-two" />
      <header className="portal-header">
        <div className="portal-brand">
          <div className="brand-mark"><CalendarCheck size={21} /></div>
          <div>
            <strong>smarttime</strong>
            <span>JCET ACADEMIC SUITE</span>
          </div>
        </div>
        <div className="portal-status-pill">
          <Sparkles size={13} />
          <span>Jain College of Engineering and Technology (JCET)</span>
        </div>
      </header>

      <main className="portal-main">
        {activeUser && (
          <div className="active-session-bar">
            <div className="active-session-info">
              <div className="avatar">{activeUser.initials}</div>
              <div>
                <b>Signed in as {activeUser.name}</b>
                <small>{activeUser.role} session active</small>
              </div>
            </div>
            <div className="active-session-actions">
              <button type="button" className="primary-btn" onClick={onContinueDashboard}>
                <span>Go to {activeUser.role} Dashboard</span>
                <ArrowUpRight size={15} />
              </button>
              <button type="button" className="outline-btn" onClick={onLogout}>
                <LogOut size={14} />
                <span>Logout</span>
              </button>
            </div>
          </div>
        )}

        <div className="portal-hero-text">
          <span className="portal-eyebrow">
            <Compass size={13} />
            SELECT YOUR PORTAL
          </span>
          <h1>Choose how you sign in to SmartTime.</h1>
          <p>
            Select your JCET institutional role below to open your dedicated login workspace with tailored scheduling tools and permissions.
          </p>
        </div>

        <div className="portal-grid">
          {portals.map((portal) => {
            const Icon = portal.icon;
            return (
              <article
                key={portal.key}
                className={`portal-card accent-${portal.accent}`}
                onClick={() => onSelectPortal(portal.key)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPortal(portal.key);
                  }
                }}
              >
                <div className="portal-card-top">
                  <div className={`portal-card-icon icon-${portal.accent}`}>
                    <Icon size={24} />
                  </div>
                  <span className={`portal-role-badge badge-${portal.accent}`}>{portal.portalTitle}</span>
                </div>
                <h2>{portal.role} Login</h2>
                <p>{portal.portalDescription}</p>
                <div className="portal-tags">
                  {portal.portalHighlights.map(tag => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
                <button
                  type="button"
                  className={`portal-continue-btn btn-${portal.accent}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectPortal(portal.key);
                  }}
                >
                  <span>Continue to Login</span>
                  <ArrowUpRight size={16} />
                </button>
              </article>
            );
          })}
        </div>
      </main>

      <footer className="portal-footer">
        <span>© 2026 SmartTime · Jain College of Engineering and Technology (JCET).</span>
        <span>{supabaseConfigured ? 'Supabase Auth · Role-verified sessions' : 'Configure Supabase Auth environment to sign in'}</span>
      </footer>
    </div>
  );
}

function PortalLoginPage({ config, onSubmit, onRegister, onResetPassword, supabaseConfigured, onBack }) {
  const [mode, setMode] = useState('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('Electronics');
  const [semester, setSemester] = useState('Semester 3');
  const [section, setSection] = useState('A');
  const [batch, setBatch] = useState('ECE-A');
  const [usn, setUsn] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [fieldError, setFieldError] = useState('');

  useEffect(() => {
    setMode('login');
    setIdentifier('');
    setPassword('');
    setFullName('');
    setSection('A');
    setBatch('ECE-A');
    setUsn('');
    setShowPassword(false);
    setRememberMe(true);
    setSubmitting(false);
    setResetting(false);
    setError('');
    setNotice('');
    setFieldError('');
  }, [config.key]);

  const Icon = config.icon;
  const canSelfRegister = Boolean(onRegister) && config.key === 'student';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setFieldError('');
    setSubmitting(true);
    try {
      if (mode === 'signup' && canSelfRegister) {
        const res = await onRegister({
          fullName,
          email: identifier,
          password,
          department,
          semester,
          section,
          batch,
          usn
        });
        if (!res?.ok) {
          setError(res?.error || 'Unable to register student account.');
        } else {
          setNotice(
            res.needsEmailConfirmation
              ? 'Account created! Confirm your email link from Supabase, then sign in here.'
              : 'Student account created successfully! Click Login to access your Student dashboard.'
          );
          setPassword('');
          setMode('login');
        }
      } else {
        const res = await onSubmit(identifier, password, rememberMe);
        if (!res?.ok) {
          setError(res?.error || 'Unable to sign in.');
          setFieldError(res?.field || '');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setFieldError('');
    if (!onResetPassword) return;
    setResetting(true);
    try {
      const res = await onResetPassword(identifier);
      if (!res?.ok) {
        setError(res?.error || 'Unable to send password reset email.');
        if (res?.field) setFieldError(res.field);
      } else {
        setNotice(res.message || 'Password reset link sent to your email.');
      }
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className={`login-page portal-theme-${config.accent}`}>
      <div className={`login-left left-${config.accent}`}>
        <div className="login-brand">
          <div className="brand-mark"><CalendarCheck size={21} /></div>
          <div>
            <strong>smarttime</strong>
            <span className="brand-sub">JCET ACADEMIC SUITE</span>
          </div>
        </div>

        <div className="login-hero">
          <span className="eyebrow"><Icon size={14} /> {config.heroEyebrow}</span>
          <h1>{config.heroTitle}<br /><em>{config.heroAccent}</em></h1>
          <p>{config.heroBody}</p>

          <div className="portal-preview-card">
            <div className="preview-head">
              <span>{config.previewTitle}</span>
              <span className="preview-dot-live"><i /> Verified Portal</span>
            </div>
            <div className="preview-rows">
              {config.previewRows.map((row) => (
                <div className="preview-row" key={row.label + row.title}>
                  <b>{row.label}</b>
                  <div>
                    <strong>{row.title}</strong>
                    <small>{row.meta}</small>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="login-foot">© 2026 SmartTime · JCET · {config.portalTitle}</div>
      </div>

      <div className="login-right">
        <div className="login-card-wrap">
          <button type="button" className="back-link" onClick={onBack}>
            <ArrowLeft size={15} />
            <span>Back to role selection</span>
          </button>

          <form className="login-card" onSubmit={handleSubmit} noValidate>
            <div className={`login-card-icon icon-${config.accent}`}>
              <Icon size={22} />
            </div>
            <span className={`eyebrow eyebrow-${config.accent}`}>{config.portalTitle.toUpperCase()}</span>
            <h2>{mode === 'signup' ? 'Create Student Account' : config.loginHeading}</h2>
            <p className="muted">
              {mode === 'signup'
                ? 'Register your individual JCET Student account with Supabase Authentication.'
                : config.loginSubtitle}
            </p>

            {mode === 'signup' && canSelfRegister && (
              <>
                <label htmlFor={`name-${config.key}`}>Full Name</label>
                <input
                  id={`name-${config.key}`}
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                />
                <div className="form-row" style={{ marginTop: 10 }}>
                  <label className="field" style={{ marginBottom: 0 }}>
                    <span>USN</span>
                    <input value={usn} onChange={e => setUsn(e.target.value)} placeholder="1ST24EC010" />
                  </label>
                  <label className="field" style={{ marginBottom: 0 }}>
                    <span>Department</span>
                    <select value={department} onChange={e => setDepartment(e.target.value)}>
                      <option value="Electronics">Electronics</option>
                      <option value="Computer Science">Computer Science</option>
                      <option value="Mechanical">Mechanical</option>
                      <option value="Civil">Civil</option>
                      <option value="Electrical">Electrical</option>
                    </select>
                  </label>
                </div>
                <div className="form-row" style={{ marginTop: 10 }}>
                  <label className="field" style={{ marginBottom: 0 }}>
                    <span>Semester</span>
                    <select value={semester} onChange={e => setSemester(e.target.value)}>
                      {['Semester 1', 'Semester 2', 'Semester 3', 'Semester 4', 'Semester 5', 'Semester 6', 'Semester 7', 'Semester 8'].map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field" style={{ marginBottom: 0 }}>
                    <span>Section</span>
                    <input value={section} onChange={e => setSection(e.target.value)} placeholder="A" maxLength={8} />
                  </label>
                </div>
                <label htmlFor={`batch-${config.key}`} style={{ marginTop: 10 }}>Batch / Class Code</label>
                <input
                  id={`batch-${config.key}`}
                  type="text"
                  value={batch}
                  onChange={e => setBatch(e.target.value)}
                  placeholder="ECE-A"
                />
              </>
            )}

            <label htmlFor={`identifier-${config.key}`}>
              {mode === 'signup' ? 'Student Email Address' : config.identifierLabel}
            </label>
            <input
              id={`identifier-${config.key}`}
              type={config.identifierType === 'emailOnly' || mode === 'signup' ? 'email' : 'text'}
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (error) setError('');
                if (fieldError === 'identifier') setFieldError('');
              }}
              placeholder={mode === 'signup' ? 'name@jcet.edu' : config.identifierPlaceholder}
              autoComplete="username"
              className={fieldError === 'identifier' ? 'input-invalid' : ''}
            />

            <label htmlFor={`password-${config.key}`}>Password</label>
            <div className="password-field">
              <input
                id={`password-${config.key}`}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                  if (fieldError === 'password') setFieldError('');
                }}
                placeholder="Enter your password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                className={fieldError === 'password' ? 'input-invalid' : ''}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(s => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            {mode === 'login' && (
              <div className="login-options">
                <label className="remember">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  Remember me
                </label>
                <a
                  href="#reset-password"
                  onClick={handleForgotPassword}
                  aria-disabled={resetting}
                >
                  {resetting ? 'Sending...' : 'Forgot password?'}
                </a>
              </div>
            )}

            {notice && (
              <div className="success-banner" role="status" style={{ marginTop: 12 }}>
                <CheckCircle2 size={14} />
                <span>{notice}</span>
              </div>
            )}

            {error && (
              <div className="error" role="alert" style={{ marginTop: 12 }}>
                <AlertTriangle size={14} />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" disabled={submitting} className={`primary-btn login-submit submit-${config.accent}`} style={{ marginTop: 12 }}>
              <span>{submitting ? 'Please wait...' : mode === 'signup' ? 'Create Student Account' : 'Login'}</span>
              <ArrowUpRight size={17} />
            </button>

            {canSelfRegister && supabaseConfigured && (
              <div style={{ textAlign: 'center', marginTop: 12 }}>
                <button
                  type="button"
                  className="text-btn"
                  style={{ margin: '0 auto' }}
                  onClick={() => {
                    setMode(m => (m === 'login' ? 'signup' : 'login'));
                    setError('');
                    setNotice('');
                  }}
                >
                  {mode === 'login' ? 'New student? Create account' : 'Already registered? Back to login'}
                </button>
              </div>
            )}

            {config.key === 'faculty' && (
              <div style={{ textAlign: 'center', marginTop: 12 }}>
                <small style={{ color: '#64748b', fontSize: 10 }}>
                  Faculty accounts are created and invited by your JCET Administrator.
                </small>
              </div>
            )}

            {config.key === 'admin' && (
              <div style={{ textAlign: 'center', marginTop: 12 }}>
                <small style={{ color: '#64748b', fontSize: 10 }}>
                  Admin registration is restricted. Admin roles are provisioned directly in PostgreSQL.
                </small>
              </div>
            )}
          </form>
        </div>

        <div className="login-help">
          <Lock size={12} /> {supabaseConfigured ? 'Supabase Auth + Role-Verified Sessions' : 'Configure Supabase environment variables to sign in'}
        </div>
      </div>
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function Overview({ user, events, conflicts = [], conflictingEventIds = new Set(), setActive, generate, onEditTimetable, onEditClass, onResolveConflicts }) {
  const isAdmin = user.role === 'Admin';
  const isFaculty = user.role === 'Faculty';
  const canAutoResolve = isAdmin || isFaculty;
  const upcoming = events.slice(0, 4);
  const canEditEvent = (ev) => isAdmin || (isFaculty && ev?.faculty === user.name);

  return (
    <>
      <PageHeading
        eyebrow={`GOOD AFTERNOON, ${user.name.split(' ')[0].toUpperCase()}`}
        title="Your academic overview"
        description="Here's what's happening across your academic workspace today."
        action={
          isAdmin ? (
            <button className="primary-btn" onClick={generate}><Sparkles size={16} /> Generate timetable</button>
          ) : isFaculty ? (
            <button className="primary-btn" onClick={onEditTimetable}><Pencil size={15} /> Edit Timetable</button>
          ) : null
        }
      />
      <div className="welcome-banner">
        <div>
          <span className="banner-tag"><span /> LIVE WORKSPACE</span>
          <h2>{isAdmin ? 'A clearer view of JCET.' : isFaculty ? 'Your teaching day, organised.' : 'Your learning week, at a glance.'}</h2>
          <p>{isAdmin ? 'Keep schedules aligned, resolve clashes and give every hour a purpose.' : 'All your classes, rooms and academic updates in one simple place.'}</p>
          <button onClick={() => setActive('Timetable')}>View timetable <ArrowUpRight size={15} /></button>
        </div>
        <div className="banner-art">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-calendar"><CalendarDays size={36} /><b>WEEK</b><span>01 — 05</span></div>
          <div className="art-dot dot-one" />
          <div className="art-dot dot-two" />
        </div>
      </div>
      <div className="stat-grid">
        <Stat icon={CalendarDays} label="Scheduled classes" value={events.length} trend="Across this week" tone="purple" />
        <Stat icon={Users} label={isAdmin ? 'Active faculty' : 'Your role'} value={isAdmin ? '24' : user.role} trend={isAdmin ? '+3 this semester' : 'Authorized workspace'} tone="blue" />
        <Stat icon={DoorOpen} label="Classrooms" value="18" trend="12 currently allocated" tone="orange" />
        <Stat icon={AlertTriangle} label="Schedule conflicts" value={conflicts.length} trend={conflicts.length ? 'Needs attention' : 'No clashes detected'} tone={conflicts.length ? 'orange' : 'green'} />
      </div>
      <div className="content-grid">
        <section className="panel">
          <div className="panel-head">
            <div><h3>Upcoming classes</h3><p>Your next scheduled sessions</p></div>
            <button className="text-btn" onClick={() => setActive('Timetable')}>View all <ArrowUpRight size={14} /></button>
          </div>
          <div className="upcoming-list">
            {upcoming.map((e) => {
              const hasConflict = conflictingEventIds.has(e.id);
              return (
                <div className={`upcoming-row ${hasConflict ? 'conflict-row' : ''}`} key={e.id}>
                  <div className="date-tile"><b>{e.start.slice(0, 2)}</b><small>{e.start.slice(3)}</small></div>
                  <div className={`subject-dot ${e.color}`} />
                  <div className="upcoming-info">
                    <b>
                      {e.subject}
                      {hasConflict && <span className="inline-conflict-pill"><AlertTriangle size={11} /> Conflict</span>}
                    </b>
                    <small>{e.code}{e.batch ? ` · ${e.batch}` : ''} · {e.room}</small>
                  </div>
                  <div className="upcoming-time"><b>{e.day}</b><small>{e.start} – {e.end}</small></div>
                </div>
              );
            })}
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div><h3>Schedule health</h3><p>Weekly planning snapshot</p></div>
            <span className={`soft-badge ${conflicts.length ? 'warn' : 'good'}`}>
              {conflicts.length ? <AlertTriangle size={13} /> : <CheckCircle2 size={13} />}
              {conflicts.length ? `${conflicts.length} ${conflicts.length === 1 ? 'conflict' : 'conflicts'}` : 'Healthy'}
            </span>
          </div>
          <div className="health-score">
            <div className="score-ring"><div><b>{conflicts.length ? Math.max(45, 98 - conflicts.length * 10) : '98'}</b><small>/100</small></div></div>
            <div><b>{conflicts.length ? 'Conflicts detected' : 'Looking great!'}</b><p>{conflicts.length ? 'Review the Timetable Conflicts section below to resolve overlapping entries.' : 'Your schedule is organised and ready for the week.'}</p></div>
          </div>
          <div className="health-metric"><span>Timetable coverage</span><b>92%</b><div className="progress"><i style={{ width: '92%' }} /></div></div>
          <div className="health-metric"><span>Room utilisation</span><b>76%</b><div className="progress blue-progress"><i style={{ width: '76%' }} /></div></div>
          {isAdmin ? (
            <button className="outline-btn full-btn" onClick={() => setActive('Reports')}>Explore reports <ArrowUpRight size={14} /></button>
          ) : (
            <button className="outline-btn full-btn" onClick={() => setActive('Timetable')}>Open full timetable <ArrowUpRight size={14} /></button>
          )}
        </section>
      </div>

      <section className={`panel conflicts-panel ${conflicts.length ? 'has-conflicts' : ''}`}>
        <div className="panel-head">
          <div>
            <h3>Timetable Conflicts</h3>
            <p>Automatic conflict scan across the saved timetable</p>
          </div>
          <div className="conflict-head-actions">
            <span className={`soft-badge ${conflicts.length ? 'warn' : 'good'}`}>
              {conflicts.length ? <AlertTriangle size={13} /> : <CheckCircle2 size={13} />}
              <b>{conflicts.length}</b> {conflicts.length === 1 ? 'conflict' : 'conflicts'}
            </span>
            {canAutoResolve && conflicts.length > 0 && onResolveConflicts && (
              <button
                type="button"
                className="primary-btn resolve-conflicts-btn"
                onClick={onResolveConflicts}
              >
                <WandSparkles size={14} />
                <span>Resolve Conflicts</span>
              </button>
            )}
          </div>
        </div>

        {conflicts.length === 0 ? (
          <div className="conflicts-empty">
            <CheckCircle2 size={18} />
            <div>
              <b>No timetable conflicts detected</b>
              <p>All saved classes, classrooms, faculty schedules, and sections are free of overlaps.</p>
            </div>
          </div>
        ) : (
          <div className="conflicts-list">
            {conflicts.map((conflict) => {
              const editableTarget = [conflict.a, conflict.b].find(canEditEvent);
              return (
                <div className="conflict-item" key={conflict.id} role="alert">
                  <div className="conflict-item-icon">
                    <AlertTriangle size={17} />
                  </div>
                  <div className="conflict-item-body">
                    <div className="conflict-item-top">
                      <span className="conflict-type-badge">{conflict.type}</span>
                      <span className="conflict-when">{conflict.day} · {conflict.timeSlot}</span>
                    </div>
                    <div className="conflict-subjects">
                      <b>{conflict.subjects}</b>
                    </div>
                    <div className="conflict-meta-grid">
                      <span><CalendarDays size={12} /> Day: <b>{conflict.day}</b></span>
                      <span><Clock3 size={12} /> Time slot: <b>{conflict.timeSlot}</b></span>
                      <span><DoorOpen size={12} /> Classroom: <b>{conflict.room}</b></span>
                      <span><Users size={12} /> Faculty: <b>{conflict.facultyNames}</b></span>
                    </div>
                  </div>
                  {editableTarget && onEditClass && (
                    <button
                      type="button"
                      className="outline-btn conflict-resolve-btn"
                      onClick={() => onEditClass(editableTarget)}
                    >
                      <Pencil size={13} />
                      <span>Edit class</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="bottom-note">
        <div className="note-icon"><Sparkles size={18} /></div>
        <div>
          <b>{isAdmin ? 'Make scheduling feel effortless' : isFaculty ? 'Review your assigned subjects' : 'Stay synced with your batch schedule'}</b>
          <p>
            {isAdmin
              ? 'Use Schedule Builder to generate a balanced timetable and identify conflicts before publishing.'
              : isFaculty
                ? 'Inspect your assigned courses, weekly teaching hours, and classroom locations.'
                : 'Check your weekly classes, room blocks, and session timings for Batch ECE-A.'}
          </p>
        </div>
        <button onClick={() => setActive(isAdmin ? 'Schedule builder' : isFaculty ? 'Subjects' : 'Timetable')}>
          {isAdmin ? 'Explore builder' : isFaculty ? 'View subjects' : 'View timetable'} <ArrowUpRight size={14} />
        </button>
      </div>
    </>
  );
}

function Stat({ icon: Icon, label, value, trend, tone }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={19} /></div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-trend">{trend}</div>
    </div>
  );
}

function Timetable({ events, user, conflicts = [], conflictingEventIds = new Set(), editMode, setEditMode, onAdd, onEdit, onDelete, onResolveConflicts }) {
  const [dayFilter, setDayFilter] = useState('All days');
  const [view, setView] = useState('Week');
  const shown = events.filter(e => dayFilter === 'All days' || e.day === dayFilter);
  const isAdmin = user.role === 'Admin';
  const isFaculty = user.role === 'Faculty';
  const canModifyEvent = (e) => isAdmin || (isFaculty && e.faculty === user.name);
  const showEditControls = isAdmin || (isFaculty && editMode);
  const gridTimes = Array.from(new Set([...slots, ...shown.map(e => e.start)])).sort((a, b) => toMinutes(a) - toMinutes(b));

  return (
    <>
      <PageHeading
        eyebrow="ACADEMIC PLANNING"
        title="Timetable"
        description={
          isFaculty
            ? 'Manage your personal weekly teaching schedule. Conflicts are scanned automatically after saving.'
            : 'A clear view of classes, sessions and teaching hours.'
        }
        action={
          <div className="heading-actions">
            <button className="outline-btn" onClick={() => window.print()}><Download size={15} /> Export</button>
            {isFaculty && (
              <button
                type="button"
                className={editMode ? 'outline-btn edit-active-btn' : 'outline-btn'}
                onClick={() => setEditMode(m => !m)}
              >
                {editMode ? <CheckCircle2 size={15} /> : <Pencil size={15} />}
                <span>{editMode ? 'Done Editing' : 'Edit Timetable'}</span>
              </button>
            )}
            {(isAdmin || isFaculty) && (
              <button type="button" className="primary-btn" onClick={onAdd}>
                <Plus size={16} /> Add class
              </button>
            )}
          </div>
        }
      />
      {conflicts.length > 0 && (
        <div className="timetable-conflict-banner" role="alert">
          <AlertTriangle size={16} />
          <div className="timetable-conflict-copy">
            <b>{conflicts.length} timetable {conflicts.length === 1 ? 'conflict' : 'conflicts'} detected</b>
            <span>Highlighted entries overlap by classroom, faculty, or section. Update an entry or auto-resolve conflicts.</span>
          </div>
          {(isAdmin || isFaculty) && onResolveConflicts && (
            <button type="button" className="primary-btn resolve-conflicts-btn" onClick={onResolveConflicts}>
              <WandSparkles size={14} />
              <span>Resolve Conflicts</span>
            </button>
          )}
        </div>
      )}
      {isFaculty && editMode && (
        <div className="edit-mode-banner">
          <div>
            <b>Timetable edit mode active</b>
            <span>Click Edit on any of your scheduled classes to update subject, day, time, classroom, or section, or add a new lecture.</span>
          </div>
          <div className="edit-mode-actions">
            <button type="button" className="primary-btn" onClick={onAdd}><Plus size={14} /> Add lecture</button>
            <button type="button" className="outline-btn" onClick={() => setEditMode(false)}>Done</button>
          </div>
        </div>
      )}
      <div className="toolbar">
        <div className="tabs">
          <button className={view === 'Week' ? 'active' : ''} onClick={() => setView('Week')}>Week</button>
          <button className={view === 'List' ? 'active' : ''} onClick={() => setView('List')}>List</button>
        </div>
        <div className="toolbar-right">
          <select value={dayFilter} onChange={e => setDayFilter(e.target.value)}>
            <option>All days</option>
            {days.map(d => <option key={d}>{d}</option>)}
          </select>
          <span className="soft-badge">{shown.length} classes</span>
        </div>
      </div>
      {view === 'Week' ? (
        <div className="timetable-grid">
          <div className="time-head">GMT +5:30</div>
          {days.map(d => <div className="day-head" key={d}>{d}<small>{d.slice(0, 3).toUpperCase()}</small></div>)}
          {gridTimes.map(time => (
            <React.Fragment key={time}>
              <div className="time-label">{time}</div>
              {days.map(day => (
                <div className="slot-cell" key={day + time}>
                  {shown.filter(e => e.day === day && e.start === time).map(e => {
                    const editable = canModifyEvent(e);
                    const hasConflict = conflictingEventIds.has(e.id);
                    return (
                      <div
                        className={`class-card ${e.color} ${isFaculty && editMode && editable ? 'card-editing' : ''} ${hasConflict ? 'has-conflict' : ''}`}
                        key={e.id}
                        onClick={() => { if (isFaculty && editMode && editable) onEdit(e); }}
                      >
                        <b>{e.subject}</b>
                        <span>{e.code}{e.batch ? ` · ${e.batch}` : ''}</span>
                        <small><Clock3 size={11} /> {e.start} – {e.end}</small>
                        <small><DoorOpen size={11} /> {e.room}</small>
                        {hasConflict && (
                          <small className="card-conflict-tag"><AlertTriangle size={10} /> Conflict</small>
                        )}
                        {editable && (
                          <div
                            className={`card-actions ${showEditControls ? 'visible' : ''}`}
                            onClick={ev => ev.stopPropagation()}
                          >
                            <button
                              type="button"
                              className="card-action-btn"
                              onClick={() => onEdit(e)}
                              title="Edit class"
                              aria-label={`Edit ${e.subject}`}
                            >
                              <Pencil size={11} />
                            </button>
                            <button
                              type="button"
                              className="card-action-btn danger"
                              onClick={() => onDelete(e.id)}
                              title="Delete class"
                              aria-label={`Delete ${e.subject}`}
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </React.Fragment>
          ))}
        </div>
      ) : (
        <div className="panel table-panel">
          <table>
            <thead>
              <tr>
                <th>DAY</th>
                <th>TIME</th>
                <th>SUBJECT</th>
                <th>SECTION</th>
                <th>FACULTY</th>
                <th>ROOM</th>
                {(isAdmin || isFaculty) && <th>ACTIONS</th>}
              </tr>
            </thead>
            <tbody>
              {shown.map(e => {
                const editable = canModifyEvent(e);
                const hasConflict = conflictingEventIds.has(e.id);
                return (
                  <tr key={e.id} className={hasConflict ? 'conflict-table-row' : ''}>
                    <td>{e.day}</td>
                    <td>{e.start} – {e.end}</td>
                    <td>
                      <b>
                        {e.subject}
                        {hasConflict && <span className="inline-conflict-pill"><AlertTriangle size={11} /> Conflict</span>}
                      </b>
                      <small className="table-sub">{e.code}</small>
                    </td>
                    <td>{e.batch || 'ECE-A'}</td>
                    <td>{e.faculty}</td>
                    <td>{e.room}</td>
                    {(isAdmin || isFaculty) && (
                      <td>
                        {editable && (
                          <div className="table-actions">
                            <button
                              type="button"
                              className="icon-btn tiny"
                              onClick={() => onEdit(e)}
                              title="Edit class"
                              aria-label={`Edit ${e.subject}`}
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn tiny danger"
                              onClick={() => onDelete(e.id)}
                              title="Delete class"
                              aria-label={`Delete ${e.subject}`}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Builder({ events, generate, conflicts, setActive }) {
  return (
    <>
      <PageHeading
        eyebrow="SMART AUTOMATION"
        title="Schedule builder"
        description="Create balanced academic schedules with automated conflict checks."
        action={<button className="primary-btn" onClick={generate}><Sparkles size={16} /> Generate timetable</button>}
      />
      <div className="builder-hero">
        <div className="builder-icon"><WandSparkles size={28} /></div>
        <div>
          <span className="eyebrow">SMART SCHEDULING ENGINE</span>
          <h2>Build a better timetable in seconds.</h2>
          <p>SmartTime distributes classes across available days and periods, then checks for overlapping assignments.</p>
        </div>
      </div>
      <div className="builder-grid">
        <div className="panel builder-step">
          <span className="step-number">01</span>
          <h3>Choose your schedule</h3>
          <p>Generate a weekly timetable for the ECE-A batch using the available subjects, faculty and classrooms.</p>
          <div className="config-line"><span>Academic batch</span><b>ECE · Semester 3 · A</b></div>
          <div className="config-line"><span>Working days</span><b>Monday – Friday</b></div>
          <div className="config-line"><span>Periods per day</span><b>6 periods</b></div>
          <button className="primary-btn full-btn" onClick={generate}><WandSparkles size={16} /> Generate draft</button>
        </div>
        <div className="panel builder-step">
          <span className="step-number">02</span>
          <h3>Review schedule health</h3>
          <p>Review the generated timetable and identify clashes before publishing.</p>
          <div className="review-stat">
            <div><b>{events.length}</b><small>Scheduled sessions</small></div>
            <div><b>{conflicts.length}</b><small>Detected conflicts</small></div>
          </div>
          <div className={`review-alert ${conflicts.length ? 'warning' : 'success'}`}>
            {conflicts.length ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}
            <span>{conflicts.length ? `${conflicts.length} possible conflicts need attention.` : 'No conflicts detected in the current schedule.'}</span>
          </div>
          <button className="outline-btn full-btn" onClick={() => setActive('Timetable')}>Review timetable <ArrowUpRight size={14} /></button>
        </div>
      </div>
      <div className="builder-foot">
        <ShieldCheck size={18} />
        <span><b>Built-in validation</b> · Checks faculty and room overlaps before a schedule is published.</span>
      </div>
    </>
  );
}

function PasswordResetModal({ onSubmit, onClose }) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!newPassword || newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await onSubmit(newPassword);
      if (!res?.ok) setError(res?.error || 'Failed updating password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <form className="modal" onSubmit={handleSubmit}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">ACCOUNT RECOVERY</span>
            <h2>Set a New Password</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
        </div>
        <Field label="New Password">
          <div className="password-field">
            <input
              type={showPwd ? 'text' : 'password'}
              required
              minLength={6}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              autoComplete="new-password"
            />
            <button type="button" className="password-toggle" onClick={() => setShowPwd(s => !s)}>
              {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
        </Field>
        <Field label="Confirm New Password">
          <input
            type={showPwd ? 'text' : 'password'}
            required
            minLength={6}
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            autoComplete="new-password"
          />
        </Field>
        {error && (
          <div className="error" role="alert" style={{ marginTop: 8 }}>
            <AlertTriangle size={14} />
            <span>{error}</span>
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onClose}>Cancel</button>
          <button className="primary-btn" type="submit" disabled={submitting}>
            <Save size={15} /> {submitting ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}

function People({
  people,
  profiles = [],
  facultyInvitations = [],
  currentAdminEmail = '',
  query,
  onAdd,
  onDelete,
  onProvisionAccount,
  onToggleProfileStatus,
  onSendResetEmail
}) {
  const [filter, setFilter] = useState('All');
  const [showProvision, setShowProvision] = useState(false);

  const shownDirectory = people.filter(
    p => (filter === 'All' || p.type === filter) && `${p.name} ${p.email} ${p.department} ${p.facultyId || ''}`.toLowerCase().includes(query.toLowerCase())
  );
  const shownProfiles = profiles.filter(
    p => (filter === 'All' || p.role === filter) && `${p.name} ${p.email} ${p.department} ${p.usn || ''} ${p.facultyId || ''}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      <PageHeading
        eyebrow="INSTITUTION DIRECTORY & AUTH ACCOUNTS"
        title="People & User Accounts"
        description="Manage faculty invitations, student Supabase Auth accounts, and directory records."
        action={
          <div className="table-actions">
            {onProvisionAccount && (
              <button type="button" className="primary-btn" onClick={() => setShowProvision(true)}>
                <UserCheck size={16} /> Create Faculty / Student Account
              </button>
            )}
            <button type="button" className="outline-btn" onClick={onAdd}><Plus size={16} /> Add directory entry</button>
          </div>
        }
      />

      <div className="toolbar">
        <div className="tabs">
          {['All', 'Faculty', 'Student', 'Admin'].map(f => (
            <button className={filter === f ? 'active' : ''} onClick={() => setFilter(f)} key={f}>{f}</button>
          ))}
        </div>
        <span className="soft-badge">{shownProfiles.length} auth accounts · {shownDirectory.length} directory rows</span>
      </div>

      <div className="panel table-panel" style={{ marginBottom: 18 }}>
        <div className="panel-head">
          <div>
            <h3>Authenticated Supabase Profiles</h3>
            <p>Live accounts backed by <code>public.profiles</code> and Supabase Auth UUIDs.</p>
          </div>
        </div>
        {shownProfiles.length === 0 ? (
          <div className="empty-state-inline">
            No synced profile records loaded yet. Use &ldquo;Create Faculty / Student Account&rdquo; or refresh your Supabase connection.
          </div>
        ) : (
          <table>
            <thead>
              <tr><th>USER</th><th>EMAIL</th><th>ROLE / IDENTIFIER</th><th>DEPT / BATCH</th><th>STATUS</th><th>ACTIONS</th></tr>
            </thead>
            <tbody>
              {shownProfiles.map(p => {
                const isSelf = currentAdminEmail && p.email?.toLowerCase() === currentAdminEmail.toLowerCase();
                return (
                  <tr key={p.id}>
                    <td>
                      <div className="person-cell">
                        <div className="mini-avatar">{p.initials || p.name?.slice(0, 2).toUpperCase()}</div>
                        <b>{p.name}</b>
                      </div>
                    </td>
                    <td>{p.email}</td>
                    <td>
                      {p.role}
                      <small className="table-sub">{p.usn || p.facultyId || 'Portal user'}</small>
                    </td>
                    <td>
                      {p.department || 'JCET'}
                      {(p.batch || p.section || p.semester) && (
                        <small className="table-sub">
                          {[p.semester, p.batch || (p.section ? `Sec ${p.section}` : '')].filter(Boolean).join(' · ')}
                        </small>
                      )}
                    </td>
                    <td><span className="status"><i />{p.status || 'Active'}</span></td>
                    <td>
                      <div className="table-actions">
                        {onSendResetEmail && (
                          <button type="button" className="outline-btn" onClick={() => onSendResetEmail(p)}>
                            Reset Pwd
                          </button>
                        )}
                        {onToggleProfileStatus && !isSelf && (
                          <button type="button" className="outline-btn" onClick={() => onToggleProfileStatus(p)}>
                            {String(p.status || 'Active') === 'Active' ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {facultyInvitations.length > 0 && (
        <div className="panel table-panel" style={{ marginBottom: 18 }}>
          <div className="panel-head">
            <div>
              <h3>Faculty Account Invitations</h3>
              <p>Admin-authorized Faculty IDs eligible to receive the Faculty role in Supabase Auth.</p>
            </div>
          </div>
          <table>
            <thead><tr><th>FACULTY</th><th>EMAIL</th><th>FACULTY ID</th><th>DEPARTMENT</th><th>STATUS</th></tr></thead>
            <tbody>
              {facultyInvitations.map(inv => (
                <tr key={inv.id || inv.email}>
                  <td><b>{inv.full_name}</b></td>
                  <td>{inv.email}</td>
                  <td><code>{inv.faculty_id}</code></td>
                  <td>{inv.department}</td>
                  <td><span className="soft-badge">{inv.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="panel table-panel">
        <div className="panel-head">
          <div>
            <h3>Institution Directory</h3>
            <p>Faculty and student roster records used across timetable &amp; examination modules.</p>
          </div>
        </div>
        <table>
          <thead><tr><th>NAME</th><th>EMAIL</th><th>ROLE / DEPARTMENT</th><th>STATUS</th><th></th></tr></thead>
          <tbody>
            {shownDirectory.map(p => (
              <tr key={p.id}>
                <td><div className="person-cell"><div className="mini-avatar">{p.name.split(' ').map(x => x[0]).slice(0, 2).join('')}</div><b>{p.name}</b></div></td>
                <td>{p.email}</td>
                <td>{p.type}<small className="table-sub">{[p.department, p.facultyId].filter(Boolean).join(' · ')}</small></td>
                <td><span className="status"><i />{p.status}</span></td>
                <td><button className="icon-btn tiny" onClick={() => onDelete(p.id)} title="Delete"><Trash2 size={15} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showProvision && onProvisionAccount && (
        <ProvisionAccountModal
          onClose={() => setShowProvision(false)}
          onSubmit={onProvisionAccount}
        />
      )}
    </>
  );
}

function ProvisionAccountModal({ onClose, onSubmit }) {
  const [accountRole, setAccountRole] = useState('Faculty');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('Electronics');
  const [codeId, setCodeId] = useState('');
  const [semester, setSemester] = useState('Semester 3');
  const [section, setSection] = useState('A');
  const [batch, setBatch] = useState('ECE-A');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await onSubmit({
        accountRole,
        fullName,
        email,
        password,
        department,
        codeId,
        semester,
        section,
        batch
      });
      if (!res?.ok) {
        setError(res?.error || 'Unable to provision Supabase account.');
      } else {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onSubmit={handleSubmit} onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">ADMIN ACCOUNT PROVISIONING</span>
            <h2>Create Faculty or Student Account</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}><X /></button>
        </div>
        <div className="form-row">
          <Field label="Account Role">
            <select value={accountRole} onChange={e => setAccountRole(e.target.value)}>
              <option value="Faculty">Faculty</option>
              <option value="Student">Student</option>
            </select>
          </Field>
          <Field label="Department">
            <select value={department} onChange={e => setDepartment(e.target.value)}>
              <option value="Electronics">Electronics</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Mechanical">Mechanical</option>
              <option value="Civil">Civil</option>
              <option value="Electrical">Electrical</option>
            </select>
          </Field>
        </div>
        <Field label="Full Name">
          <input required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Dr. Ramesh Kulkarni" />
        </Field>
        <div className="form-row">
          <Field label="Institutional Email">
            <input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@jcet.edu" />
          </Field>
          <Field label={accountRole === 'Faculty' ? 'Faculty ID' : 'Student USN'}>
            <input required value={codeId} onChange={e => setCodeId(e.target.value)} placeholder={accountRole === 'Faculty' ? 'FAC105' : '1ST24EC025'} />
          </Field>
        </div>
        {accountRole === 'Student' && (
          <div className="form-row">
            <Field label="Semester">
              <select value={semester} onChange={e => setSemester(e.target.value)}>
                {['Semester 1', 'Semester 2', 'Semester 3', 'Semester 4', 'Semester 5', 'Semester 6', 'Semester 7', 'Semester 8'].map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </Field>
            <Field label="Section">
              <input required value={section} onChange={e => setSection(e.target.value)} placeholder="A" maxLength={8} />
            </Field>
            <Field label="Batch">
              <input required value={batch} onChange={e => setBatch(e.target.value)} placeholder="ECE-A" />
            </Field>
          </div>
        )}
        <Field label="Temporary Password">
          <input required type="password" minLength={6} value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimum 6 characters" autoComplete="new-password" />
        </Field>
        {error && (
          <div className="error" role="alert" style={{ marginTop: 8 }}>
            <AlertTriangle size={14} />
            <span>{error}</span>
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onClose}>Cancel</button>
          <button className="primary-btn" type="submit" disabled={submitting}>
            <UserCheck size={15} /> {submitting ? 'Creating Account...' : `Provision ${accountRole} Account`}
          </button>
        </div>
      </form>
    </div>
  );
}

function Subjects({ subjects, query, onAdd, isAdmin, user }) {
  const shown = subjects.filter(s => `${s.name} ${s.code} ${s.faculty}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <PageHeading
        eyebrow="CURRICULUM"
        title="Subjects"
        description={isAdmin ? 'Organise course information and teaching assignments.' : `Assigned subjects and teaching hours for ${user.name}.`}
        action={isAdmin && <button className="primary-btn" onClick={onAdd}><Plus size={16} /> Add subject</button>}
      />
      <div className="subject-grid">
        {shown.map(s => (
          <div className="panel subject-card" key={s.id}>
            <div className="subject-card-top">
              <div className="book-icon"><BookOpen size={19} /></div>
              <span className="soft-badge">{s.code}</span>
            </div>
            <h3>{s.name}</h3>
            <p>{s.faculty}</p>
            <div className="subject-card-foot">
              <span><Clock3 size={14} /> {s.hours} hours / week</span>
              <MoreHorizontal size={17} />
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function Classrooms() {
  const rooms = [
    ['A-204', 'Lecture hall', 'Block A', '60', 'Available'],
    ['B-105', 'Lecture hall', 'Block B', '45', 'Available'],
    ['LAB-02', 'Computer lab', 'Block C', '30', 'In use'],
    ['A-102', 'Seminar room', 'Block A', '35', 'Available'],
    ['LAB-01', 'Electronics lab', 'Block C', '28', 'In use'],
    ['B-202', 'Lecture hall', 'Block B', '55', 'Available']
  ];
  return (
    <>
      <PageHeading
        eyebrow="CAMPUS RESOURCES"
        title="Classrooms"
        description="Track room capacity and classroom availability."
        action={<button className="outline-btn" onClick={() => alert('Room creation can be connected to the JCET database.')}><Plus size={15} /> Add classroom</button>}
      />
      <div className="room-grid">
        {rooms.map(r => (
          <div className="panel room-card" key={r[0]}>
            <div className="room-top">
              <div className="room-icon"><Building2 size={20} /></div>
              <span className={`room-status ${r[4] === 'Available' ? 'available' : 'busy'}`}>{r[4]}</span>
            </div>
            <h3>{r[0]}</h3>
            <p>{r[1]} · {r[2]}</p>
            <div className="room-capacity"><Users size={14} /> Capacity <b>{r[3]} seats</b></div>
          </div>
        ))}
      </div>
    </>
  );
}

function Reports({ events, conflicts, dbStatus, user, onRefreshDb, onMigrateToSupabase }) {
  const tableEntries = Object.entries(dbStatus?.tablesStatus || {});
  return (
    <>
      <PageHeading
        eyebrow="ANALYTICS & INSIGHTS"
        title="Reports"
        description="Understand how your academic schedule is being used and monitor Supabase integration."
        action={<button className="outline-btn" onClick={() => window.print()}><Download size={15} /> Export report</button>}
      />
      <div className="stat-grid">
        <Stat icon={CalendarDays} label="Total sessions" value={events.length} trend="Current schedule" tone="purple" />
        <Stat icon={DoorOpen} label="Rooms in schedule" value={new Set(events.map(e => e.room)).size} trend="Unique classrooms" tone="blue" />
        <Stat icon={Users} label="Faculty assigned" value={new Set(events.map(e => e.faculty)).size} trend="Unique faculty" tone="orange" />
        <Stat icon={AlertTriangle} label="Conflicts" value={conflicts.length} trend="Validation results" tone="green" />
      </div>
      <div className="content-grid report-content">
        <div className="panel">
          <div className="panel-head"><div><h3>Sessions by day</h3><p>Class distribution across the week</p></div></div>
          <div className="bar-chart">
            {days.map(d => {
              const n = events.filter(e => e.day === d).length;
              return (
                <div className="bar-col" key={d}>
                  <b>{n}</b>
                  <div className="bar-track"><i style={{ height: `${Math.max(10, n / Math.max(1, events.length) * 100)}%` }} /></div>
                  <small>{d.slice(0, 3)}</small>
                </div>
              );
            })}
          </div>
        </div>
        <div className="panel">
          <div className="panel-head"><div><h3>Validation summary</h3><p>Schedule quality checks</p></div></div>
          <div className="validation-row"><CheckCircle2 /><div><b>Faculty assignment</b><small>Assignments are included</small></div><span>Passed</span></div>
          <div className="validation-row"><CheckCircle2 /><div><b>Room allocation</b><small>Rooms are assigned</small></div><span>Passed</span></div>
          <div className="validation-row"><CheckCircle2 /><div><b>Time slot coverage</b><small>Sessions have a time</small></div><span>Passed</span></div>
        </div>
      </div>

      {dbStatus && (
        <div className="panel" style={{ marginTop: 18 }}>
          <div className="panel-head">
            <div>
              <h3>Supabase Database Integration &amp; Safe Migration</h3>
              <p>
                Environment: {dbStatus.configured ? 'VITE_SUPABASE_URL & VITE_SUPABASE_PUBLISHABLE_KEY loaded' : 'Missing env variables'} · Session: {user?.authProvider === 'supabase' ? 'Supabase Auth' : 'Unverified'}
              </p>
            </div>
            <div className="table-actions">
              {onRefreshDb && (
                <button type="button" className="outline-btn" disabled={dbStatus.loading} onClick={onRefreshDb}>
                  {dbStatus.loading ? 'Refreshing...' : 'Refresh DB Status'}
                </button>
              )}
              {onMigrateToSupabase && (
                <button
                  type="button"
                  className="primary-btn"
                  disabled={dbStatus.migrating}
                  onClick={onMigrateToSupabase}
                >
                  <Database size={14} /> {dbStatus.migrating ? 'Migrating...' : 'Migrate Local Data to Supabase'}
                </button>
              )}
            </div>
          </div>

          {dbStatus.error && (
            <div className="error" role="alert" style={{ marginBottom: 12 }}>
              <AlertTriangle size={14} />
              <span>{dbStatus.error}</span>
            </div>
          )}

          {tableEntries.length === 0 ? (
            <div className="empty-state-inline">
              Sign in with a Supabase Auth Admin account and click &ldquo;Refresh DB Status&rdquo; after running <code>supabase/migrations/001_smarttime_schema.sql</code> and <code>002_rls_policies.sql</code> to verify live table read/write status. Existing localStorage records remain untouched.
            </div>
          ) : (
            <div className="att-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>MODULE TABLE</th>
                    <th>CONNECTION STATUS</th>
                    <th>ROW COUNT</th>
                    <th>NOTES</th>
                  </tr>
                </thead>
                <tbody>
                  {tableEntries.map(([name, info]) => (
                    <tr key={name}>
                      <td><code>{name}</code></td>
                      <td>
                        <span className={`att-pill ${info.ok ? 'tone-green' : 'tone-red'}`}>
                          {info.ok ? 'Connected' : info.missingTable ? 'Pending SQL Script' : 'Error'}
                        </span>
                      </td>
                      <td><b>{info.count}</b></td>
                      <td><small>{info.error || 'RLS & CRUD ready'}</small></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function findConflicts(events) {
  const conflicts = [];
  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      const a = events[i], b = events[j];
      if (a.day !== b.day) continue;
      const aStart = toMinutes(a.start), aEnd = toMinutes(a.end);
      const bStart = toMinutes(b.start), bEnd = toMinutes(b.end);
      if (!(aStart < bEnd && bStart < aEnd)) continue;

      const sameRoom = String(a.room || '').trim().toLowerCase() === String(b.room || '').trim().toLowerCase();
      const sameFaculty = String(a.faculty || '').trim().toLowerCase() === String(b.faculty || '').trim().toLowerCase();
      const sameBatch = Boolean(a.batch && b.batch) && String(a.batch).trim().toLowerCase() === String(b.batch).trim().toLowerCase();

      const overlapStartMin = Math.max(aStart, bStart);
      const overlapEndMin = Math.min(aEnd, bEnd);
      const formatMin = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      const timeSlot = a.start === b.start && a.end === b.end
        ? `${a.start} – ${a.end}`
        : `${a.start}–${a.end} overlaps ${b.start}–${b.end} (${formatMin(overlapStartMin)}–${formatMin(overlapEndMin)})`;
      const subjects = `${a.subject} (${a.code}) vs ${b.subject} (${b.code})`;
      const facultyNames = Array.from(new Set([a.faculty, b.faculty])).join(', ');
      const roomLabel = a.room === b.room ? a.room : `${a.room} / ${b.room}`;

      if (sameRoom) {
        conflicts.push({
          id: `${a.id}-${b.id}-room`,
          type: 'Classroom Conflict',
          day: a.day,
          timeSlot,
          room: roomLabel,
          subjects,
          facultyNames,
          batch: a.batch || b.batch || '',
          eventIds: [a.id, b.id],
          a,
          b
        });
      }
      if (sameFaculty) {
        conflicts.push({
          id: `${a.id}-${b.id}-faculty`,
          type: 'Faculty Conflict',
          day: a.day,
          timeSlot,
          room: roomLabel,
          subjects,
          facultyNames,
          batch: a.batch || b.batch || '',
          eventIds: [a.id, b.id],
          a,
          b
        });
      }
      if (sameBatch) {
        conflicts.push({
          id: `${a.id}-${b.id}-section`,
          type: 'Section Conflict',
          day: a.day,
          timeSlot,
          room: roomLabel,
          subjects,
          facultyNames,
          batch: a.batch,
          eventIds: [a.id, b.id],
          a,
          b
        });
      }
    }
  }
  return conflicts;
}

function ClassEventModal({ user, initialEvent, onClose, onSave, onDelete }) {
  const isEditing = Boolean(initialEvent);
  const isFaculty = user.role === 'Faculty';
  const [form, setForm] = useState(() => ({
    subject: initialEvent?.subject || '',
    code: initialEvent?.code || 'EC301',
    day: initialEvent?.day || 'Monday',
    start: initialEvent?.start || '09:00',
    end: initialEvent?.end || '10:00',
    room: initialEvent?.room || CLASSROOM_OPTIONS[0],
    batch: initialEvent?.batch || 'ECE-A',
    faculty: isFaculty ? user.name : (initialEvent?.faculty || 'Dr. Ananya Rao'),
    color: initialEvent?.color || 'violet'
  }));
  const [error, setError] = useState('');

  const roomChoices = Array.from(new Set([...CLASSROOM_OPTIONS, form.room].filter(Boolean)));
  const update = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    if (error) setError('');
  };

  const applySlotPreset = (slotStart) => {
    const startMin = toMinutes(slotStart);
    const endMin = startMin + 60;
    const endH = String(Math.floor(endMin / 60)).padStart(2, '0');
    const endM = String(endMin % 60).padStart(2, '0');
    setForm(f => ({ ...f, start: slotStart, end: `${endH}:${endM}` }));
    if (error) setError('');
  };

  const submit = (e) => {
    e.preventDefault();
    const res = onSave(form, isEditing ? initialEvent.id : null);
    if (res && !res.ok) {
      setError(res.error || 'Unable to save timetable class.');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal class-modal" onSubmit={submit} onClick={e => e.stopPropagation()} noValidate>
        <div className="modal-head">
          <div>
            <span className="eyebrow">{isFaculty ? 'FACULTY TIMETABLE' : 'WORKSPACE MANAGEMENT'}</span>
            <h2>{isEditing ? 'Edit scheduled class' : 'Add a class or lecture'}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal"><X /></button>
        </div>

        <div className="form-row">
          <Field label="Subject">
            <input
              required
              value={form.subject}
              onChange={e => update('subject', e.target.value)}
              placeholder="e.g. Digital Electronics"
            />
          </Field>
          <Field label="Subject code">
            <input
              value={form.code}
              onChange={e => update('code', e.target.value)}
              placeholder="e.g. EC301"
            />
          </Field>
        </div>

        <div className="form-row">
          <Field label="Day">
            <select value={form.day} onChange={e => update('day', e.target.value)}>
              {days.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="Class or section">
            <input
              required
              value={form.batch}
              onChange={e => update('batch', e.target.value)}
              placeholder="e.g. ECE-A"
            />
          </Field>
        </div>

        <div className="form-row">
          <Field label="Start time">
            <input
              type="time"
              required
              value={form.start}
              onChange={e => update('start', e.target.value)}
            />
          </Field>
          <Field label="End time">
            <input
              type="time"
              required
              value={form.end}
              onChange={e => update('end', e.target.value)}
            />
          </Field>
        </div>

        <div className="slot-presets">
          <span>Quick slots:</span>
          {slots.map(s => (
            <button
              type="button"
              key={s}
              className={`slot-chip ${form.start === s ? 'active' : ''}`}
              onClick={() => applySlotPreset(s)}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="form-row">
          <Field label="Classroom">
            <select value={form.room} onChange={e => update('room', e.target.value)}>
              {roomChoices.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="Card color">
            <select value={form.color} onChange={e => update('color', e.target.value)}>
              {COLOR_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </Field>
        </div>

        {isFaculty ? (
          <div className="assigned-faculty-note">
            <UserCheck size={14} />
            <span>Assigned faculty: <b>{user.name}</b></span>
          </div>
        ) : (
          <Field label="Faculty">
            <select value={form.faculty} onChange={e => update('faculty', e.target.value)}>
              <option>Dr. Ananya Rao</option>
              <option>Prof. Kiran Rao</option>
              <option>Prof. Neha Kulkarni</option>
            </select>
          </Field>
        )}

        {error && (
          <div className="error" role="alert">
            <AlertTriangle size={14} />
            <span>{error}</span>
          </div>
        )}

        <div className="modal-actions modal-actions-split">
          <div>
            {isEditing && (
              <button
                type="button"
                className="outline-btn danger-outline-btn"
                onClick={() => onDelete(initialEvent.id)}
              >
                <Trash2 size={14} /> Delete class
              </button>
            )}
          </div>
          <div className="modal-actions-right">
            <button type="button" className="outline-btn" onClick={onClose}>Cancel</button>
            <button className="primary-btn" type="submit">
              <Save size={15} /> {isEditing ? 'Save changes' : 'Save class'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function AddModal({ type, onClose, onPerson, onSubject }) {
  const [form, setForm] = useState({ name: '', email: '', type: 'Faculty', department: 'Electronics', code: '', faculty: 'Dr. Ananya Rao', hours: 3 });
  const update = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const title = type === 'People' ? 'Add a person' : 'Add a subject';
  const submit = (e) => {
    e.preventDefault();
    if (type === 'People') onPerson(form);
    else onSubject({ code: form.code, name: form.name, faculty: form.faculty, hours: Number(form.hours) });
  };
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onSubmit={submit} onClick={e => e.stopPropagation()}>
        <div className="modal-head">
          <div><span className="eyebrow">WORKSPACE MANAGEMENT</span><h2>{title}</h2></div>
          <button type="button" className="icon-btn" onClick={onClose}><X /></button>
        </div>
        {type === 'People' ? (
          <>
            <Field label="Full name"><input required value={form.name} onChange={e => update('name', e.target.value)} placeholder="Enter full name" /></Field>
            <Field label="Email address"><input required type="email" value={form.email} onChange={e => update('email', e.target.value)} placeholder="name@college.edu" /></Field>
            <div className="form-row">
              <Field label="Role"><select value={form.type} onChange={e => update('type', e.target.value)}><option>Faculty</option><option>Student</option></select></Field>
              <Field label="Department / batch"><input value={form.department} onChange={e => update('department', e.target.value)} /></Field>
            </div>
          </>
        ) : (
          <>
            <Field label="Subject name"><input required value={form.name} onChange={e => update('name', e.target.value)} placeholder="e.g. Engineering Mathematics" /></Field>
            <div className="form-row">
              <Field label="Subject code"><input required value={form.code} onChange={e => update('code', e.target.value)} placeholder="EC307" /></Field>
              <Field label="Hours per week"><input type="number" min="1" max="10" value={form.hours} onChange={e => update('hours', e.target.value)} /></Field>
            </div>
            <Field label="Assigned faculty">
              <select value={form.faculty} onChange={e => update('faculty', e.target.value)}>
                <option>Dr. Ananya Rao</option>
                <option>Prof. Kiran Rao</option>
                <option>Prof. Neha Kulkarni</option>
              </select>
            </Field>
          </>
        )}
        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onClose}>Cancel</button>
          <button className="primary-btn" type="submit"><Plus size={15} /> Save record</button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function NotificationTypeIcon({ type, size = 16 }) {
  if (type === 'announcement') return <Megaphone size={size} />;
  if (type === 'timetable') return <CalendarDays size={size} />;
  if (type === 'classroom') return <DoorOpen size={size} />;
  if (type === 'attendance_warning' || type === 'task_overdue' || type === 'exam_warning') return <AlertTriangle size={size} />;
  if (type === 'task_completed') return <FileCheck2 size={size} />;
  if (type === 'lost_found') return <PackageSearch size={size} />;
  if (type === 'exam') return <Award size={size} />;
  return <Sparkles size={size} />;
}

function ConfirmModal({ title, message, confirmLabel = 'Confirm', onCancel, onConfirm }) {
  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <div className="modal confirm-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <span className="eyebrow">CONFIRM ACTION</span>
            <h2>{title}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onCancel} aria-label="Close"><X /></button>
        </div>
        <p className="confirm-message">{message}</p>
        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onCancel}>Cancel</button>
          <button type="button" className="primary-btn danger-btn" onClick={onConfirm}>
            <Trash2 size={14} /> {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function AttendanceMeter({ stats, compact = false }) {
  return (
    <div className={`attendance-meter ${compact ? 'compact' : ''}`}>
      <div className="attendance-meter-head">
        <span className={`att-pill tone-${stats.tone}`}>
          {stats.hasRecords ? `${stats.percentage}%` : 'No data'}
        </span>
        {stats.isWarning && (
          <span className="att-warn-chip">
            <AlertTriangle size={11} /> Below {ATTENDANCE_THRESHOLD}%
          </span>
        )}
      </div>
      <div className={`att-progress tone-${stats.tone}`}>
        <i style={{ width: `${stats.hasRecords ? stats.percentage : 0}%` }} />
      </div>
    </div>
  );
}

function FacultyAttendanceView({ user, subjects, events, students, records, onSaveAttendance }) {
  const assignedSubjects = getFacultyAssignedSubjects(user.name, subjects, events);
  const [tab, setTab] = useState('Mark');
  const [selectedSubjectCode, setSelectedSubjectCode] = useState(() => assignedSubjects[0]?.code || '');
  const currentSubject = assignedSubjects.find(s => s.code === selectedSubjectCode) || assignedSubjects[0] || null;
  const availableBatches = currentSubject?.batches || ['ECE-A'];
  const [selectedBatch, setSelectedBatch] = useState(() => availableBatches[0] || 'ECE-A');
  const [selectedDate, setSelectedDate] = useState(getTodayIsoDate);
  const [statusMap, setStatusMap] = useState({});
  const [formError, setFormError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [historySubjectFilter, setHistorySubjectFilter] = useState('All');
  const [historyDateFilter, setHistoryDateFilter] = useState('');

  useEffect(() => {
    if (currentSubject && !currentSubject.batches.includes(selectedBatch)) {
      setSelectedBatch(currentSubject.batches[0] || 'ECE-A');
    }
  }, [selectedSubjectCode]);

  const classStudents = students.filter(s => s.batch === selectedBatch);

  // Preload saved records when switching subject / batch / date so edits update existing records cleanly
  useEffect(() => {
    if (!currentSubject) return;
    const nextMap = {};
    classStudents.forEach(stu => {
      const existing = records.find(
        r => r.studentId === stu.id &&
          r.subjectCode === currentSubject.code &&
          r.batch === selectedBatch &&
          r.date === selectedDate
      );
      nextMap[stu.id] = existing ? existing.status : 'Present';
    });
    setStatusMap(nextMap);
    setFormError('');
    setSaveMessage('');
  }, [selectedSubjectCode, selectedBatch, selectedDate, records]);

  if (assignedSubjects.length === 0) {
    return (
      <>
        <PageHeading eyebrow="FACULTY ATTENDANCE" title="Attendance" description="Mark and manage attendance for your assigned classes." />
        <div className="panel empty-state-panel">
          <ClipboardCheck size={28} />
          <b>No assigned subjects found</b>
          <p>Once subjects or timetable lectures are assigned to you, they will appear here for attendance tracking.</p>
        </div>
      </>
    );
  }

  const hasSavedForSelection = classStudents.some(stu =>
    records.some(
      r => r.studentId === stu.id &&
        r.subjectCode === currentSubject?.code &&
        r.batch === selectedBatch &&
        r.date === selectedDate
    )
  );

  const facultyRecords = records.filter(r =>
    assignedSubjects.some(s => s.code === r.subjectCode && s.batches.includes(r.batch))
  );
  const overallFacultyStats = calcAttendanceStats(facultyRecords);

  // Group history by (date, subjectCode, batch)
  const historyGroupsMap = new Map();
  facultyRecords.forEach(r => {
    const key = `${r.date}__${r.subjectCode}__${r.batch}`;
    if (!historyGroupsMap.has(key)) {
      historyGroupsMap.set(key, {
        key,
        date: r.date,
        subjectCode: r.subjectCode,
        subjectName: r.subjectName,
        batch: r.batch,
        updatedAt: r.updatedAt,
        items: []
      });
    }
    historyGroupsMap.get(key).items.push(r);
  });

  const historyGroups = Array.from(historyGroupsMap.values())
    .filter(g => (historySubjectFilter === 'All' || g.subjectCode === historySubjectFilter))
    .filter(g => (!historyDateFilter || g.date === historyDateFilter))
    .sort((a, b) => b.date.localeCompare(a.date));

  const markAllPresent = () => {
    const next = {};
    classStudents.forEach(stu => { next[stu.id] = 'Present'; });
    setStatusMap(next);
    setSaveMessage('');
    setFormError('');
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!currentSubject) return;
    const entries = classStudents.map(stu => ({
      studentId: stu.id,
      studentName: stu.name,
      usn: stu.usn,
      department: stu.department,
      faculty: user.name,
      status: statusMap[stu.id] || 'Present'
    }));
    const res = onSaveAttendance({
      subjectCode: currentSubject.code,
      subjectName: currentSubject.name,
      batch: selectedBatch,
      date: selectedDate,
      entries
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not save attendance.');
      setSaveMessage('');
    } else {
      setFormError('');
      setSaveMessage(
        res.warningsGenerated > 0
          ? `Saved! ${res.warningsGenerated} attendance shortage warning notification(s) sent.`
          : 'Attendance saved to localStorage successfully.'
      );
    }
  };

  const loadHistoryForEdit = (group) => {
    setSelectedSubjectCode(group.subjectCode);
    setSelectedBatch(group.batch);
    setSelectedDate(group.date);
    setTab('Mark');
  };

  const presentDraftCount = classStudents.filter(s => (statusMap[s.id] || 'Present') === 'Present').length;
  const absentDraftCount = classStudents.filter(s => statusMap[s.id] === 'Absent').length;
  const onDutyDraftCount = classStudents.filter(s => statusMap[s.id] === 'On Duty').length;

  return (
    <>
      <PageHeading
        eyebrow="FACULTY ATTENDANCE"
        title="Attendance"
        description={`Mark, edit, and review attendance for your assigned subjects (${user.name}).`}
        action={
          <div className="tabs">
            <button type="button" className={tab === 'Mark' ? 'active' : ''} onClick={() => setTab('Mark')}>Mark Attendance</button>
            <button type="button" className={tab === 'History' ? 'active' : ''} onClick={() => setTab('History')}>History</button>
            <button type="button" className={tab === 'Stats' ? 'active' : ''} onClick={() => setTab('Stats')}>Statistics</button>
          </div>
        }
      />

      <div className="stat-grid">
        <Stat icon={ClipboardCheck} label="Sessions marked" value={historyGroupsMap.size} trend="Assigned classes" tone="purple" />
        <Stat icon={Users} label="Students in class" value={classStudents.length} trend={`Section ${selectedBatch}`} tone="blue" />
        <Stat icon={TrendingUp} label="Average attendance" value={`${overallFacultyStats.percentage}%`} trend={`${overallFacultyStats.present}/${overallFacultyStats.total} Present`} tone="green" />
        <Stat icon={AlertTriangle} label="On Duty logged" value={overallFacultyStats.onDuty} trend="Tracked separately" tone="orange" />
      </div>

      {tab === 'Mark' && (
        <form className="panel" onSubmit={handleSave}>
          <div className="panel-head">
            <div>
              <h3>{hasSavedForSelection ? 'Edit saved attendance' : 'Mark class attendance'}</h3>
              <p>{hasSavedForSelection ? 'Existing records loaded for this date. Saving updates them without duplicates.' : 'Select subject, section, and date to mark student attendance.'}</p>
            </div>
            {hasSavedForSelection && <span className="soft-badge good"><CheckCircle2 size={13} /> Previously Saved</span>}
          </div>

          <div className="att-controls-grid">
            <Field label="Assigned subject">
              <select value={currentSubject?.code || ''} onChange={e => setSelectedSubjectCode(e.target.value)}>
                {assignedSubjects.map(s => (
                  <option key={s.code} value={s.code}>{s.code} · {s.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Class / section">
              <select value={selectedBatch} onChange={e => setSelectedBatch(e.target.value)}>
                {availableBatches.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </Field>
            <Field label="Attendance date">
              <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} required />
            </Field>
          </div>

          <div className="att-toolbar">
            <div className="att-summary-chips">
              <span className="att-chip present">Present: <b>{presentDraftCount}</b></span>
              <span className="att-chip absent">Absent: <b>{absentDraftCount}</b></span>
              <span className="att-chip onduty">On Duty: <b>{onDutyDraftCount}</b></span>
            </div>
            <button type="button" className="outline-btn" onClick={markAllPresent}>
              <CheckCheck size={15} /> Mark All Present
            </button>
          </div>

          {formError && <div className="error" role="alert"><AlertTriangle size={14} /><span>{formError}</span></div>}
          {saveMessage && <div className="success-banner" role="status"><CheckCircle2 size={15} /><span>{saveMessage}</span></div>}

          <div className="table-panel att-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>STUDENT</th>
                  <th>USN</th>
                  <th>SECTION</th>
                  <th>ATTENDANCE STATUS</th>
                </tr>
              </thead>
              <tbody>
                {classStudents.length === 0 ? (
                  <tr><td colSpan={4} className="empty-cell">No students enrolled in {selectedBatch}.</td></tr>
                ) : (
                  classStudents.map(stu => {
                    const current = statusMap[stu.id] || 'Present';
                    return (
                      <tr key={stu.id}>
                        <td>
                          <div className="person-cell">
                            <div className="mini-avatar">{stu.name.split(' ').map(x => x[0]).slice(0, 2).join('')}</div>
                            <div>
                              <b>{stu.name}</b>
                              <small className="table-sub">{stu.email}</small>
                            </div>
                          </div>
                        </td>
                        <td><code>{stu.usn}</code></td>
                        <td>{stu.batch}</td>
                        <td>
                          <div className="status-toggle-group" role="group" aria-label={`Status for ${stu.name}`}>
                            {ATTENDANCE_STATUSES.map(st => (
                              <button
                                key={st}
                                type="button"
                                className={`status-pill-btn ${current === st ? `active status-${st.toLowerCase().replace(/\s+/g, '-')}` : ''}`}
                                onClick={() => setStatusMap(m => ({ ...m, [stu.id]: st }))}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="att-save-foot">
            <small>Note: On Duty is stored separately from Present and does not inflate Present percentage automatically.</small>
            <button type="submit" className="primary-btn">
              <Save size={15} /> {hasSavedForSelection ? 'Update Attendance' : 'Save Attendance'}
            </button>
          </div>
        </form>
      )}

      {tab === 'History' && (
        <div className="panel">
          <div className="panel-head">
            <div><h3>Attendance history</h3><p>Filter past attendance logs by subject or date and edit any session.</p></div>
            <div className="toolbar-right">
              <select value={historySubjectFilter} onChange={e => setHistorySubjectFilter(e.target.value)}>
                <option value="All">All subjects</option>
                {assignedSubjects.map(s => <option key={s.code} value={s.code}>{s.code} · {s.name}</option>)}
              </select>
              <input
                type="date"
                className="date-filter-input"
                value={historyDateFilter}
                onChange={e => setHistoryDateFilter(e.target.value)}
                aria-label="Filter by date"
              />
              {historyDateFilter && (
                <button type="button" className="outline-btn" onClick={() => setHistoryDateFilter('')}>Clear</button>
              )}
            </div>
          </div>
          {historyGroups.length === 0 ? (
            <div className="empty-state-inline">No attendance records match your current filters.</div>
          ) : (
            <div className="table-panel">
              <table>
                <thead>
                  <tr><th>DATE</th><th>SUBJECT</th><th>SECTION</th><th>PRESENT</th><th>ABSENT</th><th>ON DUTY</th><th>ATTENDANCE</th><th>ACTION</th></tr>
                </thead>
                <tbody>
                  {historyGroups.map(g => {
                    const stats = calcAttendanceStats(g.items);
                    return (
                      <tr key={g.key}>
                        <td><b>{g.date}</b></td>
                        <td><b>{g.subjectName}</b><small className="table-sub">{g.subjectCode}</small></td>
                        <td>{g.batch}</td>
                        <td><span className="att-chip present">{stats.present}</span></td>
                        <td><span className="att-chip absent">{stats.absent}</span></td>
                        <td><span className="att-chip onduty">{stats.onDuty}</span></td>
                        <td><AttendanceMeter stats={stats} compact /></td>
                        <td>
                          <button type="button" className="outline-btn tiny-action-btn" onClick={() => loadHistoryForEdit(g)}>
                            <Pencil size={13} /> Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'Stats' && (
        <div className="content-grid">
          <div className="panel">
            <div className="panel-head"><div><h3>Subject-wise attendance</h3><p>Across all marked lectures</p></div></div>
            {assignedSubjects.map(sub => {
              const subRecs = facultyRecords.filter(r => r.subjectCode === sub.code);
              const stats = calcAttendanceStats(subRecs);
              return (
                <div className="att-breakdown-row" key={sub.code}>
                  <div className="att-breakdown-meta">
                    <b>{sub.name} ({sub.code})</b>
                    <small>{stats.present} Present · {stats.absent} Absent · {stats.onDuty} On Duty ({stats.total} records)</small>
                  </div>
                  <AttendanceMeter stats={stats} />
                </div>
              );
            })}
          </div>
          <div className="panel">
            <div className="panel-head"><div><h3>Student attendance in {selectedBatch}</h3><p>Combined across your assigned subjects</p></div></div>
            {classStudents.map(stu => {
              const stuRecs = facultyRecords.filter(r => r.studentId === stu.id);
              const stats = calcAttendanceStats(stuRecs);
              return (
                <div className="att-breakdown-row" key={stu.id}>
                  <div className="att-breakdown-meta">
                    <b>{stu.name} · <code>{stu.usn}</code></b>
                    <small>{stats.present}/{stats.total} Present · {stats.onDuty} On Duty</small>
                  </div>
                  <AttendanceMeter stats={stats} />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}

function StudentAttendanceView({ user, student, records, subjects }) {
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const studentRecords = records
    .filter(r => r.studentId === student?.id || r.usn === student?.usn)
    .sort((a, b) => b.date.localeCompare(a.date));

  const overall = calcAttendanceStats(studentRecords);

  const subjectMap = new Map();
  subjects
    .filter(s => !s.batches || s.batches.includes(student?.batch || 'ECE-A'))
    .forEach(s => subjectMap.set(s.code, { code: s.code, name: s.name, faculty: s.faculty, items: [] }));

  studentRecords.forEach(r => {
    if (!subjectMap.has(r.subjectCode)) {
      subjectMap.set(r.subjectCode, { code: r.subjectCode, name: r.subjectName, faculty: r.faculty, items: [] });
    }
    subjectMap.get(r.subjectCode).items.push(r);
  });

  const subjectSummaries = Array.from(subjectMap.values());
  const lowSubjects = subjectSummaries.filter(s => calcAttendanceStats(s.items).isWarning);

  const filteredHistory = studentRecords
    .filter(r => subjectFilter === 'All' || r.subjectCode === subjectFilter)
    .filter(r => statusFilter === 'All' || r.status === statusFilter);

  return (
    <>
      <PageHeading
        eyebrow="STUDENT ATTENDANCE"
        title="My Attendance"
        description={`${user.name} (${student?.usn || '1ST24EC001'}) · Section ${student?.batch || 'ECE-A'} · Threshold: ${ATTENDANCE_THRESHOLD}%`}
      />

      {(overall.isWarning || lowSubjects.length > 0) && (
        <div className="timetable-conflict-banner" role="alert">
          <AlertTriangle size={18} />
          <div>
            <b>Attendance Shortage Warning (Below {ATTENDANCE_THRESHOLD}%)</b>
            <span>
              {overall.isWarning
                ? `Your overall attendance is ${overall.percentage}%. `
                : ''}
              {lowSubjects.length > 0
                ? `Subjects below ${ATTENDANCE_THRESHOLD}%: ${lowSubjects.map(s => `${s.name} (${calcAttendanceStats(s.items).percentage}%)`).join(', ')}.`
                : 'Attend upcoming classes to maintain eligibility.'}
            </span>
          </div>
        </div>
      )}

      <div className="stat-grid">
        <Stat icon={TrendingUp} label="Overall percentage" value={`${overall.percentage}%`} trend={overall.isWarning ? 'Below 75% warning' : 'Meeting threshold'} tone={overall.tone === 'green' ? 'green' : 'orange'} />
        <Stat icon={CalendarDays} label="Total classes conducted" value={overall.total} trend="Recorded lectures" tone="purple" />
        <Stat icon={CheckCircle2} label="Classes attended" value={overall.present} trend="Status: Present" tone="blue" />
        <Stat icon={AlertCircle} label="Classes missed" value={overall.absent} trend={`${overall.onDuty} On Duty (separate)`} tone="orange" />
      </div>

      <div className="panel overall-att-panel">
        <div className="panel-head">
          <div>
            <h3>Overall attendance summary</h3>
            <p>Formula: (Classes Attended / Total Classes Conducted) × 100 · On Duty is tracked separately.</p>
          </div>
          <span className={`att-pill tone-${overall.tone}`}>{overall.percentage}%</span>
        </div>
        <AttendanceMeter stats={overall} />
        <div className="att-legend">
          <span><i className="dot green" /> 75% and above (Good)</span>
          <span><i className="dot yellow" /> 65% – 74% (Warning)</span>
          <span><i className="dot red" /> Below 65% (Critical)</span>
          <span className="onduty-note">On Duty sessions: <b>{overall.onDuty}</b></span>
        </div>
      </div>

      <div className="panel att-subjects-panel">
        <div className="panel-head">
          <div><h3>Subject-wise attendance</h3><p>Progress across your enrolled courses</p></div>
        </div>
        <div className="subject-att-grid">
          {subjectSummaries.map(sub => {
            const st = calcAttendanceStats(sub.items);
            return (
              <div className={`subject-att-card tone-border-${st.tone}`} key={sub.code}>
                <div className="subject-att-top">
                  <div>
                    <span className="soft-badge">{sub.code}</span>
                    <h4>{sub.name}</h4>
                    <small>{sub.faculty}</small>
                  </div>
                  <span className={`att-pill tone-${st.tone}`}>{st.hasRecords ? `${st.percentage}%` : '—'}</span>
                </div>
                <AttendanceMeter stats={st} />
                <div className="subject-att-counts">
                  <span>Conducted: <b>{st.total}</b></span>
                  <span>Present: <b>{st.present}</b></span>
                  <span>Missed: <b>{st.absent}</b></span>
                  <span>On Duty: <b>{st.onDuty}</b></span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div><h3>Lecture-by-lecture attendance history</h3><p>Status for each recorded session</p></div>
          <div className="toolbar-right">
            <select value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)}>
              <option value="All">All subjects</option>
              {subjectSummaries.map(s => <option key={s.code} value={s.code}>{s.code} · {s.name}</option>)}
            </select>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="All">All statuses</option>
              {ATTENDANCE_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
            </select>
          </div>
        </div>
        {filteredHistory.length === 0 ? (
          <div className="empty-state-inline">No lecture attendance entries found for the selected filter.</div>
        ) : (
          <div className="table-panel">
            <table>
              <thead><tr><th>DATE</th><th>SUBJECT</th><th>FACULTY</th><th>SECTION</th><th>STATUS</th></tr></thead>
              <tbody>
                {filteredHistory.map(r => (
                  <tr key={r.id}>
                    <td><b>{r.date}</b></td>
                    <td><b>{r.subjectName}</b><small className="table-sub">{r.subjectCode}</small></td>
                    <td>{r.faculty}</td>
                    <td>{r.batch}</td>
                    <td>
                      <span className={`att-chip ${r.status.toLowerCase().replace(/\s+/g, '')}`}>
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

function AdminAttendanceView({ students, subjects, records, query }) {
  const [viewTab, setViewTab] = useState('Overview');
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(null);

  const overall = calcAttendanceStats(records);
  const departments = Array.from(new Set(students.map(s => s.department)));
  const batches = Array.from(new Set(students.map(s => s.batch)));

  const effectiveSearch = (studentSearch || query || '').trim().toLowerCase();
  const matchedStudents = students.filter(s =>
    `${s.name} ${s.usn} ${s.department} ${s.batch}`.toLowerCase().includes(effectiveSearch)
  );
  const selectedStudent = students.find(s => s.id === selectedStudentId) || null;
  const selectedStudentRecords = selectedStudent
    ? records.filter(r => r.studentId === selectedStudent.id).sort((a, b) => b.date.localeCompare(a.date))
    : [];

  // Group recent faculty attendance updates
  const updateSessionsMap = new Map();
  records.forEach(r => {
    const key = `${r.date}__${r.subjectCode}__${r.batch}`;
    if (!updateSessionsMap.has(key)) {
      updateSessionsMap.set(key, {
        key,
        date: r.date,
        subjectCode: r.subjectCode,
        subjectName: r.subjectName,
        batch: r.batch,
        updatedBy: r.updatedBy || r.faculty,
        updatedAt: r.updatedAt,
        items: []
      });
    }
    updateSessionsMap.get(key).items.push(r);
  });
  const recentUpdates = Array.from(updateSessionsMap.values()).sort((a, b) =>
    String(b.updatedAt || b.date).localeCompare(String(a.updatedAt || a.date))
  );

  return (
    <>
      <PageHeading
        eyebrow="INSTITUTION ATTENDANCE"
        title="Attendance Management"
        description="Monitor overall, department, class, subject, and individual student attendance reports."
        action={
          <div className="tabs">
            {['Overview', 'Students', 'Updates'].map(t => (
              <button key={t} type="button" className={viewTab === t ? 'active' : ''} onClick={() => setViewTab(t)}>{t}</button>
            ))}
          </div>
        }
      />

      <div className="stat-grid">
        <Stat icon={TrendingUp} label="Overall attendance" value={`${overall.percentage}%`} trend={`${overall.present}/${overall.total} Present`} tone={overall.tone === 'green' ? 'green' : 'orange'} />
        <Stat icon={Users} label="Students tracked" value={students.length} trend={`${batches.length} active sections`} tone="blue" />
        <Stat icon={AlertTriangle} label="Students below 75%" value={students.filter(s => calcAttendanceStats(records.filter(r => r.studentId === s.id)).isWarning).length} trend="Needs attention" tone="orange" />
        <Stat icon={ClipboardCheck} label="Faculty updates" value={recentUpdates.length} trend={`${overall.onDuty} On Duty entries`} tone="purple" />
      </div>

      {viewTab === 'Overview' && (
        <>
          <div className="content-grid">
            <div className="panel">
              <div className="panel-head"><div><h3>Department-wise attendance</h3><p>Attendance rate across academic departments</p></div></div>
              {departments.map(dept => {
                const deptRecs = records.filter(r => r.department === dept);
                const st = calcAttendanceStats(deptRecs);
                return (
                  <div className="att-breakdown-row" key={dept}>
                    <div className="att-breakdown-meta">
                      <b>{dept}</b>
                      <small>{st.present} Present · {st.absent} Absent · {st.onDuty} On Duty</small>
                    </div>
                    <AttendanceMeter stats={st} />
                  </div>
                );
              })}
            </div>

            <div className="panel">
              <div className="panel-head"><div><h3>Class-wise attendance</h3><p>Breakdown by batch / section</p></div></div>
              {batches.map(batch => {
                const batchRecs = records.filter(r => r.batch === batch);
                const st = calcAttendanceStats(batchRecs);
                return (
                  <div className="att-breakdown-row" key={batch}>
                    <div className="att-breakdown-meta">
                      <b>Section {batch}</b>
                      <small>{students.filter(s => s.batch === batch).length} students · {st.total} records</small>
                    </div>
                    <AttendanceMeter stats={st} />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head"><div><h3>Subject-wise attendance</h3><p>Attendance distribution across curriculum subjects</p></div></div>
            <div className="bar-chart att-bar-chart">
              {subjects.map(sub => {
                const st = calcAttendanceStats(records.filter(r => r.subjectCode === sub.code));
                return (
                  <div className="bar-col" key={sub.code}>
                    <b>{st.hasRecords ? `${st.percentage}%` : '0%'}</b>
                    <div className="bar-track">
                      <i className={`tone-fill-${st.tone}`} style={{ height: `${Math.max(8, st.percentage)}%` }} />
                    </div>
                    <small>{sub.code}</small>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {viewTab === 'Students' && (
        <div className="panel">
          <div className="panel-head">
            <div><h3>Student attendance reports</h3><p>Search for a student and click to inspect their individual report</p></div>
            <div className="searchbox inline-search">
              <Search size={15} />
              <input
                value={studentSearch}
                onChange={e => setStudentSearch(e.target.value)}
                placeholder="Search by name, USN, batch..."
              />
            </div>
          </div>
          <div className="table-panel">
            <table>
              <thead><tr><th>STUDENT</th><th>USN</th><th>DEPARTMENT / BATCH</th><th>ATTENDED</th><th>ON DUTY</th><th>PERCENTAGE</th><th></th></tr></thead>
              <tbody>
                {matchedStudents.length === 0 ? (
                  <tr><td colSpan={7} className="empty-cell">No matching students found.</td></tr>
                ) : (
                  matchedStudents.map(stu => {
                    const st = calcAttendanceStats(records.filter(r => r.studentId === stu.id));
                    return (
                      <tr key={stu.id}>
                        <td><b>{stu.name}</b><small className="table-sub">{stu.email}</small></td>
                        <td><code>{stu.usn}</code></td>
                        <td>{stu.department}<small className="table-sub">{stu.batch}</small></td>
                        <td>{st.present} / {st.total}</td>
                        <td>{st.onDuty}</td>
                        <td><AttendanceMeter stats={st} compact /></td>
                        <td>
                          <button type="button" className="outline-btn tiny-action-btn" onClick={() => setSelectedStudentId(stu.id)}>
                            View report
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewTab === 'Updates' && (
        <div className="panel">
          <div className="panel-head"><div><h3>Faculty attendance update monitor</h3><p>Recent attendance submissions and edits made by faculty</p></div></div>
          {recentUpdates.length === 0 ? (
            <div className="empty-state-inline">No faculty attendance updates recorded yet.</div>
          ) : (
            <div className="table-panel">
              <table>
                <thead><tr><th>DATE</th><th>SUBJECT</th><th>SECTION</th><th>UPDATED BY</th><th>SUMMARY</th><th>TIMESTAMP</th></tr></thead>
                <tbody>
                  {recentUpdates.map(u => {
                    const st = calcAttendanceStats(u.items);
                    const dt = formatDateTimeLabel(u.updatedAt);
                    return (
                      <tr key={u.key}>
                        <td><b>{u.date}</b></td>
                        <td><b>{u.subjectName}</b><small className="table-sub">{u.subjectCode}</small></td>
                        <td>{u.batch}</td>
                        <td>{u.updatedBy}</td>
                        <td>{st.present} Present · {st.absent} Absent · {st.onDuty} On Duty</td>
                        <td>{dt.date}{dt.time ? ` · ${dt.time}` : ''}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {selectedStudent && (
        <div className="modal-backdrop" onClick={() => setSelectedStudentId(null)}>
          <div className="modal class-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span className="eyebrow">INDIVIDUAL ATTENDANCE REPORT</span>
                <h2>{selectedStudent.name} ({selectedStudent.usn})</h2>
              </div>
              <button type="button" className="icon-btn" onClick={() => setSelectedStudentId(null)}><X /></button>
            </div>
            <p className="muted-sub">{selectedStudent.department} · Section {selectedStudent.batch}</p>
            <AttendanceMeter stats={calcAttendanceStats(selectedStudentRecords)} />
            <div className="table-panel individual-att-table">
              <table>
                <thead><tr><th>DATE</th><th>SUBJECT</th><th>FACULTY</th><th>STATUS</th></tr></thead>
                <tbody>
                  {selectedStudentRecords.length === 0 ? (
                    <tr><td colSpan={4} className="empty-cell">No records found for this student.</td></tr>
                  ) : (
                    selectedStudentRecords.map(r => (
                      <tr key={r.id}>
                        <td>{r.date}</td>
                        <td><b>{r.subjectName}</b> <small>({r.subjectCode})</small></td>
                        <td>{r.faculty}</td>
                        <td><span className={`att-chip ${r.status.toLowerCase().replace(/\s+/g, '')}`}>{r.status}</span></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="modal-actions">
              <button type="button" className="primary-btn" onClick={() => setSelectedStudentId(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function AnnouncementsView({ user, announcements, subjects, events, students, query, onSave, onDelete, onMarkRead }) {
  const isAdmin = user.role === 'Admin';
  const isFaculty = user.role === 'Faculty';
  const isStudent = user.role === 'Student';
  const canAuthor = isAdmin || isFaculty;

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [localSearch, setLocalSearch] = useState('');
  const [modalDraft, setModalDraft] = useState(null);
  const [detailItem, setDetailItem] = useState(null);

  const facultyBatches = isFaculty ? getFacultyAssignedBatches(user.name, subjects, events) : [];
  const allDepartments = Array.from(new Set(students.map(s => s.department)));
  const allBatches = Array.from(new Set(students.map(s => s.batch)));

  const effectiveSearch = (localSearch || query || '').trim().toLowerCase();
  const shown = announcements
    .filter(a => categoryFilter === 'All' || a.category === categoryFilter)
    .filter(a => `${a.title} ${a.description} ${a.authorName} ${a.category}`.toLowerCase().includes(effectiveSearch))
    .sort((a, b) => String(b.createdAt || b.publishDate).localeCompare(String(a.createdAt || a.publishDate)));

  const openCreateModal = (preset = {}) => {
    setModalDraft({
      title: preset.title || '',
      description: preset.description || '',
      category: preset.category || 'Academic',
      audience: isFaculty ? 'Class' : 'Everyone',
      targetDepartment: allDepartments[0] || 'Electronics',
      targetBatch: (isFaculty ? facultyBatches[0] : allBatches[0]) || 'ECE-A',
      priority: preset.priority || 'Normal',
      publishDate: getTodayIsoDate(),
      expiryDate: '',
      status: 'Published'
    });
  };

  const canModify = (ann) => isAdmin || (isFaculty && ann.authorName === user.name);

  const openDetails = (ann) => {
    onMarkRead(ann.id);
    setDetailItem(ann);
  };

  return (
    <>
      <PageHeading
        eyebrow="COMMUNICATION HUB"
        title="Announcements"
        description={
          isAdmin
            ? 'Publish and manage institution-wide, department, and class announcements.'
            : isFaculty
              ? 'Share assignment reminders, test schedules, and academic updates with your assigned classes.'
              : 'Stay updated with notices, test schedules, and academic announcements relevant to you.'
        }
        action={
          canAuthor && (
            <button type="button" className="primary-btn" onClick={() => openCreateModal()}>
              <Plus size={16} /> New announcement
            </button>
          )
        }
      />

      {isFaculty && (
        <div className="quick-template-bar">
          <span>Quick publish for assigned classes:</span>
          <button type="button" className="outline-btn" onClick={() => openCreateModal({ title: 'Assignment Reminder: ', category: 'Academic', priority: 'Normal' })}>
            Assignment reminder
          </button>
          <button type="button" className="outline-btn" onClick={() => openCreateModal({ title: 'Test Schedule: ', category: 'Examination', priority: 'High' })}>
            Test schedule
          </button>
          <button type="button" className="outline-btn" onClick={() => openCreateModal({ title: 'Academic Update: ', category: 'Academic', priority: 'Normal' })}>
            Academic update
          </button>
        </div>
      )}

      <div className="toolbar">
        <div className="tabs">
          {['All', ...ANNOUNCEMENT_CATEGORIES].map(cat => (
            <button key={cat} type="button" className={categoryFilter === cat ? 'active' : ''} onClick={() => setCategoryFilter(cat)}>
              {cat}
            </button>
          ))}
        </div>
        <div className="toolbar-right">
          <div className="searchbox inline-search">
            <Search size={14} />
            <input value={localSearch} onChange={e => setLocalSearch(e.target.value)} placeholder="Filter announcements..." />
          </div>
          <span className="soft-badge">{shown.length} total</span>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="panel empty-state-panel">
          <Megaphone size={28} />
          <b>No announcements found</b>
          <p>{canAuthor ? 'Create a new announcement to notify students and faculty.' : 'There are no announcements in this category right now.'}</p>
        </div>
      ) : (
        <div className="announcement-grid">
          {shown.map(ann => {
            const isRead = (ann.readBy || []).some(em => em.toLowerCase() === user.email.toLowerCase());
            const audienceLabel = ann.audience === 'Class'
              ? `Class: ${ann.targetBatch}`
              : ann.audience === 'Department'
                ? `Dept: ${ann.targetDepartment}`
                : ann.audience;
            return (
              <article key={ann.id} className={`panel announcement-card ${!isRead ? 'unread-ann' : ''}`}>
                <div className="announcement-card-top">
                  <div className="announcement-badges">
                    <span className={`ann-cat-badge cat-${ann.category.toLowerCase()}`}>{ann.category}</span>
                    <span className={`ann-prio-badge prio-${ann.priority.toLowerCase()}`}>{ann.priority}</span>
                    {!isRead && <span className="ann-new-badge">NEW</span>}
                    {ann.status === 'Draft' && <span className="soft-badge">Draft</span>}
                  </div>
                  {canModify(ann) && (
                    <div className="table-actions">
                      <button type="button" className="icon-btn tiny" onClick={() => setModalDraft({ ...ann })} title="Edit announcement">
                        <Pencil size={13} />
                      </button>
                      <button type="button" className="icon-btn tiny danger" onClick={() => onDelete(ann)} title="Delete announcement">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>

                <h3>{ann.title}</h3>
                <p>{ann.description}</p>

                <div className="announcement-meta">
                  <span><Users size={12} /> {audienceLabel}</span>
                  <span><CalendarRange size={12} /> {ann.publishDate}{ann.expiryDate ? ` → ${ann.expiryDate}` : ''}</span>
                  <span><UserCheck size={12} /> {ann.authorName} ({ann.authorRole})</span>
                </div>

                <div className="announcement-foot">
                  <button type="button" className="text-btn" onClick={() => openDetails(ann)}>
                    View details <ArrowUpRight size={13} />
                  </button>
                  {isStudent && !isRead && (
                    <button type="button" className="outline-btn tiny-action-btn" onClick={() => onMarkRead(ann.id)}>
                      <Check size={12} /> Mark as read
                    </button>
                  )}
                  {isRead && <span className="read-tag"><CheckCheck size={12} /> Read</span>}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalDraft && (
        <AnnouncementModal
          user={user}
          draft={modalDraft}
          facultyBatches={facultyBatches}
          allDepartments={allDepartments}
          allBatches={allBatches}
          onClose={() => setModalDraft(null)}
          onSave={onSave}
        />
      )}

      {detailItem && (
        <div className="modal-backdrop" onClick={() => setDetailItem(null)}>
          <div className="modal class-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span className="eyebrow">{detailItem.category.toUpperCase()} · {detailItem.priority.toUpperCase()} PRIORITY</span>
                <h2>{detailItem.title}</h2>
              </div>
              <button type="button" className="icon-btn" onClick={() => setDetailItem(null)}><X /></button>
            </div>
            <p className="detail-description">{detailItem.description}</p>
            <div className="detail-meta-box">
              <div><span>Published by</span><b>{detailItem.authorName} ({detailItem.authorRole})</b></div>
              <div><span>Target audience</span><b>{detailItem.audience === 'Class' ? detailItem.targetBatch : detailItem.audience === 'Department' ? detailItem.targetDepartment : detailItem.audience}</b></div>
              <div><span>Publication date</span><b>{detailItem.publishDate}</b></div>
              {detailItem.expiryDate && <div><span>Expires on</span><b>{detailItem.expiryDate}</b></div>}
            </div>
            <div className="modal-actions">
              <button type="button" className="primary-btn" onClick={() => setDetailItem(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function AnnouncementModal({ user, draft, facultyBatches, allDepartments, allBatches, onClose, onSave }) {
  const isAdmin = user.role === 'Admin';
  const isEditing = Boolean(draft.id);
  const [form, setForm] = useState(draft);
  const [error, setError] = useState('');

  const update = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    if (error) setError('');
  };

  const submit = (e) => {
    e.preventDefault();
    const res = onSave(form);
    if (!res.ok) {
      setError(res.error || 'Unable to save announcement.');
    } else {
      onClose();
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal class-modal" onSubmit={submit} onClick={e => e.stopPropagation()} noValidate>
        <div className="modal-head">
          <div>
            <span className="eyebrow">{isAdmin ? 'INSTITUTION ANNOUNCEMENT' : 'CLASS ANNOUNCEMENT'}</span>
            <h2>{isEditing ? 'Edit announcement' : 'Create announcement'}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}><X /></button>
        </div>

        <Field label="Title">
          <input required value={form.title} onChange={e => update('title', e.target.value)} placeholder="Enter announcement title" />
        </Field>

        <Field label="Description">
          <textarea
            rows={4}
            required
            value={form.description}
            onChange={e => update('description', e.target.value)}
            placeholder="Write the full announcement details..."
          />
        </Field>

        <div className="form-row">
          <Field label="Category">
            <select value={form.category} onChange={e => update('category', e.target.value)}>
              {ANNOUNCEMENT_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Priority">
            <select value={form.priority} onChange={e => update('priority', e.target.value)}>
              {ANNOUNCEMENT_PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </Field>
        </div>

        <div className="form-row">
          <Field label="Target audience">
            {isAdmin ? (
              <select value={form.audience} onChange={e => update('audience', e.target.value)}>
                <option value="Everyone">Everyone</option>
                <option value="Students">Students</option>
                <option value="Faculty">Faculty</option>
                <option value="Department">Specific department</option>
                <option value="Class">Specific class or section</option>
              </select>
            ) : (
              <select value="Class" disabled>
                <option value="Class">Assigned class / section only</option>
              </select>
            )}
          </Field>

          {form.audience === 'Department' && isAdmin ? (
            <Field label="Select department">
              <select value={form.targetDepartment} onChange={e => update('targetDepartment', e.target.value)}>
                {allDepartments.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
          ) : form.audience === 'Class' ? (
            <Field label="Select class / section">
              <select value={form.targetBatch} onChange={e => update('targetBatch', e.target.value)}>
                {(isAdmin ? allBatches : facultyBatches).map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </Field>
          ) : (
            <Field label="Status">
              <select value={form.status || 'Published'} onChange={e => update('status', e.target.value)}>
                <option value="Published">Publish immediately</option>
                <option value="Draft">Save as draft</option>
              </select>
            </Field>
          )}
        </div>

        <div className="form-row">
          <Field label="Publication date">
            <input type="date" required value={form.publishDate} onChange={e => update('publishDate', e.target.value)} />
          </Field>
          <Field label="Expiry date (optional)">
            <input type="date" value={form.expiryDate || ''} onChange={e => update('expiryDate', e.target.value)} />
          </Field>
        </div>

        {error && <div className="error" role="alert"><AlertTriangle size={14} /><span>{error}</span></div>}

        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-btn">
            <Send size={14} /> {isEditing ? 'Save changes' : form.status === 'Draft' ? 'Save draft' : 'Publish announcement'}
          </button>
        </div>
      </form>
    </div>
  );
}

function NotificationsView({ user, notifications, onMarkRead, onMarkAllRead }) {
  const [filter, setFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  const emailLower = user.email.toLowerCase();
  const unreadCount = notifications.filter(
    n => !(n.readBy || []).some(em => em.toLowerCase() === emailLower)
  ).length;

  const shown = notifications
    .filter(n => {
      const isRead = (n.readBy || []).some(em => em.toLowerCase() === emailLower);
      if (filter === 'Unread' && isRead) return false;
      if (filter === 'Read' && !isRead) return false;
      if (typeFilter !== 'All' && n.type !== typeFilter) return false;
      return true;
    })
    .sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));

  return (
    <>
      <PageHeading
        eyebrow="NOTIFICATIONS CENTER"
        title="Notifications"
        description={`Notification history for ${user.name} (${unreadCount} unread).`}
        action={
          unreadCount > 0 && (
            <button type="button" className="primary-btn" onClick={onMarkAllRead}>
              <CheckCheck size={15} /> Mark All as Read
            </button>
          )
        }
      />

      <div className="toolbar">
        <div className="tabs">
          {['All', 'Unread', 'Read'].map(f => (
            <button key={f} type="button" className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>{f}</button>
          ))}
        </div>
        <div className="toolbar-right">
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="All">All types</option>
            <option value="announcement">Announcements</option>
            <option value="timetable">Timetable changes</option>
            <option value="classroom">Classroom changes</option>
            <option value="attendance_warning">Attendance warnings</option>
            <option value="task_overdue">Overdue task alerts</option>
            <option value="task_completed">Completed tasks</option>
            <option value="lost_found">Lost &amp; Found updates</option>
            <option value="exam">Examination seat allocations</option>
            <option value="exam_warning">Exam capacity alerts</option>
            <option value="academic">Academic updates</option>
          </select>
          <span className="soft-badge">{shown.length} notifications</span>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="panel empty-state-panel">
          <Bell size={28} />
          <b>No notifications to show</b>
          <p>You are all caught up across timetable updates, attendance alerts, and announcements.</p>
        </div>
      ) : (
        <div className="panel notif-history-list">
          {shown.map(n => {
            const isRead = (n.readBy || []).some(em => em.toLowerCase() === emailLower);
            const dt = formatDateTimeLabel(n.timestamp);
            return (
              <div key={n.id} className={`notif-history-row ${isRead ? 'read' : 'unread'}`}>
                <div className={`notif-type-icon type-${n.type}`}>
                  <NotificationTypeIcon type={n.type} size={17} />
                </div>
                <div className="notif-history-body">
                  <div className="notif-history-top">
                    <b>{n.title}</b>
                    {!isRead && <span className="ann-new-badge">UNREAD</span>}
                  </div>
                  <p>{n.description}</p>
                  <small>{dt.date}{dt.time ? ` · ${dt.time}` : ''}</small>
                </div>
                {!isRead ? (
                  <button type="button" className="outline-btn tiny-action-btn" onClick={() => onMarkRead(n.id)}>
                    <Check size={13} /> Mark as Read
                  </button>
                ) : (
                  <span className="read-tag"><CheckCheck size={13} /> Read</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function AcademicTasksAdminView({ tasks, subjects, query }) {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [semFilter, setSemFilter] = useState('All');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const todayStr = getTodayIsoDate();
  const enriched = tasks.map(t => ({ ...t, effectiveStatus: getEffectiveTaskStatus(t, todayStr) }));

  const totalCount = enriched.length;
  const completedCount = enriched.filter(t => t.effectiveStatus === 'Completed').length;
  const overdueTasks = enriched.filter(t => t.effectiveStatus === 'Overdue');
  const incompleteTasks = enriched.filter(t => t.effectiveStatus !== 'Completed');
  const pendingCount = enriched.filter(t => t.effectiveStatus === 'Pending' || t.effectiveStatus === 'In Progress').length;

  const departments = Array.from(new Set(enriched.map(t => t.department).filter(Boolean)));
  const semesters = Array.from(new Set(enriched.map(t => t.semester).filter(Boolean)));
  const subjectOptions = Array.from(new Set([
    ...subjects.map(s => s.code),
    ...enriched.map(t => t.subjectCode).filter(Boolean)
  ]));

  const effectiveSearch = (search || query || '').trim().toLowerCase();
  const shown = enriched
    .filter(t => deptFilter === 'All' || t.department === deptFilter)
    .filter(t => semFilter === 'All' || t.semester === semFilter)
    .filter(t => subjectFilter === 'All' || t.subjectCode === subjectFilter)
    .filter(t => {
      if (statusFilter === 'All') return true;
      if (statusFilter === 'Incomplete') return t.effectiveStatus !== 'Completed';
      return t.effectiveStatus === statusFilter;
    })
    .filter(t => `${t.title} ${t.description} ${t.facultyName} ${t.subjectName} ${t.subjectCode} ${t.category}`.toLowerCase().includes(effectiveSearch))
    .sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)));

  return (
    <>
      <PageHeading
        eyebrow="ACADEMIC MONITORING"
        title="Academic Tasks"
        description="Monitor faculty academic milestones, completion percentages, deadlines, and overdue alerts."
        action={
          incompleteTasks.length > 0 && (
            <button
              type="button"
              className="outline-btn"
              onClick={() => setStatusFilter(s => (s === 'Incomplete' ? 'All' : 'Incomplete'))}
            >
              <Filter size={14} /> {statusFilter === 'Incomplete' ? 'Show All Tasks' : `Review Incomplete (${incompleteTasks.length})`}
            </button>
          )
        }
      />

      <div className="stat-grid">
        <Stat icon={ListChecks} label="Total Tasks" value={totalCount} trend="Across departments" tone="purple" />
        <Stat icon={CheckCircle2} label="Completed Tasks" value={completedCount} trend={`${totalCount ? Math.round((completedCount / totalCount) * 100) : 0}% completed`} tone="green" />
        <Stat icon={Clock3} label="Pending Tasks" value={pendingCount} trend="Pending & In Progress" tone="blue" />
        <Stat icon={AlertTriangle} label="Overdue Tasks" value={overdueTasks.length} trend={overdueTasks.length ? 'Admin alert active' : 'All on track'} tone="orange" />
      </div>

      {incompleteTasks.length > 0 && (
        <section className={`panel task-alerts-panel ${overdueTasks.length ? 'has-overdue' : ''}`}>
          <div className="panel-head">
            <div>
              <h3>Incomplete &amp; Overdue Task Alerts</h3>
              <p>Automatic monitoring of pending and past-deadline faculty tasks</p>
            </div>
            <button type="button" className="text-btn" onClick={() => setStatusFilter('Incomplete')}>
              Filter all incomplete <ArrowUpRight size={13} />
            </button>
          </div>
          <div className="task-alert-list">
            {(overdueTasks.length > 0 ? overdueTasks : incompleteTasks.slice(0, 4)).map(t => (
              <div className={`task-alert-row tone-${getTaskStatusTone(t.effectiveStatus)}`} key={`alert-${t.id}`} role="alert">
                <AlertTriangle size={16} />
                <div className="task-alert-body">
                  <b>{t.title}</b>
                  <span>
                    Faculty: <b>{t.facultyName}</b> · Dept: <b>{t.department}</b> · Deadline: <b>{t.deadline}</b>
                  </span>
                </div>
                <span className={`task-status-badge tone-${getTaskStatusTone(t.effectiveStatus)}`}>
                  {t.effectiveStatus}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="panel">
        <div className="task-filter-bar">
          <div className="searchbox inline-search">
            <Search size={15} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search tasks or faculty..."
            />
          </div>
          <div className="task-filter-selects">
            <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)} aria-label="Filter by department">
              <option value="All">All departments</option>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <select value={semFilter} onChange={e => setSemFilter(e.target.value)} aria-label="Filter by semester">
              <option value="All">All semesters</option>
              {semesters.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)} aria-label="Filter by subject">
              <option value="All">All subjects</option>
              {subjectOptions.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by status">
              <option value="All">All statuses</option>
              <option value="Incomplete">All Incomplete</option>
              <option value="Overdue">Overdue</option>
              <option value="In Progress">In Progress</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="empty-state-inline">No academic tasks match the selected filters.</div>
        ) : (
          <div className="table-panel">
            <table>
              <thead>
                <tr>
                  <th>TASK &amp; CATEGORY</th>
                  <th>FACULTY</th>
                  <th>DEPT / SUBJECT</th>
                  <th>DEADLINE</th>
                  <th>COMPLETION</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {shown.map(t => {
                  const tone = getTaskStatusTone(t.effectiveStatus);
                  const latestNote = t.notes?.[0]?.text;
                  return (
                    <tr key={t.id}>
                      <td>
                        <b>{t.title}</b>
                        <small className="table-sub">{t.category}{latestNote ? ` · Note: "${latestNote}"` : ''}</small>
                      </td>
                      <td><b>{t.facultyName}</b></td>
                      <td>{t.department}<small className="table-sub">{t.subjectCode} · {t.semester}</small></td>
                      <td><b>{t.deadline}</b></td>
                      <td>
                        <div className="task-progress-cell">
                          <span>{t.progress}%</span>
                          <div className={`att-progress tone-${tone}`}><i style={{ width: `${t.progress}%` }} /></div>
                        </div>
                      </td>
                      <td>
                        <span className={`task-status-badge tone-${tone}`}>{t.effectiveStatus}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

function AcademicTasksFacultyView({ user, tasks, subjects, events, onSaveTask }) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [taskModalDraft, setTaskModalDraft] = useState(null);
  const [noteInputMap, setNoteInputMap] = useState({});

  const todayStr = getTodayIsoDate();
  const myTasks = tasks
    .filter(t => t.facultyName === user.name)
    .map(t => ({ ...t, effectiveStatus: getEffectiveTaskStatus(t, todayStr) }))
    .sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)));

  const assignedSubjects = getFacultyAssignedSubjects(user.name, subjects, events);
  const completedCount = myTasks.filter(t => t.effectiveStatus === 'Completed').length;
  const overdueCount = myTasks.filter(t => t.effectiveStatus === 'Overdue').length;
  const pendingCount = myTasks.filter(t => t.effectiveStatus === 'Pending' || t.effectiveStatus === 'In Progress').length;

  const shown = myTasks.filter(t => {
    if (statusFilter === 'All') return true;
    if (statusFilter === 'Pending & Overdue') return t.effectiveStatus !== 'Completed';
    return t.effectiveStatus === statusFilter;
  });

  const openCreateTask = () => {
    setTaskModalDraft({
      title: '',
      description: '',
      category: TASK_CATEGORIES[0],
      subjectCode: assignedSubjects[0]?.code || 'GENERAL',
      subjectName: assignedSubjects[0]?.name || 'General Academic',
      department: assignedSubjects[0]?.department || 'Electronics',
      semester: 'Semester 3',
      deadline: todayStr,
      progress: 0,
      status: 'Pending',
      newNote: ''
    });
  };

  const handleMarkCompleted = (task) => {
    onSaveTask({
      ...task,
      status: 'Completed',
      progress: 100
    });
  };

  const handleQuickProgress = (task, nextProgress) => {
    const p = Number(nextProgress);
    onSaveTask({
      ...task,
      progress: p,
      status: p >= 100 ? 'Completed' : p > 0 ? 'In Progress' : 'Pending'
    });
  };

  const handleAddNote = (task) => {
    const text = String(noteInputMap[task.id] || '').trim();
    if (!text) return;
    const res = onSaveTask({ ...task, newNote: text });
    if (res.ok) {
      setNoteInputMap(m => ({ ...m, [task.id]: '' }));
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="FACULTY WORKFLOW"
        title="Academic Tasks"
        description={`Create, track, and update your academic tasks and deadlines (${user.name}).`}
        action={
          <button type="button" className="primary-btn" onClick={openCreateTask}>
            <Plus size={16} /> Create Task
          </button>
        }
      />

      <div className="stat-grid">
        <Stat icon={ListChecks} label="My Tasks" value={myTasks.length} trend="Assigned to you" tone="purple" />
        <Stat icon={CheckCircle2} label="Completed" value={completedCount} trend="Marked done" tone="green" />
        <Stat icon={Clock3} label="Pending / In Progress" value={pendingCount} trend="Active tasks" tone="blue" />
        <Stat icon={AlertTriangle} label="Overdue" value={overdueCount} trend={overdueCount ? 'Past deadline' : 'None overdue'} tone="orange" />
      </div>

      <div className="toolbar">
        <div className="tabs">
          {['All', 'Pending & Overdue', 'Overdue', 'In Progress', 'Pending', 'Completed'].map(tab => (
            <button key={tab} type="button" className={statusFilter === tab ? 'active' : ''} onClick={() => setStatusFilter(tab)}>
              {tab}
            </button>
          ))}
        </div>
        <span className="soft-badge">{shown.length} tasks</span>
      </div>

      {shown.length === 0 ? (
        <div className="panel empty-state-panel">
          <ListChecks size={28} />
          <b>No academic tasks found</b>
          <p>Create an academic task to track syllabus completion, marks submission, or exam preparation.</p>
        </div>
      ) : (
        <div className="task-card-grid">
          {shown.map(task => {
            const tone = getTaskStatusTone(task.effectiveStatus);
            const isCompleted = task.effectiveStatus === 'Completed';
            return (
              <article className={`panel task-card tone-border-${tone}`} key={task.id}>
                <div className="task-card-top">
                  <span className="soft-badge">{task.category}</span>
                  <span className={`task-status-badge tone-${tone}`}>{task.effectiveStatus}</span>
                </div>

                <h3>{task.title}</h3>
                <p>{task.description}</p>

                <div className="task-meta-line">
                  <span><BookOpen size={12} /> {task.subjectCode} · {task.subjectName}</span>
                  <span><CalendarDays size={12} /> Deadline: <b>{task.deadline}</b></span>
                </div>

                <div className="task-progress-block">
                  <div className="task-progress-head">
                    <span>Completion progress</span>
                    <b>{task.progress}%</b>
                  </div>
                  <div className={`att-progress tone-${tone}`}><i style={{ width: `${task.progress}%` }} /></div>
                  {!isCompleted && (
                    <div className="task-quick-progress">
                      <span>Quick update:</span>
                      {[25, 50, 75, 100].map(pct => (
                        <button
                          key={pct}
                          type="button"
                          className={`slot-chip ${task.progress === pct ? 'active' : ''}`}
                          onClick={() => handleQuickProgress(task, pct)}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {task.notes?.length > 0 && (
                  <div className="task-notes-list">
                    <b>Progress notes</b>
                    {task.notes.slice(0, 2).map(n => (
                      <small key={n.id}>• {n.text}</small>
                    ))}
                  </div>
                )}

                <div className="task-note-input-row">
                  <input
                    value={noteInputMap[task.id] || ''}
                    onChange={e => setNoteInputMap(m => ({ ...m, [task.id]: e.target.value }))}
                    placeholder="Add progress note..."
                  />
                  <button type="button" className="outline-btn tiny-action-btn" onClick={() => handleAddNote(task)}>
                    Add note
                  </button>
                </div>

                <div className="task-card-actions">
                  <button type="button" className="outline-btn tiny-action-btn" onClick={() => setTaskModalDraft({ ...task, newNote: '' })}>
                    <Pencil size={13} /> Edit task
                  </button>
                  {!isCompleted && (
                    <button type="button" className="primary-btn tiny-action-btn" onClick={() => handleMarkCompleted(task)}>
                      <CheckCircle2 size={13} /> Mark Completed
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {taskModalDraft && (
        <TaskModal
          draft={taskModalDraft}
          assignedSubjects={assignedSubjects}
          onClose={() => setTaskModalDraft(null)}
          onSave={onSaveTask}
        />
      )}
    </>
  );
}

function TaskModal({ draft, assignedSubjects, onClose, onSave }) {
  const isEditing = Boolean(draft.id);
  const [form, setForm] = useState(draft);
  const [error, setError] = useState('');

  const update = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    if (error) setError('');
  };

  const handleSubjectChange = (code) => {
    const matched = assignedSubjects.find(s => s.code === code);
    setForm(f => ({
      ...f,
      subjectCode: code,
      subjectName: matched?.name || 'General Academic',
      department: matched?.department || f.department || 'Electronics'
    }));
  };

  const submit = (e) => {
    e.preventDefault();
    const res = onSave(form);
    if (!res.ok) setError(res.error || 'Unable to save task.');
    else onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal class-modal" onSubmit={submit} onClick={e => e.stopPropagation()} noValidate>
        <div className="modal-head">
          <div>
            <span className="eyebrow">ACADEMIC TASK</span>
            <h2>{isEditing ? 'Edit academic task' : 'Create academic task'}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}><X /></button>
        </div>

        <Field label="Task title">
          <input required value={form.title} onChange={e => update('title', e.target.value)} placeholder="e.g. Complete Unit 4 Syllabus" />
        </Field>

        <Field label="Description">
          <textarea rows={3} required value={form.description} onChange={e => update('description', e.target.value)} placeholder="Describe task deliverables..." />
        </Field>

        <div className="form-row">
          <Field label="Task category">
            <select value={form.category} onChange={e => update('category', e.target.value)}>
              {TASK_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Deadline">
            <input type="date" required value={form.deadline} onChange={e => update('deadline', e.target.value)} />
          </Field>
        </div>

        <div className="form-row">
          <Field label="Subject">
            <select value={form.subjectCode} onChange={e => handleSubjectChange(e.target.value)}>
              {assignedSubjects.map(s => (
                <option key={s.code} value={s.code}>{s.code} · {s.name}</option>
              ))}
              <option value="GENERAL">General Academic</option>
            </select>
          </Field>
          <Field label="Semester">
            <select value={form.semester} onChange={e => update('semester', e.target.value)}>
              <option>Semester 1</option>
              <option>Semester 3</option>
              <option>Semester 5</option>
              <option>Semester 7</option>
            </select>
          </Field>
        </div>

        <div className="form-row">
          <Field label={`Progress (${form.progress}%)`}>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={form.progress}
              onChange={e => {
                const p = Number(e.target.value);
                setForm(f => ({
                  ...f,
                  progress: p,
                  status: p === 100 ? 'Completed' : p > 0 ? 'In Progress' : 'Pending'
                }));
              }}
            />
          </Field>
          <Field label="Status">
            <select
              value={form.status}
              onChange={e => {
                const nextStatus = e.target.value;
                setForm(f => ({
                  ...f,
                  status: nextStatus,
                  progress: nextStatus === 'Completed' ? 100 : f.progress === 100 ? 50 : f.progress
                }));
              }}
            >
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </Field>
        </div>

        <Field label="Progress note (optional)">
          <input value={form.newNote || ''} onChange={e => update('newNote', e.target.value)} placeholder="Add an update note..." />
        </Field>

        {error && <div className="error" role="alert"><AlertTriangle size={14} /><span>{error}</span></div>}

        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-btn"><Save size={14} /> {isEditing ? 'Save changes' : 'Create task'}</button>
        </div>
      </form>
    </div>
  );
}

function getLostFoundStatusTone(status) {
  if (status === 'Recovered') return 'green';
  if (status === 'Published') return 'blue';
  if (status === 'Claim Requested') return 'yellow';
  if (status === 'Rejected') return 'red';
  return 'neutral';
}

function LostFoundView({
  user,
  reports,
  claims,
  query,
  onCreateReport,
  onReviewReport,
  onRemoveReport,
  onSubmitClaim,
  onReviewClaim
}) {
  const isAdmin = user.role === 'Admin';
  const [tab, setTab] = useState(isAdmin ? 'All Reports' : 'Browse');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [reportModalType, setReportModalType] = useState(null); // 'Lost' | 'Found' | null
  const [selectedReportId, setSelectedReportId] = useState(null);

  const visibleReports = reports.filter(r => {
    if (isAdmin) return true;
    if (r.reporterEmail.toLowerCase() === user.email.toLowerCase()) return true;
    return ['Published', 'Claim Requested', 'Recovered', 'Closed'].includes(r.status);
  });

  const locations = Array.from(new Set(visibleReports.map(r => r.location).filter(Boolean)));
  const effectiveSearch = (search || query || '').trim().toLowerCase();

  const filteredReports = visibleReports
    .filter(r => {
      if (tab === 'My Reports') return r.reporterEmail.toLowerCase() === user.email.toLowerCase();
      if (tab === 'Pending Review') return r.status === 'Pending Approval' || r.status === 'Claim Requested';
      return true;
    })
    .filter(r => typeFilter === 'All' || r.reportType === typeFilter)
    .filter(r => categoryFilter === 'All' || r.category === categoryFilter)
    .filter(r => locationFilter === 'All' || r.location === locationFilter)
    .filter(r => statusFilter === 'All' || r.status === statusFilter)
    .filter(r => `${r.itemName} ${r.description} ${r.category} ${r.location}`.toLowerCase().includes(effectiveSearch))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  const pendingClaims = claims.filter(c => c.status === 'Pending');
  const selectedReport = reports.find(r => r.id === selectedReportId) || null;

  const publishedCount = reports.filter(r => r.status === 'Published').length;
  const recoveredCount = reports.filter(r => r.status === 'Recovered').length;
  const pendingApprovalCount = reports.filter(r => r.status === 'Pending Approval').length;

  return (
    <>
      <PageHeading
        eyebrow="CAMPUS LOST & FOUND"
        title="Lost & Found"
        description={
          isAdmin
            ? 'Review submitted lost/found reports, verify photos, approve claims, and close cases.'
            : 'Report lost or found campus items, upload photographs, search listings, and submit safe claims.'
        }
        action={
          <div className="heading-actions">
            <button type="button" className="outline-btn" onClick={() => setReportModalType('Lost')}>
              <Plus size={15} /> Report Lost Item
            </button>
            <button type="button" className="primary-btn" onClick={() => setReportModalType('Found')}>
              <Plus size={15} /> Report Found Item
            </button>
          </div>
        }
      />

      <div className="stat-grid">
        <Stat icon={PackageSearch} label="Active Published" value={publishedCount} trend="Campus listings" tone="blue" />
        <Stat icon={CheckCircle2} label="Recovered Items" value={recoveredCount} trend="Resolved cases" tone="green" />
        <Stat icon={Clock3} label={isAdmin ? 'Pending Approval' : 'My Reports'} value={isAdmin ? pendingApprovalCount : visibleReports.filter(r => r.reporterEmail.toLowerCase() === user.email.toLowerCase()).length} trend={isAdmin ? 'Needs review' : 'Submitted by you'} tone="orange" />
        <Stat icon={ShieldCheck} label="Pending Claims" value={pendingClaims.length} trend="Safe desk verification" tone="purple" />
      </div>

      <div className="toolbar">
        <div className="tabs">
          {(isAdmin ? ['All Reports', 'Pending Review', 'Claims', 'History'] : ['Browse', 'My Reports']).map(t => (
            <button key={t} type="button" className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
              {t}{t === 'Claims' && pendingClaims.length > 0 ? ` (${pendingClaims.length})` : ''}
            </button>
          ))}
        </div>
        <div className="toolbar-right">
          <div className="searchbox inline-search">
            <Search size={14} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search items..." />
          </div>
        </div>
      </div>

      {tab === 'Claims' && isAdmin ? (
        <div className="panel">
          <div className="panel-head">
            <div><h3>Item claim verification queue</h3><p>Review claimant ownership details before releasing recovered items</p></div>
          </div>
          {claims.length === 0 ? (
            <div className="empty-state-inline">No item claims have been submitted yet.</div>
          ) : (
            <div className="table-panel">
              <table>
                <thead><tr><th>ITEM</th><th>CLAIMANT</th><th>VERIFICATION PROOF</th><th>STATUS</th><th>ACTIONS</th></tr></thead>
                <tbody>
                  {claims.map(c => {
                    const rep = reports.find(r => r.id === c.reportId);
                    return (
                      <tr key={c.id}>
                        <td>
                          <b>{rep?.itemName || c.reportId}</b>
                          <small className="table-sub">{rep?.location || ''}</small>
                        </td>
                        <td><b>{c.claimantName}</b><small className="table-sub">{c.claimantRole} · {c.claimantEmail}</small></td>
                        <td>{c.proofDescription}</td>
                        <td><span className={`task-status-badge tone-${c.status === 'Approved' ? 'green' : c.status === 'Rejected' ? 'red' : 'yellow'}`}>{c.status}</span></td>
                        <td>
                          {c.status === 'Pending' ? (
                            <div className="table-actions">
                              <button type="button" className="primary-btn tiny-action-btn" onClick={() => onReviewClaim(c.id, 'Approved')}>Approve</button>
                              <button type="button" className="outline-btn tiny-action-btn danger-outline-btn" onClick={() => onReviewClaim(c.id, 'Rejected')}>Reject</button>
                            </div>
                          ) : (
                            <small>Reviewed by {c.reviewedBy || 'Admin'}</small>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="panel lf-filters-panel">
            <div className="task-filter-selects">
              <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} aria-label="Filter Lost or Found">
                <option value="All">Lost &amp; Found (All)</option>
                <option value="Lost">Lost Items</option>
                <option value="Found">Found Items</option>
              </select>
              <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} aria-label="Filter by category">
                <option value="All">All categories</option>
                {LOST_FOUND_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={locationFilter} onChange={e => setLocationFilter(e.target.value)} aria-label="Filter by location">
                <option value="All">All locations</option>
                {locations.map(loc => <option key={loc} value={loc}>{loc}</option>)}
              </select>
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} aria-label="Filter by status">
                <option value="All">All statuses</option>
                {LOST_FOUND_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
              </select>
            </div>
          </div>

          {filteredReports.length === 0 ? (
            <div className="panel empty-state-panel">
              <PackageSearch size={28} />
              <b>No Lost &amp; Found reports match your filters</b>
              <p>Try clearing filters or submit a new Lost or Found item report.</p>
            </div>
          ) : (
            <div className="lf-grid">
              {filteredReports.map(r => {
                const statusTone = getLostFoundStatusTone(r.status);
                return (
                  <article className="panel lf-card" key={r.id}>
                    <div className="lf-card-media" onClick={() => setSelectedReportId(r.id)}>
                      {r.photoDataUrl ? (
                        <img src={r.photoDataUrl} alt={r.itemName} />
                      ) : (
                        <div className="lf-media-placeholder">
                          <Image size={26} />
                          <span>No photo attached</span>
                        </div>
                      )}
                      <span className={`lf-type-pill type-${r.reportType.toLowerCase()}`}>{r.reportType}</span>
                    </div>

                    <div className="lf-card-body">
                      <div className="lf-card-badges">
                        <span className="soft-badge">{r.category}</span>
                        <span className={`task-status-badge tone-${statusTone}`}>{r.status}</span>
                      </div>
                      <h3>{r.itemName}</h3>
                      <p>{r.description}</p>
                      <div className="lf-card-meta">
                        <span><MapPin size={12} /> {r.location}</span>
                        <span><CalendarDays size={12} /> {r.date}</span>
                      </div>
                    </div>

                    <div className="lf-card-foot">
                      <button type="button" className="text-btn" onClick={() => setSelectedReportId(r.id)}>
                        View details <ArrowUpRight size={13} />
                      </button>
                      {isAdmin && r.status === 'Pending Approval' && (
                        <div className="table-actions">
                          <button type="button" className="primary-btn tiny-action-btn" onClick={() => onReviewReport(r.id, 'Published')}>Approve</button>
                          <button type="button" className="outline-btn tiny-action-btn danger-outline-btn" onClick={() => onReviewReport(r.id, 'Rejected')}>Reject</button>
                        </div>
                      )}
                      {isAdmin && r.status !== 'Pending Approval' && (
                        <button type="button" className="icon-btn tiny danger" onClick={() => onRemoveReport(r)} title="Remove report">
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {reportModalType && (
        <LostFoundReportModal
          user={user}
          initialType={reportModalType}
          onClose={() => setReportModalType(null)}
          onSubmit={onCreateReport}
        />
      )}

      {selectedReport && (
        <LostFoundDetailModal
          user={user}
          report={selectedReport}
          claims={claims.filter(c => c.reportId === selectedReport.id)}
          onClose={() => setSelectedReportId(null)}
          onSubmitClaim={onSubmitClaim}
          onReviewReport={onReviewReport}
          onReviewClaim={onReviewClaim}
          onRemoveReport={(rep) => {
            setSelectedReportId(null);
            onRemoveReport(rep);
          }}
        />
      )}
    </>
  );
}

function compressImageToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      if (typeof document === 'undefined') {
        resolve(rawDataUrl);
        return;
      }
      const img = new window.Image();
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const targetMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const compressed = canvas.toDataURL(targetMime, 0.78);
        resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function LostFoundReportModal({ user, initialType, onClose, onSubmit }) {
  const [form, setForm] = useState({
    reportType: initialType || 'Lost',
    itemName: '',
    description: '',
    category: LOST_FOUND_CATEGORIES[0],
    location: '',
    date: getTodayIsoDate(),
    privateContact: user.email,
    safeContactNote: 'Contact via SmartTime Verified Claim Desk',
    photoDataUrl: '',
    photoName: ''
  });
  const [photoError, setPhotoError] = useState('');
  const [error, setError] = useState('');
  const [loadingPhoto, setLoadingPhoto] = useState(false);
  const fileInputRef = useRef(null);

  const update = (k, v) => {
    setForm(f => ({ ...f, [k]: v }));
    if (error) setError('');
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.ok) {
      setPhotoError(validation.error);
      e.target.value = '';
      return;
    }
    setPhotoError('');
    setLoadingPhoto(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setForm(f => ({ ...f, photoDataUrl: dataUrl, photoName: file.name }));
    } catch (err) {
      setPhotoError(err?.message || 'Unable to process the selected image.');
    } finally {
      setLoadingPhoto(false);
    }
  };

  const removePhoto = () => {
    setForm(f => ({ ...f, photoDataUrl: '', photoName: '' }));
    setPhotoError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const submit = (e) => {
    e.preventDefault();
    const res = onSubmit(form);
    if (!res.ok) setError(res.error || 'Could not submit report.');
    else onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal class-modal" onSubmit={submit} onClick={e => e.stopPropagation()} noValidate>
        <div className="modal-head">
          <div>
            <span className="eyebrow">CAMPUS LOST &amp; FOUND</span>
            <h2>Report {form.reportType} Item</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}><X /></button>
        </div>

        <div className="form-row">
          <Field label="Report type">
            <select value={form.reportType} onChange={e => update('reportType', e.target.value)}>
              <option value="Lost">Lost Item</option>
              <option value="Found">Found Item</option>
            </select>
          </Field>
          <Field label="Category">
            <select value={form.category} onChange={e => update('category', e.target.value)}>
              {LOST_FOUND_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
        </div>

        <Field label="Item name">
          <input required value={form.itemName} onChange={e => update('itemName', e.target.value)} placeholder="e.g. Black Wireless Headphones" />
        </Field>

        <Field label="Description">
          <textarea rows={3} required value={form.description} onChange={e => update('description', e.target.value)} placeholder="Describe color, brand, identifying marks..." />
        </Field>

        <div className="form-row">
          <Field label={`Location (${form.reportType === 'Lost' ? 'where lost' : 'where found'})`}>
            <input required value={form.location} onChange={e => update('location', e.target.value)} placeholder="e.g. Block A · 204 or Library" />
          </Field>
          <Field label="Date">
            <input type="date" required value={form.date} onChange={e => update('date', e.target.value)} />
          </Field>
        </div>

        <Field label="Private contact details (only visible to Admin verification)">
          <input required value={form.privateContact} onChange={e => update('privateContact', e.target.value)} placeholder="Email or phone for Admin claim verification" />
        </Field>

        <div className="photo-upload-box">
          <div className="photo-upload-head">
            <span>Upload Item Photo (optional · JPG, PNG, WEBP · max 5 MB)</span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden-file-input"
              id="lf-photo-upload"
            />
            {!form.photoDataUrl && (
              <label htmlFor="lf-photo-upload" className="outline-btn tiny-action-btn upload-trigger-label">
                <Upload size={13} /> {loadingPhoto ? 'Processing...' : 'Upload Item Photo'}
              </label>
            )}
          </div>

          {form.photoDataUrl && (
            <div className="photo-preview-wrap">
              <img src={form.photoDataUrl} alt="Selected item preview" className="photo-preview-img" />
              <div className="photo-preview-actions">
                <small>{form.photoName || 'Attached photo'}</small>
                <div className="table-actions">
                  <label htmlFor="lf-photo-upload" className="outline-btn tiny-action-btn upload-trigger-label">
                    Replace
                  </label>
                  <button type="button" className="outline-btn tiny-action-btn danger-outline-btn" onClick={removePhoto}>
                    Remove
                  </button>
                </div>
              </div>
            </div>
          )}

          {photoError && <div className="error" role="alert"><AlertTriangle size={14} /><span>{photoError}</span></div>}
        </div>

        {error && <div className="error" role="alert"><AlertTriangle size={14} /><span>{error}</span></div>}

        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-btn"><Send size={14} /> Submit Report</button>
        </div>
      </form>
    </div>
  );
}

function LostFoundDetailModal({
  user,
  report,
  claims,
  onClose,
  onSubmitClaim,
  onReviewReport,
  onReviewClaim,
  onRemoveReport
}) {
  const isAdmin = user.role === 'Admin';
  const isReporter = report.reporterEmail.toLowerCase() === user.email.toLowerCase();
  const canClaim = !isReporter && (report.status === 'Published' || report.status === 'Claim Requested');

  const [proof, setProof] = useState('');
  const [safeHandle, setSafeHandle] = useState('SmartTime In-App Claim Desk');
  const [claimError, setClaimError] = useState('');
  const [claimSuccess, setClaimSuccess] = useState('');
  const [adminNote, setAdminNote] = useState(report.adminNote || '');

  const handleClaimSubmit = (e) => {
    e.preventDefault();
    const res = onSubmitClaim(report.id, proof, safeHandle);
    if (!res.ok) {
      setClaimError(res.error || 'Could not submit claim.');
      setClaimSuccess('');
    } else {
      setClaimError('');
      setClaimSuccess('Your claim has been submitted for Admin verification.');
      setProof('');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal lf-detail-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <span className="eyebrow">{report.reportType.toUpperCase()} ITEM · {report.category.toUpperCase()}</span>
            <h2>{report.itemName}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}><X /></button>
        </div>

        {report.photoDataUrl && (
          <div className="lf-detail-photo">
            <img src={report.photoDataUrl} alt={report.itemName} />
          </div>
        )}

        <div className="lf-detail-badges">
          <span className={`lf-type-pill inline type-${report.reportType.toLowerCase()}`}>{report.reportType}</span>
          <span className={`task-status-badge tone-${getLostFoundStatusTone(report.status)}`}>{report.status}</span>
        </div>

        <p className="detail-description">{report.description}</p>

        <div className="detail-meta-box">
          <div><span>Location</span><b>{report.location}</b></div>
          <div><span>Date</span><b>{report.date}</b></div>
          <div><span>Submitted by</span><b>{report.reporterName} ({report.reporterRole})</b></div>
          <div><span>Contact method</span><b>{isAdmin || isReporter ? report.privateContact : report.safeContactNote}</b></div>
        </div>

        {canClaim && (
          <form className="lf-claim-form" onSubmit={handleClaimSubmit}>
            <h4>Submit Ownership Claim</h4>
            <p>Provide identifying details so Admin can verify ownership safely without exposing private contact info.</p>
            <Field label="Verification details">
              <textarea
                rows={2}
                required
                value={proof}
                onChange={e => { setProof(e.target.value); setClaimError(''); }}
                placeholder="Describe unique marks, contents, serial number, or where you misplaced it..."
              />
            </Field>
            <Field label="Preferred safe contact channel">
              <input value={safeHandle} onChange={e => setSafeHandle(e.target.value)} />
            </Field>
            {claimError && <div className="error" role="alert"><AlertTriangle size={14} /><span>{claimError}</span></div>}
            {claimSuccess && <div className="success-banner" role="status"><CheckCircle2 size={14} /><span>{claimSuccess}</span></div>}
            <button type="submit" className="primary-btn"><ShieldCheck size={14} /> Submit Claim</button>
          </form>
        )}

        {isAdmin && (
          <div className="lf-admin-review-box">
            <h4>Admin Review &amp; Case Actions</h4>
            <Field label="Admin review note">
              <input value={adminNote} onChange={e => setAdminNote(e.target.value)} placeholder="Optional verification note..." />
            </Field>
            <div className="lf-admin-action-row">
              {report.status === 'Pending Approval' && (
                <>
                  <button type="button" className="primary-btn tiny-action-btn" onClick={() => onReviewReport(report.id, 'Published', adminNote)}>Approve &amp; Publish</button>
                  <button type="button" className="outline-btn tiny-action-btn danger-outline-btn" onClick={() => onReviewReport(report.id, 'Rejected', adminNote)}>Reject Report</button>
                </>
              )}
              {report.status !== 'Recovered' && (
                <button type="button" className="outline-btn tiny-action-btn" onClick={() => onReviewReport(report.id, 'Recovered', adminNote)}>Mark Recovered</button>
              )}
              {report.status !== 'Closed' && (
                <button type="button" className="outline-btn tiny-action-btn" onClick={() => onReviewReport(report.id, 'Closed', adminNote)}>Mark Unresolved / Closed</button>
              )}
              <button type="button" className="outline-btn tiny-action-btn danger-outline-btn" onClick={() => onRemoveReport(report)}>
                <Trash2 size={13} /> Remove Report
              </button>
            </div>

            {claims.length > 0 && (
              <div className="lf-detail-claims">
                <b>Submitted Claims ({claims.length})</b>
                {claims.map(c => (
                  <div className="lf-claim-row" key={c.id}>
                    <div>
                      <b>{c.claimantName} ({c.claimantRole})</b>
                      <small>{c.proofDescription}</small>
                    </div>
                    {c.status === 'Pending' ? (
                      <div className="table-actions">
                        <button type="button" className="primary-btn tiny-action-btn" onClick={() => onReviewClaim(c.id, 'Approved')}>Approve</button>
                        <button type="button" className="outline-btn tiny-action-btn danger-outline-btn" onClick={() => onReviewClaim(c.id, 'Rejected')}>Reject</button>
                      </div>
                    ) : (
                      <span className={`task-status-badge tone-${c.status === 'Approved' ? 'green' : 'red'}`}>{c.status}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

function ConflictResolutionModal({ plan, onClose, onApply }) {
  const { changes = [], initialConflictCount = 0, remainingConflicts = [], unresolvedReasons = [] } = plan || {};
  const canApply = changes.length > 0;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal resolve-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <span className="eyebrow">AUTOMATIC CONFLICT RESOLUTION PREVIEW</span>
            <h2>Review Proposed Schedule Adjustments</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
        </div>

        <div className="resolve-summary-bar">
          <div>
            <span>Detected conflicts</span>
            <b>{initialConflictCount}</b>
          </div>
          <div>
            <span>Proposed adjustments</span>
            <b>{changes.length}</b>
          </div>
          <div>
            <span>Remaining after apply</span>
            <b className={remainingConflicts.length === 0 ? 'text-good' : 'text-warn'}>{remainingConflicts.length}</b>
          </div>
        </div>

        {changes.length === 0 ? (
          <div className="empty-state-inline">
            No automatic changes can be applied without violating schedule constraints or role permissions.
          </div>
        ) : (
          <div className="resolve-list">
            {changes.map((ch) => (
              <div className="resolve-item" key={ch.eventId}>
                <div className="resolve-item-head">
                  <div>
                    <b>{ch.subject}</b> <small>({ch.code} · {ch.batch} · {ch.faculty})</small>
                  </div>
                  <div className="resolve-badges">
                    {ch.conflictTypes.map(ct => (
                      <span className="conflict-type-badge" key={ct}>{ct}</span>
                    ))}
                  </div>
                </div>

                <div className="resolve-diff-grid">
                  <div className="resolve-diff-box orig">
                    <span>Original Schedule</span>
                    <b>{ch.original.day} · {ch.original.start} – {ch.original.end}</b>
                    <small><DoorOpen size={12} /> {ch.original.room}</small>
                  </div>
                  <div className="resolve-arrow">→</div>
                  <div className="resolve-diff-box next">
                    <span>Suggested Schedule</span>
                    <b>{ch.suggested.day} · {ch.suggested.start} – {ch.suggested.end}</b>
                    <small><DoorOpen size={12} /> {ch.suggested.room}</small>
                  </div>
                </div>

                <div className="resolve-reason">
                  <Info size={13} />
                  <span>{ch.reason}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {unresolvedReasons.length > 0 && (
          <div className="resolve-unresolved-box" role="alert">
            <b><AlertTriangle size={14} /> Unresolved Conflicts ({unresolvedReasons.length})</b>
            <p>These conflicts could not be resolved automatically and will remain for manual review:</p>
            {unresolvedReasons.map(u => (
              <small key={u.id}>• <b>{u.subjects}</b> ({u.day} {u.timeSlot}) — {u.reason}</small>
            ))}
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onClose}>Cancel</button>
          <button type="button" className="primary-btn" disabled={!canApply} onClick={onApply}>
            <WandSparkles size={15} /> Apply Resolution
          </button>
        </div>
      </div>
    </div>
  );
}

function getAuthorizedExamsForFaculty(examsList, facultyUser, subjectsList = [], peopleList = []) {
  if (!facultyUser || facultyUser.role !== 'Faculty') return [];
  const facultyPerson = peopleList.find(
    p => p.email && facultyUser.email && p.email.toLowerCase() === facultyUser.email.toLowerCase()
  );
  const assignedSubjects = subjectsList.filter(s => s.faculty === facultyUser.name);
  const assignedCodes = new Set(assignedSubjects.map(s => String(s.code || '').toLowerCase()));
  const assignedDepts = new Set([
    ...assignedSubjects.map(s => s.department).filter(Boolean),
    ...(facultyPerson?.department ? [facultyPerson.department] : [])
  ]);

  return examsList.filter(ex => {
    if (ex.facultyName === facultyUser.name) return true;
    if (assignedCodes.has(String(ex.subjectCode || '').toLowerCase())) return true;
    const examDepts = Array.isArray(ex.departments) ? ex.departments : [];
    return examDepts.some(d => assignedDepts.has(d));
  });
}

function downloadTextFile(filename, content, mimeType) {
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // No-op in SSR/headless environments without Blob URL download
  }
}

function getExamStatusBadgeClass(status) {
  if (status === 'Allocated' || status === 'Completed') return 'tone-green';
  if (status === 'Partial' || status === 'Unallocated' || status === 'Cancelled') return 'tone-red';
  return 'tone-yellow';
}

function getDepartmentSeatClass(dept) {
  const lower = String(dept || '').toLowerCase();
  if (lower.includes('electron')) return 'dept-ece';
  if (lower.includes('computer')) return 'dept-cse';
  if (lower.includes('mechan')) return 'dept-mech';
  if (lower.includes('civil')) return 'dept-civil';
  return 'dept-other';
}

function buildSectionPaletteMap(allocations) {
  const uniqueSections = [];
  const seen = new Set();
  allocations.forEach(a => {
    const info = getStudentSectionInfo(a);
    if (!seen.has(info.key)) {
      seen.add(info.key);
      uniqueSections.push(info);
    }
  });
  uniqueSections.sort((a, b) => a.label.localeCompare(b.label));
  const map = new Map();
  uniqueSections.forEach((info, idx) => {
    map.set(info.key, { ...info, toneIndex: idx % 6 });
  });
  return map;
}

function ExamSeatingGrid({ exam, hall, hallAllocations, sectionPalette, conflictSeatKeys = [], highlightedSectionKey = '', onToggleSectionHighlight }) {
  if (!hall) {
    return (
      <div className="empty-state-inline">
        Select an examination hall to view its row-by-column seating layout.
      </div>
    );
  }
  const rows = Math.max(1, Number(hall.rows) || 1);
  const cols = Math.max(1, Number(hall.cols) || 1);
  const usableCapacity = getHallUsableCapacity(hall);
  const byCoord = new Map();
  hallAllocations.forEach(a => {
    byCoord.set(`${a.row}-${a.col}`, a);
  });

  const resolvedPalette = sectionPalette || buildSectionPaletteMap(hallAllocations);
  const conflictSet = new Set(conflictSeatKeys);

  const cells = [];
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= cols; c++) {
      const seatIndex = (r - 1) * cols + c;
      const alloc = byCoord.get(`${r}-${c}`);
      const isBlocked = seatIndex > usableCapacity;
      cells.push({ r, c, seatIndex, alloc, isBlocked });
    }
  }

  return (
    <div className="seating-grid-card">
      <div className="seating-grid-head">
        <div>
          <span className="eyebrow">HALL SEATING ARRANGEMENT</span>
          <h3>{hall.name} (Hall {hall.hallNumber}) · {hall.building || 'Academic Block A'}</h3>
          {exam && (
            <p>
              <b>{exam.name}</b> · {exam.subjectName} ({exam.subjectCode}) · {exam.date} · {exam.startTime}–{exam.endTime}
            </p>
          )}
        </div>
        <div className="seating-grid-stats">
          <span className="soft-badge good">{hallAllocations.length} / {usableCapacity} Occupied</span>
          <span className="soft-badge">{Math.max(0, usableCapacity - hallAllocations.length)} Empty</span>
          <span className="soft-badge">{rows} Rows × {cols} Cols</span>
        </div>
      </div>

      <div className="seating-legend">
        {Array.from(resolvedPalette.values()).map(sec => {
          const isActive = highlightedSectionKey === sec.key;
          return (
            <button
              key={sec.key}
              type="button"
              className={`legend-section-pill sec-tone-${sec.toneIndex} ${isActive ? 'active' : ''}`}
              onClick={() => onToggleSectionHighlight?.(isActive ? '' : sec.key)}
              title="Click to highlight this section"
            >
              <i className={`seat-swatch sec-swatch-${sec.toneIndex}`} />
              <span>{sec.section} ({sec.department} · {sec.semester})</span>
            </button>
          );
        })}
        <span><i className="seat-swatch vacant" /> Empty Seat</span>
        <span><i className="seat-swatch blocked" /> Buffer / Blocked</span>
        {conflictSet.size > 0 && (
          <span><i className="seat-swatch conflict-swatch" /> Adjacent Same-Section</span>
        )}
      </div>

      <div className="seating-stage-bar">INVIGILATOR DESK / WHITEBOARD</div>

      <div className="seating-matrix-scroll">
        <div
          className="seating-matrix"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(134px, 1fr))` }}
        >
          {cells.map(cell => {
            if (cell.isBlocked) {
              return (
                <div className="seat-cell blocked" key={`${cell.r}-${cell.c}`}>
                  <div className="seat-cell-top">
                    <span>R{cell.r}·C{cell.c}</span>
                    <small>Buffer</small>
                  </div>
                  <b>Reserved Gap</b>
                </div>
              );
            }
            if (cell.alloc) {
              const secInfo = getStudentSectionInfo(cell.alloc);
              const toneIndex = resolvedPalette.get(secInfo.key)?.toneIndex ?? 0;
              const isConflict = conflictSet.has(`${hall.id}__${cell.r}-${cell.c}`);
              const isDimmed = Boolean(highlightedSectionKey && highlightedSectionKey !== secInfo.key);
              const isFocused = Boolean(highlightedSectionKey && highlightedSectionKey === secInfo.key);
              return (
                <div
                  className={`seat-cell occupied sec-tone-${toneIndex} ${isConflict ? 'seat-adj-conflict' : ''} ${isFocused ? 'seat-focused' : ''} ${isDimmed ? 'seat-dimmed' : ''}`}
                  key={`${cell.r}-${cell.c}`}
                  title={`${cell.alloc.studentName} (${cell.alloc.usn}) · ${secInfo.department} · ${secInfo.semester} · Sec ${secInfo.section}`}
                >
                  <div className="seat-cell-top">
                    <span className="seat-num-pill">{cell.alloc.seatNumber}</span>
                    <small>R{cell.r}·C{cell.c}</small>
                  </div>
                  <b>{cell.alloc.studentName}</b>
                  <code>{cell.alloc.usn}</code>
                  <span className="seat-dept-tag">{secInfo.department} · {secInfo.semester}</span>
                  <div className="seat-sec-row">
                    <span className={`seat-section-chip sec-tone-${toneIndex}`}>Sec {secInfo.section}</span>
                    {isConflict && <span className="seat-conflict-flag">Adjacent</span>}
                  </div>
                </div>
              );
            }
            return (
              <div className="seat-cell vacant" key={`${cell.r}-${cell.c}`}>
                <div className="seat-cell-top">
                  <span>H{hall.hallNumber}-S{String(cell.seatIndex).padStart(2, '0')}</span>
                  <small>R{cell.r}·C{cell.c}</small>
                </div>
                <span className="seat-vacant-label">Empty</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function getInvigStatusBadgeClass(status) {
  if (status === 'Assigned') return 'tone-green';
  if (status === 'Partially Assigned') return 'tone-yellow';
  if (status === 'Conflict Detected') return 'tone-red';
  return 'tone-neutral';
}

function AdminExaminationView({
  exams,
  examHalls,
  examAllocations,
  students,
  subjects,
  people = [],
  invigilationAssignments = [],
  invigilatorRatio = DEFAULT_STUDENTS_PER_INVIGILATOR,
  invigilationHistory = [],
  query,
  examAllocating,
  onSaveExam,
  onDeleteExam,
  onSaveHall,
  onDeleteHall,
  onRunAllocation,
  onReassignSeat,
  onRemoveStudent,
  onChangeExamStatus,
  onUpdateInvigilatorRatio,
  onOpenAutoAssignFaculty,
  onAssignManualInvigilator,
  onRemoveInvigilator,
  onNotify
}) {
  const [tab, setTab] = useState('exams');
  const [selectedExamId, setSelectedExamId] = useState(() => exams[0]?.id || '');
  const [selectedHallId, setSelectedHallId] = useState(() => examHalls[0]?.id || '');
  const [examModal, setExamModal] = useState(null);
  const [hallModal, setHallModal] = useState(null);
  const [reassignTarget, setReassignTarget] = useState(null);
  const [manualInvigModal, setManualInvigModal] = useState(null);
  const [ratioDraft, setRatioDraft] = useState(() => String(invigilatorRatio));
  const [searchText, setSearchText] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [semFilter, setSemFilter] = useState('All');
  const [hallFilter, setHallFilter] = useState('All');
  const [highlightedSectionKey, setHighlightedSectionKey] = useState('');

  const invigMetrics = useMemo(
    () => calculateInvigilationDashboardMetrics({
      exams,
      examHalls,
      examAllocations,
      people,
      assignments: invigilationAssignments,
      studentsPerInvigilator: invigilatorRatio
    }),
    [exams, examHalls, examAllocations, people, invigilationAssignments, invigilatorRatio]
  );

  const activeExam = exams.find(e => e.id === selectedExamId) || exams[0] || null;
  const overview = useMemo(
    () => calculateExaminationCapacityOverview({
      halls: examHalls,
      exams,
      examAllocations,
      selectedExamId: activeExam?.id || ''
    }),
    [examHalls, exams, examAllocations, activeExam]
  );

  const preAllocCheck = useMemo(
    () => (activeExam
      ? validateExamAllocationCapacity({
          exam: activeExam,
          allExams: exams,
          halls: examHalls,
          allAllocations: examAllocations,
          studentsList: students
        })
      : null),
    [activeExam, exams, examHalls, examAllocations, students]
  );

  const activeExamAllocs = useMemo(
    () => (activeExam && activeExam.allocationStatus !== 'Cancelled'
      ? deduplicateExamAllocations(examAllocations.filter(a => a.examId === activeExam.id), examHalls)
      : []),
    [examAllocations, activeExam, examHalls]
  );
  const liveValidation = useMemo(
    () => validateExamSeatingAdjacency(activeExamAllocs, examHalls),
    [activeExamAllocs, examHalls]
  );
  const sectionPalette = useMemo(
    () => buildSectionPaletteMap(activeExamAllocs),
    [activeExamAllocs]
  );

  const usedHallIdsForActiveExam = useMemo(
    () => Array.from(new Set(activeExamAllocs.map(a => a.hallId))),
    [activeExamAllocs]
  );

  const selectedHall = useMemo(() => {
    const byId = examHalls.find(h => h.id === selectedHallId);
    if (byId) return byId;
    if (usedHallIdsForActiveExam.length > 0) {
      return examHalls.find(h => h.id === usedHallIdsForActiveExam[0]) || examHalls[0] || null;
    }
    return examHalls[0] || null;
  }, [examHalls, selectedHallId, usedHallIdsForActiveExam]);

  const reservedHallIdsForActive = activeExam && activeExam.allocationStatus !== 'Cancelled'
    ? findOverlappingExamHallIds(activeExam, exams, examAllocations)
    : new Set();
  const availableHallsForActive = examHalls.filter(h => !reservedHallIdsForActive.has(h.id));
  const totalAvailableCapActive = availableHallsForActive.reduce((sum, h) => sum + getHallUsableCapacity(h), 0);
  const summary = {
    totalEligible: overview.eligibleForSelected,
    totalAllocated: overview.allocatedForSelected,
    hallsUsedCount: liveValidation.hallsUsedCount,
    totalSeatsOccupied: overview.allocatedForSelected,
    totalAvailableCapacity: totalAvailableCapActive,
    remainingSeats: Math.max(0, totalAvailableCapActive - overview.allocatedForSelected),
    unallocatedCount: overview.unallocatedForSelected,
    additionalSeatsRequired: preAllocCheck?.seatShortage || 0,
    unallocatedStudents: activeExam?.allocationSummary?.unallocatedStudents || []
  };

  const combinedSearch = (searchText || query).trim().toLowerCase();
  const filteredAllocations = activeExamAllocs.filter(a => {
    if (deptFilter !== 'All' && a.department !== deptFilter) return false;
    if (semFilter !== 'All' && a.semester !== semFilter) return false;
    if (hallFilter !== 'All' && a.hallId !== hallFilter) return false;
    if (combinedSearch) {
      return `${a.studentName} ${a.usn} ${a.department} ${a.hallNumber} ${a.hallName} ${a.seatNumber}`
        .toLowerCase()
        .includes(combinedSearch);
    }
    return true;
  });

  const allDepts = Array.from(new Set(students.map(s => s.department).filter(Boolean)));
  const allSems = Array.from(new Set(students.map(s => s.semester).filter(Boolean)));

  const handleOpenSeating = (examId) => {
    setSelectedExamId(examId);
    const firstAllocHall = examAllocations.find(a => a.examId === examId)?.hallId;
    if (firstAllocHall) setSelectedHallId(firstAllocHall);
    setTab('seating');
  };

  const handleDownloadCsv = () => {
    if (!activeExam || activeExamAllocs.length === 0) {
      onNotify?.('Allocate students first before downloading the seating list.');
      return;
    }
    const csv = buildAllocationCsv(filteredAllocations.length > 0 ? filteredAllocations : activeExamAllocs);
    const safeName = activeExam.name.replace(/[^a-z0-9]+/gi, '_').toLowerCase();
    downloadTextFile(`JCET_${safeName}_hall_allocation.csv`, csv, 'text/csv;charset=utf-8;');
    onNotify?.('Downloaded student-wise hall allocation CSV.');
  };

  const handlePrintPdf = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="EXAMINATION CELL · JCET"
        title="Examination Management"
        description="Schedule JCET examinations, configure hall capacities, and automatically allocate seats across halls."
        action={
          <div className="heading-actions">
            <button type="button" className="outline-btn" onClick={() => setHallModal({ mode: 'create', hall: null })}>
              <Plus size={15} /> Add Exam Hall
            </button>
            <button type="button" className="primary-btn" onClick={() => setExamModal({ mode: 'create', exam: null })}>
              <Plus size={15} /> Schedule Exam
            </button>
          </div>
        }
      />

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon blue"><DoorOpen size={18} /></div>
          <div className="stat-label">Total Examination Halls</div>
          <div className="stat-value">{overview.totalHalls}</div>
          <div className="stat-trend">{overview.totalCapacityAllHalls} total seats capacity</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon purple"><Users size={18} /></div>
          <div className="stat-label">Occupied Seats ({activeExam?.subjectCode || 'Exam'})</div>
          <div className="stat-value">{overview.totalOccupiedAllHalls} / {overview.totalCapacityAllHalls}</div>
          <div className="stat-trend">{overview.unallocatedForSelected} unallocated student(s)</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><CheckCircle2 size={18} /></div>
          <div className="stat-label">Total Available Seats</div>
          <div className="stat-value">{overview.totalAvailableAllHalls}</div>
          <div className="stat-trend">Auto-calculated capacity − occupied</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange"><TrendingUp size={18} /></div>
          <div className="stat-label">Overall Occupancy</div>
          <div className="stat-value">{overview.overallOccupancyPct}%</div>
          <div className={`att-progress tone-${overview.overallTone.key}`} style={{ marginTop: 6 }}>
            <i style={{ width: `${Math.min(100, overview.overallOccupancyPct)}%` }} />
          </div>
          <div className="stat-trend" style={{ marginTop: 5 }}>{overview.overallTone.label}</div>
        </div>
      </div>

      {activeExam && activeExam.allocationStatus !== 'Cancelled' && preAllocCheck && !preAllocCheck.ok && preAllocCheck.insufficientCapacity && (
        <div className="timetable-conflict-banner" role="alert">
          <AlertTriangle size={18} />
          <div className="timetable-conflict-copy">
            <b>{preAllocCheck.error}</b>
            <span>
              Total eligible students: <b>{preAllocCheck.totalEligible}</b> · Total available seats: <b>{preAllocCheck.totalAvailableSeats}</b> · Seats required: <b>{preAllocCheck.seatsRequired}</b> · Seat shortage: <b>{preAllocCheck.seatShortage}</b>
            </span>
          </div>
        </div>
      )}

      <div className="toolbar">
        <div className="tabs">
          <button type="button" className={tab === 'exams' ? 'active' : ''} onClick={() => setTab('exams')}>
            Scheduled Exams ({exams.length})
          </button>
          <button type="button" className={tab === 'halls' ? 'active' : ''} onClick={() => setTab('halls')}>
            Examination Halls ({examHalls.length})
          </button>
          <button type="button" className={tab === 'seating' ? 'active' : ''} onClick={() => setTab('seating')}>
            Seating Layouts &amp; Reports
          </button>
          <button type="button" className={tab === 'invigilation' ? 'active' : ''} onClick={() => setTab('invigilation')}>
            Faculty Invigilation Management
          </button>
        </div>
        {activeExam && (
          <div className="toolbar-right">
            <select value={activeExam.id} onChange={e => setSelectedExamId(e.target.value)}>
              {exams.map(ex => (
                <option key={ex.id} value={ex.id}>{ex.name} ({ex.date})</option>
              ))}
            </select>
            <button
              type="button"
              className="primary-btn"
              disabled={examAllocating}
              onClick={() => onRunAllocation(activeExam.id)}
            >
              <Shuffle size={15} /> Automatically Allocate Students
            </button>
          </div>
        )}
      </div>

      {tab === 'exams' && (
        <div className="exam-list-grid">
          {exams.length === 0 ? (
            <div className="panel empty-state-panel">
              <Award size={28} />
              <b>No examinations scheduled yet</b>
              <p>Click "Schedule Exam" to create an examination and select eligible JCET students.</p>
            </div>
          ) : (
            exams.map(ex => {
              const exAllocs = examAllocations.filter(a => a.examId === ex.id);
              const eligibleCount = (ex.eligibleStudentIds || []).length;
              const usedHalls = Array.from(new Set(exAllocs.map(a => `Hall ${a.hallNumber}`)));
              return (
                <div className={`panel exam-card ${ex.id === activeExam?.id ? 'selected-exam' : ''}`} key={ex.id}>
                  <div className="exam-card-head">
                    <div>
                      <span className="eyebrow">{ex.subjectCode} · {ex.semester}</span>
                      <h3>{ex.name}</h3>
                      <p>{ex.subjectName} · Faculty: {ex.facultyName}</p>
                    </div>
                    <span className={`task-status-badge ${getExamStatusBadgeClass(ex.allocationStatus)}`}>
                      {ex.allocationStatus || 'Pending'}
                    </span>
                  </div>

                  <div className="exam-meta-grid">
                    <span><CalendarDays size={13} /> <b>{ex.date}</b></span>
                    <span><Clock3 size={13} /> <b>{ex.startTime} – {ex.endTime}</b></span>
                    <span><Users size={13} /> <b>{eligibleCount}</b> eligible students</span>
                    <span><DoorOpen size={13} /> <b>{usedHalls.length ? usedHalls.join(', ') : 'No hall assigned yet'}</b></span>
                  </div>

                  <div className="exam-dept-row">
                    {(ex.departments || []).map(d => (
                      <span className="soft-badge" key={d}>{d}</span>
                    ))}
                    <span className="soft-badge good">{exAllocs.length} seated</span>
                    {ex.allocationSummary?.unallocatedCount > 0 && (
                      <span className="soft-badge warn">
                        {ex.allocationSummary.unallocatedCount} unallocated (+{ex.allocationSummary.additionalSeatsRequired} seats needed)
                      </span>
                    )}
                  </div>

                  <div className="exam-card-actions">
                    {ex.allocationStatus !== 'Cancelled' && (
                      <button
                        type="button"
                        className="primary-btn"
                        disabled={examAllocating}
                        onClick={() => {
                          setSelectedExamId(ex.id);
                          onRunAllocation(ex.id);
                        }}
                      >
                        <Shuffle size={14} /> {exAllocs.length > 0 ? 'Re-run Allocation' : 'Automatically Allocate Students'}
                      </button>
                    )}
                    <button type="button" className="outline-btn" onClick={() => handleOpenSeating(ex.id)}>
                      <LayoutGrid size={14} /> View Seating Grid
                    </button>
                    {ex.allocationStatus !== 'Cancelled' && ex.allocationStatus !== 'Completed' && (
                      <>
                        <button type="button" className="outline-btn tiny-action-btn" onClick={() => onChangeExamStatus?.(ex, 'Completed')}>
                          Complete
                        </button>
                        <button type="button" className="outline-btn tiny-action-btn danger-outline-btn" onClick={() => onChangeExamStatus?.(ex, 'Cancelled')}>
                          Cancel Exam
                        </button>
                      </>
                    )}
                    <button type="button" className="icon-btn tiny" title="Edit examination" onClick={() => setExamModal({ mode: 'edit', exam: ex })}>
                      <Pencil size={13} />
                    </button>
                    <button type="button" className="icon-btn tiny danger" title="Delete examination" onClick={() => onDeleteExam(ex)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'halls' && (
        <div className="exam-halls-wrap">
          <div className="panel table-panel" style={{ marginBottom: 18 }}>
            <div className="panel-head" style={{ padding: '16px 18px 8px' }}>
              <div>
                <h3>Hall Capacity &amp; Occupancy Overview ({activeExam ? `${activeExam.name}` : 'All Halls'})</h3>
                <p>Live seat calculations: Available Seats = Total Hall Capacity − Occupied Seats.</p>
              </div>
              <span className={`att-pill tone-${overview.overallTone.key}`}>
                {overview.totalOccupiedAllHalls}/{overview.totalCapacityAllHalls} Seats · {overview.overallOccupancyPct}% ({overview.overallTone.label})
              </span>
            </div>
            <table>
              <thead>
                <tr>
                  <th>HALL NAME</th>
                  <th>TOTAL CAPACITY</th>
                  <th>OCCUPIED SEATS</th>
                  <th>AVAILABLE SEATS</th>
                  <th>OCCUPANCY</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {overview.perHall.map(row => (
                  <tr key={row.hall.id}>
                    <td><b>{row.hall.name}</b><span className="table-sub">Hall {row.hall.hallNumber} · {row.hall.building || 'Academic Block A'}</span></td>
                    <td><b>{row.totalCapacity}</b></td>
                    <td>{row.occupiedSeats}</td>
                    <td><b>{row.availableSeats}</b></td>
                    <td>
                      <div className="hall-occupancy-cell">
                        <span>{row.occupancyPct}%</span>
                        <div className={`att-progress tone-${row.tone.key}`}>
                          <i style={{ width: `${Math.min(100, row.occupancyPct)}%` }} />
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`att-pill tone-${row.isReservedOther ? 'yellow' : row.tone.key}`}>
                        {row.isReservedOther ? 'Reserved (Overlap)' : row.tone.label}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="room-grid">
            {overview.perHall.map(({ hall, totalCapacity, occupiedSeats, availableSeats, occupancyPct, tone, isReservedOther, scheduledExamsUsage }) => (
              <div className="panel room-card" key={hall.id}>
                <div className="room-top">
                  <div className="room-icon"><DoorOpen size={18} /></div>
                  <span className={`att-pill tone-${isReservedOther ? 'yellow' : tone.key}`}>
                    {isReservedOther ? 'Reserved (Overlap)' : `${availableSeats} seats free · ${tone.label}`}
                  </span>
                </div>
                <h3>{hall.name} (Hall {hall.hallNumber})</h3>
                <p>{hall.building || 'Academic Block A'} · {hall.rows} Rows × {hall.cols} Cols</p>
                <div className="hall-metrics-bar">
                  <span>Capacity: <b>{totalCapacity}</b></span>
                  <span>Occupied: <b>{occupiedSeats}</b></span>
                  <span>Available: <b>{availableSeats}</b></span>
                  <span>Occupancy: <b>{occupancyPct}%</b></span>
                </div>
                <div className={`att-progress tone-${tone.key}`} style={{ marginBottom: 12 }}>
                  <i style={{ width: `${Math.min(100, occupancyPct)}%` }} />
                </div>
                {scheduledExamsUsage.length > 0 && (
                  <div className="hall-multiexam-box">
                    <small>Per-exam occupancy ({scheduledExamsUsage.length} scheduled):</small>
                    {scheduledExamsUsage.map(u => (
                      <div className="hall-multiexam-row" key={u.examId}>
                        <span>{u.examName} ({u.date} {u.startTime}–{u.endTime})</span>
                        <b>{u.occupiedSeats}/{totalCapacity} ({u.occupancyPct}%)</b>
                      </div>
                    ))}
                  </div>
                )}
                <div className="hall-card-actions">
                  <button type="button" className="outline-btn tiny-action-btn" onClick={() => { setSelectedHallId(hall.id); setTab('seating'); }}>
                    <LayoutGrid size={13} /> View Grid
                  </button>
                  <button type="button" className="icon-btn tiny" title="Edit hall" onClick={() => setHallModal({ mode: 'edit', hall })}>
                    <Pencil size={13} />
                  </button>
                  <button type="button" className="icon-btn tiny danger" title="Remove hall" onClick={() => onDeleteHall(hall)}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'seating' && (
        <>
          {!activeExam ? (
            <div className="panel empty-state-panel">
              <LayoutGrid size={28} />
              <b>No examination selected</b>
              <p>Create an examination first to view hall seating layouts and reports.</p>
            </div>
          ) : (
            <>
              <div className="panel exam-report-bar">
                <div className="exam-report-metrics">
                  <div><span>Students Allocated</span><b className="text-good">{liveValidation.totalAllocated}</b></div>
                  <div><span>Seats Occupied</span><b>{liveValidation.totalSeatsOccupied}</b></div>
                  <div><span>Empty Seats (Used Halls)</span><b>{liveValidation.emptySeats}</b></div>
                  <div>
                    <span>Same-Section Adjacent Conflicts</span>
                    <b className={liveValidation.sameSectionConflictCount > 0 ? 'text-warn' : 'text-good'}>
                      {liveValidation.sameSectionConflictCount}
                    </b>
                  </div>
                  <div>
                    <span>Unallocated</span>
                    <b className={summary.unallocatedCount > 0 ? 'text-warn' : ''}>{summary.unallocatedCount}</b>
                  </div>
                  <div><span>Halls Used</span><b>{liveValidation.hallsUsedCount}</b></div>
                </div>
                <div className="exam-export-actions">
                  <button type="button" className="outline-btn" onClick={handleDownloadCsv}>
                    <FileSpreadsheet size={14} /> Download Student List (CSV)
                  </button>
                  <button type="button" className="outline-btn" onClick={handlePrintPdf}>
                    <Printer size={14} /> Download PDF / Print Chart
                  </button>
                </div>
              </div>

              {activeExamAllocs.length > 0 && liveValidation.sameSectionConflictCount === 0 && (
                <div className="success-banner" role="status">
                  <CheckCircle2 size={16} />
                  <span>
                    Seating Validation Passed: 0 same-section adjacent seating conflicts detected horizontally or vertically across {liveValidation.hallsUsedCount} hall(s).
                  </span>
                </div>
              )}

              {liveValidation.sameSectionConflictCount > 0 && (
                <div className="timetable-conflict-banner" role="alert">
                  <AlertTriangle size={18} />
                  <div className="timetable-conflict-copy">
                    <b>Same-Section Adjacent Seating Warning ({liveValidation.sameSectionConflictCount} pair{liveValidation.sameSectionConflictCount === 1 ? '' : 's'})</b>
                    <span>
                      Perfect separation was mathematically impossible with the current hall geometry/section ratio. Closest possible spacing was applied.{' '}
                      Conflicts:{' '}
                      {liveValidation.sameSectionConflicts.slice(0, 4).map(c => `Hall ${c.hallNumber} (${c.seatA} & ${c.seatB} · Sec ${c.section}, ${c.direction})`).join('; ')}
                    </span>
                  </div>
                </div>
              )}

              {summary.unallocatedCount > 0 && (
                <div className="timetable-conflict-banner" role="alert">
                  <AlertTriangle size={18} />
                  <div className="timetable-conflict-copy">
                    <b>Insufficient Examination Hall Capacity ({summary.unallocatedCount} unallocated)</b>
                    <span>
                      Additional seats required: {summary.additionalSeatsRequired}.{' '}
                      {(summary.unallocatedStudents || []).length > 0 &&
                        `Unallocated: ${summary.unallocatedStudents.map(s => `${s.name} (${s.usn})`).join(', ')}`}
                    </span>
                  </div>
                </div>
              )}

              <div className="panel exam-filters-panel">
                <div className="task-filter-bar">
                  <div className="searchbox inline-search">
                    <Search size={14} />
                    <input
                      value={searchText}
                      onChange={e => setSearchText(e.target.value)}
                      placeholder="Search student name or USN..."
                    />
                  </div>
                  <div className="task-filter-selects">
                    <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
                      <option value="All">All Departments</option>
                      {allDepts.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <select value={semFilter} onChange={e => setSemFilter(e.target.value)}>
                      <option value="All">All Semesters</option>
                      {allSems.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select value={hallFilter} onChange={e => setHallFilter(e.target.value)}>
                      <option value="All">All Halls</option>
                      {examHalls.map(h => <option key={h.id} value={h.id}>Hall {h.hallNumber} ({h.name})</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div className="panel exam-hall-picker">
                <div className="panel-head">
                  <div>
                    <h3>Interactive Hall Seating Visualization</h3>
                    <p>Select a hall to inspect its row × column arrangement and department spacing.</p>
                  </div>
                  <div className="hall-tabs-inline">
                    {examHalls.map(h => {
                      const count = activeExamAllocs.filter(a => a.hallId === h.id).length;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          className={`slot-chip ${selectedHall?.id === h.id ? 'active' : ''}`}
                          onClick={() => setSelectedHallId(h.id)}
                        >
                          Hall {h.hallNumber} ({count}/{getHallUsableCapacity(h)})
                        </button>
                      );
                    })}
                  </div>
                </div>
                <ExamSeatingGrid
                  exam={activeExam}
                  hall={selectedHall}
                  hallAllocations={activeExamAllocs.filter(a => a.hallId === selectedHall?.id)}
                  sectionPalette={sectionPalette}
                  conflictSeatKeys={liveValidation.conflictSeatKeys}
                  highlightedSectionKey={highlightedSectionKey}
                  onToggleSectionHighlight={setHighlightedSectionKey}
                />
              </div>

              <div className="panel table-panel" style={{ marginTop: 18 }}>
                <table>
                  <thead>
                    <tr>
                      <th>STUDENT</th>
                      <th>USN / ROLL NO</th>
                      <th>DEPARTMENT &amp; SEM</th>
                      <th>SECTION</th>
                      <th>HALL &amp; BUILDING</th>
                      <th>ROW &amp; COL</th>
                      <th>SEAT NO</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAllocations.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="empty-cell">
                          {activeExamAllocs.length === 0
                            ? 'No seats allocated yet for this examination. Click "Automatically Allocate Students" above.'
                            : 'No allocated students match the active search/filter criteria.'}
                        </td>
                      </tr>
                    ) : (
                      filteredAllocations.map(a => {
                        const secInfo = getStudentSectionInfo(a);
                        const toneIndex = sectionPalette.get(secInfo.key)?.toneIndex ?? 0;
                        return (
                          <tr key={a.id}>
                            <td><b>{a.studentName}</b></td>
                            <td><code>{a.usn}</code></td>
                            <td>{secInfo.department}<span className="table-sub">{secInfo.semester}</span></td>
                            <td><span className={`seat-section-chip sec-tone-${toneIndex}`}>Sec {secInfo.section}</span></td>
                            <td><b>Hall {a.hallNumber} ({a.hallName})</b><span className="table-sub">{a.building || 'Academic Block A'}</span></td>
                            <td>Row {a.row}, Col {a.col}</td>
                            <td><span className="soft-badge good">{a.seatNumber}</span></td>
                            <td>
                              <div className="table-actions">
                                <button
                                  type="button"
                                  className="outline-btn tiny-action-btn"
                                  disabled={activeExam.allocationStatus === 'Cancelled' || activeExam.allocationStatus === 'Completed'}
                                  onClick={() => setReassignTarget(a)}
                                >
                                  Change Seat
                                </button>
                                <button
                                  type="button"
                                  className="icon-btn tiny danger"
                                  title="Remove student from exam"
                                  onClick={() => onRemoveStudent?.(activeExam, a)}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      {tab === 'invigilation' && (
        <div className="invigilation-section">
          <div className="panel invig-action-bar">
            <div className="invig-ratio-box">
              <div>
                <b>Invigilator-to-Student Ratio</b>
                <small>Configurable staffing rule (1 invigilator per N allocated students per hall)</small>
              </div>
              <div className="invig-ratio-inputs">
                <span>1 :</span>
                <input
                  type="number"
                  min="1"
                  max="200"
                  value={ratioDraft}
                  onChange={e => setRatioDraft(e.target.value)}
                  aria-label="Students per invigilator"
                />
                <span>students</span>
                <button
                  type="button"
                  className="outline-btn tiny-action-btn"
                  onClick={() => onUpdateInvigilatorRatio?.(ratioDraft)}
                >
                  Apply Ratio
                </button>
              </div>
            </div>
            <div className="invig-auto-actions">
              {invigilationAssignments.length > 0 && (
                <button
                  type="button"
                  className="outline-btn"
                  onClick={() => onOpenAutoAssignFaculty?.(false)}
                >
                  <Shuffle size={14} /> Regenerate All
                </button>
              )}
              <button
                type="button"
                className="primary-btn"
                onClick={() => onOpenAutoAssignFaculty?.(true)}
              >
                <WandSparkles size={15} /> Auto Assign Faculty
              </button>
            </div>
          </div>

          <div className="invig-kpi-grid">
            <div className="stat-card">
              <div className="stat-label">Scheduled Exams</div>
              <div className="stat-value">{invigMetrics.totalExaminations}</div>
              <div className="stat-trend">{invigMetrics.allocatedHallsCount} hall slot(s) staffed/active</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Examination Halls</div>
              <div className="stat-value">{invigMetrics.totalHalls}</div>
              <div className="stat-trend">{invigMetrics.unassignedHallsCount} unassigned hall slot(s)</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Faculty Available</div>
              <div className="stat-value">{invigMetrics.totalFacultyAvailable}</div>
              <div className="stat-trend">{invigMetrics.roster.filter(f => !f.isAvailable).length} unavailable</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Faculty Assigned</div>
              <div className="stat-value">{invigMetrics.totalFacultyAssigned}</div>
              <div className="stat-trend">{invigMetrics.filledRequiredSlots}/{invigMetrics.totalRequiredSlots} duty slots filled</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Unassigned Halls</div>
              <div className="stat-value">{invigMetrics.unassignedHallsCount}</div>
              <div className="stat-trend">{invigMetrics.conflicts.length} conflict(s) detected</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Completion</div>
              <div className="stat-value">{invigMetrics.completionPercentage}%</div>
              <div className={`att-progress tone-${invigMetrics.completionPercentage >= 100 ? 'green' : invigMetrics.completionPercentage >= 50 ? 'yellow' : 'red'}`} style={{ marginTop: 6 }}>
                <i style={{ width: `${Math.min(100, invigMetrics.completionPercentage)}%` }} />
              </div>
            </div>
          </div>

          {invigMetrics.conflicts.length > 0 && (
            <div className="timetable-conflict-banner" role="alert">
              <AlertTriangle size={18} />
              <div className="timetable-conflict-copy">
                <b>Invigilation Overlap Conflict Detected ({invigMetrics.conflicts.length})</b>
                <span>
                  {invigMetrics.conflicts.map(c => `${c.facultyName} assigned to ${c.hallA} (${c.examA}) & ${c.hallB} (${c.examB}) on ${c.date}`).join('; ')}
                </span>
              </div>
            </div>
          )}

          <div className="panel table-panel" style={{ marginBottom: 18 }}>
            <div className="panel-head" style={{ padding: '16px 18px 8px' }}>
              <div>
                <h3>Hall-wise Invigilation Assignments</h3>
                <p>Staffing requirements calculated automatically using 1:{invigilatorRatio} invigilator-to-student ratio.</p>
              </div>
              <span className="soft-badge">{invigMetrics.slots.length} Hall Slot(s)</span>
            </div>
            <table>
              <thead>
                <tr>
                  <th>EXAM</th>
                  <th>DATE &amp; TIME</th>
                  <th>HALL</th>
                  <th>STUDENTS</th>
                  <th>ASSIGNED FACULTY</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {invigMetrics.slots.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="empty-cell">
                      No allocated examination halls found yet. Allocate students to halls first, then click &ldquo;Auto Assign Faculty&rdquo;.
                    </td>
                  </tr>
                ) : (
                  invigMetrics.slots.map(slot => (
                    <tr key={slot.slotKey}>
                      <td>
                        <b>{slot.exam.name}</b>
                        <span className="table-sub">{slot.exam.subjectCode} · {slot.exam.subjectName}</span>
                      </td>
                      <td>
                        <b>{slot.exam.date}</b>
                        <span className="table-sub">{slot.exam.startTime} – {slot.exam.endTime} (Report {computeReportingTime(slot.exam.startTime, 20)})</span>
                      </td>
                      <td>
                        <b>Hall {slot.hall.hallNumber} ({slot.hall.name})</b>
                        <span className="table-sub">{slot.hall.building || 'Academic Block A'}</span>
                      </td>
                      <td>
                        <b>{slot.studentCount}</b>
                        <span className="table-sub">Needs {slot.requiredInvigilators} invig.</span>
                      </td>
                      <td>
                        {slot.assignedFaculty.length === 0 ? (
                          <span className="table-sub">None assigned</span>
                        ) : (
                          <div className="invig-assigned-chips">
                            {slot.assignedFaculty.map(duty => (
                              <div className="invig-duty-pill" key={duty.id}>
                                <span>
                                  <b>{duty.facultyName}</b> <small>({duty.facultyDepartment} · {duty.assignmentMode})</small>
                                </span>
                                <div className="invig-pill-btns">
                                  <button
                                    type="button"
                                    title="Change faculty member"
                                    onClick={() => setManualInvigModal({ slot, replaceDuty: duty })}
                                  >
                                    <Pencil size={11} />
                                  </button>
                                  <button
                                    type="button"
                                    title="Remove faculty assignment"
                                    onClick={() => onRemoveInvigilator?.(duty)}
                                  >
                                    <X size={11} />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`task-status-badge ${getInvigStatusBadgeClass(slot.status)}`}>
                          {slot.status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="outline-btn tiny-action-btn"
                          onClick={() => setManualInvigModal({ slot, replaceDuty: null })}
                        >
                          <Plus size={12} /> Assign Faculty
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="content-grid">
            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Faculty Availability &amp; Workload</h3>
                  <p>Live duty counts across non-cancelled exams</p>
                </div>
              </div>
              {invigMetrics.roster.length === 0 ? (
                <div className="empty-state-inline">No faculty members found in People directory.</div>
              ) : (
                invigMetrics.roster.map(fac => (
                  <div className="att-breakdown-row" key={fac.id}>
                    <div className="att-breakdown-meta">
                      <b>{fac.name}</b>
                      <small>{fac.department} · {fac.email}</small>
                    </div>
                    <div className="invig-workload-right">
                      <span className={`att-pill ${fac.isAvailable ? 'tone-green' : 'tone-red'}`}>
                        {fac.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                      <span className="soft-badge">{fac.dutyCount} {fac.dutyCount === 1 ? 'duty' : 'duties'}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="panel">
              <div className="panel-head">
                <div>
                  <h3>Invigilation Assignment History</h3>
                  <p>Recent automatic &amp; manual duty updates</p>
                </div>
              </div>
              {invigilationHistory.length === 0 ? (
                <div className="empty-state-inline">No invigilation assignments recorded yet.</div>
              ) : (
                invigilationHistory.slice(0, 8).map(log => {
                  const dt = formatDateTimeLabel(log.timestamp);
                  return (
                    <div className="att-breakdown-row" key={log.id}>
                      <div className="att-breakdown-meta">
                        <b>{log.action} · {log.examName}</b>
                        <small>{log.details} — by {log.actor} ({dt.date} {dt.time})</small>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {examModal && (
        <ExamFormModal
          initialExam={examModal.exam}
          students={students}
          subjects={subjects}
          onClose={() => setExamModal(null)}
          onSave={(draft) => {
            const res = onSaveExam(draft);
            if (res?.ok) {
              setSelectedExamId(res.exam.id);
              setExamModal(null);
            }
            return res;
          }}
        />
      )}

      {hallModal && (
        <HallFormModal
          initialHall={hallModal.hall}
          onClose={() => setHallModal(null)}
          onSave={(draft) => {
            const res = onSaveHall(draft);
            if (res?.ok) {
              setSelectedHallId(res.hall.id);
              setHallModal(null);
            }
            return res;
          }}
        />
      )}

      {reassignTarget && activeExam && (
        <ReassignSeatModal
          allocation={reassignTarget}
          exam={activeExam}
          examHalls={examHalls}
          reservedHallIds={reservedHallIdsForActive}
          onClose={() => setReassignTarget(null)}
          onSave={(payload) => {
            const res = onReassignSeat?.(payload);
            if (res?.ok) setReassignTarget(null);
            return res;
          }}
        />
      )}

      {manualInvigModal && (
        <ManualInvigilatorModal
          slot={manualInvigModal.slot}
          replaceDuty={manualInvigModal.replaceDuty}
          roster={invigMetrics.roster}
          assignments={invigilationAssignments}
          exams={exams}
          onClose={() => setManualInvigModal(null)}
          onSave={(payload) => {
            const res = onAssignManualInvigilator?.(payload);
            if (res?.ok) setManualInvigModal(null);
            return res;
          }}
        />
      )}
    </>
  );
}

function ReassignSeatModal({ allocation, exam, examHalls, reservedHallIds, onClose, onSave }) {
  const [targetHallId, setTargetHallId] = useState(allocation.hallId);
  const [targetRow, setTargetRow] = useState(allocation.row);
  const [targetCol, setTargetCol] = useState(allocation.col);
  const [err, setErr] = useState('');

  const chosenHall = examHalls.find(h => h.id === targetHallId) || examHalls[0];

  const submit = (e) => {
    e.preventDefault();
    const res = onSave({
      examId: exam.id,
      studentId: allocation.studentId,
      targetHallId,
      targetRow: Number(targetRow),
      targetCol: Number(targetCol)
    });
    if (res && !res.ok) setErr(res.error);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onClick={e => e.stopPropagation()} onSubmit={submit}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">MANUAL SEAT OVERRIDE</span>
            <h2>Change Hall / Seat</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
        </div>
        <p className="muted-sub">
          {allocation.studentName} ({allocation.usn}) · Current: Hall {allocation.hallNumber}, {allocation.seatNumber}
        </p>
        {err && <div className="error" role="alert"><AlertCircle size={15} /><span>{err}</span></div>}
        <Field label="Target Examination Hall">
          <select value={targetHallId} onChange={e => { setTargetHallId(e.target.value); setErr(''); }}>
            {examHalls.map(h => (
              <option key={h.id} value={h.id} disabled={reservedHallIds.has(h.id)}>
                Hall {h.hallNumber} · {h.name} ({getHallUsableCapacity(h)} usable){reservedHallIds.has(h.id) ? ' [Reserved]' : ''}
              </option>
            ))}
          </select>
        </Field>
        <div className="form-row">
          <Field label={`Row (1–${chosenHall?.rows || 1})`}>
            <input type="number" min="1" max={chosenHall?.rows || 1} value={targetRow} onChange={e => setTargetRow(e.target.value)} required />
          </Field>
          <Field label={`Column (1–${chosenHall?.cols || 1})`}>
            <input type="number" min="1" max={chosenHall?.cols || 1} value={targetCol} onChange={e => setTargetCol(e.target.value)} required />
          </Field>
        </div>
        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-btn">Save Seat Assignment</button>
        </div>
      </form>
    </div>
  );
}

function ExamFormModal({ initialExam, students, subjects, onClose, onSave }) {
  const isEditing = Boolean(initialExam?.id);
  const availableDepts = ['Electronics', 'Computer Science', 'Mechanical', 'Civil', 'Electrical'];
  const [name, setName] = useState(initialExam?.name || '');
  const [departments, setDepartments] = useState(
    initialExam?.departments?.length ? initialExam.departments : ['Electronics']
  );
  const [semester, setSemester] = useState(initialExam?.semester || 'Semester 3');
  const [subjectCode, setSubjectCode] = useState(initialExam?.subjectCode || subjects[0]?.code || 'EC301');
  const [subjectName, setSubjectName] = useState(initialExam?.subjectName || subjects[0]?.name || 'Digital Electronics');
  const [facultyName, setFacultyName] = useState(initialExam?.facultyName || subjects[0]?.faculty || 'Dr. Ananya Rao');
  const [date, setDate] = useState(initialExam?.date || '2026-12-20');
  const [startTime, setStartTime] = useState(initialExam?.startTime || '09:30');
  const [endTime, setEndTime] = useState(initialExam?.endTime || '11:30');
  const [eligibleStudentIds, setEligibleStudentIds] = useState(
    initialExam?.eligibleStudentIds?.length
      ? initialExam.eligibleStudentIds
      : students.filter(s => s.department === 'Electronics').map(s => s.id)
  );
  const [err, setErr] = useState('');

  const handleSubjectPick = (code) => {
    setSubjectCode(code);
    const match = subjects.find(s => s.code === code);
    if (match) {
      setSubjectName(match.name);
      setFacultyName(match.faculty);
    }
  };

  const toggleDepartment = (dept) => {
    setDepartments(prev =>
      prev.includes(dept) ? prev.filter(d => d !== dept) : [...prev, dept]
    );
  };

  const toggleStudent = (stuId) => {
    setEligibleStudentIds(prev =>
      prev.includes(stuId) ? prev.filter(id => id !== stuId) : [...prev, stuId]
    );
  };

  const selectMatchingStudents = () => {
    const matched = students
      .filter(s => (departments.length === 0 || departments.includes(s.department)) && (!semester || s.semester === semester))
      .map(s => s.id);
    setEligibleStudentIds(matched);
  };

  const submit = (e) => {
    e.preventDefault();
    const res = onSave({
      id: initialExam?.id,
      name,
      departments,
      semester,
      subjectCode,
      subjectName,
      facultyName,
      date,
      startTime,
      endTime,
      eligibleStudentIds
    });
    if (res && !res.ok) setErr(res.error);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal resolve-modal" onClick={e => e.stopPropagation()} onSubmit={submit}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">EXAMINATION SCHEDULE</span>
            <h2>{isEditing ? 'Edit Examination' : 'Schedule New Examination'}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
        </div>

        {err && <div className="error" role="alert"><AlertCircle size={15} /><span>{err}</span></div>}

        <Field label="Examination Name">
          <input
            value={name}
            onChange={e => { setName(e.target.value); setErr(''); }}
            placeholder="e.g., Internal Assessment 1 or Semester Examination"
            required
          />
        </Field>

        <div className="form-row">
          <Field label="Subject">
            <select value={subjectCode} onChange={e => handleSubjectPick(e.target.value)}>
              {subjects.map(s => (
                <option key={s.id} value={s.code}>{s.code} · {s.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Semester">
            <select value={semester} onChange={e => setSemester(e.target.value)}>
              {['Semester 1', 'Semester 2', 'Semester 3', 'Semester 4', 'Semester 5', 'Semester 6', 'Semester 7', 'Semester 8'].map(sem => (
                <option key={sem} value={sem}>{sem}</option>
              ))}
            </select>
          </Field>
        </div>

        <div className="form-row">
          <Field label="Subject Title (Editable)">
            <input value={subjectName} onChange={e => setSubjectName(e.target.value)} required />
          </Field>
          <Field label="Coordinator / Faculty">
            <input value={facultyName} onChange={e => setFacultyName(e.target.value)} />
          </Field>
        </div>

        <div className="field">
          <span>Participating Departments (Multi-Department Supported)</span>
          <div className="exam-dept-checks">
            {availableDepts.map(dept => (
              <label key={dept} className={`slot-chip ${departments.includes(dept) ? 'active' : ''}`}>
                <input
                  type="checkbox"
                  checked={departments.includes(dept)}
                  onChange={() => toggleDepartment(dept)}
                  style={{ display: 'none' }}
                />
                {dept}
              </label>
            ))}
          </div>
        </div>

        <div className="form-row">
          <Field label="Examination Date">
            <input type="date" value={date} onChange={e => setDate(e.target.value)} required />
          </Field>
          <div className="form-row">
            <Field label="Start Time">
              <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} required />
            </Field>
            <Field label="End Time">
              <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} required />
            </Field>
          </div>
        </div>

        <div className="field">
          <div className="eligible-head">
            <span>Eligible Student List ({eligibleStudentIds.length} selected)</span>
            <button type="button" className="text-btn" onClick={selectMatchingStudents}>
              Select matching dept/sem students
            </button>
          </div>
          <div className="eligible-student-box">
            {students.map(stu => (
              <label key={stu.id} className="eligible-student-row">
                <input
                  type="checkbox"
                  checked={eligibleStudentIds.includes(stu.id)}
                  onChange={() => toggleStudent(stu.id)}
                />
                <span><b>{stu.name}</b> <small>({stu.usn} · {stu.department} · {stu.semester})</small></span>
              </label>
            ))}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-btn">
            {isEditing ? 'Save Examination' : 'Create Examination'}
          </button>
        </div>
      </form>
    </div>
  );
}

function HallFormModal({ initialHall, onClose, onSave }) {
  const isEditing = Boolean(initialHall?.id);
  const [name, setName] = useState(initialHall?.name || '');
  const [hallNumber, setHallNumber] = useState(initialHall?.hallNumber || '');
  const [building, setBuilding] = useState(initialHall?.building || 'Academic Block A');
  const [rows, setRows] = useState(initialHall?.rows || 5);
  const [cols, setCols] = useState(initialHall?.cols || 10);
  const [capacity, setCapacity] = useState(initialHall?.capacity || 50);
  const [usableSeats, setUsableSeats] = useState(initialHall?.usableSeats || 50);
  const [err, setErr] = useState('');

  const handleDimensionChange = (nextRows, nextCols) => {
    const r = Number(nextRows) || 1;
    const c = Number(nextCols) || 1;
    const prod = r * c;
    setRows(r);
    setCols(c);
    setCapacity(prod);
    setUsableSeats(prod);
  };

  const submit = (e) => {
    e.preventDefault();
    const res = onSave({
      id: initialHall?.id,
      name,
      hallNumber,
      building,
      rows,
      cols,
      capacity,
      usableSeats
    });
    if (res && !res.ok) setErr(res.error);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onClick={e => e.stopPropagation()} onSubmit={submit}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">EXAMINATION INFRASTRUCTURE</span>
            <h2>{isEditing ? 'Edit Examination Hall' : 'Add Examination Hall'}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
        </div>

        {err && <div className="error" role="alert"><AlertCircle size={15} /><span>{err}</span></div>}

        <div className="form-row">
          <Field label="Hall Name">
            <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Examination Hall A" required />
          </Field>
          <Field label="Hall Number">
            <input value={hallNumber} onChange={e => setHallNumber(e.target.value)} placeholder="e.g., 104" required />
          </Field>
        </div>

        <Field label="Building / Block">
          <input value={building} onChange={e => setBuilding(e.target.value)} placeholder="e.g., Academic Block A" required />
        </Field>

        <div className="form-row">
          <Field label="Rows">
            <input
              type="number"
              min="1"
              max="30"
              value={rows}
              onChange={e => handleDimensionChange(e.target.value, cols)}
              required
            />
          </Field>
          <Field label="Columns">
            <input
              type="number"
              min="1"
              max="30"
              value={cols}
              onChange={e => handleDimensionChange(rows, e.target.value)}
              required
            />
          </Field>
        </div>

        <div className="form-row">
          <Field label="Total Seating Capacity">
            <input type="number" min="1" value={capacity} onChange={e => setCapacity(e.target.value)} required />
          </Field>
          <Field label="Usable Seats (Max Allocated)">
            <input type="number" min="1" value={usableSeats} onChange={e => setUsableSeats(e.target.value)} required />
          </Field>
        </div>

        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-btn">
            {isEditing ? 'Save Hall' : 'Add Hall'}
          </button>
        </div>
      </form>
    </div>
  );
}

function FacultyExaminationView({ user, exams, examHalls, examAllocations, subjects, people, query }) {
  const authorizedExams = useMemo(
    () => getAuthorizedExamsForFaculty(exams, user, subjects, people),
    [exams, user, subjects, people]
  );
  const [selectedExamId, setSelectedExamId] = useState(() => authorizedExams[0]?.id || '');
  const activeExam = authorizedExams.find(e => e.id === selectedExamId) || authorizedExams[0] || null;
  const activeAllocs = activeExam ? examAllocations.filter(a => a.examId === activeExam.id) : [];
  const usedHallIds = Array.from(new Set(activeAllocs.map(a => a.hallId)));
  const [selectedHallId, setSelectedHallId] = useState(() => usedHallIds[0] || '');
  const selectedHall = examHalls.find(h => h.id === selectedHallId) || examHalls.find(h => h.id === usedHallIds[0]) || null;

  const q = query.trim().toLowerCase();
  const filteredAllocs = activeAllocs.filter(a =>
    !q || `${a.studentName} ${a.usn} ${a.department} ${a.hallNumber} ${a.seatNumber}`.toLowerCase().includes(q)
  );

  return (
    <>
      <PageHeading
        eyebrow="FACULTY EXAMINATION VIEW · JCET"
        title="Examinations & Seating Plans"
        description={`Relevant examination schedules and read-only seating layouts for ${user.name}.`}
        action={
          <span className="soft-badge">
            <ShieldCheck size={13} /> Read-only · Managed by Exam Cell
          </span>
        }
      />

      {authorizedExams.length === 0 ? (
        <div className="panel empty-state-panel">
          <Award size={28} />
          <b>No authorized examinations found</b>
          <p>Examinations matching your assigned subjects or department will appear here automatically.</p>
        </div>
      ) : (
        <>
          <div className="exam-list-grid" style={{ marginBottom: 18 }}>
            {authorizedExams.map(ex => {
              const exAllocs = examAllocations.filter(a => a.examId === ex.id);
              const halls = Array.from(new Set(exAllocs.map(a => `Hall ${a.hallNumber}`)));
              return (
                <div
                  className={`panel exam-card ${ex.id === activeExam?.id ? 'selected-exam' : ''}`}
                  key={ex.id}
                >
                  <div className="exam-card-head">
                    <div>
                      <span className="eyebrow">{ex.subjectCode} · {ex.semester}</span>
                      <h3>{ex.name}</h3>
                      <p>{ex.subjectName} · Coordinator: {ex.facultyName}</p>
                    </div>
                    <span className={`task-status-badge ${getExamStatusBadgeClass(ex.allocationStatus)}`}>
                      {ex.allocationStatus || 'Pending'}
                    </span>
                  </div>
                  <div className="exam-meta-grid">
                    <span><CalendarDays size={13} /> <b>{ex.date}</b></span>
                    <span><Clock3 size={13} /> <b>{ex.startTime} – {ex.endTime}</b></span>
                    <span><DoorOpen size={13} /> <b>{halls.length ? halls.join(', ') : 'Awaiting hall allocation'}</b></span>
                    <span><Users size={13} /> <b>{exAllocs.length}</b> seated students</span>
                  </div>
                  <div className="exam-card-actions">
                    <button
                      type="button"
                      className={ex.id === activeExam?.id ? 'primary-btn' : 'outline-btn'}
                      onClick={() => setSelectedExamId(ex.id)}
                    >
                      <LayoutGrid size={14} /> Inspect Seating Plan
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {activeExam && (
            <>
              <div className="panel exam-hall-picker">
                <div className="panel-head">
                  <div>
                    <h3>{activeExam.name} — Assigned Hall Layout</h3>
                    <p>{activeExam.date} · {activeExam.startTime}–{activeExam.endTime}</p>
                  </div>
                  <div className="hall-tabs-inline">
                    {usedHallIds.map(hid => {
                      const h = examHalls.find(item => item.id === hid);
                      if (!h) return null;
                      return (
                        <button
                          key={hid}
                          type="button"
                          className={`slot-chip ${selectedHall?.id === hid ? 'active' : ''}`}
                          onClick={() => setSelectedHallId(hid)}
                        >
                          Hall {h.hallNumber}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {selectedHall ? (
                  <ExamSeatingGrid
                    exam={activeExam}
                    hall={selectedHall}
                    hallAllocations={activeAllocs.filter(a => a.hallId === selectedHall.id)}
                  />
                ) : (
                  <div className="empty-state-inline">
                    Examination hall seating has not been allocated by Admin yet.
                  </div>
                )}
              </div>

              <div className="panel table-panel" style={{ marginTop: 18 }}>
                <table>
                  <thead>
                    <tr>
                      <th>STUDENT</th>
                      <th>USN</th>
                      <th>DEPARTMENT</th>
                      <th>HALL</th>
                      <th>ROW &amp; SEAT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAllocs.length === 0 ? (
                      <tr><td colSpan={5} className="empty-cell">No seating allocations published yet for this examination.</td></tr>
                    ) : (
                      filteredAllocs.map(a => (
                        <tr key={a.id}>
                          <td><b>{a.studentName}</b><span className="table-sub">Batch {a.batch}</span></td>
                          <td><code>{a.usn}</code></td>
                          <td>{a.department}</td>
                          <td><b>Hall {a.hallNumber}</b><span className="table-sub">{a.hallName}</span></td>
                          <td>Row {a.row} · <span className="soft-badge good">{a.seatNumber}</span></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}

function StudentSeatMiniGrid({ seat, hall }) {
  const rows = Math.max(seat?.row || 1, Number(hall?.rows) || 5);
  const cols = Math.max(seat?.col || 1, Number(hall?.cols) || 8);
  const usableCapacity = hall ? getHallUsableCapacity(hall) : rows * cols;
  const cells = [];
  for (let r = 1; r <= rows; r += 1) {
    for (let c = 1; c <= cols; c += 1) {
      const idx = (r - 1) * cols + c;
      const isMine = r === seat.row && c === seat.col;
      const isBlocked = idx > usableCapacity && !isMine;
      cells.push({ r, c, isMine, isBlocked });
    }
  }
  return (
    <div className="student-pos-preview">
      <div className="student-pos-head">
        <span>VISUAL SEATING POSITION ({rows} Rows × {cols} Cols)</span>
        <small>Your seat: Row {seat.row}, Col {seat.col}</small>
      </div>
      <div className="student-pos-stage">INVIGILATOR DESK / FRONT OF HALL</div>
      <div className="student-pos-scroll">
        <div
          className="student-pos-grid"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(28px, 1fr))` }}
        >
          {cells.map(cell => (
            <div
              key={`${cell.r}-${cell.c}`}
              className={`student-pos-cell ${cell.isMine ? 'mine' : cell.isBlocked ? 'blocked' : 'other'}`}
              title={cell.isMine ? `Your Assigned Seat (${seat.seatNumber}) · Row ${cell.r}, Col ${cell.c}` : `Row ${cell.r}, Col ${cell.c}`}
            >
              {cell.isMine ? seat.seatNumber : `${cell.r}.${cell.c}`}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StudentExaminationView({ user, student, exams, examHalls, examAllocations }) {
  const myAllocations = useMemo(() => {
    return examAllocations.filter(a =>
      (student?.id && a.studentId === student.id) ||
      (student?.usn && a.usn === student.usn)
    );
  }, [examAllocations, student]);

  const myRelevantExams = useMemo(() => {
    return exams.filter(ex => {
      const eligible = Array.isArray(ex.eligibleStudentIds) ? ex.eligibleStudentIds : [];
      if (student?.id && eligible.includes(student.id)) return true;
      return myAllocations.some(a => a.examId === ex.id);
    });
  }, [exams, student, myAllocations]);

  const allocatedCount = myRelevantExams.filter(ex => myAllocations.some(a => a.examId === ex.id)).length;

  return (
    <>
      <PageHeading
        eyebrow="STUDENT EXAMINATION PORTAL · JCET"
        title="My Examination Details"
        description={`Personal examination schedule and assigned hall seating for ${student?.name || user.name} (${student?.usn || 'Student'}).`}
        action={
          <span className="soft-badge">
            <ShieldCheck size={13} /> Read-Only · Personal Hall Ticket Info
          </span>
        }
      />

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon purple"><Award size={18} /></div>
          <div className="stat-label">Upcoming Examinations</div>
          <div className="stat-value">{myRelevantExams.length}</div>
          <div className="stat-trend">{student?.department || 'Academic'} · {student?.semester || 'Active'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><DoorOpen size={18} /></div>
          <div className="stat-label">Halls &amp; Seats Assigned</div>
          <div className="stat-value">{allocatedCount}</div>
          <div className="stat-trend">Verified seat allocations</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue"><Users size={18} /></div>
          <div className="stat-label">USN / Roll Number</div>
          <div className="stat-value" style={{ fontSize: 16 }}>{student?.usn || '—'}</div>
          <div className="stat-trend">Section {student?.batch || '—'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange"><Clock3 size={18} /></div>
          <div className="stat-label">Pending Allocations</div>
          <div className="stat-value">{Math.max(0, myRelevantExams.length - allocatedCount)}</div>
          <div className="stat-trend">Awaiting exam cell publish</div>
        </div>
      </div>

      {myRelevantExams.length === 0 ? (
        <div className="panel empty-state-panel">
          <Award size={28} />
          <b>No upcoming examinations</b>
          <p>Your upcoming examination schedules and assigned hall seats will appear here once published.</p>
        </div>
      ) : (
        <div className="student-exam-grid">
          {myRelevantExams.map(ex => {
            const seat = ex.allocationStatus === 'Cancelled' ? null : myAllocations.find(a => a.examId === ex.id);
            const hall = seat ? examHalls.find(h => h.id === seat.hallId) : null;
            const buildingName = seat?.building || hall?.building || 'Academic Block A';
            const examCapOverview = seat
              ? calculateExaminationCapacityOverview({
                  halls: examHalls,
                  exams,
                  examAllocations,
                  selectedExamId: ex.id
                })
              : null;
            const hallMetrics = seat && examCapOverview
              ? examCapOverview.perHall.find(p => p.hall.id === seat.hallId)
              : null;
            return (
              <div className="panel student-exam-card" key={ex.id}>
                <div className="exam-card-head">
                  <div>
                    <span className="eyebrow">{ex.subjectCode} · {ex.semester}</span>
                    <h3>{ex.name}</h3>
                    <p>{ex.subjectName}</p>
                  </div>
                  <span className={`task-status-badge ${ex.allocationStatus === 'Cancelled' ? 'tone-red' : seat ? 'tone-green' : 'tone-yellow'}`}>
                    {ex.allocationStatus === 'Cancelled' ? 'Cancelled' : seat ? 'Seat Assigned' : 'Pending Allocation'}
                  </span>
                </div>

                <div className="exam-meta-grid">
                  <span><CalendarDays size={13} /> Date: <b>{ex.date}</b></span>
                  <span><Clock3 size={13} /> Time: <b>{ex.startTime} – {ex.endTime}</b></span>
                </div>

                {ex.allocationStatus === 'Cancelled' ? (
                  <div className="empty-state-inline">
                    This examination has been cancelled by the JCET Examination Cell. Hall seats have been released.
                  </div>
                ) : seat ? (
                  <>
                    <div className="student-seat-ticket">
                      <div>
                        <span>Examination Hall</span>
                        <b>{seat.hallName} (Hall {seat.hallNumber})</b>
                      </div>
                      <div>
                        <span>Building</span>
                        <b>{buildingName}</b>
                      </div>
                      <div>
                        <span>Row &amp; Column</span>
                        <b>Row {seat.row} · Column {seat.col}</b>
                      </div>
                      <div>
                        <span>Assigned Seat Number</span>
                        <b className="seat-highlight">{seat.seatNumber}</b>
                      </div>
                      {hallMetrics && (
                        <>
                          <div>
                            <span>Hall Capacity</span>
                            <b>{hallMetrics.totalCapacity} seats</b>
                          </div>
                          <div>
                            <span>Occupied / Available Seats</span>
                            <b>{hallMetrics.occupiedSeats} occupied · {hallMetrics.availableSeats} available</b>
                          </div>
                        </>
                      )}
                      <small className="ticket-note">
                        Please report to {buildingName}, {seat.hallName} 15 minutes before {ex.startTime}. Seating &amp; hall capacities are read-only.
                      </small>
                    </div>
                    <StudentSeatMiniGrid seat={seat} hall={hall} />
                  </>
                ) : (
                  <div className="empty-state-inline">
                    Hall and seat allocation is pending. You will be notified once the JCET Examination Cell assigns seats.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function ManualInvigilatorModal({ slot, replaceDuty, roster, assignments, exams, onClose, onSave }) {
  const { exam, hall, requiredInvigilators, assignedFaculty } = slot;
  const [facultyPersonId, setFacultyPersonId] = useState(() => {
    const firstEligible = roster.find(
      f => f.isAvailable && !isFacultyBusyDuringExam({ facultyName: f.name, targetExam: exam, targetHallId: hall.id, assignments, exams })
    );
    return firstEligible?.id || roster[0]?.id || '';
  });
  const [allowOverRatio, setAllowOverRatio] = useState(false);
  const [err, setErr] = useState('');

  const alreadyAtRatio = !replaceDuty && assignedFaculty.length >= requiredInvigilators;

  const submit = (e) => {
    e.preventDefault();
    const res = onSave({
      examId: exam.id,
      hallId: hall.id,
      facultyPersonId,
      replaceAssignmentId: replaceDuty?.id || null,
      allowOverRatio
    });
    if (res && !res.ok) setErr(res.error);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" onClick={e => e.stopPropagation()} onSubmit={submit}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">INVIGILATION ASSIGNMENT</span>
            <h2>{replaceDuty ? 'Change Assigned Faculty' : 'Assign Hall Invigilator'}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
        </div>

        <p className="muted-sub">
          {exam.name} · Hall {hall.hallNumber} ({hall.name}) · {exam.date} ({exam.startTime}–{exam.endTime})
        </p>

        {err && <div className="error" role="alert"><AlertCircle size={15} /><span>{err}</span></div>}

        <Field label="Select Faculty Member">
          <select value={facultyPersonId} onChange={e => { setFacultyPersonId(e.target.value); setErr(''); }}>
            {roster.map(fac => {
              const busy = isFacultyBusyDuringExam({
                facultyName: fac.name,
                targetExam: exam,
                targetHallId: hall.id,
                assignments: replaceDuty ? assignments.filter(a => a.id !== replaceDuty.id) : assignments,
                exams
              });
              const statusNote = !fac.isAvailable ? ' [Unavailable]' : busy ? ' [Timing Overlap]' : ` (${fac.dutyCount} duties)`;
              return (
                <option key={fac.id} value={fac.id} disabled={!fac.isAvailable || busy}>
                  {fac.name} · {fac.department}{statusNote}
                </option>
              );
            })}
          </select>
        </Field>

        {alreadyAtRatio && (
          <label className="remember" style={{ marginBottom: 14 }}>
            <input
              type="checkbox"
              checked={allowOverRatio}
              onChange={e => { setAllowOverRatio(e.target.checked); setErr(''); }}
            />
            <span>Admin Override: allow exceeding required ratio ({requiredInvigilators} invigilators)</span>
          </label>
        )}

        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="primary-btn">
            {replaceDuty ? 'Save Faculty Change' : 'Assign Invigilator'}
          </button>
        </div>
      </form>
    </div>
  );
}

function InvigilationPreviewModal({ plan, onTogglePreserve, onClose, onConfirm }) {
  const { slotPreviews = [], addedAssignments = [], shortages = [], existingManualCount = 0, preserveManual = true, studentsPerInvigilator } = plan || {};
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal resolve-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="modal-head">
          <div>
            <span className="eyebrow">AUTO ASSIGN FACULTY PREVIEW</span>
            <h2>Review Proposed Invigilation Duties</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X /></button>
        </div>

        <div className="resolve-summary-bar">
          <div>
            <span>Configured Ratio</span>
            <b>1 : {studentsPerInvigilator}</b>
          </div>
          <div>
            <span>New Assignments</span>
            <b className="text-good">{addedAssignments.length}</b>
          </div>
          <div>
            <span>Staffing Shortages</span>
            <b className={shortages.length > 0 ? 'text-warn' : 'text-good'}>{shortages.length}</b>
          </div>
        </div>

        {(existingManualCount > 0 || !preserveManual) && (
          <label className="remember" style={{ marginBottom: 12 }}>
            <input
              type="checkbox"
              checked={preserveManual}
              onChange={e => onTogglePreserve?.(e.target.checked)}
            />
            <span>Preserve existing manual assignments ({existingManualCount} manual duty slot(s))</span>
          </label>
        )}

        {shortages.length > 0 && (
          <div className="timetable-conflict-banner" role="alert">
            <AlertTriangle size={18} />
            <div className="timetable-conflict-copy">
              <b>Insufficient Available Faculty for {shortages.length} Hall Slot(s)</b>
              <span>
                {shortages.map(s => `${s.examName} · ${s.hallLabel} (${s.assigned}/${s.required} assigned, ${s.shortage} short)`).join('; ')}
              </span>
            </div>
          </div>
        )}

        <div className="resolve-list">
          {slotPreviews.map(slot => (
            <div className="resolve-item" key={slot.slotKey}>
              <div className="resolve-item-head">
                <div>
                  <b>{slot.exam.name} · Hall {slot.hall.hallNumber} ({slot.hall.name})</b>
                  <small> · {slot.exam.date} {slot.exam.startTime}–{slot.exam.endTime} · {slot.studentCount} students (Needs {slot.requiredInvigilators})</small>
                </div>
                <span className={`task-status-badge ${getInvigStatusBadgeClass(slot.status)}`}>
                  {slot.status}
                </span>
              </div>
              <div className="invig-preview-names">
                {slot.assignedFaculty.length === 0 ? (
                  <small>No faculty available for this time slot.</small>
                ) : (
                  slot.assignedFaculty.map(d => (
                    <span className="soft-badge" key={d.id}>
                      {d.facultyName} ({d.facultyDepartment}{d.sameDepartmentAssigned ? ' · Same Dept Fallback' : ' · Cross-Dept'})
                    </span>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="modal-actions">
          <button type="button" className="outline-btn" onClick={onClose}>Cancel</button>
          <button type="button" className="primary-btn" onClick={onConfirm}>
            <CheckCircle2 size={15} /> Confirm &amp; Apply Assignments
          </button>
        </div>
      </div>
    </div>
  );
}

function FacultyDutiesView({ user, exams, examHalls, examAllocations, invigilationAssignments }) {
  const myDuties = useMemo(() => {
    return invigilationAssignments
      .filter(d => {
        if (!isFacultyDutyMatchingUser(d, user)) return false;
        const ex = exams.find(e => e.id === d.examId);
        return !ex || ex.allocationStatus !== 'Cancelled';
      })
      .map(d => {
        const ex = exams.find(e => e.id === d.examId);
        const hall = examHalls.find(h => h.id === d.hallId);
        const liveStudentsInHall = deduplicateExamAllocations(
          examAllocations.filter(a => a.examId === d.examId && a.hallId === d.hallId),
          examHalls
        ).length;
        return {
          ...d,
          examName: ex?.name || d.examName,
          subjectCode: ex?.subjectCode || d.subjectCode,
          subjectName: ex?.subjectName || d.subjectName,
          date: ex?.date || d.date,
          startTime: ex?.startTime || d.startTime,
          endTime: ex?.endTime || d.endTime,
          reportingTime: computeReportingTime(ex?.startTime || d.startTime, 20),
          hallName: hall?.name || d.hallName,
          hallNumber: hall?.hallNumber || d.hallNumber,
          building: hall?.building || d.building || 'Academic Block A',
          liveStudentCount: liveStudentsInHall > 0 ? liveStudentsInHall : d.studentCount,
          examStatus: ex?.allocationStatus || 'Scheduled'
        };
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [invigilationAssignments, user, exams, examHalls, examAllocations]);

  const totalStudentsSupervised = myDuties.reduce((s, d) => s + (d.liveStudentCount || 0), 0);

  return (
    <>
      <PageHeading
        eyebrow="FACULTY INVIGILATION PORTAL · JCET"
        title="My Examination Duties"
        description={`Assigned examination hall invigilation schedule for ${user.name}.`}
        action={
          <span className="soft-badge">
            <ShieldCheck size={13} /> Read-Only · Assigned by Exam Cell
          </span>
        }
      />

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon purple"><UserCheck size={18} /></div>
          <div className="stat-label">Assigned Exam Duties</div>
          <div className="stat-value">{myDuties.length}</div>
          <div className="stat-trend">Active examination sessions</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue"><DoorOpen size={18} /></div>
          <div className="stat-label">Assigned Halls</div>
          <div className="stat-value">{new Set(myDuties.map(d => d.hallId)).size}</div>
          <div className="stat-trend">JCET examination blocks</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon green"><Users size={18} /></div>
          <div className="stat-label">Students in Halls</div>
          <div className="stat-value">{totalStudentsSupervised}</div>
          <div className="stat-trend">Allocated candidates</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon orange"><Clock3 size={18} /></div>
          <div className="stat-label">Next Reporting Time</div>
          <div className="stat-value" style={{ fontSize: 17 }}>{myDuties[0] ? `${myDuties[0].reportingTime}` : '—'}</div>
          <div className="stat-trend">{myDuties[0] ? `${myDuties[0].date} · Hall ${myDuties[0].hallNumber}` : 'No upcoming duty'}</div>
        </div>
      </div>

      {myDuties.length === 0 ? (
        <div className="panel empty-state-panel">
          <UserCheck size={28} />
          <b>No examination invigilation duties assigned yet</b>
          <p>When the JCET Examination Cell assigns you to an examination hall, your duty schedule and reporting time will appear here.</p>
        </div>
      ) : (
        <div className="exam-list-grid">
          {myDuties.map(duty => (
            <div className="panel exam-card" key={duty.id}>
              <div className="exam-card-head">
                <div>
                  <span className="eyebrow">{duty.subjectCode} · {duty.roleLabel}</span>
                  <h3>{duty.examName}</h3>
                  <p>{duty.subjectName}</p>
                </div>
                <span className="task-status-badge tone-green">Duty Confirmed</span>
              </div>

              <div className="student-seat-ticket">
                <div>
                  <span>Examination Date</span>
                  <b>{duty.date}</b>
                </div>
                <div>
                  <span>Reporting Time</span>
                  <b className="seat-highlight">{duty.reportingTime} (20 min prior)</b>
                </div>
                <div>
                  <span>Exam Timing</span>
                  <b>{duty.startTime} – {duty.endTime}</b>
                </div>
                <div>
                  <span>Students in Hall</span>
                  <b>{duty.liveStudentCount} candidates</b>
                </div>
                <div>
                  <span>Assigned Hall Name</span>
                  <b>{duty.hallName}</b>
                </div>
                <div>
                  <span>Hall Number &amp; Building</span>
                  <b>Hall {duty.hallNumber} · {duty.building}</b>
                </div>
                <small className="ticket-note">
                  Invigilation Duty: Verify student hall tickets &amp; USN seating against section-separated hall layout. Report to {duty.building}, Hall {duty.hallNumber} by {duty.reportingTime}.
                </small>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default App;
