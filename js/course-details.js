(function () {
  if (!requireRole("student")) {
    window.location.replace("index.html");
    return;
  }

  const courseId = new URLSearchParams(window.location.search).get("id");
  const enrollButton = document.getElementById("enrollBtn");
  const waitlistButton = document.getElementById("waitlistBtn");

  function displayCourse() {
    const db = getDB();
    const course = db.courses.find(item => item.id === courseId);

    if (!course) {
      document.querySelector(".info").innerHTML = "<h3>Course Not Found!</h3>";
      document.querySelector(".course-buttons").style.display = "none";
      return;
    }

    document.getElementById("courseTitle").textContent = course.title;
    document.getElementById("courseCode").textContent = course.code;
    document.getElementById("department").textContent = course.department;
    document.getElementById("instructor").textContent = course.instructor;
    document.getElementById("credits").textContent = course.credits;
    document.getElementById("days").textContent = course.days;
    document.getElementById("time").textContent = course.time;
    document.getElementById("availableSeats").textContent =
      Math.max(0, course.capacity - course.enrolled);
    document.getElementById("prereq").textContent = course.prereq || "None";
    document.getElementById("description").textContent = course.description;

    const student = getActiveStudent(db);
    const isRegistered = student.registeredCourses.includes(courseId);
    const isWaitlisted = student.waitlistedCourses.includes(courseId);
    const hasSeats = course.enrolled < course.capacity;

    enrollButton.style.display = !isRegistered && !isWaitlisted && hasSeats ? "inline-block" : "none";
    waitlistButton.style.display = !isRegistered && (!hasSeats || isWaitlisted) ? "inline-block" : "none";
    waitlistButton.textContent = isWaitlisted ? "Already Waitlisted" : "Join Waitlist";
    waitlistButton.disabled = isWaitlisted;
  }

  function handleRegistration() {
    const result = registerCourse(courseId);
    alert(result.message);
    displayCourse();
  }

  enrollButton.addEventListener("click", handleRegistration);
  waitlistButton.addEventListener("click", handleRegistration);
  displayCourse();
})();
