function renderCart(cart) {
  const tbody = document.querySelector("tbody.list");
  const items = cart.items || [];

  if (!items.length) {
    tbody.innerHTML = `<tr><td colspan="4" class="py-4">Your cart is empty.</td></tr>`;
  } else {
    tbody.innerHTML = items
      .map((item) => {
        const image = item.imageUrl
          ? `<img width="70" src="${productImageSrc(item.productId)}" alt="">`
          : "";
        return `
          <tr class="shadow">
            <td>
              ${image}
              <span class="ms-2">${escapeHtml(item.productName)}</span>
            </td>
            <td>${formatMoney(item.price)}</td>
            <td>
              <input class="form-control cart-qty" min="1" style="width: 80px;" type="number"
                value="${item.quantity}" data-item-id="${item.id}">
            </td>
            <td>
              ${formatMoney(item.subtotal)}
              <button class="btn btn-sm btn-outline-danger ms-3" type="button" data-remove-id="${item.id}">Remove</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  const total = formatMoney(cart.totalPrice);
  const subtotal = document.querySelector(".subtotalElement");
  const totalElement = document.querySelector(".totalElement");
  if (subtotal) subtotal.textContent = total;
  if (totalElement) totalElement.textContent = total;
}

async function loadCart() {
  const cart = await apiRequest("/api/cart", "GET");
  renderCart(cart);
}

document.addEventListener("DOMContentLoaded", async () => {
  if (!requireAuth()) return;

  const checkout = document.querySelector(".checkoutBtn");
  if (checkout) {
    checkout.href = "../checkout/checkout.html";
  }

  const tbody = document.querySelector("tbody.list");
  tbody.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-remove-id]");
    if (!button) return;
    try {
      const cart = await apiRequest(`/api/cart/items/${button.dataset.removeId}`, "DELETE");
      renderCart(cart);
    } catch (error) {
      showError(error.message || "Could not remove the item");
    }
  });

  tbody.addEventListener("change", async (event) => {
    const input = event.target.closest(".cart-qty");
    if (!input) return;
    const quantity = Number(input.value);
    if (!Number.isInteger(quantity) || quantity < 1) {
      showError("Quantity must be at least 1");
      await loadCart();
      return;
    }
    try {
      const cart = await apiRequest(`/api/cart/items/${input.dataset.itemId}`, "PUT", { quantity });
      renderCart(cart);
    } catch (error) {
      showError(error.message || "Could not update the quantity");
      await loadCart();
    }
  });

  try {
    await loadCart();
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="4" class="text-danger">${escapeHtml(error.message)}</td></tr>`;
  }
});
