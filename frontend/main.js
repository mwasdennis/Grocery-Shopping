
// ======================================
// 1. API configuration
// ======================================

const API_URL = "http://localhost:3000/api/products";

// ======================================
// 2. Get HTML elements
// ======================================

const productGrid = document.getElementById("product-list");
const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");
const sortSelect = document.getElementById("sort-select");
const loadingMessage = document.getElementById("loading-message");
const errorMessage = document.getElementById("error-message");

// Store products retrieved from the API
let allProducts = [];

// ======================================
// 3. Fetch products from the backend
// ======================================

async function fetchProducts() {
    try {
        loadingMessage.textContent = "Loading products...";
        loadingMessage.style.display = "block";
        errorMessage.style.display = "none";

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error(`Server returned status ${response.status}`);
        }

        const data = await response.json();

        if (!data.success) {
            throw new Error(data.message || "Could not retrieve products.");
        }

        allProducts = data.products;

        populateCategories(allProducts);
        displayProducts(allProducts);

    } catch (error) {
        console.error("Product loading error:", error);

        productGrid.innerHTML = "";

        errorMessage.textContent =
            "Unable to load products. Check that your backend server is running.";

        errorMessage.style.display = "block";

    } finally {
        loadingMessage.style.display = "none";
    }
}

// ======================================
// 4. Display products on the webpage
// ======================================

function displayProducts(products) {
    productGrid.innerHTML = "";

    if (products.length === 0) {
        productGrid.innerHTML =
            '<p class="status-message">No products found.</p>';
        return;
    }

    products.forEach(product => {
        const card = document.createElement("article");
        card.className = "product-card";

        // Use a placeholder when no image URL exists
        const imageUrl = product.image_url ||
            "https://placehold.co/400x300/e8eee8/278536?text=Grocery+Product";

        const image = document.createElement("img");
        image.className = "product-image";
        image.src = imageUrl;
        image.alt = product.product_name;
        image.loading = "lazy";

        image.onerror = () => {
            image.onerror = null;
            image.src =
                "https://placehold.co/400x300/e8eee8/278536?text=No+Image";
        };

        const details = document.createElement("div");
        details.className = "product-details";

        const name = document.createElement("h3");
        name.textContent = product.product_name;

        const category = document.createElement("p");
        category.className = "product-category";
        category.textContent = product.category_name;

        const description = document.createElement("p");
        description.className = "product-description";
        description.textContent =
            product.description || "No description available.";

        const price = document.createElement("p");
        price.className = "product-price";
        price.textContent =
            `KSh ${Number(product.price).toFixed(2)}`;

        const stock = document.createElement("p");
        stock.className = "product-stock";
        stock.textContent =
            `Available stock: ${product.stock_quantity}`;

        details.append(name, category, description, price, stock);
        card.append(image, details);

        productGrid.appendChild(card);
    });
}

// ======================================
// 5. Populate category filter
// ======================================

function populateCategories(products) {
    const categories = [
        ...new Map(
            products.map(product => [
                product.category_id,
                product.category_name
            ])
        )
    ];

    categoryFilter.innerHTML =
        '<option value="all">All Categories</option>';

    categories.forEach(([categoryId, categoryName]) => {
        const option = document.createElement("option");

        option.value = categoryId;
        option.textContent = categoryName;

        categoryFilter.appendChild(option);
    });
}

// ======================================
// 6. Search, filter and sort products
// ======================================

function filterAndSortProducts() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const selectedCategory = categoryFilter.value;
    const selectedSort = sortSelect.value;

    let filteredProducts = allProducts.filter(product => {
        const matchesName =
            product.product_name.toLowerCase().includes(searchTerm);

        const matchesCategory =
            selectedCategory === "all" ||
            String(product.category_id) === selectedCategory;

        return matchesName && matchesCategory;
    });

    if (selectedSort === "price-low") {
        filteredProducts.sort(
            (a, b) => Number(a.price) - Number(b.price)
        );
    }

    if (selectedSort === "price-high") {
        filteredProducts.sort(
            (a, b) => Number(b.price) - Number(a.price)
        );
    }

    if (selectedSort === "name") {
        filteredProducts.sort((a, b) =>
            a.product_name.localeCompare(b.product_name)
        );
    }

    displayProducts(filteredProducts);
}

// ======================================
// 7. Listen for user interactions
// ======================================

searchInput.addEventListener("input", filterAndSortProducts);

categoryFilter.addEventListener("change", filterAndSortProducts);

sortSelect.addEventListener("change", filterAndSortProducts);

// ======================================
// 8. Start the application
// ======================================

document.addEventListener("DOMContentLoaded", fetchProducts);
