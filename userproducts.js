function renderMyProducts(products) {
  const tbody = document.querySelector("tbody.tbody");
  if (!products.length) {
    tbody.innerHTML = `<tr><td colspan="8">You have no products yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = products
    .map((product) => {
      const image = product.imageUrl
        ? `<img src="${productImageSrc(product.id)}" alt="" width="56" class="product-thumb" data-image="${productImageSrc(product.id)}" style="cursor:pointer">`
        : "";
      return `
        <tr>
          <td>${product.id}</td>
          <td>${escapeHtml(product.brand)}</td>
          <td>${escapeHtml(product.model)}</td>
          <td>${escapeHtml(product.categoryName || "")}</td>
          <td>${image}</td>
          <td>${formatMoney(product.price)}</td>
          <td>${starRating(product.rating)}</td>
          <td>
            <a class="btn btn-sm btn-warning" href="./newproduct.html?id=${product.id}">Edit</a>
            <button class="btn btn-sm btn-danger" type="button" data-delete-id="${product.id}">Delete</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

async function loadMyProducts() {
  const products = await apiRequest("/api/products/my", "GET");
  renderMyProducts(products);
}

function applyRoleGuard() {
  const user = currentUser();
  const canManageProducts = Boolean(
    user && (user.role === "SELLER" || user.role === "ADMIN")
  );
  if (canManageProducts) return;

  const button = document.getElementById("newProductBtn");
  if (button) {
    // Hide only: the markup stays untouched for SELLER/ADMIN accounts.
    button.classList.add("d-none");
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  if (!requireAuth()) return;
  applyRoleGuard();
  const tbody = document.querySelector("tbody.tbody");

  tbody.addEventListener("click", async (event) => {
    const thumb = event.target.closest(".product-thumb");
    if (thumb) {
      document.querySelector(".imageInModal").src = thumb.dataset.image;
      const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById("imageModal"));
      modal.show();
      return;
    }

    const button = event.target.closest("[data-delete-id]");
    if (!button) return;
    if (!confirm("Delete this product?")) return;
    try {
      await apiRequest(`/api/products/${button.dataset.deleteId}`, "DELETE");
      await loadMyProducts();
    } catch (error) {
      showError(error.message || "Could not delete the product");
    }
  });

  try {
    await loadMyProducts();
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-danger">${escapeHtml(error.message)}</td></tr>`;
  }
});
