(function () {
  if (!requireRole("student")) {
    window.location.replace("index.html");
    return;
  }

  const searchInput = document.getElementById("searchInput");
  const deptFilter = document.getElementById("deptFilter");
  const grid = document.getElementById("courseGrid");
  const alertBox = document.getElementById("alertBox");

  function renderDepartments() {
    const selected = deptFilter.value;
    const departments = [...new Set(getDB().courses.map(course => course.department))].sort();
    deptFilter.innerHTML = '<option value="">All Departments</option>' +
      departments.map(department =>
        `<option value="${department}">${department}</option>`
      ).join("");
    deptFilter.value = departments.includes(selected) ? selected : "";
  }

  function showAlert(message, isOk) {
    alertBox.style.display = "block";
    alertBox.style.borderColor = isOk ? "var(--success)" : "var(--danger)";
    alertBox.style.color = isOk ? "#6ee7b7" : "#fca5a5";
    alertBox.textContent = message;
  }

  function renderCourses() {
    const db = getDB();
    renderDepartments();
    const query = searchInput.value.trim().toLowerCase();
    const department = deptFilter.value;
    const filtered = db.courses.filter(course =>
      (!department || course.department === department) &&
      (course.code.toLowerCase().includes(query) || course.title.toLowerCase().includes(query))
    );

    grid.innerHTML = filtered.map(course => {
      const seatsLeft = Math.max(0, course.capacity - course.enrolled);
      const badgeClass = seatsLeft > 0 ? "badge-success" : "badge-warning";
      const seatText = seatsLeft > 0
        ? `${seatsLeft} / ${course.capacity} seats open`
        : `Full (Waitlist: ${course.waitlist.length})`;

      return `
        <div class="card course-card">
          <div>
            <div class="course-card-top">
              <span class="badge badge-purple">${course.code} &bull; ${course.credits} Cr</span>
              <span class="badge ${badgeClass}">${seatText}</span>
            </div>
            <h3 class="course-title">${course.title}</h3>
            <p class="course-desc">${course.description}</p>
            <p class="course-meta">
              <strong>Schedule:</strong> ${course.days} (${course.time})<br/>
              <strong>Prerequisite:</strong> ${course.prereq || "None"}
            </p>
          </div>
          <div class="course-actions">
            <a href="course-details.html?id=${encodeURIComponent(course.id)}" class="btn btn-secondary btn-sm">Details</a>
            <button class="btn btn-primary btn-sm" data-register-course="${course.id}">
              ${seatsLeft > 0 ? "Register" : "Join Waitlist"}
            </button>
          </div>
        </div>
      `;
    }).join("");
  }

  searchInput.addEventListener("input", renderCourses);
  deptFilter.addEventListener("change", renderCourses);
  grid.addEventListener("click", function (event) {
    const button = event.target.closest("[data-register-course]");
    if (!button) return;

    const result = registerCourse(button.dataset.registerCourse);
    showAlert(result.message, result.ok);
    renderCourses();
  });

  renderCourses();
})();
