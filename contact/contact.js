document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector(".container form");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    alert("Thanks. This storefront does not have a contact API, so the message was not sent.");
    form.reset();
  });
});
