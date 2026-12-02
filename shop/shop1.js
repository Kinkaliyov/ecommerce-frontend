let catalog = [];
let categories = [];
let selectedCategory = "";

function card(product) {
  const title = escapeHtml(productTitle(product));
  const image = product.imageUrl
    ? `<img src="${productImageSrc(product.id)}" class="card-img-top" alt="${title}">`
    : "";
  return `
    <div class="col-md-4">
      <div class="card h-100">
        <a href="../productpage.html?id=${product.id}">${image}</a>
        <div class="card-body d-flex flex-column">
          <h5 class="card-title">${title}</h5>
          <p class="mb-1">${escapeHtml(product.categoryName || "")}</p>
          <p class="fw-bold">${formatMoney(product.price)}</p>
          <p>${starRating(product.rating)}</p>
          <button class="btn btn-dark mt-auto" type="button" data-product-id="${product.id}">Add to cart</button>
        </div>
      </div>
    </div>
  `;
}

function renderCatalog() {
  const container = document.getElementById("product-container");
  const query = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();
  const products = catalog.filter((product) => {
    const haystack = `${productTitle(product)} ${product.description || ""} ${product.categoryName || ""}`.toLowerCase();
    const matchesQuery = !query || haystack.includes(query);
    const matchesCategory = !selectedCategory || product.categoryName === selectedCategory;
    return matchesQuery && matchesCategory;
  });
  container.innerHTML = products.length
    ? products.map(card).join("")
    : `<div class="col-12"><p class="text-muted">No products found.</p></div>`;
}

function renderCategoryList() {
  const list = document.getElementById("categoryList");
  list.innerHTML = categories
    .map((category) => {
      const active = category.name === selectedCategory ? " fw-bold" : "";
      return `<li class="category-item${active}" data-category="${escapeHtml(category.name)}">${escapeHtml(category.name)}</li>`;
    })
    .join("");
}

async function loadCatalog() {
  const sort = document.getElementById("sortSelect").value;
  let endpoint = "/api/products";
  if (sort === "low") endpoint = "/api/products/sort-by-low-to-high?page=0&size=100";
  if (sort === "high") endpoint = "/api/products/sort-by-high-to-low?page=0&size=100";
  if (sort === "rate") endpoint = "/api/products/sort-by-high-to-low-rating?page=0&size=100";

  const data = await apiRequest(endpoint, "GET");
  catalog = Array.isArray(data) ? data : data.content || [];
  renderCatalog();
}

document.addEventListener("DOMContentLoaded", async () => {
  const container = document.getElementById("product-container");

  container.addEventListener("click", async (event) => {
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

  document.getElementById("categoryList").addEventListener("click", (event) => {
    const item = event.target.closest("[data-category]");
    if (!item) return;
    selectedCategory = selectedCategory === item.dataset.category ? "" : item.dataset.category;
    renderCategoryList();
    renderCatalog();
  });

  document.getElementById("show-all-btn").addEventListener("click", async () => {
    selectedCategory = "";
    document.getElementById("searchInput").value = "";
    document.getElementById("sortSelect").value = "";
    renderCategoryList();
    try {
      await loadCatalog();
    } catch (error) {
      container.innerHTML = `<div class="col-12"><p class="text-danger">${escapeHtml(error.message)}</p></div>`;
    }
  });

  document.getElementById("searchInput").addEventListener("input", renderCatalog);
  document.getElementById("sortSelect").addEventListener("change", async () => {
    try {
      await loadCatalog();
    } catch (error) {
      showError(error.message || "Could not load the products");
    }
  });

  try {
    categories = await apiRequest("/api/categories", "GET");
    renderCategoryList();
    await loadCatalog();
  } catch (error) {
    container.innerHTML = `<div class="col-12"><p class="text-danger">${escapeHtml(error.message)}</p></div>`;
  }
});
