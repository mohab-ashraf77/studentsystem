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

}

