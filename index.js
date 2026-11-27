const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const verificationForm = document.getElementById("verificationForm");
let pendingRegistration = null;

function showMessage(elementId, message, isError) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.style.color = isError ? "var(--danger)" : "var(--success)";
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isEmailAvailable(db, email) {
    const normalizedEmail = email.trim().toLowerCase();
    return !db.students.concat(db.admins).some(account =>
        account.email.toLowerCase() === normalizedEmail
    );
}

function openDashboard(account, role, messageId) {
    const db = getDB();
    db.currentUser = {
        id: account.id,
        name: account.name,
        email: account.email,
        role
    };
    saveDB(db);
    showMessage(messageId, "Sign in successful. Opening your dashboard...", false);
    window.location.href = role === "admin" ? "admin.html" : "student-dashboard.html";
}

document.getElementById("loginTab").addEventListener("click", function () {
    document.getElementById("loginPanel").hidden = false;
    document.getElementById("registerPanel").hidden = true;
    this.classList.add("active");
    this.setAttribute("aria-selected", "true");
    const registerTab = document.getElementById("registerTab");
    registerTab.classList.remove("active");
    registerTab.setAttribute("aria-selected", "false");
});

document.getElementById("registerTab").addEventListener("click", function () {
    document.getElementById("loginPanel").hidden = true;
    document.getElementById("registerPanel").hidden = false;
    this.classList.add("active");
    this.setAttribute("aria-selected", "true");
    const loginTab = document.getElementById("loginTab");
    loginTab.classList.remove("active");
    loginTab.setAttribute("aria-selected", "false");
});

loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const role = document.getElementById("loginRole").value;
    const email = document.getElementById("email").value.trim().toLowerCase();
    const password = document.getElementById("password").value;

    if (!isValidEmail(email) || password.length < 8) {
        showMessage("loginMessage", "Enter a valid email and a password of at least 8 characters.", true);
        return;
    }

    const db = getDB();
    const accounts = role === "admin" ? db.admins : db.students;
    const account = accounts.find(user =>
        user.email.toLowerCase() === email && user.password === password
    );

    if (!account) {
        showMessage("loginMessage", "No matching account was found for that account type.", true);
        return;
    }

    openDashboard(account, role, "loginMessage");
});

document.getElementById("registerEmail").addEventListener("blur", function () {
    const email = this.value.trim();
    if (!email) {
        document.getElementById("emailAvailability").textContent = "";
        return;
    }
    if (!isValidEmail(email)) {
        showMessage("emailAvailability", "Enter a valid email address.", true);
        return;
    }
    const available = isEmailAvailable(getDB(), email);
    showMessage(
        "emailAvailability",
        available ? "Email is available." : "An account already uses this email.",
        !available
    );
});

registerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const role = document.getElementById("registerRole").value;
    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim().toLowerCase();
    const phone = document.getElementById("registerPhone").value.trim();
    const password = document.getElementById("registerPassword").value;
    const db = getDB();

    if (name.length < 2 || !isValidEmail(email) || !/^\d{11}$/.test(phone) || password.length < 8) {
        showMessage("registerMessage", "Enter a name, valid email, 11-digit phone number, and password with at least 8 characters.", true);
        return;
    }

    if (!isEmailAvailable(db, email)) {
        showMessage("registerMessage", "An account already uses this email.", true);
        return;
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    pendingRegistration = {
        role,
        name,
        email,
        phone,
        password,
        code
    };

    document.getElementById("verificationPanel").hidden = false;
    document.getElementById("verificationCode").value = "";
    document.getElementById("verificationMessage").textContent =
        `Demo only: no email was sent. Use this local verification code: ${code}`;
    document.getElementById("verificationMessage").style.color = "var(--warning)";
    showMessage("registerMessage", "Verify the code below to finish creating your account.", false);
});

verificationForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!pendingRegistration || document.getElementById("verificationCode").value.trim() !== pendingRegistration.code) {
        showMessage("registerMessage", "The verification code is incorrect. Check the demo code and try again.", true);
        return;
    }

    const db = getDB();
    if (!isEmailAvailable(db, pendingRegistration.email)) {
        pendingRegistration = null;
        showMessage("registerMessage", "An account was created with that email before verification completed. Start again with another email.", true);
        return;
    }

    const idPrefix = pendingRegistration.role === "admin" ? "A" : "S";
    const account = {
        id: `${idPrefix}${Date.now()}${Math.floor(Math.random() * 1000)}`,
        name: pendingRegistration.name,
        email: pendingRegistration.email,
        password: pendingRegistration.password,
        phone: pendingRegistration.phone
    };

    if (pendingRegistration.role === "student") {
        Object.assign(account, {
            hold: false,
            completedCourses: [],
            registeredCourses: [],
            waitlistedCourses: []
        });
        db.students.push(account);
    } else {
        db.admins.push(account);
    }

    const role = pendingRegistration.role;
    pendingRegistration = null;
    saveDB(db);
    openDashboard(account, role, "registerMessage");
});

function signInWithDemo(role) {
    const db = getDB();
    const accounts = role === "admin" ? db.admins : db.students;
    const demoId = role === "admin" ? "A01" : "S1001";
    const account = accounts.find(user => user.id === demoId);

    if (!account) {
        showMessage("loginMessage", `No demo ${role} account is available.`, true);
        return;
    }

    openDashboard(account, role, "loginMessage");
}

document.getElementById("adminDemo").addEventListener("click", function () {
    signInWithDemo("admin");
});

document.getElementById("studentDemo").addEventListener("click", function () {
    signInWithDemo("student");
});

const password = document.getElementById("password");
const eye = document.getElementById("eye");

function togglePasswordVisibility() {
    const showing = password.type === "password";
    password.type = showing ? "text" : "password";
    eye.classList.toggle("fa-eye", !showing);
    eye.classList.toggle("fa-eye-slash", showing);
    eye.setAttribute("aria-label", showing ? "Hide password" : "Show password");
}

eye.addEventListener("click", togglePasswordVisibility);
eye.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        togglePasswordVisibility();
    }
});
