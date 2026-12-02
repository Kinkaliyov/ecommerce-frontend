async function login(event) {
  event.preventDefault();

  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;

  try {
    const data = await apiRequest("/api/auth/login", "POST", { username, password });
    saveSession(data);
    window.location.href = appPath("home/home.html");
  } catch (error) {
    showError(error.message || "Login failed");
  }
}
