async function createAccount(event) {
  event.preventDefault();

  const body = {
    name: document.getElementById("name").value.trim(),
    surname: document.getElementById("surname").value.trim(),
    email: document.getElementById("email").value.trim(),
    username: document.getElementById("username").value.trim(),
    password: document.getElementById("password").value,
  };

  try {
    const data = await apiRequest("/api/auth/register", "POST", body);
    saveSession(data);
    window.location.href = appPath("home/home.html");
  } catch (error) {
    showError(error.message || "Registration failed");
  }
}
