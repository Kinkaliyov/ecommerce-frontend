function homeCard(product) {
  const title = escapeHtml(productTitle(product));
  const image = product.imageUrl
    ? `<img src="${productImageSrc(product.id)}" alt="${title}" class="img-fluid">`
    : "";
  return `
    <div class="col-md-3">
      <div class="product-card bg-light h-100">
        <a href="../productpage.html?id=${product.id}">${image}</a>
        <h5 class="mt-2">${title}</h5>
        <p>${escapeHtml(product.categoryName || "")}</p>
        <p class="fw-bold">${formatMoney(product.price)}</p>
        <p>${starRating(product.rating)}</p>
        <button class="btn btn-outline-dark label" type="button" data-product-id="${product.id}">Add to cart</button>
      </div>
    </div>
  `;
}

function startCountdown() {
  const countdown = document.getElementById("countdown");
  const countdownDate = document.getElementById("countdown-date");
  if (!countdown) return;

  const end = new Date();
  end.setDate(end.getDate() + 3);
  end.setHours(23, 59, 59, 0);
  if (countdownDate) countdownDate.textContent = end.toLocaleString();

  const tick = () => {
    const distance = end.getTime() - Date.now();
    if (distance <= 0) {
      countdown.textContent = "Offer ended";
      return;
    }
    const days = Math.floor(distance / 86400000);
    const hours = Math.floor((distance % 86400000) / 3600000);
    const minutes = Math.floor((distance % 3600000) / 60000);
    const seconds = Math.floor((distance % 60000) / 1000);
    countdown.textContent = `${days}d ${hours}h ${minutes}m ${seconds}s`;
  };

  tick();
  setInterval(tick, 1000);
}

document.addEventListener("DOMContentLoaded", async () => {
  setupCreateProductButton("newproduct.html");
  startCountdown();
  const row = document.getElementById("home-products");
  if (!row) return;

  row.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-product-id]");
    if (!button) return;
    if (!localStorage.getItem("token")) {
      redirectToLogin();
      return;
    }
    try {
      await apiRequest("/api/cart/items", "POST", {
        productId: Number(button.dataset.productId),
        quantity: 1,
      });
      alert("Added to cart");
    } catch (error) {
      showError(error.message || "Could not add the product to the cart");
    }
  });

  try {
    const products = await apiRequest("/api/products", "GET");
    row.innerHTML = products.length
      ? products.slice(0, 8).map(homeCard).join("")
      : `<div class="col-12"><p>No products yet.</p></div>`;
  } catch (error) {
    row.innerHTML = `<div class="col-12"><p class="text-danger">${escapeHtml(error.message)}</p></div>`;
  }
});
