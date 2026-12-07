if (!requireRole("student")) {
    window.location.replace("index.html");
} else {
const db = getDB();
const student = getActiveStudent(db);

document.getElementById("StudentName").textContent = student.name;
document.getElementById("StudentId").textContent = student.id;

const registeredCourses = [...new Set(student.registeredCourses)]
    .map(courseId => db.courses.find(course => course.id === courseId))
    .filter(Boolean);
const totalCredits = registeredCourses.reduce(
    (sum, course) => sum + Number(course.credits),
    0
);

document.getElementById("credits").textContent = totalCredits;

document.getElementById("CourseCount").textContent =
    registeredCourses.length;

const hold = document.getElementById("holdStatue");

if (student.hold) {
    hold.textContent = "On Hold";
    hold.style.color = "red";
} else {
    hold.textContent = "No Hold";
    hold.style.color = "green";
}

const completedContainer =
    document.getElementById("completedCourses");

student.completedCourses.forEach(courseId => {
    const course = db.courses.find(c => c.id === courseId);

    const courseElement = document.createElement("span");
    courseElement.className = "course-badge";
    courseElement.textContent = course ? course.code : courseId;

    completedContainer.appendChild(courseElement);
});

document.getElementById("minCredits").textContent = db.minCredits;
document.getElementById("maxCredits").textContent = db.maxCredits;

const transcript = viewAcademicTranscript(student.id);
document.getElementById("transcriptGpa").textContent = `GPA: ${transcript.gpa}`;
document.getElementById("transcriptCredits").textContent = transcript.totalCredits;
document.getElementById("transcriptBody").innerHTML = transcript.grades.length
    ? transcript.grades.map(item => `
        <tr>
            <td><strong>${item.code}</strong></td>
            <td>${item.title}</td>
            <td>${item.term}</td>
            <td>${item.credits}</td>
            <td><span class="badge badge-success">${item.grade}</span></td>
        </tr>
    `).join("")
    : `<tr><td colspan="5">No completed course grades available yet.</td></tr>`;

const transcriptPanel = document.getElementById("transcriptPanel");
const toggleTranscriptBtn = document.getElementById("toggleTranscriptBtn");
toggleTranscriptBtn.addEventListener("click", function () {
    transcriptPanel.hidden = !transcriptPanel.hidden;
    this.textContent = transcriptPanel.hidden ? "View Academic Transcript" : "Hide Academic Transcript";
});

const holdReport = viewAcademicHolds(student.id);
const academicHoldBadge = document.getElementById("academicHoldBadge");
academicHoldBadge.textContent = holdReport.hasHold ? "On Hold" : "Clear";
academicHoldBadge.className = `badge ${holdReport.hasHold ? "badge-danger" : "badge-success"}`;

const holdsDetails = document.getElementById("holdsDetails");
holdsDetails.innerHTML = holdReport.hasHold
    ? holdReport.holds.map(item => `
        <div class="hold-item">
            <p><strong>${item.type}</strong></p>
            <p>${item.reason}</p>
            <p><strong>Placed By:</strong> ${item.placedBy}</p>
            <p><strong>Action Required:</strong> ${item.actionRequired}</p>
        </div>
    `).join("")
    : `<div class="hold-item"><p>No active academic or financial holds on your account. You are eligible to register.</p></div>`;

const holdsPanel = document.getElementById("holdsPanel");
const toggleHoldsBtn = document.getElementById("toggleHoldsBtn");
toggleHoldsBtn.addEventListener("click", function () {
    holdsPanel.hidden = !holdsPanel.hidden;
    this.textContent = holdsPanel.hidden ? "View Academic Holds" : "Hide Academic Holds";
});

}

