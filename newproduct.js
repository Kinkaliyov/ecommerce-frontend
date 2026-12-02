function formValue(selector) {
  return document.querySelector(selector)?.value?.trim() || "";
}

async function replaceCategoryInput() {
  const input = document.querySelector(".categoryInput");
  const categories = await apiRequest("/api/categories", "GET");
  const select = document.createElement("select");
  select.className = "form-control categoryInput";
  select.required = true;
  select.innerHTML =
    `<option value="">Choose category</option>` +
    categories
      .map((category) => `<option value="${category.id}">${escapeHtml(category.name)}</option>`)
      .join("");
  input.replaceWith(select);
  return select;
}

function prepareImageInput() {
  const input = document.querySelector(".imageInput");
  input.type = "file";
  // Same restricted list as readImageFile()/ProductFileServiceImpl.
  input.accept = "image/jpeg,image/png";
  input.required = false;
  input.addEventListener("change", () => {
    const preview = document.querySelector(".imageInForm");
    const file = input.files?.[0];
    if (!preview) return;
    if (!file) {
      preview.removeAttribute("src");
      return;
    }
    preview.src = URL.createObjectURL(file);
  });
  return input;
}

function ensureAmountField(form) {
  if (form.querySelector(".amountInput")) return;
  const wrapper = document.createElement("div");
  wrapper.className = "col-md-6";
  wrapper.innerHTML = `
    <label class="form-label">Amount in stock</label>
    <input type="number" class="form-control amountInput" min="0" value="1" required>
  `;
  form.querySelector(".col-12")?.before(wrapper);
}

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png"];

// Same rules the backend enforces in ProductFileServiceImpl:
// only JPG/JPEG/PNG and at most 5MB. Checked BEFORE the product is created so
// the user never ends up with a saved product and a rejected image.
function readImageFile() {
  const input = document.querySelector(".imageInput");
  const file = input?.files?.[0];
  if (!file) return null;

  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error("Only JPG, JPEG, and PNG images are allowed");
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("Image is too large. Maximum size is 5MB");
  }
  return file;
}

document.addEventListener("DOMContentLoaded", async () => {
  if (!requireAuth()) return;

  const user = currentUser();
  const canManageProducts = Boolean(
    user && (user.role === "SELLER" || user.role === "ADMIN")
  );
  if (!canManageProducts) {
    window.location.href = appPath("home/home.html");
    return;
  }

  const form = document.querySelector("form.form");
  if (!form) return;
  const productId = new URLSearchParams(window.location.search).get("id");

  prepareImageInput();
  ensureAmountField(form);

  let categorySelect;
  try {
    categorySelect = await replaceCategoryInput();
  } catch (error) {
    showError(error.message || "Could not load categories");
    return;
  }

  if (productId) {
    try {
      const product = await apiRequest(`/api/products/${productId}`, "GET");
      document.querySelector(".brandInput").value = product.brand || "";
      document.querySelector(".modelInput").value = product.model || "";
      document.querySelector(".descriptionInput").value = product.description || "";
      document.querySelector(".priceInput").value = product.price ?? "";
      document.querySelector(".rateInput").value = product.rating ?? "";
      document.querySelector(".amountInput").value = product.amount ?? 0;
      categorySelect.value = product.categoryId ?? "";
      if (product.imageUrl) {
        const preview = document.querySelector(".imageInForm");
        if (preview) preview.src = productImageSrc(product.id);
      }
    } catch (error) {
      showError(error.message || "Could not load the product");
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    let file;
    try {
      file = readImageFile();
    } catch (error) {
      showError(error.message || "Invalid image file");
      return;
    }

    const rating = formValue(".rateInput");
    const payload = {
      brand: formValue(".brandInput"),
      model: formValue(".modelInput"),
      description: formValue(".descriptionInput"),
      price: Number(formValue(".priceInput")),
      amount: Number(formValue(".amountInput")),
      categoryId: Number(categorySelect.value),
    };
    if (rating !== "") payload.rating = Number(rating);

    let saved;
    try {
      saved = productId
        ? await apiRequest(`/api/products/${productId}`, "PUT", payload)
        : await apiRequest("/api/products", "POST", payload);
    } catch (error) {
      showError(error.message || "Could not save the product");
      return;
    }

    // The product already exists now, so a failed upload must NOT be reported as
    // a failed save: that made users submit again and create duplicates.
    if (file) {
      try {
        const formData = new FormData();
        formData.append("file", file);
        await apiUpload(`/api/products/${saved.id}/image`, formData);
      } catch {
        showError("Product saved, image upload failed");
        window.location.href = appPath("userproducts.html");
        return;
      }
    }

    window.location.href = appPath("userproducts.html");
  });
});
