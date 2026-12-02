function renderOrders(orders) {
  const container = document.getElementById("orders-container");
  const empty = document.getElementById("no-orders-message");

  if (!orders.length) {
    container.innerHTML = "";
    if (empty) empty.style.display = "block";
    return;
  }

  if (empty) empty.style.display = "none";
  container.innerHTML = orders
    .map((order) => {
      const items = (order.items || [])
        .map((item) => {
          const image = item.imageUrl
            ? `<img src="${productImageSrc(item.productId)}" alt="" width="48" class="me-2">`
            : "";
          return `<li class="list-group-item d-flex justify-content-between align-items-center">
              <span>${image}${escapeHtml(item.productName)} × ${item.quantity}</span>
              <span>${formatMoney(item.subtotal)}</span>
            </li>`;
        })
        .join("");

      return `
        <article class="card mb-4">
          <div class="card-body">
            <div class="d-flex justify-content-between">
              <h2 class="h5 mb-1">Order #${order.id}</h2>
              <span class="badge text-bg-secondary">${escapeHtml(order.status)}</span>
            </div>
            <p class="text-muted mb-2">${escapeHtml(order.createdAt || "")}</p>
            <p class="mb-2">${escapeHtml(order.name)} ${escapeHtml(order.surname)}, ${escapeHtml(order.city)}, ${escapeHtml(order.address)}</p>
            <p class="fw-bold">Total: ${formatMoney(order.totalPrice)}</p>
            <ul class="list-group">${items}</ul>
          </div>
        </article>
      `;
    })
    .join("");
}

document.addEventListener("DOMContentLoaded", async () => {
  if (!requireAuth()) return;
  const container = document.getElementById("orders-container");
  try {
    const orders = await apiRequest("/api/orders/my", "GET");
    renderOrders(orders);
  } catch (error) {
    if (container) {
      container.innerHTML = `<p class="text-danger">${escapeHtml(error.message)}</p>`;
    }
  }
});
