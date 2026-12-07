const STORAGE_KEY = "coursereg_db_v1";

const DEFAULT_DB = {
  deadlinePassed: false,
  minCredits: 12,
  maxCredits: 18,
  currentUser: null, 
  students: [
    {
      id: "S1001",
      name: "Alex Morgan",
      email: "alex@university.edu",
      password: "password123",
      hold: false,
      completedCourses: ["CS101", "MATH101"],
      registeredCourses: ["CS201"],
      waitlistedCourses: []
    },
    {
      id: "S1002",
      name: "Sara Jenkins",
      email: "sara@university.edu",
      password: "password123",
      hold: true, 
      completedCourses: ["CS101"],
      registeredCourses: [],
      waitlistedCourses: []
    }
  ],
  admins: [
    {
      id: "A01",
      name: "Dr. Robert Vance",
      email: "admin@university.edu",
      password: "admin123"
    }
  ],
  courses: [
    {
      id: "CS201",
      code: "CS 201",
      title: "Data Structures & Algorithms",
      department: "Computer Science",
      instructor: "Dr. Alan Turing",
      credits: 4,
      days: "Mon / Wed",
      time: "10:00 - 11:30",
      capacity: 30,
      enrolled: 24,
      prereq: "CS101",
      waitlist: [],
      description: "Arrays, linked lists, stacks, queues, trees, graphs, and algorithm complexity analysis."
    },
    {
      id: "CS205",
      code: "CS 205",
      title: "Database Management Systems",
      department: "Computer Science",
      instructor: "Prof. Grace Hopper",
      credits: 3,
      days: "Tue / Thu",
      time: "12:00 - 13:30",
      capacity: 25,
      enrolled: 25,
      prereq: "CS101",
      waitlist: [],
      description: "Relational modeling, ER diagrams, SQL, normalization, and transaction management."
    },
    {
      id: "CS302",
      code: "CS 302",
      title: "Operating Systems",
      department: "Computer Science",
      instructor: "Dr. Linus Torvalds",
      credits: 4,
      days: "Mon / Wed",
      time: "10:00 - 11:30", 
      capacity: 30,
      enrolled: 18,
      prereq: "CS201", 
      waitlist: [],
      description: "Processes, threads, CPU scheduling, memory management, and file systems."
    },
    {
      id: "MATH202",
      code: "MATH 202",
      title: "Linear Algebra",
      department: "Mathematics",
      instructor: "Dr. Katherine Johnson",
      credits: 3,
      days: "Tue / Thu",
      time: "09:00 - 10:30",
      capacity: 40,
      enrolled: 31,
      prereq: "MATH101",
      waitlist: [],
      description: "Vector spaces, matrices, eigenvalues, eigenvectors, and linear transformations."
    }
  ]
};
function getDB() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DB));
    return JSON.parse(JSON.stringify(DEFAULT_DB));
  }

  const db = JSON.parse(raw);
  let changed = false;
  if (!Array.isArray(db.students)) {
    db.students = [];
    changed = true;
  }
  if (!Array.isArray(db.admins)) {
    db.admins = [];
    changed = true;
  }

  const demoStudent = DEFAULT_DB.students[0];
  if (!db.students.some(student => student.id === demoStudent.id)) {
    db.students.unshift(JSON.parse(JSON.stringify(demoStudent)));
    changed = true;
  }

  const demoAdmin = DEFAULT_DB.admins[0];
  if (!db.admins.some(admin => admin.id === demoAdmin.id)) {
    db.admins.unshift(JSON.parse(JSON.stringify(demoAdmin)));
    changed = true;
  }

  if (changed) saveDB(db);
  return db;
}

function saveDB(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

getDB();

function resetDB() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DB));
  window.location.reload();
}


function getActiveStudent(db) {
  const userId = db.currentUser && db.currentUser.role === 'student'
    ? db.currentUser.id
    : 'S1001'; 
  return db.students.find(s => s.id === userId) || db.students[0];
}

function logoutUser() {
  const db = getDB();
  db.currentUser = null;
  saveDB(db);
  window.location.href = 'index.html';
}

function requireRole(role) {
  const db = getDB();
  const user = db.currentUser;
  const accounts = role === 'admin' ? db.admins : db.students;
  const accountExists = user && accounts.some(account => account.id === user.id);
  return Boolean(user && user.role === role && accountExists);
}

function parseTimeRange(timeStr) {
  const [startStr, endStr] = timeStr.split('-').map(t => t.trim());
  const toMinutes = (t) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  return { start: toMinutes(startStr), end: toMinutes(endStr) };
}

function hasScheduleConflict(newCourse, enrolledCourses) {
  const newDays = newCourse.days.split('/').map(d => d.trim());
  const newTime = parseTimeRange(newCourse.time);

  for (const existing of enrolledCourses) {
    const existingDays = existing.days.split('/').map(d => d.trim());
    const sharesDay = newDays.some(day => existingDays.includes(day));
    if (!sharesDay) continue;

    const existingTime = parseTimeRange(existing.time);
    const overlaps = newTime.start < existingTime.end && newTime.end > existingTime.start;
    if (overlaps) return existing;
  }
  return null;
}

function registerCourse(courseId) {
  const db = getDB();
  const student = getActiveStudent(db);
  const course = db.courses.find(c => c.id === courseId);

  if (!student || !course) {
    return { ok: false, type: 'danger', message: 'Invalid student or course record.' };
  }

  if (db.deadlinePassed) {
    return { ok: false, type: 'danger', message: 'Registration is currently CLOSED by the administrator.' };
  }

  
  if (student.hold) {
    return { ok: false, type: 'danger', message: 'Registration blocked: Your account has an active administrative hold.' };
  }

  
  if (student.registeredCourses.includes(courseId)) {
    return { ok: false, type: 'warning', message: `You are already registered for ${course.code}.` };
  }
  if (student.waitlistedCourses.includes(courseId)) {
    return { ok: false, type: 'warning', message: `You are already on the waitlist for ${course.code}.` };
  }

 
  if (course.prereq && course.prereq !== 'None' && !student.completedCourses.includes(course.prereq)) {
    return { ok: false, type: 'danger', message: `Prerequisite missing: You must complete ${course.prereq} before enrolling in ${course.code}.` };
  }

  
  const activeCourses = db.courses.filter(c =>
    student.registeredCourses.includes(c.id) || student.waitlistedCourses.includes(c.id)
  );
  const conflict = hasScheduleConflict(course, activeCourses);
  if (conflict) {
    return {
      ok: false,
      type: 'danger',
      message: `Schedule conflict with ${conflict.code} (${conflict.days} ${conflict.time}).`
    };
  }

  
  const currentCredits = db.courses
    .filter(c => student.registeredCourses.includes(c.id))
    .reduce((sum, c) => sum + Number(c.credits), 0);

  if (currentCredits + Number(course.credits) > db.maxCredits) {
    return {
      ok: false,
      type: 'danger',
      message: `Credit limit exceeded: Adding ${course.code} (${course.credits} Cr) exceeds the ${db.maxCredits}-credit maximum.`
    };
  }

  
  if (course.enrolled < course.capacity) {
    student.registeredCourses.push(courseId);
    course.enrolled += 1;
    saveDB(db);
    return { ok: true, type: 'success', message: `Successfully registered for ${course.code}: ${course.title}!` };
  } else {
    student.waitlistedCourses.push(courseId);
    course.waitlist.push(student.id);
    saveDB(db);
    return {
      ok: true,
      type: 'warning',
      message: `${course.code} is full. Added to waitlist (Position #${course.waitlist.length}).`
    };
  }
}

function dropCourse(courseId) {
  const db = getDB();
  if (!db.currentUser || db.currentUser.role !== 'student') {
    return { ok: false, message: 'Please sign in as a student to drop a course.' };
  }

  const student = db.students.find(item => item.id === db.currentUser.id);
  const course = db.courses.find(item => item.id === courseId);
  if (!student || !course) {
    return { ok: false, message: 'Invalid student or course record.' };
  }

  if (student.waitlistedCourses.includes(courseId)) {
    student.waitlistedCourses = student.waitlistedCourses.filter(id => id !== courseId);
    course.waitlist = course.waitlist.filter(id => id !== student.id);
    saveDB(db);
    return { ok: true, message: `Removed from the ${course.code} waitlist.` };
  }

  if (!student.registeredCourses.includes(courseId)) {
    return { ok: false, message: `You are not registered for ${course.code}.` };
  }

  student.registeredCourses = student.registeredCourses.filter(id => id !== courseId);
  course.enrolled = Math.max(0, course.enrolled - 1);

  let promotedStudent = null;
  while (course.waitlist.length > 0) {
    const nextStudentId = course.waitlist.shift();
    const nextStudent = db.students.find(item =>
      item.id === nextStudentId && item.waitlistedCourses.includes(courseId)
    );
    if (!nextStudent) continue;

    nextStudent.waitlistedCourses = nextStudent.waitlistedCourses.filter(id => id !== courseId);
    nextStudent.registeredCourses.push(courseId);
    course.enrolled += 1;
    promotedStudent = nextStudent;
    break;
  }

  saveDB(db);
  const message = promotedStudent
    ? `Dropped ${course.code}. ${promotedStudent.name} was promoted from the waitlist.`
    : `Dropped ${course.code}.`;
  return { ok: true, message };
}

const DEFAULT_GRADE_RECORDS = {
  CS101: { code: "CS 101", title: "Introduction to Computer Science", term: "Spring 2026", credits: 3, grade: "A", points: 4.0 },
  MATH101: { code: "MATH 101", title: "Calculus I", term: "Spring 2026", credits: 3, grade: "B+", points: 3.3 }
};

function viewCourseGrades(studentId) {
  const db = getDB();
  const student = studentId
    ? db.students.find(item => item.id === studentId)
    : getActiveStudent(db);
  if (!student) return [];

  if (Array.isArray(student.transcript) && student.transcript.length > 0) {
    return student.transcript;
  }

  return (student.completedCourses || []).map(courseId => {
    if (DEFAULT_GRADE_RECORDS[courseId]) {
      return DEFAULT_GRADE_RECORDS[courseId];
    }
    const course = db.courses.find(c => c.id === courseId);
    return {
      code: course ? course.code : courseId,
      title: course ? course.title : "Completed Course",
      term: "Prior Term",
      credits: course ? Number(course.credits) : 3,
      grade: "P",
      points: 4.0
    };
  });
}

function viewAcademicTranscript(studentId) {
  const db = getDB();
  const student = studentId
    ? db.students.find(item => item.id === studentId)
    : getActiveStudent(db);
  if (!student) {
    return { studentId: "", studentName: "", gpa: "0.00", totalCredits: 0, grades: [] };
  }

  const grades = viewCourseGrades(student.id);
  const totalCredits = grades.reduce((sum, item) => sum + Number(item.credits || 0), 0);
  const totalQualityPoints = grades.reduce(
    (sum, item) => sum + Number(item.points || 0) * Number(item.credits || 0),
    0
  );
  const gpa = totalCredits > 0 ? (totalQualityPoints / totalCredits).toFixed(2) : "0.00";

  return {
    studentId: student.id,
    studentName: student.name,
    gpa,
    totalCredits,
    grades
  };
}

function viewAcademicHolds(studentId) {
  const db = getDB();
  const student = studentId
    ? db.students.find(item => item.id === studentId)
    : getActiveStudent(db);
  if (!student) {
    return { hasHold: false, statusText: "Unknown", holds: [] };
  }

  if (!student.hold) {
    return {
      hasHold: false,
      statusText: "No Active Holds",
      holds: []
    };
  }

  return {
    hasHold: true,
    statusText: "Active Administrative / Academic Hold",
    holds: [
      {
        type: "Academic / Administrative Hold",
        reason: "Registration is currently restricted pending advisor or administrative clearance.",
        placedBy: "Registrar / Administrator",
        actionRequired: "Contact the Administrator to remove the hold before registering for courses."
      }
    ]
  };
}
