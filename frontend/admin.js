
// ======================================
// GROCERY SHOPPING MANAGER - ADMIN PAGE
// ======================================

const API_URL = "http://localhost:3000/api/products";
const ORDER_API_URL = "http://localhost:3000/api/orders";
const CART_API_URL = "http://localhost:3000/api/cart";

// ======================================
// ADMIN DOM ELEMENT REFERENCES
// ======================================

const adminTotalOrders = document.getElementById("admin-total-orders");
const adminPendingOrders = document.getElementById("admin-pending-orders");
const adminTotalSales = document.getElementById("admin-total-sales");

const adminOrdersLoading = document.getElementById("admin-orders-loading");
const adminOrdersError = document.getElementById("admin-orders-error");
const adminOrdersEmpty = document.getElementById("admin-orders-empty");
const adminOrdersList = document.getElementById("admin-orders-list");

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

const refreshAdminOrdersButton = document.getElementById("refresh-admin-orders");

let adminProducts = [];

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
// ======================================
// ADMIN SESSION VALIDATION
// ======================================

async function initializeAdminPage() {

    const token = sessionStorage.getItem("authToken");
    const role = sessionStorage.getItem("userRole");

    // Only logged-in administrators may access this page
    if (!token || role !== "admin") {
        window.location.replace("index.html");
        return;
    }

    try {

        // Validate the login token using the protected cart API
        const response = await fetch(CART_API_URL, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error("Your session has expired.");
        }

        // Load admin dashboard information
        await Promise.all([
            fetchAdminOrders(),
            fetchAdminProducts()
        ]);

    } catch (error) {

        console.error("Admin session validation error:", error);

        sessionStorage.removeItem("authToken");
        sessionStorage.removeItem("userRole");

        window.location.replace("index.html");

    }

}


// ======================================
// ADMIN LOGOUT
// ======================================

const adminLogoutButton = document.getElementById("admin-logout-btn");

adminLogoutButton?.addEventListener("click", function() {

    sessionStorage.removeItem("authToken");
    sessionStorage.removeItem("userRole");

    window.location.replace("index.html");

});


// Start the admin page
initializeAdminPage();

