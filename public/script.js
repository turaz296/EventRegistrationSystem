
const API_URL = "https://eventregistrationsystem-h7yz.onrender.com/api";

// Get logged-in user's information
function getUser() {
    try {
        return JSON.parse(localStorage.getItem("user"));
    } catch {
        return null;
    }
}

document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("events")) {
        loadEvents();
    }

    if (document.getElementById("myEventsContainer")) {
        loadMyEvents();
    }

    if (document.getElementById("profileName")) {
        loadProfile();
    }
});


// ===============================
// 1. REGISTER NEW USER
// ===============================

async function registerUser(event) {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
        alert("Passwords do not match!");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Registration failed");
        }

        alert(data.message || "Account created successfully!");
        window.location.href = "login.html";

    } catch (error) {
        alert(error.message);
    }
}


// ===============================
// 2. LOGIN USER
// ===============================

async function loginUser(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed");
        }

        // Save login information
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        alert("Login successful!");

        // Redirect according to user role
        if (data.user.role === "admin") {
            window.location.href = "admin-dashboard.html";
        } else {
            window.location.href = "dashboard.html";
        }

    } catch (error) {
        alert(error.message);
    }
}


// ===============================
// 3. LOAD ALL EVENTS
// ===============================

async function loadEvents() {
    const eventsContainer = document.getElementById("events");

    if (!eventsContainer) return;

    try {
        const response = await fetch(`${API_URL}/events`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to load events");
        }

        const events = Array.isArray(data)
            ? data
            : data.events || [];

        if (events.length === 0) {
            eventsContainer.innerHTML =
                "<p>No events available right now.</p>";
            return;
        }

        eventsContainer.innerHTML = events.map(event => `
            <div class="event-card">
                <h3>${escapeHTML(event.title || "Untitled Event")}</h3>

                <p>${escapeHTML(event.description || "No description available.")}</p>

                <p>
                    <strong>Date:</strong>
                    ${event.date
                        ? new Date(event.date).toLocaleString()
                        : "Not specified"}
                </p>

                <p>
                    <strong>Location:</strong>
                    ${escapeHTML(event.location || "Not specified")}
                </p>

                <button class="register-event-btn"
                    data-event-id="${escapeHTML(event._id)}">
                    Register Now
                </button>
            </div>
        `).join("");

        // Attach registration button actions
        document.querySelectorAll(".register-event-btn").forEach(button => {
            button.addEventListener("click", () => {
                registerForEvent(button.dataset.eventId);
            });
        });

    } catch (error) {
        console.error("Error loading events:", error);

        eventsContainer.innerHTML =
            "<p>Unable to load events. Please try again later.</p>";
    }
}


// ===============================
// 4. REGISTER FOR AN EVENT
// ===============================

async function registerForEvent(eventId) {
    const token = localStorage.getItem("token");
    const user = getUser();

    if (!token) {
        alert("Please login first!");
        window.location.href = "login.html";
        return;
    }

    if (!user || user.role !== "participant") {
        alert("Only participants can register for events.");
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/events/${eventId}/register`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Registration failed");
        }

        alert(data.message || "Successfully registered!");

        loadEvents();

    } catch (error) {
        alert(error.message);
    }
}


// ===============================
// 5. HTML TEXT SAFETY
// ===============================

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

// ===============================
// 6. LOAD MY REGISTERED EVENTS
// ===============================

async function loadMyEvents() {
    const container = document.getElementById("myEventsContainer");
    const countElement = document.getElementById("registrationCount");

    const token = localStorage.getItem("token");
    const user = getUser();

    if (!token || !user) {
        container.innerHTML = `
            <div class="empty-events">
                <h3>Please Login First!</h3>
                <p>Login to view your registered events.</p>
                <a href="login.html" class="hero-btn">Login Now</a>
            </div>
        `;
        countElement.textContent = "0 Events";
        return;
    }

    try {
        const response = await fetch(`${API_URL}/events/my-registrations`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load registrations");
        }

        const events = data.events || [];

        countElement.textContent =
            `${events.length} ${events.length === 1 ? "Event" : "Events"}`;

        if (events.length === 0) {
            container.innerHTML = `
                <div class="empty-events">
                    <div class="empty-icon">📅</div>
                    <h3>No Events Yet!</h3>
                    <p>You haven't registered for any events.</p>
                    <a href="index.html" class="hero-btn">Explore Events</a>
                </div>
            `;
            return;
        }

        container.innerHTML = events.map(event => `
            <div class="event-card">
                <h3>${escapeHTML(event.title || "Untitled Event")}</h3>
                <p>${escapeHTML(event.description || "No description available.")}</p>
                <p>
                    <strong>Date:</strong>
                    ${event.date ? new Date(event.date).toLocaleString() : "Not specified"}
                </p>
                <p>
                    <strong>Location:</strong>
                    ${escapeHTML(event.location || "Not specified")}
                </p>
                <button class="cancel-event-btn"
                    data-event-id="${escapeHTML(event._id)}">
                    Cancel Registration
                </button>
            </div>
        `).join("");

        document.querySelectorAll(".cancel-event-btn").forEach(button => {
            button.addEventListener("click", () => {
                cancelRegistration(button.dataset.eventId);
            });
        });

    } catch (error) {
        console.error("My Events Error:", error);
        container.innerHTML = `<p>${escapeHTML(error.message)}</p>`;
    }
}


// ===============================
// 7. CANCEL EVENT REGISTRATION
// ===============================

async function cancelRegistration(eventId) {
    const confirmCancel = confirm(
        "Are you sure you want to cancel this registration?"
    );

    if (!confirmCancel) return;

    const token = localStorage.getItem("token");

    try {
        const response = await fetch(
            `${API_URL}/events/${eventId}/register`,
            {
                method: "DELETE",
                headers: {
                    "Authorization": `Bearer ${token}`
                }
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Cancellation failed");
        }

        alert(data.message || "Registration cancelled successfully!");

        loadMyEvents();

    } catch (error) {
        alert(error.message);
    }
}

// ===============================
// 8. LOAD USER PROFILE
// ===============================

function loadProfile() {
    const user = getUser();

    if (!user) {
        alert("Please login to view your profile!");
        window.location.href = "login.html";
        return;
    }

    document.getElementById("profileName").textContent =
        user.name || "User";

    document.getElementById("profileFullName").textContent =
        user.name || "Not Available";

    document.getElementById("profileEmail").textContent =
        user.email || "Not Available";

    document.getElementById("profileRole").textContent =
        user.role || "Participant";

    document.getElementById("profileAvatar").textContent =
        (user.name || "U").charAt(0).toUpperCase();
}

// ===============================
// 9. CREATE NEW EVENT (ADMIN)
// ===============================

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("createEventForm");

    if (form) {
        form.addEventListener("submit", createEvent);
    }
});

async function createEvent(event) {
    event.preventDefault();

    const token = localStorage.getItem("token");
    const user = getUser();

    if (!token || !user || user.role !== "admin") {
        alert("Only logged-in administrators can create events.");
        return;
    }

    const title = document.getElementById("eventTitle").value.trim();
    const description = document.getElementById("eventDescription").value.trim();
    const date = document.getElementById("eventDate").value;
    const time = document.getElementById("eventTime").value;
    const location = document.getElementById("eventLocation").value.trim();
    const capacity = Number(document.getElementById("eventCapacity").value);

    const eventDateTime = new Date(`${date}T${time}`);

    if (Number.isNaN(eventDateTime.getTime()) || eventDateTime <= new Date()) {
        alert("Please select a valid future event date and time.");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/events/create`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                title,
                description,
                date: eventDateTime.toISOString(),
                location,
                capacity
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Event creation failed");
        }

        alert(data.message || "Event created successfully!");

        document.getElementById("createEventForm").reset();

        window.location.href = "index.html";

    } catch (error) {
        alert(error.message);
    }
}

// ===============================
// 10. PAGE ACCESS CONTROL
// ===============================

document.addEventListener("DOMContentLoaded", () => {
    const page = window.location.pathname.split("/").pop();

    const adminPages = [
        "admin-dashboard.html",
        "create-event.html",
        "participants.html",
        "admin-registrations.html"
    ];

    const participantPages = [
        "dashboard.html",
        "my-events.html",
        "profile.html"
    ];

    const token = localStorage.getItem("token");
    const user = getUser();

    if (adminPages.includes(page)) {
        if (!token || !user) {
            alert("Please login first!");
            window.location.href = "login.html";
            return;
        }

        if (user.role !== "admin") {
            alert("Access denied! Admins only.");
            window.location.href = "dashboard.html";
        }
    }

    if (participantPages.includes(page)) {
        if (!token || !user) {
            alert("Please login first!");
            window.location.href = "login.html";
            return;
        }

        if (user.role !== "participant") {
            alert("This page is for participants only.");
            window.location.href = "admin-dashboard.html";
        }
    }
});
