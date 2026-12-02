function readProductId() {
  return new URLSearchParams(window.location.search).get("id");
}

function renderProduct(product) {
  const title = productTitle(product);
  document.getElementById("product-title").textContent = title;
  document.getElementById("product-price").textContent = formatMoney(product.price);
  document.getElementById("product-rating").textContent = `${starRating(product.rating)} (${product.rating ?? 0})`;
  document.getElementById("product-description").textContent = product.description || "";

  const image = document.getElementById("product-image");
  if (product.imageUrl) {
    image.src = productImageSrc(product.id);
    image.alt = title;
  } else {
    image.removeAttribute("src");
    image.alt = "No image";
  }

  const button = document.getElementById("add-to-cart");
  button.dataset.productId = product.id;
}

function renderRelated(products, current) {
  const row = document.querySelector(".related-items .row");
  if (!row) return;
  const related = products
    .filter((product) => product.id !== current.id && product.categoryId === current.categoryId)
    .slice(0, 4);

  row.innerHTML = related.length
    ? related
        .map((product) => {
          const title = escapeHtml(productTitle(product));
          const image = product.imageUrl
            ? `<img src="${productImageSrc(product.id)}" class="img-fluid rounded" alt="${title}">`
            : "";
          return `
            <div class="col-md-3 related-product">
              <a href="./productpage.html?id=${product.id}">${image}</a>
              <p class="mt-2">${title}</p>
              <p class="text-danger">${formatMoney(product.price)}</p>
              <p class="rating">${starRating(product.rating)}</p>
            </div>
          `;
        })
        .join("")
    : `<div class="col-12"><p class="text-muted">No related products.</p></div>`;
}

document.addEventListener("DOMContentLoaded", async () => {
  const id = readProductId();
  const button = document.getElementById("add-to-cart");
  if (!id) {
    document.getElementById("product-title").textContent = "Product not found";
    return;
  }

  button.addEventListener("click", async () => {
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
    const [product, products] = await Promise.all([
      apiRequest(`/api/products/${id}`, "GET"),
      apiRequest("/api/products", "GET"),
    ]);
    renderProduct(product);
    renderRelated(products, product);
  } catch (error) {
    document.getElementById("product-title").textContent = error.message;
  }
});
