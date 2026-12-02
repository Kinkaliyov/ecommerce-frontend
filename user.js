document.addEventListener("DOMContentLoaded", async () => {
  if (!requireAuth()) return;

  try {
    const user = await apiRequest("/api/users/me", "GET");
    localStorage.setItem("user", JSON.stringify(user));
    document.getElementById("name").textContent = user.name || "";
    document.getElementById("surname").textContent = user.surname || "";
    document.getElementById("email").textContent = user.email || "";
    document.getElementById("username").textContent = user.username || "";
    const usernameDisplay = document.getElementById("usernameDisplay");
    if (usernameDisplay) usernameDisplay.textContent = user.username || "";
  } catch (error) {
    const card = document.querySelector(".card");
    if (card) card.insertAdjacentHTML("beforeend", `<p class="text-danger mt-3">${escapeHtml(error.message)}</p>`);
  }
});
