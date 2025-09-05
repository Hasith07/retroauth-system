// Show/Hide loader
function toggleLoader(show) {
  const loader = document.querySelector('.loader');
  if (show) {
    loader.style.display = 'flex';
  } else {
    loader.style.display = 'none';
  }
}

// Check login status on page load
document.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('token');
  if (token) {
    // If we're on the login page and already logged in, redirect to dashboard
    if (window.location.pathname.endsWith('index.html') || window.location.pathname === '/') {
      window.location.href = 'dashboard.html';
    }
  } else {
    // If we're on a protected page and not logged in, redirect to login
    if (window.location.pathname.endsWith('profile.html') || 
        window.location.pathname.endsWith('dashboard.html')) {
      window.location.href = 'index.html';
    }
  }
});

// ========== LOGIN ==========
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    toggleLoader(true);
    
    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    try {
            const res = await fetch(`${config.apiUrl}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (data.token) {
        localStorage.setItem("token", data.token);
        window.location.href = "dashboard.html";
      } else {
        document.getElementById("errorMessage").innerText = data.error || "Login failed";
      }
    } catch (err) {
      document.getElementById("errorMessage").innerText = "An error occurred. Please try again.";
    } finally {
      toggleLoader(false);
    }
  });
}

// ========== SIGNUP ==========
const signupForm = document.getElementById("signupForm");
if (signupForm) {
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    toggleLoader(true);

    try {
      const username = document.getElementById("newUsername").value;
      const email = document.getElementById("newEmail").value;
      const password = document.getElementById("newPassword").value;

      const res = await fetch(`${config.apiUrl}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password })
      });
      const data = await res.json();
      if (!data.error) {
        alert("Registration successful! Redirecting to login...");
        window.location.href = "index.html";
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert("An error occurred. Please try again.");
    } finally {
      toggleLoader(false);
    }
  });
}

// ========== PROFILE ==========
async function loadProfile() {
  const token = localStorage.getItem("token");
  if (!token) {
    document.getElementById("currentInfo").innerText = "Not logged in";
    return;
  }
  const res = await fetch(`${config.apiUrl}/auth/profile`, {
    headers: { "Authorization": "Bearer " + token }
  });
  const data = await res.json();
  if (data.user) {
    document.getElementById("currentInfo").innerHTML = `
      <div style="display: grid; gap: 0.5rem;">
        <div><strong>Username:</strong> ${data.user.username}</div>
        <div><strong>Email:</strong> ${data.user.email}</div>
      </div>
    `;
  }
}

// Show notification
function showNotification(message, type = 'success') {
  const notification = document.getElementById('notification');
  const messageEl = document.getElementById('notification-message');
  
  messageEl.textContent = message;
  notification.style.display = 'block';
  
  // Auto-hide after 5 seconds
  setTimeout(() => {
    closeNotification();
  }, 5000);
}

// Close notification
function closeNotification() {
  const notification = document.getElementById('notification');
  notification.style.display = 'none';
}

// Handle profile updates
const updateForm = document.getElementById("updateForm");
if (updateForm) {
  updateForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) {
      showNotification("Please login first", "error");
      return;
    }

    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (newPassword && newPassword !== confirmPassword) {
      showNotification("Passwords do not match", "error");
      return;
    }

    toggleLoader(true);

    try {
      // Collect form data
      const newUsername = document.getElementById("newUsername").value.trim();
      const newEmail = document.getElementById("newEmail").value.trim();
      
      // Only include non-empty fields in the update
      const updateData = {};
      if (newUsername) updateData.username = newUsername;
      if (newEmail) updateData.email = newEmail;
      if (newPassword) updateData.password = newPassword;

      // Don't proceed if no fields to update
      if (Object.keys(updateData).length === 0) {
        showNotification("No changes to update", "error");
        toggleLoader(false);
        return;
      }

  const res = await fetch(`${config.apiUrl}/auth/update-profile`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + token
        },
        body: JSON.stringify(updateData)
      });
      const data = await res.json();
      
      if (data.error) {
        showNotification(data.error, 'error');
      } else {
        showNotification('Profile updated successfully!', 'success');
        await loadProfile(); // Refresh the profile display
        
        // Clear form
        updateForm.reset();
      }
    } catch (err) {
      alert("Error updating profile");
    } finally {
      toggleLoader(false);
    }
  });
}

async function loadStats() {
  const token = localStorage.getItem("token");
  const res = await fetch(`${config.apiUrl}/auth/stats`, {
    headers: { "Authorization": "Bearer " + token }
  });
  const data = await res.json();
  if (data) {
    document.getElementById("stats").innerText =
      `Total Users: ${data.totalUsers} | Active Users: ${data.activeUsers}`;
  }
}

// Only run these on profile.html
if (window.location.pathname.endsWith("profile.html")) {
  loadProfile();
  loadStats();
}

// ========== LOGOUT ==========
function logout() {
  localStorage.removeItem("token");
  window.location.href = "index.html";
}

