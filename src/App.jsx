import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard, CalendarDays, Users, GraduationCap, BookOpen, DoorOpen,
  Settings, Bell, Search, Plus, Download, Sparkles, Clock3, AlertTriangle,
  CheckCircle2, Menu, X, LogOut, ChevronDown, MoreHorizontal, Filter,
  CalendarCheck, UserRound, Building2, BarChart3, WandSparkles, Trash2,
  Pencil, ShieldCheck, ArrowUpRight, Sun, Moon
} from 'lucide-react';

const DEMO_USERS = [
  { email: 'admin@smarttime.com', password: 'Admin@2026', role: 'Admin', name: 'Aarav Mehta', initials: 'AM' },
  { email: 'faculty@smarttime.com', password: 'Faculty@2026', role: 'Faculty', name: 'Dr. Ananya Rao', initials: 'AR' },
  { email: 'student@smarttime.com', password: 'Student@2026', role: 'Student', name: 'Pranav Shah', initials: 'PS' }
];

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

function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('smarttime-user')) || null; } catch { return null; }
  });
  const [email, setEmail] = useState('admin@smarttime.com');
  const [password, setPassword] = useState('Admin@2026');
  const [loginError, setLoginError] = useState('');
  const [active, setActive] = useState('Overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [events, setEvents] = useState(() => {
    try { return JSON.parse(localStorage.getItem('smarttime-events')) || initialEvents; } catch { return initialEvents; }
  });
  const [people, setPeople] = useState(seedPeople);
  const [subjects, setSubjects] = useState(seedSubjects);
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [toast, setToast] = useState('');
  const [dark, setDark] = useState(false);

  const notify = (msg) => { setToast(msg); window.setTimeout(() => setToast(''), 2600); };
  const login = (e) => {
    e.preventDefault();
    const found = DEMO_USERS.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    if (!found) { setLoginError('Invalid email or password. Try one of the demo accounts.'); return; }
    const safe = { name: found.name, role: found.role, initials: found.initials, email: found.email };
    setUser(safe); localStorage.setItem('smarttime-user', JSON.stringify(safe)); setLoginError(''); setActive('Overview');
  };
  const logout = () => { setUser(null); localStorage.removeItem('smarttime-user'); setActive('Overview'); };
  const saveEvents = (next) => { setEvents(next); localStorage.setItem('smarttime-events', JSON.stringify(next)); };
  const generate = () => {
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
        id: Date.now() + di * 10 + i, day, start: slots[i], end: ['10:00','11:15','12:30'][i],
        subject: a[0], code: a[1], faculty: a[2], room: a[3], batch: 'ECE-A', color: a[4]
      }));
    });
    saveEvents(generated); notify('A new timetable draft has been generated.');
  };
  const addPerson = (person) => { setPeople(p => [...p, { ...person, id: Date.now(), status: 'Active' }]); setShowAdd(false); notify('Record added successfully.'); };
  const addSubject = (subject) => { setSubjects(s => [...s, { ...subject, id: Date.now() }]); setShowAdd(false); notify('Subject added successfully.'); };
  if (!user) return <Login email={email} setEmail={setEmail} password={password} setPassword={setPassword} login={login} error={loginError} />;

  const nav = [
    { section: 'WORKSPACE', items: [{ name: 'Overview', icon: LayoutDashboard }, { name: 'Timetable', icon: CalendarDays }, { name: 'Schedule builder', icon: WandSparkles }] },
    { section: 'MANAGEMENT', items: [{ name: 'People', icon: Users }, { name: 'Subjects', icon: BookOpen }, { name: 'Classrooms', icon: DoorOpen }] },
    { section: 'INSIGHTS', items: [{ name: 'Reports', icon: BarChart3 }] }
  ];
  const visibleNav = user.role === 'Student' ? ['Overview', 'Timetable'] : user.role === 'Faculty' ? ['Overview', 'Timetable', 'Subjects'] : nav.flatMap(n => n.items.map(i => i.name));
  const filteredEvents = events.filter(e => user.role === 'Faculty' ? e.faculty === user.name : user.role === 'Student' ? e.batch === 'ECE-A' : true);
  const conflicts = findConflicts(events);

  return <div className={dark ? 'app dark' : 'app'}>
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="brand"><div className="brand-mark"><CalendarCheck size={21}/></div><div><strong>smarttime</strong><span>ACADEMIC SUITE</span></div><button className="mobile-close" onClick={() => setMobileOpen(false)}><X/></button></div>
      <div className="workspace-switch"><div className="workspace-icon">N</div><div><b>Northstar Institute</b><small>Academic workspace</small></div><ChevronDown size={15}/></div>
      {nav.map(group => {
        const items = group.items.filter(item => visibleNav.includes(item.name));
        if (!items.length) return null;
        return <div className="nav-group" key={group.section}><div className="nav-label">{group.section}</div>{items.map(item => <button key={item.name} className={`nav-item ${active === item.name ? 'selected' : ''}`} onClick={() => {setActive(item.name);setMobileOpen(false);}}><item.icon size={18}/><span>{item.name}</span>{item.name === 'Schedule builder' && <span className="new-pill">NEW</span>}</button>)}</div>;
      })}
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><Sparkles size={17}/></div><b>Need a hand?</b><p>Explore the SmartTime quick guide to get started.</p><button onClick={() => notify('Quick guide: select a section from the left navigation.')}>Open quick guide <ArrowUpRight size={14}/></button></div><div className="profile"><div className="avatar">{user.initials}</div><div className="profile-info"><b>{user.name}</b><small>{user.role} account</small></div><button title="Sign out" onClick={logout}><LogOut size={17}/></button></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="top-left"><button className="mobile-menu" onClick={() => setMobileOpen(true)}><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <b>{active}</b></div></div><div className="top-actions"><div className="searchbox"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search anything..." /></div><button className="icon-btn" onClick={() => setDark(!dark)} title="Toggle theme">{dark ? <Sun size={18}/> : <Moon size={18}/>}</button><button className="icon-btn notification" onClick={() => notify('You are all caught up!')}><Bell size={18}/><i/></button><div className="top-avatar">{user.initials}</div></div></header>
      <div className="page">
        {active === 'Overview' && <Overview user={user} events={filteredEvents} conflicts={conflicts} setActive={setActive} generate={generate}/>}
        {active === 'Timetable' && <Timetable events={filteredEvents} user={user} onAdd={() => setShowAdd(true)} onDelete={id => {saveEvents(events.filter(e => e.id !== id));notify('Class removed.');}}/>}
        {active === 'Schedule builder' && <Builder events={events} generate={generate} conflicts={conflicts} setActive={setActive}/>}
        {active === 'People' && <People people={people} query={query} onAdd={() => setShowAdd(true)} onDelete={id => setPeople(p => p.filter(x => x.id !== id))}/>}
        {active === 'Subjects' && <Subjects subjects={subjects} query={query} onAdd={() => setShowAdd(true)}/>}
        {active === 'Classrooms' && <Classrooms/>}
        {active === 'Reports' && <Reports events={events} conflicts={conflicts}/>}
      </div>
    </main>
    {showAdd && <AddModal type={active} onClose={() => setShowAdd(false)} onPerson={addPerson} onSubject={addSubject} onEvent={e => {saveEvents([...events,{...e,id:Date.now()}]);setShowAdd(false);notify('Class added to timetable.');}}/>}
    {toast && <div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
  </div>;
}

function Login({ email, setEmail, password, setPassword, login, error }) {
  return <div className="login-page"><div className="login-left"><div className="login-brand"><div className="brand-mark"><CalendarCheck size={21}/></div><strong>smarttime</strong></div><div className="login-hero"><span className="eyebrow"><Sparkles size={14}/> SMARTER ACADEMIC PLANNING</span><h1>Make every<br/><em>hour count.</em></h1><p>One intelligent workspace to plan, manage and optimise your institution's academic schedule.</p><div className="hero-stats"><div><b>01</b><span>Plan smarter</span></div><div><b>02</b><span>Resolve conflicts</span></div><div><b>03</b><span>Stay in sync</span></div></div></div><div className="login-foot">© 2026 SmartTime · Academic scheduling, reimagined.</div></div><div className="login-right"><form className="login-card" onSubmit={login}><div className="login-card-icon"><ShieldCheck size={22}/></div><span className="eyebrow">WELCOME BACK</span><h2>Sign in to SmartTime</h2><p className="muted">Enter your credentials to access your workspace.</p><label>Email address</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@institution.edu" required/><label>Password</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" required/><div className="login-options"><label className="remember"><input type="checkbox" defaultChecked/> Remember me</label><a href="#help" onClick={e => {e.preventDefault();alert('Please contact your institution administrator to reset your password.');}}>Forgot password?</a></div>{error && <div className="error">{error}</div>}<button className="primary-btn login-submit">Sign in <ArrowUpRight size={17}/></button><div className="demo-box"><b>Demo access</b><small>Admin: admin@smarttime.com / Admin@2026</small><small>Faculty: faculty@smarttime.com / Faculty@2026</small><small>Student: student@smarttime.com / Student@2026</small></div></form><div className="login-help">Secure access · Role-based dashboards</div></div></div>;
}

function PageHeading({ eyebrow, title, description, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}
function Overview({ user, events, conflicts, setActive, generate }) {
  const isAdmin = user.role === 'Admin';
  const upcoming = events.slice(0, 4);
  return <><PageHeading eyebrow={`GOOD AFTERNOON, ${user.name.split(' ')[0].toUpperCase()}`} title="Your academic overview" description="Here's what's happening across your academic workspace today." action={isAdmin && <button className="primary-btn" onClick={generate}><Sparkles size={16}/> Generate timetable</button>}/>
    <div className="welcome-banner"><div><span className="banner-tag"><span/> LIVE WORKSPACE</span><h2>{isAdmin ? 'A clearer view of your institution.' : user.role === 'Faculty' ? 'Your teaching day, organised.' : 'Your learning week, at a glance.'}</h2><p>{isAdmin ? 'Keep schedules aligned, resolve clashes and give every hour a purpose.' : 'All your classes, rooms and academic updates in one simple place.'}</p><button onClick={() => setActive('Timetable')}>View timetable <ArrowUpRight size={15}/></button></div><div className="banner-art"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-calendar"><CalendarDays size={36}/><b>WEEK</b><span>01 — 05</span></div><div className="art-dot dot-one"/><div className="art-dot dot-two"/></div></div>
    <div className="stat-grid">
      <Stat icon={CalendarDays} label="Scheduled classes" value={events.length} trend="Across this week" tone="purple"/>
      <Stat icon={Users} label={isAdmin ? 'Active faculty' : 'Your role'} value={isAdmin ? '24' : user.role} trend={isAdmin ? '+3 this semester' : 'Workspace access'} tone="blue"/>
      <Stat icon={DoorOpen} label="Classrooms" value="18" trend="12 currently allocated" tone="orange"/>
      <Stat icon={AlertTriangle} label="Schedule conflicts" value={conflicts.length} trend={conflicts.length ? 'Needs attention' : 'No clashes detected'} tone="green"/>
    </div>
    <div className="content-grid"><section className="panel"><div className="panel-head"><div><h3>Upcoming classes</h3><p>Your next scheduled sessions</p></div><button className="text-btn" onClick={() => setActive('Timetable')}>View all <ArrowUpRight size={14}/></button></div><div className="upcoming-list">{upcoming.map((e,i)=><div className="upcoming-row" key={e.id}><div className="date-tile"><b>{e.start.slice(0,2)}</b><small>{e.start.slice(3)}</small></div><div className={`subject-dot ${e.color}`}/><div className="upcoming-info"><b>{e.subject}</b><small>{e.code} · {e.room}</small></div><div className="upcoming-time"><b>{e.day}</b><small>{e.start} – {e.end}</small></div></div>)}</div></section><section className="panel"><div className="panel-head"><div><h3>Schedule health</h3><p>Weekly planning snapshot</p></div><span className="soft-badge good"><CheckCircle2 size={13}/> {conflicts.length ? 'Review needed' : 'Healthy'}</span></div><div className="health-score"><div className="score-ring"><div><b>{conflicts.length ? '86' : '98'}</b><small>/100</small></div></div><div><b>{conflicts.length ? 'A few things to review' : 'Looking great!'}</b><p>Your schedule is organised and ready for the week.</p></div></div><div className="health-metric"><span>Timetable coverage</span><b>92%</b><div className="progress"><i style={{width:'92%'}}/></div></div><div className="health-metric"><span>Room utilisation</span><b>76%</b><div className="progress blue-progress"><i style={{width:'76%'}}/></div></div><button className="outline-btn full-btn" onClick={() => setActive('Reports')}>Explore reports <ArrowUpRight size={14}/></button></section></div>
    <div className="bottom-note"><div className="note-icon"><Sparkles size={18}/></div><div><b>Make scheduling feel effortless</b><p>Use Schedule Builder to generate a balanced timetable and identify conflicts before publishing.</p></div><button onClick={() => setActive('Schedule builder')}>Explore builder <ArrowUpRight size={14}/></button></div>
  </>;
}
function Stat({icon:Icon,label,value,trend,tone}) { return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-trend">{trend}</div></div>; }

function Timetable({ events, user, onAdd, onDelete }) {
  const [dayFilter,setDayFilter] = useState('All days');
  const [view,setView] = useState('Week');
  const shown = events.filter(e => dayFilter === 'All days' || e.day === dayFilter);
  return <><PageHeading eyebrow="ACADEMIC PLANNING" title="Timetable" description="A clear view of classes, sessions and teaching hours." action={<div className="heading-actions"><button className="outline-btn" onClick={() => window.print()}><Download size={15}/> Export</button>{user.role === 'Admin' && <button className="primary-btn" onClick={onAdd}><Plus size={16}/> Add class</button>}</div>}/>
    <div className="toolbar"><div className="tabs"><button className={view==='Week'?'active':''} onClick={()=>setView('Week')}>Week</button><button className={view==='List'?'active':''} onClick={()=>setView('List')}>List</button></div><div className="toolbar-right"><select value={dayFilter} onChange={e=>setDayFilter(e.target.value)}><option>All days</option>{days.map(d=><option key={d}>{d}</option>)}</select><span className="soft-badge">{shown.length} classes</span></div></div>
    {view==='Week' ? <div className="timetable-grid"><div className="time-head">GMT +5:30</div>{days.map(d=><div className="day-head" key={d}>{d}<small>{d.slice(0,3).toUpperCase()}</small></div>)}{['09:00','10:15','11:30','12:30','14:00','15:15'].map(time=><React.Fragment key={time}><div className="time-label">{time}</div>{days.map(day=><div className="slot-cell" key={day+time}>{shown.filter(e=>e.day===day&&e.start===time).map(e=><div className={`class-card ${e.color}`} key={e.id}><b>{e.subject}</b><span>{e.code}</span><small><Clock3 size={11}/> {e.start} – {e.end}</small><small><DoorOpen size={11}/> {e.room}</small>{user.role==='Admin'&&<button className="delete-class" onClick={()=>onDelete(e.id)} title="Remove class"><Trash2 size={12}/></button>}</div>)}</div>)}</React.Fragment>)}</div> : <div className="panel table-panel"><table><thead><tr><th>DAY</th><th>TIME</th><th>SUBJECT</th><th>FACULTY</th><th>ROOM</th></tr></thead><tbody>{shown.map(e=><tr key={e.id}><td>{e.day}</td><td>{e.start} – {e.end}</td><td><b>{e.subject}</b><small className="table-sub">{e.code}</small></td><td>{e.faculty}</td><td>{e.room}</td></tr>)}</tbody></table></div>}
  </>;
}
function Builder({events,generate,conflicts,setActive}) {
  return <><PageHeading eyebrow="SMART AUTOMATION" title="Schedule builder" description="Create balanced academic schedules with automated conflict checks." action={<button className="primary-btn" onClick={generate}><Sparkles size={16}/> Generate timetable</button>}/><div className="builder-hero"><div className="builder-icon"><WandSparkles size={28}/></div><div><span className="eyebrow">SMART SCHEDULING ENGINE</span><h2>Build a better timetable in seconds.</h2><p>SmartTime distributes classes across available days and periods, then checks for overlapping assignments.</p></div></div><div className="builder-grid"><div className="panel builder-step"><span className="step-number">01</span><h3>Choose your schedule</h3><p>Generate a weekly timetable for the ECE-A batch using the available subjects, faculty and classrooms.</p><div className="config-line"><span>Academic batch</span><b>ECE · Semester 3 · A</b></div><div className="config-line"><span>Working days</span><b>Monday – Friday</b></div><div className="config-line"><span>Periods per day</span><b>6 periods</b></div><button className="primary-btn full-btn" onClick={generate}><WandSparkles size={16}/> Generate draft</button></div><div className="panel builder-step"><span className="step-number">02</span><h3>Review schedule health</h3><p>Review the generated timetable and identify clashes before publishing.</p><div className="review-stat"><div><b>{events.length}</b><small>Scheduled sessions</small></div><div><b>{conflicts.length}</b><small>Detected conflicts</small></div></div><div className={`review-alert ${conflicts.length?'warning':'success'}`}>{conflicts.length?<AlertTriangle size={17}/>:<CheckCircle2 size={17}/>}<span>{conflicts.length?`${conflicts.length} possible conflicts need attention.`:'No conflicts detected in the current schedule.'}</span></div><button className="outline-btn full-btn" onClick={()=>setActive('Timetable')}>Review timetable <ArrowUpRight size={14}/></button></div></div><div className="builder-foot"><ShieldCheck size={18}/><span><b>Built-in validation</b> · Checks faculty and room overlaps before a schedule is published.</span></div></>;
}
function People({people,query,onAdd,onDelete}) {
  const [filter,setFilter]=useState('All'); const shown=people.filter(p=>(filter==='All'||p.type===filter)&&`${p.name} ${p.email} ${p.department}`.toLowerCase().includes(query.toLowerCase()));
  return <><PageHeading eyebrow="INSTITUTION DIRECTORY" title="People" description="Manage faculty and student records in one place." action={<button className="primary-btn" onClick={onAdd}><Plus size={16}/> Add person</button>}/><div className="toolbar"><div className="tabs">{['All','Faculty','Student'].map(f=><button className={filter===f?'active':''} onClick={()=>setFilter(f)} key={f}>{f}</button>)}</div><span className="soft-badge">{shown.length} records</span></div><div className="panel table-panel"><table><thead><tr><th>NAME</th><th>EMAIL</th><th>ROLE / DEPARTMENT</th><th>STATUS</th><th></th></tr></thead><tbody>{shown.map(p=><tr key={p.id}><td><div className="person-cell"><div className="mini-avatar">{p.name.split(' ').map(x=>x[0]).slice(0,2).join('')}</div><b>{p.name}</b></div></td><td>{p.email}</td><td>{p.type}<small className="table-sub">{p.department}</small></td><td><span className="status"><i/>{p.status}</span></td><td><button className="icon-btn tiny" onClick={()=>onDelete(p.id)} title="Delete"><Trash2 size={15}/></button></td></tr>)}</tbody></table></div></>;
}
function Subjects({subjects,query,onAdd}) {
 const shown=subjects.filter(s=>`${s.name} ${s.code} ${s.faculty}`.toLowerCase().includes(query.toLowerCase()));
 return <><PageHeading eyebrow="CURRICULUM" title="Subjects" description="Organise course information and teaching assignments." action={<button className="primary-btn" onClick={onAdd}><Plus size={16}/> Add subject</button>}/><div className="subject-grid">{shown.map(s=><div className="panel subject-card" key={s.id}><div className="subject-card-top"><div className="book-icon"><BookOpen size={19}/></div><span className="soft-badge">{s.code}</span></div><h3>{s.name}</h3><p>{s.faculty}</p><div className="subject-card-foot"><span><Clock3 size={14}/> {s.hours} hours / week</span><MoreHorizontal size={17}/></div></div>)}</div></>;
}
function Classrooms() {
 const rooms=[['A-204','Lecture hall','Block A','60','Available'],['B-105','Lecture hall','Block B','45','Available'],['LAB-02','Computer lab','Block C','30','In use'],['A-102','Seminar room','Block A','35','Available'],['LAB-01','Electronics lab','Block C','28','In use'],['B-202','Lecture hall','Block B','55','Available']];
 return <><PageHeading eyebrow="CAMPUS RESOURCES" title="Classrooms" description="Track room capacity and classroom availability." action={<button className="outline-btn" onClick={()=>alert('Room creation can be connected to your institution database.') }><Plus size={15}/> Add classroom</button>}/><div className="room-grid">{rooms.map(r=><div className="panel room-card" key={r[0]}><div className="room-top"><div className="room-icon"><Building2 size={20}/></div><span className={`room-status ${r[4]==='Available'?'available':'busy'}`}>{r[4]}</span></div><h3>{r[0]}</h3><p>{r[1]} · {r[2]}</p><div className="room-capacity"><Users size={14}/> Capacity <b>{r[3]} seats</b></div></div>)}</div></>;
}
function Reports({events,conflicts}) {
 return <><PageHeading eyebrow="ANALYTICS & INSIGHTS" title="Reports" description="Understand how your academic schedule is being used." action={<button className="outline-btn" onClick={()=>window.print()}><Download size={15}/> Export report</button>}/><div className="stat-grid"><Stat icon={CalendarDays} label="Total sessions" value={events.length} trend="Current schedule" tone="purple"/><Stat icon={DoorOpen} label="Rooms in schedule" value={new Set(events.map(e=>e.room)).size} trend="Unique classrooms" tone="blue"/><Stat icon={Users} label="Faculty assigned" value={new Set(events.map(e=>e.faculty)).size} trend="Unique faculty" tone="orange"/><Stat icon={AlertTriangle} label="Conflicts" value={conflicts.length} trend="Validation results" tone="green"/></div><div className="content-grid report-content"><div className="panel"><div className="panel-head"><div><h3>Sessions by day</h3><p>Class distribution across the week</p></div></div><div className="bar-chart">{days.map(d=>{const n=events.filter(e=>e.day===d).length;return <div className="bar-col" key={d}><b>{n}</b><div className="bar-track"><i style={{height:`${Math.max(10,n/Math.max(1,events.length)*100)}%`}}/></div><small>{d.slice(0,3)}</small></div>})}</div></div><div className="panel"><div className="panel-head"><div><h3>Validation summary</h3><p>Schedule quality checks</p></div></div><div className="validation-row"><CheckCircle2/><div><b>Faculty assignment</b><small>Assignments are included</small></div><span>Passed</span></div><div className="validation-row"><CheckCircle2/><div><b>Room allocation</b><small>Rooms are assigned</small></div><span>Passed</span></div><div className="validation-row"><CheckCircle2/><div><b>Time slot coverage</b><small>Sessions have a time</small></div><span>Passed</span></div></div></div></>;
}
function findConflicts(events) {
 const conflicts=[];
 for(let i=0;i<events.length;i++) for(let j=i+1;j<events.length;j++) {
   const a=events[i],b=events[j]; if(a.day!==b.day) continue;
   const overlap=a.start<b.end&&b.start<a.end;
   if(overlap&&(a.faculty===b.faculty||a.room===b.room)) conflicts.push({a,b});
 }
 return conflicts;
}
function AddModal({type,onClose,onPerson,onSubject,onEvent}) {
 const [form,setForm]=useState({name:'',email:'',type:'Faculty',department:'Electronics',code:'',faculty:'Dr. Ananya Rao',hours:3,day:'Monday',start:'12:30',end:'13:30',subject:'',room:'Block A · 204',batch:'ECE-A',color:'violet'});
 const update=(k,v)=>setForm(f=>({...f,[k]:v}));
 const title=type==='People'?'Add a person':type==='Subjects'?'Add a subject':'Add a class';
 const submit=e=>{e.preventDefault();if(type==='People')onPerson(form);else if(type==='Subjects')onSubject({code:form.code,name:form.name,faculty:form.faculty,hours:Number(form.hours)});else onEvent({...form,subject:form.subject||'New class'});};
 return <div className="modal-backdrop" onClick={onClose}><form className="modal" onSubmit={submit} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">WORKSPACE MANAGEMENT</span><h2>{title}</h2></div><button type="button" className="icon-btn" onClick={onClose}><X/></button></div>{type==='People'?<><Field label="Full name"><input required value={form.name} onChange={e=>update('name',e.target.value)} placeholder="Enter full name"/></Field><Field label="Email address"><input required type="email" value={form.email} onChange={e=>update('email',e.target.value)} placeholder="name@college.edu"/></Field><div className="form-row"><Field label="Role"><select value={form.type} onChange={e=>update('type',e.target.value)}><option>Faculty</option><option>Student</option></select></Field><Field label="Department / batch"><input value={form.department} onChange={e=>update('department',e.target.value)}/></Field></div></>:type==='Subjects'?<><Field label="Subject name"><input required value={form.name} onChange={e=>update('name',e.target.value)} placeholder="e.g. Engineering Mathematics"/></Field><div className="form-row"><Field label="Subject code"><input required value={form.code} onChange={e=>update('code',e.target.value)} placeholder="EC307"/></Field><Field label="Hours per week"><input type="number" min="1" max="10" value={form.hours} onChange={e=>update('hours',e.target.value)}/></Field></div><Field label="Assigned faculty"><select value={form.faculty} onChange={e=>update('faculty',e.target.value)}><option>Dr. Ananya Rao</option><option>Prof. Kiran Rao</option><option>Prof. Neha Kulkarni</option></select></Field></>:<><Field label="Subject"><input required value={form.subject} onChange={e=>update('subject',e.target.value)} placeholder="Class subject"/></Field><div className="form-row"><Field label="Day"><select value={form.day} onChange={e=>update('day',e.target.value)}>{days.map(d=><option key={d}>{d}</option>)}</select></Field><Field label="Start time"><select value={form.start} onChange={e=>update('start',e.target.value)}>{slots.map(s=><option key={s}>{s}</option>)}</select></Field></div><div className="form-row"><Field label="Faculty"><select value={form.faculty} onChange={e=>update('faculty',e.target.value)}><option>Dr. Ananya Rao</option><option>Prof. Kiran Rao</option><option>Prof. Neha Kulkarni</option></select></Field><Field label="Classroom"><select value={form.room} onChange={e=>update('room',e.target.value)}><option>Block A · 204</option><option>Block B · 105</option><option>Lab · 02</option></select></Field></div></>}<div className="modal-actions"><button type="button" className="outline-btn" onClick={onClose}>Cancel</button><button className="primary-btn" type="submit"><Plus size={15}/> Save record</button></div></form></div>;
}
function Field({label,children}) {return <label className="field"><span>{label}</span>{children}</label>}

export default App;