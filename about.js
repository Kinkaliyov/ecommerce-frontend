document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".team-card img").forEach((image) => {
    image.alt = "Team member";
  });
});
