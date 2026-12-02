let shopProducts = [];
let shopCategories = [];
let activeCategory = "All";
let activeRating = null;

function productCard(product) {
  const title = escapeHtml(productTitle(product));
  const image = product.imageUrl
    ? `<img src="${productImageSrc(product.id)}" class="card-img-top" alt="${title}">`
    : "";

  return `
    <div class="col-md-3 product mb-3">
      <div class="card h-100">
        <a href="../productpage.html?id=${product.id}">${image}</a>
        <div class="card-body d-flex flex-column">
          <h5 class="card-title">${title}</h5>
          <p class="card-text mb-1">${escapeHtml(product.categoryName || "")}</p>
          <p class="card-text">${formatMoney(product.price)}</p>
          <p class="rating"><span class="stars">${starRating(product.rating)}</span></p>
          <button class="btn btn-dark mt-auto" type="button" data-product-id="${product.id}">Add to cart</button>
        </div>
      </div>
    </div>
  `;
}

function visibleProducts() {
  const query = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();
  return shopProducts.filter((product) => {
    const title = productTitle(product).toLowerCase();
    const category = (product.categoryName || "").toLowerCase();
    const description = (product.description || "").toLowerCase();
    const matchesQuery = !query || title.includes(query) || category.includes(query) || description.includes(query);
    const matchesCategory = activeCategory === "All" || product.categoryName === activeCategory;
    const matchesRating = activeRating == null || Math.round(Number(product.rating) || 0) >= activeRating;
    return matchesQuery && matchesCategory && matchesRating;
  });
}

function renderShop() {
  const container = document.getElementById("products-container");
  if (!container) return;
  const products = visibleProducts();
  container.innerHTML = products.length
    ? products.map(productCard).join("")
    : `<div class="col-12"><p class="text-muted">No products found.</p></div>`;
}

function renderCategories() {
  const list = document.getElementById("categoryList");
  if (!list) return;
  const names = ["All", ...shopCategories.map((category) => category.name)];
  list.innerHTML = names
    .map((name) => {
      const active = name === activeCategory ? " active" : "";
      return `<li class="list-group-item${active}" data-category="${escapeHtml(name)}">${escapeHtml(name)}</li>`;
    })
    .join("");
}

async function addProductToCart(productId) {
  if (!localStorage.getItem("token")) {
    redirectToLogin();
    return;
  }
  await apiRequest("/api/cart/items", "POST", { productId: Number(productId), quantity: 1 });
  alert("Added to cart");
}

document.addEventListener("DOMContentLoaded", async () => {
  setupCreateProductButton("newproduct.html");
  const container = document.getElementById("products-container");
  const list = document.getElementById("categoryList");
  if (!container) return;

  container.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-product-id]");
    if (!button) return;
    try {
      await addProductToCart(button.dataset.productId);
    } catch (error) {
      showError(error.message || "Could not add the product to the cart");
    }
  });

  list?.addEventListener("click", (event) => {
    const item = event.target.closest("[data-category]");
    if (!item) return;
    activeCategory = item.dataset.category;
    renderCategories();
    renderShop();
  });

  document.querySelectorAll(".rating-filter").forEach((node) => {
    node.addEventListener("click", () => {
      const rating = Number(node.dataset.rating);
      activeRating = activeRating === rating ? null : rating;
      renderShop();
    });
  });

  document.getElementById("searchInput")?.addEventListener("input", renderShop);

  try {
    [shopProducts, shopCategories] = await Promise.all([
      apiRequest("/api/products", "GET"),
      apiRequest("/api/categories", "GET"),
    ]);
    renderCategories();
    renderShop();
  } catch (error) {
    container.innerHTML = `<div class="col-12"><p class="text-danger">${escapeHtml(error.message)}</p></div>`;
  }
});
