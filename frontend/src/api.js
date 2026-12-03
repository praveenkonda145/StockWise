
const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('stockwise_token');

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.message || 'Something went wrong');
  }

  return result;
}

export async function loginUser(email, password) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}
// Register a new Staff account
export async function registerUser(
  name,
  email,
  password,
  workspaceType,
  workspaceName = '',
  invitationCode = ''
) {
  return apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name,
      email,
      password,
      workspaceType,
      workspaceName,
      invitationCode,
    }),
  });
}

export async function getCurrentUser() {
  return apiRequest('/auth/me');
}
export async function getProducts() {
  return apiRequest('/products');
}
// Add stock
export async function stockIn(productId, quantity = 1) {
  return apiRequest(`/inventory/${productId}/stock-in`, {
    method: 'POST',
    body: JSON.stringify({
      quantity,
      note: 'Stock added from StockWise dashboard',
    }),
  });
}

// Remove stock
export async function stockOut(productId, quantity = 1) {
  return apiRequest(`/inventory/${productId}/stock-out`, {
    method: 'POST',
    body: JSON.stringify({
      quantity,
      note: 'Stock removed from StockWise dashboard',
    }),
  });
}
// Create a new product
export async function createProduct(productData) {
  return apiRequest('/products', {
    method: 'POST',
    body: JSON.stringify(productData),
  });
}
// Update an existing product
export async function updateProduct(productId, productData) {
  return apiRequest(`/products/${productId}`, {
    method: 'PUT',
    body: JSON.stringify(productData),
  });
}
// Delete an existing product
export async function deleteProduct(productId) {
  return apiRequest(`/products/${productId}`, {
    method: 'DELETE',
  });
}
// Get stock movement history for a product
export async function getStockMovements(productId) {
  return apiRequest(`/inventory/${productId}/movements`);
}
// Get dashboard statistics
export async function getDashboardStats() {
  return apiRequest('/dashboard/stats');
}

// Get inventory report from MongoDB
export async function getInventoryReport() {
  return apiRequest('/reports/inventory');
}
// Get low-stock report
export async function getLowStockReport() {
  return apiRequest('/reports/low-stock');
}

// Get stock movement report
export async function getStockMovementReport({ limit = 5, skip = 0 } = {}) {
  return apiRequest(`/reports/stock-movements?limit=${limit}&skip=${skip}`);
}

// Get all warehouses
export async function getWarehouses() {
  return apiRequest('/warehouses');
}

// Create a warehouse
export async function createWarehouse(warehouseData) {
  return apiRequest('/warehouses', {
    method: 'POST',
    body: JSON.stringify(warehouseData),
  });
}

// Update a warehouse
export async function updateWarehouse(warehouseId, warehouseData) {
  return apiRequest(`/warehouses/${warehouseId}`, {
    method: 'PUT',
    body: JSON.stringify(warehouseData),
  });
}

// Delete a warehouse
export async function deleteWarehouse(warehouseId) {
  return apiRequest(`/warehouses/${warehouseId}`, {
    method: 'DELETE',
  });
}

// Get all company invitations
export async function getInvitations() {
  return apiRequest('/invitations');
}

// Create a new company invitation
export async function createInvitation() {
  return apiRequest('/invitations', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

// Revoke an existing invitation
export async function revokeInvitation(invitationId) {
  return apiRequest(`/invitations/${invitationId}/revoke`, {
    method: 'PATCH',
  });
}

// Permanently delete an invitation
export async function deleteInvitation(invitationId) {
  return apiRequest(`/invitations/${invitationId}`, {
    method: 'DELETE',
  });
}
// Get all members of the company
export async function getCompanyMembers() {
  return apiRequest('/auth/members');
}

// Remove a Staff member from the company
export async function removeCompanyMember(memberId) {
  return apiRequest(`/auth/members/${memberId}`, {
    method: 'DELETE',
  });
}
// Join a company using an existing account
export async function joinCompany(invitationCode) {
  return apiRequest('/auth/join-company', {
    method: 'POST',
    body: JSON.stringify({ invitationCode }),
  });
}
// Get notifications
export async function getNotifications() {
  return apiRequest('/notifications');
}

// Mark one notification as read
export async function markNotificationAsRead(notificationId) {
  return apiRequest(`/notifications/${notificationId}/read`, {
    method: 'PATCH',
  });
}

// Mark all notifications as read
export async function markAllNotificationsAsRead() {
  return apiRequest('/notifications/read-all', {
    method: 'PATCH',
  });
}

// Send a question to StockWise AI
export async function askStockWiseAI(question) {
  return apiRequest('/ai/chat', {
    method: 'POST',
    body: JSON.stringify({ question }),
  });
}
// Get audit logs
export async function getAuditLogs({ limit = 25, skip = 0 } = {}) {
  return apiRequest(`/audit-logs?limit=${limit}&skip=${skip}`);
}