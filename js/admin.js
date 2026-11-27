let editingCourseId = null;

if (!requireRole("admin")) {
  window.location.replace("index.html");
}

function renderAdmin() {
  if (!requireRole("admin")) return;
  const db = getDB();
  document.getElementById("deadlineBtn").textContent =
    db.deadlinePassed ? "Registration: CLOSED (Click to Open)" : "Registration: OPEN (Click to Close)";

  document.getElementById("adminCoursesBody").innerHTML = db.courses.map(course => `
    <tr>
      <td><strong>${course.code}</strong></td>
      <td>${course.title}</td>
      <td>${course.days} ${course.time}</td>
      <td>${course.enrolled} / ${course.capacity}</td>
      <td>${course.waitlist.length}</td>
      <td class="action-group">
        <button class="btn btn-secondary btn-sm" onclick="editCourse('${course.id}')">Edit</button>
        <button class="btn btn-secondary btn-sm" onclick="increaseCap('${course.id}')">+5 Seats</button>
        <button class="btn btn-danger btn-sm" onclick="deleteCourse('${course.id}')">Delete</button>
      </td>
    </tr>
  `).join("");

  document.getElementById("adminStudentsBody").innerHTML = db.students.map(student => `
    <tr>
      <td>${student.id}</td>
      <td>${student.name}</td>
      <td>${student.registeredCourses.join(", ") || "None"}</td>
      <td><span class="badge ${student.hold ? "badge-danger" : "badge-success"}">${student.hold ? "On Hold" : "Clear"}</span></td>
      <td>
        <button class="btn btn-secondary btn-sm" onclick="toggleHold('${student.id}')">
          ${student.hold ? "Remove Hold" : "Place Hold"}
        </button>
      </td>
    </tr>
  `).join("");
}

function setCourseFormMode(course) {
  editingCourseId = course ? course.id : null;
  document.getElementById("saveCourseBtn").textContent = course ? "Save Changes" : "Add Course";
  document.getElementById("cancelEditBtn").hidden = !course;
}

function editCourse(id) {
  const course = getDB().courses.find(item => item.id === id);
  if (!course) {
    alert("Course not found.");
    return;
  }

  document.getElementById("cCode").value = course.code;
  document.getElementById("cTitle").value = course.title;
  document.getElementById("cDepartment").value = course.department;
  document.getElementById("cInstructor").value = course.instructor;
  document.getElementById("cDays").value = course.days;
  document.getElementById("cTime").value = course.time;
  document.getElementById("cCredits").value = course.credits;
  document.getElementById("cCap").value = course.capacity;
  document.getElementById("cPrereq").value = course.prereq || "";
  document.getElementById("cDescription").value = course.description;
  setCourseFormMode(course);
  document.getElementById("cCode").focus();
}

document.getElementById("addCourseForm").addEventListener("submit", function (event) {
  event.preventDefault();
  if (!requireRole("admin")) {
    window.location.replace("index.html");
    return;
  }
  const db = getDB();
  const code = document.getElementById("cCode").value.trim();
  const capacity = Number(document.getElementById("cCap").value);
  const existing = editingCourseId
    ? db.courses.find(course => course.id === editingCourseId)
    : null;

  if (!existing && db.courses.some(course => course.code.toLowerCase() === code.toLowerCase())) {
    alert("A course with that code already exists.");
    return;
  }
  if (existing && capacity < existing.enrolled) {
    alert(`Capacity cannot be lower than current enrollment (${existing.enrolled}).`);
    return;
  }

  const values = {
    code,
    title: document.getElementById("cTitle").value.trim(),
    department: document.getElementById("cDepartment").value.trim(),
    instructor: document.getElementById("cInstructor").value.trim(),
    days: document.getElementById("cDays").value.trim(),
    time: document.getElementById("cTime").value.trim(),
    credits: Number(document.getElementById("cCredits").value),
    capacity,
    prereq: document.getElementById("cPrereq").value.trim() || null,
    description: document.getElementById("cDescription").value.trim()
  };

  if (existing) {
    Object.assign(existing, values);
  } else {
    db.courses.push({
      id: code.replace(/\s+/g, "").toUpperCase(),
      ...values,
      enrolled: 0,
      waitlist: []
    });
  }

  saveDB(db);
  this.reset();
  setCourseFormMode(null);
  renderAdmin();
});

document.getElementById("cancelEditBtn").addEventListener("click", function () {
  document.getElementById("addCourseForm").reset();
  setCourseFormMode(null);
});

function increaseCap(id) {
  if (!requireRole("admin")) {
    window.location.replace("index.html");
    return;
  }
  const db = getDB();
  const course = db.courses.find(item => item.id === id);
  if (!course) {
    alert("Course not found.");
    return;
  }
  course.capacity += 5;
  saveDB(db);
  renderAdmin();
}

function deleteCourse(id) {
  if (!requireRole("admin")) {
    window.location.replace("index.html");
    return;
  }
  const db = getDB();
  const course = db.courses.find(item => item.id === id);
  if (!course) {
    alert("Course not found.");
    return;
  }

  db.courses = db.courses.filter(item => item.id !== id);
  db.students.forEach(student => {
    student.registeredCourses = student.registeredCourses.filter(courseId => courseId !== id);
    student.waitlistedCourses = student.waitlistedCourses.filter(courseId => courseId !== id);
  });
  saveDB(db);
  renderAdmin();
}

function toggleHold(id) {
  if (!requireRole("admin")) {
    window.location.replace("index.html");
    return;
  }
  const db = getDB();
  const student = db.students.find(item => item.id === id);
  if (!student) {
    alert("Student not found.");
    return;
  }
  student.hold = !student.hold;
  saveDB(db);
  renderAdmin();
}

function toggleDeadline() {
  if (!requireRole("admin")) {
    window.location.replace("index.html");
    return;
  }
  const db = getDB();
  db.deadlinePassed = !db.deadlinePassed;
  saveDB(db);
  renderAdmin();
}

renderAdmin();
