
// ======================================
// 1. API configuration
// ======================================

const API_URL = "http://localhost:3000/api/products";

// Authentication API
const AUTH_API_URL = "http://localhost:3000/api/auth";

// Protected cart API
const CART_API_URL = "http://localhost:3000/api/cart";

// Protected orders API
const ORDER_API_URL = "http://localhost:3000/api/orders";

// Authentication HTML elements
const accountSection = document.getElementById("account");
const appContent = document.getElementById("app-content");
const loginForm = document.getElementById("login-form");
const loginButton = document.getElementById("login-btn");
const logoutButton = document.getElementById("logout-btn");
const authMessage = document.getElementById("auth-message");
// ======================================
// 2. Get HTML elements
// ======================================

const productGrid = document.getElementById("product-list");
const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");
const sortSelect = document.getElementById("sort-select");
const loadingMessage = document.getElementById("loading-message");
const errorMessage = document.getElementById("error-message");
// My Orders HTML elements
const ordersLoading = document.getElementById("orders-loading");
const ordersError = document.getElementById("orders-error");
const ordersEmpty = document.getElementById("orders-empty");
const ordersList = document.getElementById("orders-list");
// Admin Dashboard HTML elements
const adminNavLink = document.getElementById("admin-nav-link");
const adminDashboard = document.getElementById("admin-dashboard");

const adminTotalOrders = document.getElementById("admin-total-orders");
const adminPendingOrders = document.getElementById("admin-pending-orders");
const adminTotalSales = document.getElementById("admin-total-sales");

const adminOrdersLoading = document.getElementById("admin-orders-loading");
const adminOrdersError = document.getElementById("admin-orders-error");
const adminOrdersEmpty = document.getElementById("admin-orders-empty");
const adminOrdersList = document.getElementById("admin-orders-list");

// ======================================
// ADMIN PRODUCT MANAGEMENT ELEMENTS
// ======================================

const adminProductForm = document.getElementById("admin-product-form");
const adminProductId = document.getElementById("admin-product-id");
const adminProductName = document.getElementById("admin-product-name");
const adminProductCategory = document.getElementById("admin-product-category");
const adminProductSku = document.getElementById("admin-product-sku");
const adminProductDescription = document.getElementById("admin-product-description");
const adminProductPrice = document.getElementById("admin-product-price");
const adminProductStock = document.getElementById("admin-product-stock");
const adminProductImage = document.getElementById("admin-product-image");

const adminProductFormHeading = document.getElementById("product-form-heading");
const saveAdminProductButton = document.getElementById("save-admin-product-btn");
const cancelAdminProductEditButton = document.getElementById("cancel-admin-product-edit");

const adminProductMessage = document.getElementById("admin-product-message");

const refreshAdminProductsButton = document.getElementById("refresh-admin-products");
const adminProductsLoading = document.getElementById("admin-products-loading");
const adminProductsError = document.getElementById("admin-products-error");
const adminProductsEmpty = document.getElementById("admin-products-empty");
const adminProductsList = document.getElementById("admin-products-list");

const refreshAdminOrdersButton = document.getElementById(
    "refresh-admin-orders"
);

// Store products retrieved from the API
let allProducts = [];
// Stores products displayed in the admin inventory
let adminProducts = [];
// Store products selected by the customer
let cart = [];

// ======================================
// AUTHENTICATED CART API HELPER
// ======================================

async function cartRequest(endpoint, options = {}) {

    const token = sessionStorage.getItem("authToken");

    if (!token) {
        throw new Error("Please log in to manage your cart.");
    }

    const response = await fetch(`${CART_API_URL}${endpoint}`, {
        ...options,

        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok || !data.success) {

        if (response.status === 401 || response.status === 403) {
            sessionStorage.removeItem("authToken");
            showLoginPage();
        }

        throw new Error(data.message || "Cart operation failed.");
    }

    return data;
}

// ======================================
// FETCH CUSTOMER CART FROM MYSQL
// ======================================

async function fetchCart() {

    try {

        const data = await cartRequest("/", {
            method: "GET"
        });

        cart = data.items || [];

        renderCart();

    } catch (error) {

        console.error("Cart loading error:", error);

        alert(error.message);

    }
}

// ======================================
// FETCH CUSTOMER ORDER HISTORY
// ======================================

async function fetchOrders() {

    const token = sessionStorage.getItem("authToken");

    if (!token) {
        return;
    }

    ordersLoading.hidden = false;
    ordersError.hidden = true;
    ordersEmpty.hidden = true;

    try {

        const response = await fetch(ORDER_API_URL, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {

            if (response.status === 401 || response.status === 403) {
                sessionStorage.removeItem("authToken");
                showLoginPage();
            }

            throw new Error(data.message || "Unable to load your orders.");
        }

        renderOrders(data.orders || []);

    } catch (error) {

        console.error("Order history loading error:", error);

        ordersError.textContent = error.message;
        ordersError.hidden = false;

    } finally {

        ordersLoading.hidden = true;

    }
}


// ======================================
// DISPLAY CUSTOMER ORDER HISTORY
// ======================================

function renderOrders(orders) {

    ordersList.replaceChildren();
    ordersEmpty.hidden = orders.length > 0;

    if (orders.length === 0) {
        return;
    }

    orders.forEach(order => {

        // Create order card
        const orderCard = document.createElement("article");
        orderCard.className = "order-card";

        // Order heading
        const heading = document.createElement("h3");
        heading.textContent = `Order #${order.order_id}`;

        // Order date
        const date = document.createElement("p");
        const orderDate = new Date(order.order_date);

        date.textContent = `Date: ${
            Number.isNaN(orderDate.getTime())
                ? order.order_date
                : orderDate.toLocaleString()
        }`;

        // Order total
        const total = document.createElement("p");
        total.textContent =
            `Total: KSh ${Number(order.total_amount).toFixed(2)}`;

        // Order status
        const status = document.createElement("p");
        status.textContent =
            `Order Status: ${order.order_status.toUpperCase()}`;

        // Payment information
        const payment = document.createElement("p");
        payment.textContent =
            `Payment: ${order.payment_method.toUpperCase()} - ${
                order.payment_status.toUpperCase()
            }`;

        // Delivery address
        const address = document.createElement("p");
        address.textContent = `Delivery Address: ${order.delivery_address}`;

        // Expandable order items
        const itemsDetails = document.createElement("details");

        const itemsSummary = document.createElement("summary");
        itemsSummary.textContent =
            `View Products (${order.items.length})`;

        const itemsList = document.createElement("ul");

        order.items.forEach(item => {

            const listItem = document.createElement("li");

            listItem.textContent =
                `${item.product_name} — Quantity: ${item.quantity} — ` +
                `Unit Price: KSh ${Number(item.unit_price).toFixed(2)} — ` +
                `Subtotal: KSh ${Number(item.item_total).toFixed(2)}`;

            itemsList.appendChild(listItem);

        });

        itemsDetails.append(itemsSummary, itemsList);

        // Add all information to the order card
        orderCard.append(
            heading,
            date,
            total,
            status,
            payment,
            address,
            itemsDetails
        );

        ordersList.appendChild(orderCard);

    });

}

// ======================================
// ADMIN ORDER MANAGEMENT
// ======================================

// Fetch all orders belonging to all customers
async function fetchAdminOrders() {

    const token = sessionStorage.getItem("authToken");

    if (!token) {
        return;
    }

    adminOrdersLoading.hidden = false;
    adminOrdersError.hidden = true;
    adminOrdersEmpty.hidden = true;

    try {

        const response = await fetch(`${ORDER_API_URL}/admin/all`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to load customer orders."
            );
        }

        renderAdminOrders(data.orders || []);

    } catch (error) {

        console.error("Admin orders loading error:", error);

        adminOrdersError.textContent = error.message;
        adminOrdersError.hidden = false;

    } finally {

        adminOrdersLoading.hidden = true;

    }

}


async function fetchAdminProducts() {

    adminProductsLoading.hidden = false;
    adminProductsError.hidden = true;
    adminProductsEmpty.hidden = true;

    try {

        const response = await fetch(API_URL);

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Failed to load products.");
        }

        adminProducts = data.products || [];

        renderAdminProducts(adminProducts);

    } catch (error) {

        console.error("Admin products error:", error);

        adminProductsError.textContent = error.message;
        adminProductsError.hidden = false;

    } finally {

        adminProductsLoading.hidden = true;

    }
}


function renderAdminProducts(products) {

    adminProductsList.replaceChildren();

    if (products.length === 0) {
        adminProductsEmpty.hidden = false;
        return;
    }

    adminProductsEmpty.hidden = true;

    products.forEach(product => {

        const card = document.createElement("div");
        card.className = "admin-product-card";

        const name = document.createElement("h4");
        name.textContent = product.product_name;

        const category = document.createElement("p");
        category.textContent =
            `Category: ${product.category_name || "Uncategorized"}`;

        const sku = document.createElement("p");
        sku.textContent = `SKU: ${product.sku || "Not assigned"}`;

        const price = document.createElement("p");
        price.textContent =
            `Price: KSh ${Number(product.price).toFixed(2)}`;

        const stock = document.createElement("p");
        stock.textContent =
            `Stock: ${product.stock_quantity}`;

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "admin-edit-product-btn";
        editButton.dataset.id = product.product_id;
        editButton.textContent = "Edit";

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "admin-delete-product-btn";
        deleteButton.dataset.id = product.product_id;
        deleteButton.textContent = "Deactivate";

        card.append(
            name,
            category,
            sku,
            price,
            stock,
            editButton,
            deleteButton
        );

        adminProductsList.appendChild(card);

    });
}

if (refreshAdminProductsButton) {
    refreshAdminProductsButton.addEventListener("click", fetchAdminProducts);
}

// ======================================
// ADMIN PRODUCT API REQUEST HELPER
// ======================================

async function adminProductRequest(endpoint, options = {}) {

    const token = sessionStorage.getItem("authToken");

    const headers = {
        ...(options.headers || {})
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    if (options.body) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "Product request failed.");
    }

    return data;
}

// ======================================
// ADD NEW PRODUCT
// ======================================

adminProductForm?.addEventListener("submit", async function(event) {

    event.preventDefault();

    const productData = {
        category_id: Number(adminProductCategory.value),
        product_name: adminProductName.value.trim(),
        sku: adminProductSku.value.trim() || null,
        description: adminProductDescription.value.trim() || null,
        price: Number(adminProductPrice.value),
        stock_quantity: Number(adminProductStock.value),
        image_url: adminProductImage.value.trim() || null
    };

    // Basic validation
    if (
        !productData.category_id ||
        !productData.product_name ||
        !Number.isFinite(productData.price) ||
        productData.price < 0 ||
        !Number.isInteger(productData.stock_quantity) ||
        productData.stock_quantity < 0
    ) {
        adminProductMessage.textContent =
            "Please enter valid product information.";

        return;
    }

    saveAdminProductButton.disabled = true;
    saveAdminProductButton.textContent = "Saving...";

    adminProductMessage.textContent = "Adding product...";

    try {

       const editingProductId = adminProductId.value;

        const data = await adminProductRequest(
        editingProductId ? `/${editingProductId}` : "",
        {
        method: editingProductId ? "PUT" : "POST",
        body: JSON.stringify(productData)
        }
);

      adminProductMessage.textContent =
    data.message || (
        editingProductId
            ? "Product updated successfully!"
            : "Product added successfully!"
    );

resetAdminProductForm();

        // Refresh admin inventory and customer product listing
        await fetchAdminProducts();
        await fetchProducts();

    } catch (error) {

        console.error("Add product error:", error);

        adminProductMessage.textContent = error.message;

    } finally {

        saveAdminProductButton.disabled = false;
        saveAdminProductButton.textContent = "Add Product";

    }

});


 // ======================================
 // EDIT EXISTING PRODUCT
 // ======================================

function startAdminProductEdit(productId) {

    const product = adminProducts.find(
        item => Number(item.product_id) === Number(productId)
    );

    if (!product) {
        adminProductMessage.textContent = "Product not found.";
        return;
    }

    // Populate the form with existing product information
    adminProductId.value = product.product_id;
    adminProductName.value = product.product_name;
    adminProductCategory.value = product.category_id;
    adminProductSku.value = product.sku || "";
    adminProductDescription.value = product.description || "";
    adminProductPrice.value = product.price;
    adminProductStock.value = product.stock_quantity;
    adminProductImage.value = product.image_url || "";

    // Change form to edit mode
    adminProductFormHeading.textContent = "Edit Product";
    saveAdminProductButton.textContent = "Update Product";
    cancelAdminProductEditButton.hidden = false;

    adminProductMessage.textContent =
        `Editing ${product.product_name}`;

    adminProductForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// ======================================
// RESET PRODUCT FORM
// ======================================

function resetAdminProductForm() {

    adminProductForm.reset();

    adminProductId.value = "";

    adminProductFormHeading.textContent = "Add New Product";
    saveAdminProductButton.textContent = "Add Product";

    cancelAdminProductEditButton.hidden = true;

    adminProductMessage.textContent = "";
}


// Cancel editing
cancelAdminProductEditButton?.addEventListener("click", resetAdminProductForm);


// ======================================
// DEACTIVATE PRODUCT
// ======================================

async function deleteAdminProduct(productId) {

    const product = adminProducts.find(
        item => Number(item.product_id) === Number(productId)
    );

    if (!product) {
        adminProductMessage.textContent = "Product not found.";
        return;
    }

    const confirmed = confirm(
        `Are you sure you want to deactivate ${product.product_name}?`
    );

    if (!confirmed) {
        return;
    }

    try {

        adminProductMessage.textContent = "Deactivating product...";

        const data = await adminProductRequest(`/${productId}`, {
            method: "DELETE"
        });

        // Reset the form if the deactivated product was being edited
        if (Number(adminProductId.value) === Number(productId)) {
            resetAdminProductForm();
        }

        adminProductMessage.textContent =
            data.message || "Product deactivated successfully!";

        // Refresh both product displays
        await fetchAdminProducts();
        await fetchProducts();

    } catch (error) {

        console.error("Deactivate product error:", error);

        adminProductMessage.textContent = error.message;

    }
}

// ======================================
// ADMIN PRODUCT INVENTORY ACTIONS
// ======================================


// ======================================
// ADMIN PRODUCT INVENTORY ACTIONS
// ======================================

adminProductsList?.addEventListener("click", function(event) {

    // Edit product
    const editButton = event.target.closest(".admin-edit-product-btn");

    if (editButton) {

        const productId = editButton.dataset.id;

        startAdminProductEdit(productId);

        return;
    }

    // Deactivate product
    const deleteButton = event.target.closest(".admin-delete-product-btn");

    if (deleteButton) {

        const productId = deleteButton.dataset.id;

        deleteAdminProduct(productId);

    }

});


// Display all customer orders
function renderAdminOrders(orders) {

    adminOrdersList.replaceChildren();

    // Update dashboard statistics
    adminTotalOrders.textContent = orders.length;

    const pendingCount = orders.filter(
        order => order.order_status === "pending"
    ).length;

    adminPendingOrders.textContent = pendingCount;

    const totalValue = orders.reduce(
        (total, order) => total + Number(order.total_amount),
        0
    );

    adminTotalSales.textContent =
        `KSh ${totalValue.toFixed(2)}`;

    // Display empty message when there are no orders
    adminOrdersEmpty.hidden = orders.length > 0;

    if (orders.length === 0) {
        return;
    }

    // Create an order card for every customer order
    orders.forEach(order => {

        const orderCard = document.createElement("article");
        orderCard.className = "admin-order-card";

        // Order heading
        const heading = document.createElement("h3");

        heading.textContent = `Order #${order.order_id}`;

        // Customer information
        const customer = document.createElement("p");

        customer.textContent =
            `Customer: ${order.customer_name}`;

        const email = document.createElement("p");

        email.textContent =
            `Email: ${order.customer_email}`;

        const phone = document.createElement("p");

        phone.textContent =
            `Phone: ${order.customer_phone || "Not provided"}`;

        // Order total
        const total = document.createElement("p");

        total.textContent =
            `Total: KSh ${Number(order.total_amount).toFixed(2)}`;

        // Payment information
        const payment = document.createElement("p");

        payment.textContent =
            `Payment: ${order.payment_method.toUpperCase()} - ` +
            `${order.payment_status.toUpperCase()}`;

        // Delivery address
        const address = document.createElement("p");

        address.textContent =
            `Delivery Address: ${order.delivery_address}`;

        // Order date
        const date = document.createElement("p");

        const orderDate = new Date(order.order_date);

        date.textContent =
            `Date: ${
                Number.isNaN(orderDate.getTime())
                    ? order.order_date
                    : orderDate.toLocaleString()
            }`;

        // Current order status
        const currentStatus = document.createElement("p");

        currentStatus.textContent =
            `Current Status: ${order.order_status.toUpperCase()}`;

        // Status selection
        const statusLabel = document.createElement("label");

        statusLabel.textContent = "Update Order Status: ";

        const statusSelect = document.createElement("select");

        statusSelect.className = "admin-status-select";

        statusSelect.dataset.orderId = order.order_id;

        const statuses = [
            "pending",
            "processing",
            "completed",
            "cancelled"
        ];

        statuses.forEach(status => {

            const option = document.createElement("option");

            option.value = status;
            option.textContent =
                status.charAt(0).toUpperCase() + status.slice(1);

            statusSelect.appendChild(option);

        });

        statusSelect.value = order.order_status;

        statusLabel.appendChild(statusSelect);

        // Update button
        const updateButton = document.createElement("button");

        updateButton.type = "button";
        updateButton.className = "admin-update-status-btn";
        updateButton.dataset.orderId = order.order_id;
        updateButton.textContent = "Update Status";

        // Ordered products
        const itemsDetails = document.createElement("details");

        const itemsSummary = document.createElement("summary");

        const items = order.items || [];

        itemsSummary.textContent =
            `View Products (${items.length})`;

        const itemsList = document.createElement("ul");

        items.forEach(item => {

            const listItem = document.createElement("li");

            listItem.textContent =
                `${item.product_name} - Quantity: ${item.quantity} - ` +
                `Unit Price: KSh ${Number(item.unit_price).toFixed(2)}`;

            itemsList.appendChild(listItem);

        });

        itemsDetails.append(itemsSummary, itemsList);

        // Assemble order card
        orderCard.append(
            heading,
            customer,
            email,
            phone,
            total,
            payment,
            address,
            date,
            currentStatus,
            statusLabel,
            updateButton,
            itemsDetails
        );

        adminOrdersList.appendChild(orderCard);

    });

}


// Update an individual order's status
async function updateAdminOrderStatus(orderId, newStatus, button) {

    const token = sessionStorage.getItem("authToken");

    if (!token) {
        adminOrdersError.textContent =
            "Your session has expired. Please log in again.";

        adminOrdersError.hidden = false;
        return;
    }

    button.disabled = true;
    button.textContent = "Updating...";

    try {

        const response = await fetch(
            `${ORDER_API_URL}/admin/${orderId}/status`,
            {
                method: "PATCH",

                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },

                body: JSON.stringify({
                    order_status: newStatus
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to update order status."
            );
        }

        alert(data.message);

        // Reload orders to display the latest status and statistics
        await fetchAdminOrders();

    } catch (error) {

        console.error("Order status update error:", error);

        alert(error.message);

    } finally {

        button.disabled = false;
        button.textContent = "Update Status";

    }

}


// Handle status update button clicks
adminOrdersList?.addEventListener("click", function(event) {

    const button = event.target.closest(".admin-update-status-btn");

    if (!button) {
        return;
    }

    const orderId = button.dataset.orderId;

    const statusSelect = adminOrdersList.querySelector(
        `.admin-status-select[data-order-id="${orderId}"]`
    );

    if (!statusSelect) {
        return;
    }

    const newStatus = statusSelect.value;

    updateAdminOrderStatus(orderId, newStatus, button);

});


// Refresh admin orders

if (refreshAdminOrdersButton) {
    refreshAdminOrdersButton.addEventListener(
        "click",
        fetchAdminOrders
    );
}



// Shopping cart HTML elements
const cartCount = document.getElementById("cart-count");
const cartItems = document.getElementById("cart-items");
const cartSubtotal = document.getElementById("cart-subtotal");
const cartTotal = document.getElementById("cart-total");
const clearCartButton = document.getElementById("clear-cart-btn");
const checkoutButton = document.getElementById("checkout-btn");

// ======================================
// CHECKOUT HTML ELEMENTS
// ======================================

const checkoutFormContainer = document.getElementById(
    "checkout-form-container"
);

const deliveryDirections = document.getElementById("delivery-directions");

const paymentMethodSelect = document.getElementById("payment-method");
const placeOrderButton = document.getElementById("place-order-btn");

const checkoutForm = document.getElementById("checkout-form");

const cancelCheckoutButton = document.getElementById(
    "cancel-checkout-btn"
);

const orderConfirmation = document.getElementById(
    "order-confirmation"
);

const confirmedOrderId = document.getElementById("confirmed-order-id");
const confirmedOrderTotal = document.getElementById("confirmed-order-total");
const confirmedPaymentMethod = document.getElementById("confirmed-payment-method");
const confirmedPaymentStatus = document.getElementById("confirmed-payment-status");
const confirmedOrderStatus = document.getElementById("confirmed-order-status");
const confirmedDeliveryAddress = document.getElementById("confirmed-delivery-address");

const continueShoppingButton = document.getElementById(
    "continue-shopping-btn"
);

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

       // Add to Cart button
        const addButton = document.createElement("button");

        addButton.className = "add-to-cart-btn";
        addButton.textContent = "Add to Cart";

        addButton.dataset.productId = product.product_id;

        details.append(name, category, description, price, stock, addButton);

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

document.addEventListener("DOMContentLoaded", function() {
    checkLoginSession();
});

// ======================================
// ADD PRODUCT TO DATABASE CART
// ======================================

async function addToCart(productId) {

    try {

        const data = await cartRequest("/add", {

            method: "POST",

            body: JSON.stringify({
                product_id: Number(productId),
                quantity: 1
            })

        });

        await fetchCart();

        console.log(data.message);

    } catch (error) {

        alert(error.message);

    }

}

// ======================================
// DISPLAY DATABASE CART
// ======================================

function renderCart() {

    cartItems.innerHTML = "";

    if (cart.length === 0) {

        cartItems.innerHTML = `
            <p class="status-message">
                Your shopping cart is currently empty.
            </p>
        `;

    }

    let subtotal = 0;
    let totalQuantity = 0;

    cart.forEach(item => {

        const itemSubtotal = Number(item.price) * item.quantity;

        subtotal += itemSubtotal;
        totalQuantity += Number(item.quantity);

        const cartItem = document.createElement("div");

        cartItem.className = "cart-item";

        const details = document.createElement("div");

        details.className = "cart-item-details";

        const name = document.createElement("h4");

        name.textContent = item.product_name;

        const price = document.createElement("p");

        price.textContent =
            `KSh ${Number(item.price).toFixed(2)} each`;

        const quantity = document.createElement("div");

        quantity.className = "quantity-controls";

        quantity.innerHTML = `
            <button
                data-action="decrease"
                data-id="${item.cart_item_id}"
            >−</button>

            <span>${item.quantity}</span>

            <button
                data-action="increase"
                data-id="${item.cart_item_id}"
            >+</button>
        `;

        const itemTotal = document.createElement("p");

        itemTotal.textContent =
            `Item total: KSh ${itemSubtotal.toFixed(2)}`;

        const removeButton = document.createElement("button");

        removeButton.className = "remove-item-btn";

        removeButton.textContent = "Remove";

        removeButton.dataset.action = "remove";

        removeButton.dataset.id = item.cart_item_id;

        details.append(
            name,
            price,
            quantity,
            itemTotal,
            removeButton
        );

        cartItem.appendChild(details);

        cartItems.appendChild(cartItem);

    });

    cartCount.textContent = totalQuantity;

    cartSubtotal.textContent = `KSh ${subtotal.toFixed(2)}`;

    // Delivery is currently free.
    cartTotal.textContent = `KSh ${subtotal.toFixed(2)}`;

    checkoutButton.disabled = cart.length === 0;

}


// UPDATE AND REMOVE DATABASE CART ITEMS

cartItems.addEventListener("click", async function(event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const cartItemId = Number(button.dataset.id);

    const action = button.dataset.action;

    const item = cart.find(
        product => Number(product.cart_item_id) === cartItemId
    );

    if (!item) return;

    try {

        if (action === "increase") {

            await cartRequest(`/item/${cartItemId}`, {

                method: "PUT",

                body: JSON.stringify({
                    quantity: Number(item.quantity) + 1
                })

            });

        }

        if (action === "decrease") {

            if (Number(item.quantity) <= 1) {

                await cartRequest(`/item/${cartItemId}`, {
                    method: "DELETE"
                });

            } else {

                await cartRequest(`/item/${cartItemId}`, {

                    method: "PUT",

                    body: JSON.stringify({
                        quantity: Number(item.quantity) - 1
                    })

                });

            }

        }

        if (action === "remove") {

            await cartRequest(`/item/${cartItemId}`, {
                method: "DELETE"
            });

        }

        await fetchCart();

    } catch (error) {

        alert(error.message);

    }

});

// ======================================
// 12. CLEAR CART
// ======================================

clearCartButton.addEventListener("click", async function() {

    if (cart.length === 0) return;

    const confirmation = confirm(
        "Are you sure you want to clear your shopping cart?"
    );

    if (!confirmation) return;

    clearCartButton.disabled = true;

    try {

        await cartRequest("/clear", {
            method: "DELETE"
        });

        await fetchCart();

    } catch (error) {

        console.error("Clear cart error:", error);

        alert(error.message);

    } finally {

        clearCartButton.disabled = false;

    }

});
// ======================================
// 13. ADD TO CART BUTTON EVENTS
// ======================================

productGrid.addEventListener("click", function(event) {
    const button = event.target.closest(".add-to-cart-btn");

    if (!button) return;

    addToCart(button.dataset.productId);
});

// ======================================
// 14. CUSTOMER AUTHENTICATION
// ======================================

// Show the main website after successful login
function showMainApp() {

    accountSection.hidden = true;
    appContent.hidden = false;

    const userRole = sessionStorage.getItem("userRole");

    const isAdmin = userRole === "admin";

    // Show admin navigation and dashboard only to administrators
   if (adminNavLink) {
    adminNavLink.hidden = !isAdmin;
}

if (adminDashboard) {
    adminDashboard.hidden = !isAdmin;
}

    fetchProducts();
    fetchCart();
    fetchOrders();

    // Load orders and product inventory for administrators
    if (isAdmin) {
    fetchAdminOrders();
    fetchAdminProducts();
    }
}

// Return to the login screen
function showLoginPage() {
    appContent.hidden = true;
    accountSection.hidden = false;

    authMessage.textContent = "";
    loginForm.reset();
}

// Handle customer login
loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    authMessage.textContent = "Logging in...";
    authMessage.style.color = "var(--green)";

    loginButton.disabled = true;

    try {

        const response = await fetch(`${AUTH_API_URL}/login`, {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success || !data.token) {
            throw new Error(data.message || "Login failed.");
        }

        // Save token for this browser tab session
        sessionStorage.setItem("authToken", data.token);
        sessionStorage.setItem("userRole", data.user.role);

        authMessage.textContent = "Login successful!";

        showMainApp();

    } catch (error) {

        authMessage.textContent = error.message;
        authMessage.style.color = "#dc3545";

    } finally {

        loginButton.disabled = false;

    }

});

// Handle logout
logoutButton.addEventListener("click", function() {

    sessionStorage.removeItem("authToken");
    sessionStorage.removeItem("userRole");

    // Clear the local cart display
    cart = [];

    renderCart();

    showLoginPage();

});


// ======================================
// 16. CHECKOUT FORM DISPLAY
// ======================================

// Open checkout modal
checkoutButton.addEventListener("click", function() {

    if (cart.length === 0) {
        alert("Your shopping cart is empty.");
        return;
    }

    checkoutFormContainer.hidden = false;
    orderConfirmation.hidden = true;

    // Prevent background scrolling
    document.body.style.overflow = "hidden";

});

// Close checkout modal
function closeCheckoutModal() {

    checkoutFormContainer.hidden = true;

    document.body.style.overflow = "";

}
// Cancel checkout
cancelCheckoutButton.addEventListener("click", function() {

    closeCheckoutModal();

});

// Close modal when clicking outside the popup
checkoutFormContainer.addEventListener("click", function(event) {

    if (event.target === checkoutFormContainer) {
        closeCheckoutModal();
    }

});

// Close modal using Escape key
document.addEventListener("keydown", function(event) {

    if (
        event.key === "Escape" &&
        !checkoutFormContainer.hidden
    ) {
        closeCheckoutModal();
    }

});


// ======================================
// 17. SUBMIT CUSTOMER ORDER
// ======================================

checkoutForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    // Get selected delivery locations
    const county = countySelect.options[countySelect.selectedIndex].text;
    const subcounty = subcountySelect.options[subcountySelect.selectedIndex].text;
    const ward = wardSelect.options[wardSelect.selectedIndex].text;

    // Get additional delivery directions
    const directions = deliveryDirections.value.trim();

    // Validate selected locations
    if (!countySelect.value || !subcountySelect.value || !wardSelect.value) {
        alert("Please select your county, sub-county and ward.");
        return;
    }

    if (!directions) {
        alert("Please enter your delivery directions.");
        return;
    }

    // Construct complete delivery address
    const deliveryAddress =
        `${county} County, ${subcounty} Sub-County, ${ward} Ward. Directions: ${directions}`;

    // Backend delivery_address column allows a maximum of 255 characters
    if (deliveryAddress.length > 255) {
        alert("Your delivery address is too long. Please shorten your directions.");
        return;
    }

    // Get authentication token
    const token = sessionStorage.getItem("authToken");

    if (!token) {
        alert("Your session has expired. Please log in again.");
        showLoginPage();
        return;
    }

    // Prevent duplicate submissions
    placeOrderButton.disabled = true;
    placeOrderButton.textContent = "Processing Order...";

    try {

        const response = await fetch(ORDER_API_URL, {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },

            body: JSON.stringify({
                delivery_address: deliveryAddress
            })

        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to place your order.");
        }

        // Get order details returned by the backend
const order = data.order;

// Display individual order details
confirmedOrderId.textContent = `#${order.order_id}`;

confirmedOrderTotal.textContent =
    `KSh ${Number(order.total_amount).toFixed(2)}`;

confirmedPaymentMethod.textContent =
    order.payment_method.toUpperCase();

confirmedPaymentStatus.textContent =
    order.payment_status.toUpperCase();

confirmedOrderStatus.textContent =
    order.order_status.toUpperCase();

confirmedDeliveryAddress.textContent =
    order.delivery_address;
    
        // Close checkout popup
closeCheckoutModal();

// Show order confirmation popup
orderConfirmation.hidden = false;

// Prevent background scrolling
document.body.style.overflow = "hidden";

        // Refresh shopping cart
        await fetchCart();

        // Refresh customer order history
        await fetchOrders();

    } catch (error) {

        console.error("Checkout error:", error);

        alert(error.message);

    } finally {

        placeOrderButton.disabled = false;
        placeOrderButton.textContent = "Place Order";

    }

});



// ======================================
// 15. CHECK EXISTING LOGIN SESSION
// ======================================

async function checkLoginSession() {

    const token = sessionStorage.getItem("authToken");

    if (!token) {
        showLoginPage();
        return;
    }

    try {

        // Ask the protected cart API to validate the token
        const response = await fetch(CART_API_URL, {

            method: "GET",

            headers: {
                Authorization: `Bearer ${token}`
            }

        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error("Session expired.");
        }

        showMainApp();

    } catch (error) {

        sessionStorage.removeItem("authToken");

        showLoginPage();

        authMessage.textContent =
            "Your session has expired. Please log in again.";

        authMessage.style.color = "#dc3545";

    }

}

// ======================================
// CONTINUE SHOPPING BUTTON
// ======================================

continueShoppingButton.addEventListener("click", function() {

    // Close the order confirmation popup
    orderConfirmation.hidden = true;

    // Restore page scrolling
    document.body.style.overflow = "";

    // Return to the products section
    document.getElementById("products").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

});