import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard, CalendarDays, Users, GraduationCap, BookOpen, DoorOpen,
  Search, Plus, Download, Sparkles, Clock3, AlertTriangle,
  CheckCircle2, Menu, X, LogOut, ChevronDown, MoreHorizontal,
  CalendarCheck, Building2, BarChart3, WandSparkles, Trash2, Pencil, Save,
  ShieldCheck, ArrowUpRight, Sun, Moon, Eye, EyeOff, ArrowLeft,
  Bell, Lock, UserCheck, BookOpenCheck, Compass
} from 'lucide-react';

const DEMO_USERS = [
  { email: 'admin@smarttime.com', password: 'Admin@2026', role: 'Admin', name: 'Aarav Mehta', initials: 'AM' },
  { email: 'faculty@smarttime.com', password: 'Faculty@2026', role: 'Faculty', name: 'Dr. Ananya Rao', initials: 'AR', facultyId: 'FAC2026' },
  { email: 'student@smarttime.com', password: 'Student@2026', role: 'Student', name: 'Pranav Shah', initials: 'PS', usn: '1ST24EC001' }
];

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
  Student: ['Overview', 'Timetable'],
  Faculty: ['Overview', 'Timetable', 'Subjects'],
  Admin: ['Overview', 'Timetable', 'Schedule builder', 'People', 'Subjects', 'Classrooms', 'Reports']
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
    identifierPlaceholder: 'student@smarttime.com or 1ST24EC001',
    identifierType: 'emailOrUsn',
    heroEyebrow: 'STUDENT ACADEMIC PORTAL',
    heroTitle: 'Your learning week,',
    heroAccent: 'at a glance.',
    heroBody: 'Stay on top of lectures, lab sessions, and classroom changes across the semester.',
    demoLabel: 'Demo Student credentials',
    demoPrimary: 'student@smarttime.com',
    demoAltId: '1ST24EC001',
    demoPassword: 'Student@2026',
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
    identifierPlaceholder: 'faculty@smarttime.com or FAC2026',
    identifierType: 'emailOrFacultyId',
    heroEyebrow: 'FACULTY TEACHING PORTAL',
    heroTitle: 'Your teaching day,',
    heroAccent: 'perfectly aligned.',
    heroBody: 'View your weekly lecture slots, laboratory hours, and assigned curriculum in one place.',
    demoLabel: 'Demo Faculty credentials',
    demoPrimary: 'faculty@smarttime.com',
    demoAltId: 'FAC2026',
    demoPassword: 'Faculty@2026',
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
    identifierPlaceholder: 'admin@smarttime.com',
    identifierType: 'emailOnly',
    heroEyebrow: 'INSTITUTION ADMINISTRATION',
    heroTitle: 'Complete control,',
    heroAccent: 'zero conflicts.',
    heroBody: 'Orchestrate institution-wide schedules, resolve overlaps, and oversee academic resources.',
    demoLabel: 'Demo Admin credentials',
    demoPrimary: 'admin@smarttime.com',
    demoAltId: null,
    demoPassword: 'Admin@2026',
    icon: ShieldCheck,
    previewTitle: 'Northstar Institute Suite',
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
const COLOR_OPTIONS = [
  { value: 'violet', label: 'Violet' },
  { value: 'blue', label: 'Blue' },
  { value: 'mint', label: 'Mint' },
  { value: 'amber', label: 'Amber' }
];

function toMinutes(hhmm) {
  const parts = String(hhmm || '').split(':').map(Number);
  if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return NaN;
  return parts[0] * 60 + parts[1];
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
  { id: 1, name: 'Dr. Ananya Rao', email: 'ananya.rao@college.edu', type: 'Faculty', department: 'Electronics', status: 'Active' },
  { id: 2, name: 'Prof. Kiran Rao', email: 'kiran.rao@college.edu', type: 'Faculty', department: 'Electronics', status: 'Active' },
  { id: 3, name: 'Prof. Neha Kulkarni', email: 'neha.k@college.edu', type: 'Faculty', department: 'Computer Science', status: 'Active' },
  { id: 4, name: 'Pranav Shah', email: 'pranav.shah@student.edu', type: 'Student', department: 'ECE · Semester 3', status: 'Active' },
  { id: 5, name: 'Ishita Desai', email: 'ishita.desai@student.edu', type: 'Student', department: 'ECE · Semester 3', status: 'Active' }
];
const seedSubjects = [
  { id: 1, code: 'EC301', name: 'Digital Electronics', faculty: 'Dr. Ananya Rao', hours: 4 },
  { id: 2, code: 'EC302', name: 'Signals & Systems', faculty: 'Prof. Kiran Rao', hours: 3 },
  { id: 3, code: 'EC304', name: 'Analog Electronics', faculty: 'Dr. Ananya Rao', hours: 3 },
  { id: 4, code: 'CS303', name: 'Data Structures', faculty: 'Prof. Neha Kulkarni', hours: 3 },
  { id: 5, code: 'EC306', name: 'Computer Organization', faculty: 'Prof. Neha Kulkarni', hours: 3 }
];

function validateStoredSession(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const matched = DEMO_USERS.find(
    u => u.email.toLowerCase() === String(raw.email || '').toLowerCase() && u.role === raw.role
  );
  if (!matched) return null;
  return {
    name: matched.name,
    role: matched.role,
    initials: matched.initials,
    email: matched.email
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

function verifyPortalCredentials(portalKey, identifier, password) {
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

  const lower = trimmedId.toLowerCase();
  const found = DEMO_USERS.find((u) => {
    if (u.email.toLowerCase() === lower) return true;
    if (config.role === 'Student' && u.usn && u.usn.toLowerCase() === lower) return true;
    if (config.role === 'Faculty' && u.facultyId && u.facultyId.toLowerCase() === lower) return true;
    return false;
  });

  if (!found) {
    return { ok: false, error: `Invalid ${config.role.toLowerCase()} credentials. Please check your details and try again.` };
  }

  if (found.role !== config.role) {
    return {
      ok: false,
      error: `Access denied: this account is not authorized for ${config.loginHeading}. Please use the ${found.role} Portal.`
    };
  }

  if (found.password !== password) {
    return { ok: false, field: 'password', error: 'Incorrect password. Please try again.' };
  }

  return {
    ok: true,
    user: { name: found.name, role: found.role, initials: found.initials, email: found.email }
  };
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
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [classModal, setClassModal] = useState(null);
  const [timetableEditMode, setTimetableEditMode] = useState(false);
  const [toast, setToast] = useState('');
  const [dark, setDark] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);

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
  }, [pathname, user]);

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

  const authenticatePortal = (portalKey, identifier, password, rememberMe) => {
    const result = verifyPortalCredentials(portalKey, identifier, password);
    if (!result.ok) return result;

    const safe = result.user;
    localStorage.removeItem('smarttime-user');
    sessionStorage.removeItem('smarttime-user');
    if (rememberMe) {
      localStorage.setItem('smarttime-user', JSON.stringify(safe));
    } else {
      sessionStorage.setItem('smarttime-user', JSON.stringify(safe));
    }

    setUser(safe);
    setActive('Overview');
    setShowAdd(false);
    setClassModal(null);
    setTimetableEditMode(false);
    setQuery('');
    navigatePath(ROLE_PATHS[safe.role], false);
    notify(`Signed in as ${safe.name} (${safe.role}).`);
    return { ok: true };
  };

  const logout = () => {
    localStorage.removeItem('smarttime-user');
    sessionStorage.removeItem('smarttime-user');
    setUser(null);
    setActive('Overview');
    setShowAdd(false);
    setClassModal(null);
    setTimetableEditMode(false);
    setMobileOpen(false);
    setProfileMenuOpen(false);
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
    notify('A new timetable draft has been generated.');
  };

  const addPerson = (person) => {
    if (!requireAdminRole('add people')) return;
    setPeople(p => [...p, { ...person, id: Date.now(), status: 'Active' }]);
    setShowAdd(false);
    notify('Record added successfully.');
  };

  const deletePerson = (id) => {
    if (!requireAdminRole('remove people')) return;
    setPeople(p => p.filter(x => x.id !== id));
    notify('Record removed.');
  };

  const addSubject = (subject) => {
    if (!requireAdminRole('add subjects')) return;
    setSubjects(s => [...s, { ...subject, id: Date.now() }]);
    setShowAdd(false);
    notify('Subject added successfully.');
  };

  const saveClassEvent = (eventData, excludeId = null) => {
    const verified = validateStoredSession(user);
    const result = validateClassEventChange(eventData, events, verified, excludeId);
    if (!result.ok) {
      return result;
    }

    const next = excludeId !== null
      ? events.map(e => (e.id === excludeId ? result.event : e))
      : [...events, result.event];

    persistEvents(next);
    setClassModal(null);
    setShowAdd(false);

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
    if (classModal?.event?.id === id) setClassModal(null);
    notify('Class removed from timetable.');
    return true;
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

  const route = parseRoute(pathname);
  const verifiedUser = validateStoredSession(user);

  if (route.view === 'login' && PORTAL_CONFIG[route.portal]) {
    return (
      <PortalLoginPage
        config={PORTAL_CONFIG[route.portal]}
        onSubmit={(id, pwd, remember) => authenticatePortal(route.portal, id, pwd, remember)}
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
      />
    );
  }

  const isAdmin = verifiedUser.role === 'Admin';
  const nav = [
    { section: 'WORKSPACE', items: [{ name: 'Overview', icon: LayoutDashboard }, { name: 'Timetable', icon: CalendarDays }, { name: 'Schedule builder', icon: WandSparkles }] },
    { section: 'MANAGEMENT', items: [{ name: 'People', icon: Users }, { name: 'Subjects', icon: BookOpen }, { name: 'Classrooms', icon: DoorOpen }] },
    { section: 'INSIGHTS', items: [{ name: 'Reports', icon: BarChart3 }] }
  ];
  const visibleNav = ROLE_ALLOWED_PAGES[verifiedUser.role] || ['Overview'];
  const safeActive = visibleNav.includes(active) ? active : 'Overview';

  const filteredEvents = events.filter(e =>
    verifiedUser.role === 'Faculty'
      ? e.faculty === verifiedUser.name
      : verifiedUser.role === 'Student'
        ? e.batch === 'ECE-A'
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
          <div><strong>smarttime</strong><span>ACADEMIC SUITE</span></div>
          <button className="mobile-close" onClick={() => setMobileOpen(false)}><X /></button>
        </div>
        <div className="workspace-switch">
          <div className="workspace-icon">N</div>
          <div><b>Northstar Institute</b><small>{verifiedUser.role} workspace</small></div>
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
                  <span>{item.name}</span>
                  {item.name === 'Schedule builder' && <span className="new-pill">NEW</span>}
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
            <div className="breadcrumb">{verifiedUser.role} Workspace <span>/</span> <b>{safeActive}</b></div>
          </div>
          <div className="top-actions">
            <div className="searchbox">
              <Search size={16} />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search anything..." />
            </div>
            <button className="icon-btn" onClick={() => setDark(!dark)} title="Toggle theme">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="icon-btn notification" onClick={() => notify('You are all caught up!')}>
              <Bell size={18} /><i />
            </button>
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
            />
          )}
          {safeActive === 'Schedule builder' && isAdmin && (
            <Builder events={events} generate={generate} conflicts={conflicts} setActive={selectSection} />
          )}
          {safeActive === 'People' && isAdmin && (
            <People people={people} query={query} onAdd={openAddModal} onDelete={deletePerson} />
          )}
          {safeActive === 'Subjects' && (isAdmin || verifiedUser.role === 'Faculty') && (
            <Subjects subjects={filteredSubjects} query={query} onAdd={openAddModal} isAdmin={isAdmin} user={verifiedUser} />
          )}
          {safeActive === 'Classrooms' && isAdmin && <Classrooms />}
          {safeActive === 'Reports' && isAdmin && <Reports events={events} conflicts={conflicts} />}
        </div>
      </main>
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
      {toast && <div className="toast"><CheckCircle2 size={17} />{toast}</div>}
    </div>
  );
}

function RoleLandingPage({ onSelectPortal, activeUser, onContinueDashboard, onLogout }) {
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
            <span>ACADEMIC SUITE</span>
          </div>
        </div>
        <div className="portal-status-pill">
          <Sparkles size={13} />
          <span>Role-Based Academic Access</span>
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
            Select your institutional role below to open your dedicated login workspace with tailored scheduling tools and permissions.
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
        <span>© 2026 SmartTime · Academic scheduling, reimagined.</span>
        <span>Frontend demo environment · Role-verified sessions</span>
      </footer>
    </div>
  );
}

function PortalLoginPage({ config, onSubmit, onBack }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');

  useEffect(() => {
    setIdentifier('');
    setPassword('');
    setShowPassword(false);
    setRememberMe(true);
    setError('');
    setFieldError('');
  }, [config.key]);

  const Icon = config.icon;

  const handleSubmit = (e) => {
    e.preventDefault();
    const res = onSubmit(identifier, password, rememberMe);
    if (!res.ok) {
      setError(res.error || 'Unable to sign in.');
      setFieldError(res.field || '');
    } else {
      setError('');
      setFieldError('');
    }
  };

  const fillDemo = () => {
    setIdentifier(config.demoPrimary);
    setPassword(config.demoPassword);
    setError('');
    setFieldError('');
  };

  return (
    <div className={`login-page portal-theme-${config.accent}`}>
      <div className={`login-left left-${config.accent}`}>
        <div className="login-brand">
          <div className="brand-mark"><CalendarCheck size={21} /></div>
          <div>
            <strong>smarttime</strong>
            <span className="brand-sub">ACADEMIC SUITE</span>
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

        <div className="login-foot">© 2026 SmartTime · {config.portalTitle}</div>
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
            <h2>{config.loginHeading}</h2>
            <p className="muted">{config.loginSubtitle}</p>

            <label htmlFor={`identifier-${config.key}`}>{config.identifierLabel}</label>
            <input
              id={`identifier-${config.key}`}
              type={config.identifierType === 'emailOnly' ? 'email' : 'text'}
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (error) setError('');
                if (fieldError === 'identifier') setFieldError('');
              }}
              placeholder={config.identifierPlaceholder}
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
                autoComplete="current-password"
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
                href="#help"
                onClick={(e) => {
                  e.preventDefault();
                  setError('Please contact your institution administrator to reset your password.');
                }}
              >
                Forgot password?
              </a>
            </div>

            {error && (
              <div className="error" role="alert">
                <AlertTriangle size={14} />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" className={`primary-btn login-submit submit-${config.accent}`}>
              <span>Login</span>
              <ArrowUpRight size={17} />
            </button>

            <div className={`demo-box demo-${config.accent}`}>
              <div className="demo-box-head">
                <b>{config.demoLabel}</b>
                <button type="button" className="demo-fill-btn" onClick={fillDemo}>
                  Use demo
                </button>
              </div>
              <small>Email: <code>{config.demoPrimary}</code></small>
              {config.demoAltId && <small>ID / USN: <code>{config.demoAltId}</code></small>}
              <small>Password: <code>{config.demoPassword}</code></small>
            </div>
          </form>
        </div>

        <div className="login-help">
          <Lock size={12} /> Demo authentication · Strict role-based portal enforcement
        </div>
      </div>
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function Overview({ user, events, conflicts = [], conflictingEventIds = new Set(), setActive, generate, onEditTimetable, onEditClass }) {
  const isAdmin = user.role === 'Admin';
  const isFaculty = user.role === 'Faculty';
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
          <h2>{isAdmin ? 'A clearer view of your institution.' : isFaculty ? 'Your teaching day, organised.' : 'Your learning week, at a glance.'}</h2>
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
          <span className={`soft-badge ${conflicts.length ? 'warn' : 'good'}`}>
            {conflicts.length ? <AlertTriangle size={13} /> : <CheckCircle2 size={13} />}
            <b>{conflicts.length}</b> {conflicts.length === 1 ? 'conflict' : 'conflicts'}
          </span>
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

function Timetable({ events, user, conflicts = [], conflictingEventIds = new Set(), editMode, setEditMode, onAdd, onEdit, onDelete }) {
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
          <div>
            <b>{conflicts.length} timetable {conflicts.length === 1 ? 'conflict' : 'conflicts'} detected</b>
            <span>Highlighted entries overlap by classroom, faculty, or section. Update or remove a conflicting entry to resolve.</span>
          </div>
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

function People({ people, query, onAdd, onDelete }) {
  const [filter, setFilter] = useState('All');
  const shown = people.filter(p => (filter === 'All' || p.type === filter) && `${p.name} ${p.email} ${p.department}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <PageHeading
        eyebrow="INSTITUTION DIRECTORY"
        title="People"
        description="Manage faculty and student records in one place."
        action={<button className="primary-btn" onClick={onAdd}><Plus size={16} /> Add person</button>}
      />
      <div className="toolbar">
        <div className="tabs">
          {['All', 'Faculty', 'Student'].map(f => (
            <button className={filter === f ? 'active' : ''} onClick={() => setFilter(f)} key={f}>{f}</button>
          ))}
        </div>
        <span className="soft-badge">{shown.length} records</span>
      </div>
      <div className="panel table-panel">
        <table>
          <thead><tr><th>NAME</th><th>EMAIL</th><th>ROLE / DEPARTMENT</th><th>STATUS</th><th></th></tr></thead>
          <tbody>
            {shown.map(p => (
              <tr key={p.id}>
                <td><div className="person-cell"><div className="mini-avatar">{p.name.split(' ').map(x => x[0]).slice(0, 2).join('')}</div><b>{p.name}</b></div></td>
                <td>{p.email}</td>
                <td>{p.type}<small className="table-sub">{p.department}</small></td>
                <td><span className="status"><i />{p.status}</span></td>
                <td><button className="icon-btn tiny" onClick={() => onDelete(p.id)} title="Delete"><Trash2 size={15} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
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
        action={<button className="outline-btn" onClick={() => alert('Room creation can be connected to your institution database.')}><Plus size={15} /> Add classroom</button>}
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

function Reports({ events, conflicts }) {
  return (
    <>
      <PageHeading
        eyebrow="ANALYTICS & INSIGHTS"
        title="Reports"
        description="Understand how your academic schedule is being used."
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

export default App;
