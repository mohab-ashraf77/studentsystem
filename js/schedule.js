(function () {
  if (!requireRole("student")) {
    window.location.replace("index.html");
    return;
  }

  const scheduleBody = document.getElementById("scheduleBody");

  function renderSchedule() {
    const db = getDB();
    const student = db.students.find(item => item.id === db.currentUser.id);
    if (!student) {
      window.location.replace("index.html");
      return;
    }

    const courses = db.courses.filter(course => student.registeredCourses.includes(course.id));
    scheduleBody.innerHTML = courses.length
      ? courses.map(course => `
        <tr>
          <td><strong>${course.code}</strong></td>
          <td>${course.title}</td>
          <td>${course.days} &bull; ${course.time}</td>
          <td>${course.instructor}</td>
          <td>${course.credits}</td>
          <td>
            <button class="btn btn-danger btn-sm" data-drop-course="${course.id}">Drop Course</button>
          </td>
        </tr>
      `).join("")
      : `<tr><td colspan="6" class="empty-schedule">No courses registered yet.</td></tr>`;
  }

  scheduleBody.addEventListener("click", function (event) {
    const button = event.target.closest("[data-drop-course]");
    if (!button) return;

    const result = dropCourse(button.dataset.dropCourse);
    alert(result.message);
    renderSchedule();
  });

  renderSchedule();
})();
