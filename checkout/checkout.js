async function loadSummary() {
  const cart = await apiRequest("/api/cart", "GET");
  const total = formatMoney(cart.totalPrice);
  const subtotal = document.querySelector(".subtotal");
  const totalElement = document.querySelector(".total");
  if (subtotal) subtotal.textContent = total;
  if (totalElement) totalElement.textContent = total;
  return cart;
}

function fieldValue(form, name) {
  return (form.elements[name]?.value || "").trim();
}

document.addEventListener("DOMContentLoaded", async () => {
  if (!requireAuth()) return;

  const form = document.querySelector("form.form");
  if (!form) return;

  try {
    const user = currentUser();
    if (user) {
      if (form.elements.name && !form.elements.name.value) form.elements.name.value = user.name || "";
      if (form.elements.surname && !form.elements.surname.value) form.elements.surname.value = user.surname || "";
      if (form.elements.email && !form.elements.email.value) form.elements.email.value = user.email || "";
    }
    await loadSummary();
  } catch (error) {
    showError(error.message || "Could not load the cart");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.checkValidity()) {
      form.classList.add("was-validated");
      return;
    }

    const order = {
      name: fieldValue(form, "name"),
      surname: fieldValue(form, "surname"),
      email: fieldValue(form, "email"),
      phone: fieldValue(form, "tel"),
      country: fieldValue(form, "state"),
      city: fieldValue(form, "city"),
      address: fieldValue(form, "address"),
      zipCode: fieldValue(form, "zip"),
    };

    try {
      await apiRequest("/api/orders", "POST", order);
      // The backend clears the cart itself when an order is created
      // (OrderServiceImpl#createOrder), so no extra DELETE /api/cart here.
      window.location.href = appPath("orders.html");
    } catch (error) {
      showError(error.message || "Could not place the order");
    }
  });
});
