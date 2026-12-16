
const CASE_KEY = "humanity_cases";
const CREDIT_KEY = "humanity_credits";
const NOTIFY_KEY = "humanity_notifications";
const USER_KEY = "humanity_current_user";

let currentUser = null;
let cases = JSON.parse(localStorage.getItem(CASE_KEY) || "[]");
let credits = JSON.parse(localStorage.getItem(CREDIT_KEY) || "[]");
let notifications = JSON.parse(localStorage.getItem(NOTIFY_KEY) || "[]");

const statuses = [
    "Submitted",
    "Accepted",
    "Rescue in progress",
    "Professional handover",
    "Rescue completed",
    "Rehabilitation follow-up",
    "Closed"
];

function saveData() {
    localStorage.setItem(CASE_KEY, JSON.stringify(cases));
    localStorage.setItem(CREDIT_KEY, JSON.stringify(credits));
    localStorage.setItem(NOTIFY_KEY, JSON.stringify(notifications));
}

function login() {
    const name = document.getElementById("username").value.trim();
    const role = document.getElementById("userRole").value;

    if (!name) {
        alert("Please enter your name.");
        return;
    }

    currentUser = { name, role };

    localStorage.setItem(USER_KEY, JSON.stringify(currentUser));

    document.getElementById("loginPage").classList.add("hidden");
    document.getElementById("mainApp").classList.remove("hidden");

    document.getElementById("userDisplay").textContent = name;
    document.getElementById("roleDisplay").textContent = role.toUpperCase();
    document.getElementById("welcomeMessage").textContent =
        "Welcome, " + name + " 👋";

    renderAll();
}

function logout() {
    localStorage.removeItem(USER_KEY);
    location.reload();
}

function showPage(page) {
    document.querySelectorAll(".page").forEach(section => {
        section.classList.remove("active");
    });

    document.getElementById(page).classList.add("active");

    const titles = {
        dashboard: "Dashboard",
        report: "Report an Issue",
        cases: "Rescue Cases",
        tracking: "Rescue Tracking",
        rehab: "Rehabilitation",
        credits: "Humanity Credits",
        partners: "Partners",
        analytics: "District Analytics",
        notifications: "Notifications"
    };

    document.getElementById("pageHeading").textContent = titles[page];

    renderAll();
}

function generateId() {
    const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
    return "HUM-" + date + "-" + Math.floor(10000 + Math.random() * 90000);
}

function addNotification(message) {
    notifications.unshift({
        message,
        date: new Date().toLocaleString()
    });

    saveData();
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// REPORT SUBMISSION

document.getElementById("reportForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const file = document.getElementById("photo").files[0];

    let photo = "";

    if (file) {
        if (!file.type.startsWith("image/")) {
            alert("Please select a valid image.");
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            alert("Please select an image smaller than 2 MB.");
            return;
        }

        photo = await new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.readAsDataURL(file);
        });
    }

    const newCase = {
        id: generateId(),
        category: document.getElementById("category").value,
        priority: document.getElementById("priority").value,
        title: document.getElementById("issueTitle").value.trim(),
        description: document.getElementById("description").value.trim(),
        location: document.getElementById("location").value.trim(),
        contact: document.getElementById("contact").value.trim(),
        reporter: currentUser.name,
        photo,
        status: "Submitted",
        date: new Date().toISOString(),
        updates: [{
            status: "Submitted",
            note: "Report submitted successfully.",
            date: new Date().toISOString()
        }],
        rehabilitation: []
    };

    cases.unshift(newCase);

    addNotification("New rescue report created: " + newCase.id);

    saveData();

    this.reset();

    alert("Report submitted successfully!\nYour Rescue ID: " + newCase.id);

    showPage("cases");
});

// CASE MANAGEMENT

function renderCases() {
    const search = (
        document.getElementById("searchCase")?.value || ""
    ).toLowerCase();

    const filtered = cases.filter(item => {
        return (
            item.id.toLowerCase().includes(search) ||
            item.title.toLowerCase().includes(search) ||
            item.location.toLowerCase().includes(search)
        );
    });

    const table = document.getElementById("caseTable");

    if (!filtered.length) {
        table.innerHTML =
            `<tr><td colspan="6">No rescue cases found.</td></tr>`;
        return;
    }

    table.innerHTML = filtered.map(item => `
        <tr>
            <td><b>${item.id}</b></td>
            <td>${escapeHTML(item.title)}</td>
            <td>${escapeHTML(item.category)}</td>
            <td>${escapeHTML(item.location)}</td>
            <td>${escapeHTML(item.status)}</td>
            <td>
                <button onclick="openCase('${item.id}')">VIEW</button>
            </td>
        </tr>
    `).join("");
}

function openCase(id) {
    const item = cases.find(c => c.id === id);

    if (!item) return;

    let update = prompt(
        "Current status: " + item.status +
        "\n\nChoose a new status:\n" +
        statuses.map((s, i) => `${i + 1}. ${s}`).join("\n") +
        "\n\nEnter a number from 1 to 7:"
    );

    if (update === null) return;

    const index = Number(update) - 1;

    if (!Number.isInteger(index) || index < 0 || index >= statuses.length) {
        alert("Invalid status selection.");
        return;
    }

    if (currentUser.role === "Citizen") {
        alert("In this prototype, only volunteer, partner or admin roles can update case status.");
        return;
    }

    const newStatus = statuses[index];

    const note = prompt("Enter an update note:") || "Status updated.";

    item.status = newStatus;

    item.updates.push({
        status: newStatus,
        note,
        date: new Date().toISOString()
    });

    // Demonstration credit logic only.
    if (newStatus === "Rescue completed") {
        addCredit(item.reporter, 20, "Verified report: " + item.id);
        addCredit(currentUser.name, 100, "Rescue milestone: " + item.id);
    }

    addNotification("Case " + item.id + " updated to " + newStatus);

    saveData();
    renderAll();

    alert("Case status updated successfully.");
}

// RESCUE TRACKING

function trackRescue() {
    const id = document.getElementById("trackingId").value.trim();

    const item = cases.find(c => c.id.toLowerCase() === id.toLowerCase());

    const result = document.getElementById("trackingResult");

    if (!item) {
        result.innerHTML = "<p>Rescue ID not found.</p>";
        return;
    }

    result.innerHTML = `
        <div class="panel">
            <h3>${escapeHTML(item.title)}</h3>
            <p><b>Rescue ID:</b> ${item.id}</p>
            <p><b>Current status:</b> ${escapeHTML(item.status)}</p>
            <p><b>Location:</b> ${escapeHTML(item.location)}</p>

            <div class="timeline">
                ${item.updates.map(update => `
                    <div class="timeline-item">
                        <h4>${escapeHTML(update.status)}</h4>
                        <p>${escapeHTML(update.note)}</p>
                        <small>${new Date(update.date).toLocaleString()}</small>
                    </div>
                `).join("")}
            </div>
        </div>
    `;
}

// HUMANITY CREDITS

function addCredit(user, points, reason) {
    credits.push({
        user,
        points,
        reason,
        date: new Date().toISOString()
    });

    saveData();
}

function renderCredits() {
    const mine = credits.filter(c => c.user === currentUser.name);

    const total = mine.reduce((sum, c) => sum + c.points, 0);

    document.getElementById("creditBalance").textContent =
        total + " Points";

    document.getElementById("totalCredits").textContent = total;

    document.getElementById("creditHistory").innerHTML =
        mine.length
            ? mine.map(c => `
                <div class="partner-card">
                    <b>+${c.points} Credits</b>
                    <p>${escapeHTML(c.reason)}</p>
                    <small>${new Date(c.date).toLocaleString()}</small>
                </div>
            `).join("")
            : "<p>No credit activities yet.</p>";
}

// REHABILITATION

function renderRehabOptions() {
    const select = document.getElementById("rehabCase");

    select.innerHTML = cases.map(item => `
        <option value="${item.id}">
            ${item.id} - ${escapeHTML(item.title)}
        </option>
    `).join("");

    if (!cases.length) {
        select.innerHTML = `<option value="">No cases available</option>`;
    }
}

function addRehab() {
    if (currentUser.role !== "Partner" && currentUser.role !== "Admin") {
        alert("Only partner or admin roles can record rehabilitation updates in this prototype.");
        return;
    }

    const id = document.getElementById("rehabCase").value;
    const item = cases.find(c => c.id === id);

    if (!item) {
        alert("Please select a case.");
        return;
    }

    const type = document.getElementById("rehabType").value;
    const notes = document.getElementById("rehabNotes").value.trim();

    if (!notes) {
        alert("Please enter update details.");
        return;
    }

    const update = {
        type,
        notes,
        date: new Date().toISOString(),
        by: currentUser.name
    };

    item.rehabilitation.push(update);
    item.status = "Rehabilitation follow-up";

    item.updates.push({
        status: "Rehabilitation follow-up",
        note: type + ": " + notes,
        date: update.date
    });

    addCredit(currentUser.name, 30, "Rehabilitation update: " + item.id);
    addNotification("Rehabilitation update recorded for " + item.id);

    saveData();
    renderAll();

    document.getElementById("rehabNotes").value = "";

    alert("Rehabilitation update saved.");
}

function renderRehab() {
    const history = cases.flatMap(item =>
        (item.rehabilitation || []).map(update => ({
            ...update,
            id: item.id,
            title: item.title
        }))
    );

    document.getElementById("rehabHistory").innerHTML =
        history.length
            ? history.map(update => `
                <div class="partner-card">
                    <h3>${escapeHTML(update.type)}</h3>
                    <p>${escapeHTML(update.notes)}</p>
                    <small>${update.id} · ${new Date(update.date).toLocaleString()}</small>
                </div>
            `).join("")
            : "<p>No rehabilitation updates available.</p>";
}

// ANALYTICS

function renderAnalytics() {
    const total = cases.length;

    const completed = cases.filter(c =>
        ["Rescue completed", "Rehabilitation follow-up", "Closed"].includes(c.status)
    ).length;

    const active = cases.filter(c =>
        !["Closed", "Rescue completed"].includes(c.status)
    ).length;

    const categories = ["Animal Welfare", "Human Welfare", "Community Assistance"];

    document.getElementById("analyticsContent").innerHTML = `
        <div class="stats">
            <div class="stat-card">
                <span>Total Cases</span>
                <h2>${total}</h2>
            </div>
            <div class="stat-card">
                <span>Active Cases</span>
                <h2>${active}</h2>
            </div>
            <div class="stat-card">
                <span>Rescue Outcomes</span>
                <h2>${completed}</h2>
            </div>
        </div>

        <h3>Cases by Category</h3>

        ${categories.map(category => {
            const count = cases.filter(c => c.category === category).length;
            const percent = total ? count / total * 100 : 0;

            return `
                <p>${category}: ${count}</p>
                <div style="height:10px;background:#e5eee9;border-radius:20px;margin-bottom:18px">
                    <div style="height:10px;width:${percent}%;background:#126b56;border-radius:20px"></div>
                </div>
            `;
        }).join("")}
    `;
}

// NOTIFICATIONS

function renderNotifications() {
    document.getElementById("notificationList").innerHTML =
        notifications.length
            ? notifications.map(item => `
                <div class="partner-card">
                    <b>${escapeHTML(item.message)}</b>
                    <p>${escapeHTML(item.date)}</p>
                </div>
            `).join("")
            : "<p>No notifications yet.</p>";
}

// CSV EXPORT

function exportCSV() {
    const rows = [
        ["Rescue ID", "Title", "Category", "Priority", "Location", "Status"],
        ...cases.map(c => [
            c.id, c.title, c.category, c.priority, c.location, c.status
        ])
    ];

    const csv = rows.map(row =>
        row.map(value =>
            '"' + String(value ?? "").replaceAll('"', '""') + '"'
        ).join(",")
    ).join("\n");

    const file = new Blob([csv], { type: "text/csv" });
    const link = document.createElement("a");

    link.href = URL.createObjectURL(file);
    link.download = "humanity-rescue-report.csv";
    link.click();

    URL.revokeObjectURL(link.href);
}

// DASHBOARD

function renderDashboard() {
    const active = cases.filter(c =>
        !["Closed", "Rescue completed"].includes(c.status)
    ).length;

    const completed = cases.filter(c =>
        ["Rescue completed", "Rehabilitation follow-up", "Closed"].includes(c.status)
    ).length;

    document.getElementById("totalReports").textContent = cases.length;
    document.getElementById("activeCases").textContent = active;
    document.getElementById("completedCases").textContent = completed;

    const recent = cases.slice(0, 5);

    document.getElementById("recentCases").innerHTML =
        recent.length
            ? recent.map(c => `
                <div class="partner-card">
                    <b>${escapeHTML(c.title)}</b>
                    <p>${c.id} · ${escapeHTML(c.location)}</p>
                    <small>${escapeHTML(c.status)}</small>
                </div>
            `).join("")
            : "<p>No reports submitted yet.</p>";
}

function renderAll() {
    renderDashboard();
    renderCases();
    renderCredits();
    renderRehabOptions();
    renderRehab();
    renderAnalytics();
    renderNotifications();
}

// RESTORE SESSION

window.addEventListener("DOMContentLoaded", () => {
    const saved = localStorage.getItem(USER_KEY);

    if (saved) {
        currentUser = JSON.parse(saved);

        document.getElementById("loginPage").classList.add("hidden");
        document.getElementById("mainApp").classList.remove("hidden");

        document.getElementById("userDisplay").textContent = currentUser.name;
        document.getElementById("roleDisplay").textContent = currentUser.role.toUpperCase();
        document.getElementById("welcomeMessage").textContent =
            "Welcome, " + currentUser.name + " 👋";

        renderAll();
    }
});
