
import { useEffect, useMemo, useState, useRef } from 'react';
import {
  loginUser,
  registerUser,
  getCurrentUser,
  getProducts,
  stockIn,
  stockOut,
  createProduct,
  updateProduct,
  deleteProduct as deleteProductApi,
  getStockMovements,
  getDashboardStats,
  getInventoryReport,
  getLowStockReport,
  getStockMovementReport,
  getAuditLogs,
  getWarehouses,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
  getInvitations,
  createInvitation,
  revokeInvitation,
  deleteInvitation,
  getCompanyMembers,
  removeCompanyMember,
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  joinCompany,
  askStockWiseAI,
} from './api';
import ReactMarkdown from 'react-markdown';
import './App.css';

const initialProducts = [
  { id: 1, name: 'Wireless Headphones', sku: 'WH-2048', category: 'Electronics', quantity: 48, price: 2499, threshold: 15, icon: '🎧' },
  { id: 2, name: 'Minimal Desk Lamp', sku: 'DL-1092', category: 'Home & Living', quantity: 12, price: 1899, threshold: 15, icon: '💡' },
  { id: 3, name: 'Everyday Backpack', sku: 'BP-3021', category: 'Accessories', quantity: 86, price: 1599, threshold: 20, icon: '🎒' },
  { id: 4, name: 'Ceramic Coffee Mug', sku: 'CM-4410', category: 'Home & Living', quantity: 7, price: 499, threshold: 15, icon: '☕' },
  { id: 5, name: 'Mechanical Keyboard', sku: 'MK-8812', category: 'Electronics', quantity: 34, price: 3299, threshold: 10, icon: '⌨️' },
  { id: 6, name: 'Classic Water Bottle', sku: 'WB-7720', category: 'Accessories', quantity: 0, price: 799, threshold: 12, icon: '🧴' },
];

const initialTransactions = [
  { id: 1, product: 'Wireless Headphones', type: 'Stock in', quantity: 20, date: 'Today, 10:42 AM' },
  { id: 2, product: 'Ceramic Coffee Mug', type: 'Stock out', quantity: 5, date: 'Today, 09:18 AM' },
  { id: 3, product: 'Everyday Backpack', type: 'Stock in', quantity: 30, date: 'Yesterday, 04:30 PM' },
  { id: 4, product: 'Minimal Desk Lamp', type: 'Stock out', quantity: 8, date: 'Yesterday, 01:15 PM' },
];

function formatMoney(amount) {
  return '₹' + amount.toLocaleString('en-IN');
}

function getStatus(product) {
  if (product.quantity === 0) return 'Out of stock';
  if (product.quantity <= product.threshold) return 'Low stock';
  return 'In stock';
}

function App() {
  // Authentication state
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
// Registration state
const [showSignup, setShowSignup] = useState(false);
const [showLanding, setShowLanding] = useState(true);
const [signupName, setSignupName] = useState('');
const [signupEmail, setSignupEmail] = useState('');
const [signupPassword, setSignupPassword] = useState('');
const [workspaceType, setWorkspaceType] = useState('personal');
const [workspaceName, setWorkspaceName] = useState('');
const [invitationCode, setInvitationCode] = useState('');
const [signupError, setSignupError] = useState('');
const [signupSuccess, setSignupSuccess] = useState('');
const [signupLoading, setSignupLoading] = useState(false);
// Join existing company state
const [joinInvitationCode, setJoinInvitationCode] = useState('');
const [joinCompanyError, setJoinCompanyError] = useState('');
const [joinCompanySuccess, setJoinCompanySuccess] = useState('');
const [joinCompanyLoading, setJoinCompanyLoading] = useState(false);

  // Existing dashboard state
  const [dashboardStats, setDashboardStats] = useState(null);
  const [inventoryReport, setInventoryReport] = useState(null);
  const [lowStockReport, setLowStockReport] = useState(null);
  const [stockMovementReport, setStockMovementReport] = useState(null);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState('');
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLogsRefresh, setAuditLogsRefresh] = useState(0);
const [auditLogsLoading, setAuditLogsLoading] = useState(false);
const [auditLogsError, setAuditLogsError] = useState('');
const [loadingMoreMovements, setLoadingMoreMovements] = useState(false);
const [stockMovementHasMore, setStockMovementHasMore] = useState(false);

const movementScrollRef = useRef(null);
const loadingMoreMovementsRef = useRef(false);
  const [warehouses, setWarehouses] = useState([]);
  // Notification management state
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  // Load notifications from the backend
async function loadNotifications() {
  setNotificationsLoading(true);

  try {
    const result = await getNotifications();
    setNotifications(result.data ?? []);
    setUnreadCount(result.unreadCount ?? 0);
  } catch (error) {
    console.error('Failed to load notifications:', error);
  } finally {
    setNotificationsLoading(false);
  }
}

// Mark one notification as read
async function handleMarkNotificationRead(notificationId) {
  try {
    await markNotificationAsRead(notificationId);
    await loadNotifications();
  } catch (error) {
    console.error('Failed to mark notification as read:', error);
  }
}

// Mark all notifications as read
async function handleMarkAllNotificationsRead() {
  try {
    await markAllNotificationsAsRead();
    await loadNotifications();
  } catch (error) {
    console.error('Failed to mark all notifications as read:', error);
  }
}
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
    // Invitation management state
  const [invitations, setInvitations] = useState([]);
  const [invitationLoading, setInvitationLoading] = useState(false);
  const [invitationError, setInvitationError] = useState('');
  const [invitationSuccess, setInvitationSuccess] = useState('');
  const [newInvitationCode, setNewInvitationCode] = useState(null);
    // Company members management state
  const [companyMembers, setCompanyMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState('');
  const [membersSuccess, setMembersSuccess] = useState('');
  const [showWarehouseModal, setShowWarehouseModal] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState(null);
  const [products, setProducts] = useState(initialProducts);
  const [transactions, setTransactions] = useState([]);
  const [activePage, setActivePage] = useState('Overview');
  // StockWise AI chat state
const [aiMessages, setAiMessages] = useState([
  {
    role: 'assistant',
    content: 'Hello! I am StockWise AI. Ask me about your inventory, low-stock products, warehouses, or restocking recommendations.'
  }
]);

const [aiQuestion, setAiQuestion] = useState('');
const [aiLoading, setAiLoading] = useState(false);
const [aiError, setAiError] = useState('');
// StockWise AI auto-scroll
const aiMessagesEndRef = useRef(null);

useEffect(() => {
  aiMessagesEndRef.current?.scrollIntoView({
    behavior: 'smooth',
    block: 'end'
  });
}, [aiMessages, aiLoading, aiError]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All products');
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);


const [newProduct, setNewProduct] = useState({
  name: '',
  sku: '',
  category: 'Electronics',
  quantity: '',
  price: '',
  threshold: '10',
  warehouse: '',
  icon: '📦',
});


  // Restore an existing login session
  useEffect(() => {
    async function restoreSession() {
      const token = localStorage.getItem('stockwise_token');

      if (!token) {
        setAuthLoading(false);
        return;
      }

      try {
        const result = await getCurrentUser();
        setUser(result.data?.user ?? result.data);
      } catch (error) {
        localStorage.removeItem('stockwise_token');
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    }

    restoreSession();
  }, []);
  // Load real products from MongoDB after login
useEffect(() => {
  if (!user) return;

  async function loadProducts() {
    try {
      const result = await getProducts();


const realProducts = result.data.map((product) => ({
  id: product._id,
  name: product.name,
  sku: product.sku,
  category: product.category,
  quantity: product.quantity,
  price: product.price,
  threshold: product.minimumStockLevel,
warehouse:
  typeof product.warehouse === 'object' && product.warehouse !== null
    ? product.warehouse._id
    : product.warehouse || '',

warehouseName:
  typeof product.warehouse === 'object' && product.warehouse !== null
    ? product.warehouse.name
    : warehouses.find((item) => item._id === product.warehouse)?.name || 'Unassigned',
}));


      setProducts(realProducts);
    } catch (error) {
      console.error('Failed to load products:', error);
    }
  }

  loadProducts();
}, [user]);

// Load invitations when Company Admin opens the Invitations page
useEffect(() => {
  if (
    !user ||
    user.role !== 'admin' ||
    user.organization?.type !== 'company' ||
    activePage !== 'Invitations'
  ) {
    return;
  }

  async function loadInvitations() {
    setInvitationLoading(true);
    setInvitationError('');

    try {
      const result = await getInvitations();
      setInvitations(result.data || []);
    } catch (error) {
      setInvitationError(
        error.message || 'Failed to load invitations.'
      );
    } finally {
      setInvitationLoading(false);
    }
  }

  loadInvitations();
}, [user, activePage]);
// Load company members when Company Admin opens the Members page
useEffect(() => {
  if (
    !user ||
    user.role !== 'admin' ||
    user.organization?.type !== 'company' ||
    activePage !== 'Members'
  ) {
    return;
  }

  async function loadCompanyMembers() {
    setMembersLoading(true);
    setMembersError('');

    try {
      const result = await getCompanyMembers();
      setCompanyMembers(result.data || []);
    } catch (error) {
      setMembersError(
        error.message || 'Failed to load company members.'
      );
    } finally {
      setMembersLoading(false);
    }
  }

  loadCompanyMembers();
}, [user, activePage]);

// Load dashboard statistics from MongoDB
useEffect(() => {
  if (!user) return;

  async function loadDashboardStats() {
    try {
      const result = await getDashboardStats();
      setDashboardStats(result.data);
    } catch (error) {
      console.error('Failed to load dashboard statistics:', error);
    }
  }

  loadDashboardStats();
}, [user, products, transactions]);
// Load inventory report from MongoDB
useEffect(() => {
  if (!user) return;

  async function loadInventoryReport() {
    try {
      const result = await getInventoryReport();
      setInventoryReport(result.data);
    } catch (error) {
      console.error('Failed to load inventory report:', error);
    }
  }

  loadInventoryReport();
}, [user, products]);
// Load warehouses from MongoDB
// Load reports when the Reports page is opened
useEffect(() => {
  if (!user || activePage !== 'Reports') return;

  async function loadReports() {
    setReportsLoading(true);
    setReportsError('');

    setStockMovementReport(null);
    setStockMovementHasMore(false);
    setLoadingMoreMovements(false);
    loadingMoreMovementsRef.current = false;

    try {
      const [lowStockResult, movementResult] = await Promise.all([
        getLowStockReport(),
        getStockMovementReport({ limit: 5, skip: 0 }),
      ]);

      setLowStockReport(lowStockResult.data);
      setStockMovementReport(movementResult.data);
      setStockMovementHasMore(
        movementResult.data.pagination?.hasMore ?? false
      );
    } catch (error) {
      console.error('Failed to load reports:', error);
      setReportsError(
        error.message || 'Failed to load reports. Please try again.'
      );
    } finally {
      setReportsLoading(false);
    }
  }

  loadReports();
}, [user, activePage, products, transactions]);
// Load audit logs when the Audit Logs page is opened
useEffect(() => {
  if (!user || activePage !== 'Audit Logs') return;

  async function loadAuditLogs() {
    setAuditLogsLoading(true);
    setAuditLogsError('');

    try {
      const result = await getAuditLogs({ limit: 100, skip: 0 });
      setAuditLogs(result.data || []);
    } catch (error) {
      console.error('Failed to load audit logs:', error);
      setAuditLogsError(error.message || 'Failed to load audit logs.');
    } finally {
      setAuditLogsLoading(false);
    }
  }

  loadAuditLogs();
}, [user, activePage, auditLogsRefresh]);
// Load the next 5 stock movements when the user scrolls down.

// ---------------- REPORT EXPORT FUNCTIONS ----------------

// Escape values safely for CSV files.
function escapeCsvValue(value) {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

// Download a CSV file.
function downloadCsv(filename, headers, rows) {
  const csvContent = [
    headers.map(escapeCsvValue).join(','),
    ...rows.map((row) => row.map(escapeCsvValue).join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

// Escape HTML before putting report values into the print document.
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

// Open a print-ready report. Choose "Save as PDF" in the print dialog.
function printReport(title, headers, rows) {
  const printWindow = window.open('', '_blank');

  if (!printWindow) {
    alert('Please allow pop-ups for StockWise to print this report.');
    return;
  }

  const tableHeaders = headers
    .map((header) => `<th>${escapeHtml(header)}</th>`)
    .join('');

  const tableRows = rows.length
    ? rows.map((row) => `
        <tr>
          ${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}
        </tr>
      `).join('')
    : `<tr><td colspan="${headers.length}">No records found.</td></tr>`;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>${escapeHtml(title)} - StockWise</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 28px;
            color: #222;
          }
          h1 { margin-bottom: 6px; }
          p { color: #666; margin-bottom: 24px; }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
          }
          th, td {
            border: 1px solid #ddd;
            padding: 9px;
            text-align: left;
          }
          th {
            background: #f1a52b;
            color: #171717;
          }
          tr:nth-child(even) { background: #f7f7f7; }
          @media print {
            body { padding: 0; }
            th { print-color-adjust: exact; }
          }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(title)}</h1>
        <p>StockWise report · Generated ${escapeHtml(new Date().toLocaleString())}</p>
        <table>
          <thead><tr>${tableHeaders}</tr></thead>
          <tbody>${tableRows}</tbody>
        </table>
      </body>
    </html>
  `);

  printWindow.document.close();
  printWindow.focus();

  setTimeout(() => {
    printWindow.print();
  }, 300);
}

// Export the latest inventory report.
async function exportInventoryCsv() {
  try {
    const result = await getInventoryReport();
    const products = result.data.products ?? [];

    downloadCsv(
      'StockWise-Inventory-Report.csv',
      ['Product', 'SKU', 'Category', 'Warehouse', 'Quantity', 'Unit Price', 'Stock Value'],
      products.map((product) => [
        product.name,
        product.sku,
        product.category,
        product.warehouse?.name ?? 'Unassigned',
        product.quantity,
        product.price,
        product.quantity * product.price,
      ])
    );
  } catch (error) {
    alert(error.message || 'Could not export inventory report.');
  }
}

// Export the latest low-stock report.
async function exportLowStockCsv() {
  try {
    const result = await getLowStockReport();
    const products = result.data ?? [];

    downloadCsv(
      'StockWise-Low-Stock-Report.csv',
      ['Product', 'SKU', 'Warehouse', 'Current Quantity', 'Minimum Stock', 'Shortage'],
      products.map((product) => [
        product.name,
        product.sku,
        product.warehouse?.name ?? 'Unassigned',
        product.quantity,
        product.minimumStockLevel,
        Math.max(0, product.minimumStockLevel - product.quantity),
      ])
    );
  } catch (error) {
    alert(error.message || 'Could not export low-stock report.');
  }
}

// Fetch every page of stock movements before exporting.
async function getAllStockMovementsForExport() {
  const allMovements = [];
  let skip = 0;
  let hasMore = true;

  while (hasMore) {
    const result = await getStockMovementReport({
      limit: 50,
      skip,
    });

    const movements = result.data.movements ?? [];
    allMovements.push(...movements);

    skip += movements.length;
    hasMore = result.data.pagination?.hasMore ?? false;

    if (movements.length === 0) break;
  }

  return allMovements;
}

// Export the complete stock movement history.
async function exportStockMovementsCsv() {
  try {
    const movements = await getAllStockMovementsForExport();

    downloadCsv(
      'StockWise-Stock-Movement-Report.csv',
      ['Product', 'SKU', 'Movement Type', 'Quantity', 'Date'],
      movements.map((movement) => [
        movement.product?.name ?? 'Deleted product',
        movement.product?.sku ?? '',
        movement.type,
        movement.quantity,
        movement.createdAt
          ? new Date(movement.createdAt).toLocaleString()
          : '',
      ])
    );
  } catch (error) {
    alert(error.message || 'Could not export stock movement report.');
  }
}

// Print inventory report as PDF.
async function exportInventoryPdf() {
  try {
    const result = await getInventoryReport();
    const products = result.data.products ?? [];

    printReport(
      'Inventory Report',
      ['Product', 'SKU', 'Category', 'Warehouse', 'Quantity', 'Unit Price', 'Stock Value'],
      products.map((product) => [
        product.name,
        product.sku,
        product.category,
        product.warehouse?.name ?? 'Unassigned',
        product.quantity,
        product.price,
        product.quantity * product.price,
      ])
    );
  } catch (error) {
    alert(error.message || 'Could not print inventory report.');
  }
}

// Print low-stock report as PDF.
async function exportLowStockPdf() {
  try {
    const result = await getLowStockReport();
    const products = result.data ?? [];

    printReport(
      'Low Stock Report',
      ['Product', 'SKU', 'Warehouse', 'Current Quantity', 'Minimum Stock', 'Shortage'],
      products.map((product) => [
        product.name,
        product.sku,
        product.warehouse?.name ?? 'Unassigned',
        product.quantity,
        product.minimumStockLevel,
        Math.max(0, product.minimumStockLevel - product.quantity),
      ])
    );
  } catch (error) {
    alert(error.message || 'Could not print low-stock report.');
  }
}

// Print complete stock movement history as PDF.
async function exportStockMovementsPdf() {
  try {
    const movements = await getAllStockMovementsForExport();

    printReport(
      'Stock Movement Report',
      ['Product', 'SKU', 'Movement Type', 'Quantity', 'Date'],
      movements.map((movement) => [
        movement.product?.name ?? 'Deleted product',
        movement.product?.sku ?? '',
        movement.type,
        movement.quantity,
        movement.createdAt
          ? new Date(movement.createdAt).toLocaleString()
          : '',
      ])
    );
  } catch (error) {
    alert(error.message || 'Could not print stock movement report.');
  }
}

// ---------------- END REPORT EXPORT FUNCTIONS ----------------

useEffect(() => {
  if (!user) return;

  async function loadWarehouses() {
    try {
      const result = await getWarehouses();
      setWarehouses(result.data);
    } catch (error) {
      console.error('Failed to load warehouses:', error);
    }
  }

  loadWarehouses();
}, [user]);
 // Load real stock transactions from MongoDB
useEffect(() => {
  if (!user || products.length === 0) return;

  async function loadTransactions() {
    try {
      const validProducts = products.filter(
        (product) => /^[a-f\d]{24}$/i.test(product.id)
      );

      const movementResults = await Promise.all(
        validProducts.map(async (product) => {
          const result = await getStockMovements(product.id);

          return result.data.map((movement) => ({
            id: movement._id,
            product: product.name,
            type: movement.type === 'IN' ? 'Stock in' : 'Stock out',
            quantity: movement.quantity,
            date: new Date(movement.createdAt).toLocaleString(),
            performedBy: movement.performedBy?.name || 'Unknown / Historical transaction',
          }));
        })
      );

      const allTransactions = movementResults
        .flat()
        .sort((a, b) => new Date(b.date) - new Date(a.date));

      setTransactions(allTransactions);
    } catch (error) {
      console.error('Failed to load stock transactions:', error);
    }
  }

  loadTransactions();
}, [user, products]);
  // Login
  async function handleLogin(event) {
    event.preventDefault();

    setLoginError('');
    setLoginLoading(true);

    try {
      const result = await loginUser(loginEmail.trim(), loginPassword);

      if (!result.data?.token || !result.data?.user) {
        throw new Error('Invalid login response from server.');
      }

      localStorage.setItem('stockwise_token', result.data.token);
      setUser(result.data.user);
      setLoginPassword('');
    } catch (error) {
      setLoginError(error.message || 'Unable to sign in. Please try again.');
    } finally {
      setLoginLoading(false);
    }
  }
  // Join a company using an existing account
async function handleJoinCompany(event) {
  event.preventDefault();

  setJoinCompanyError('');
  setJoinCompanySuccess('');
  setJoinCompanyLoading(true);

  try {
    const result = await joinCompany(joinInvitationCode.trim());

    // Refresh the logged-in user's workspace information
    const currentUser = await getCurrentUser();

    setUser(currentUser.data.user || currentUser.data);

    setJoinInvitationCode('');
    setJoinCompanySuccess(
      result.message || 'Successfully joined the company!'
    );

    setActivePage('Overview');
  } catch (error) {
    setJoinCompanyError(
      error.message || 'Unable to join the company.'
    );
  } finally {
    setJoinCompanyLoading(false);
  }
}
  // Register a new Staff account
async function handleSignup(event) {
  event.preventDefault();

  setSignupError('');
  setSignupSuccess('');
  setSignupLoading(true);

  try {
    const result = await registerUser(
      signupName.trim(),
      signupEmail.trim(),
      signupPassword,
      workspaceType,
      workspaceName.trim(),
      invitationCode.trim()
    );

    setSignupSuccess(
      'Account created successfully! You can now sign in.'
    );

    setLoginEmail(signupEmail.trim());

    setSignupName('');
    setSignupEmail('');
    setSignupPassword('');
    setWorkspaceType('personal');
    setWorkspaceName('');
    setInvitationCode('');

  } catch (error) {
    setSignupError(
      error.message || 'Unable to create account. Please try again.'
    );
  } finally {
    setSignupLoading(false);
  }
}

  // Logout
  function handleLogout() {
    localStorage.removeItem('stockwise_token');

    setUser(null);
    setLoginEmail('');
    setLoginPassword('');
    setLoginError('');

    setActivePage('Overview');
    setProducts(initialProducts);
    setTransactions(initialTransactions);
  }

  const totalUnits = products.reduce((sum, product) => sum + product.quantity, 0);
  const inventoryValue = products.reduce((sum, product) => sum + product.quantity * product.price, 0);
  const lowStock = products.filter((product) => product.quantity > 0 && product.quantity <= product.threshold).length;
  const outOfStock = products.filter((product) => product.quantity === 0).length;

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch = `${product.name} ${product.sku} ${product.category}`
        .toLowerCase()
        .includes(search.toLowerCase());

      const status = getStatus(product);
      const matchesFilter = filter === 'All products' || status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [products, search, filter]);


  async function changeStock(id, amount) {
  const product = products.find((item) => item.id === id);

  if (!product) return;

  try {
    const result = amount > 0
      ? await stockIn(id, amount)
      : await stockOut(id, Math.abs(amount));

    const updatedQuantity =
      result.data.newQuantity;

    setProducts((current) =>
      current.map((item) =>
        item.id === id
          ? { ...item, quantity: updatedQuantity }
          : item
      )
    );

    setTransactions((current) => [
      {
        id: Date.now(),
        product: product.name,
        type: amount > 0 ? 'Stock in' : 'Stock out',
        quantity: Math.abs(amount),
        date: 'Just now',
      },
      ...current,
    ]);
  } catch (error) {
    alert(error.message || 'Failed to update stock.');
  }
}


async function addProduct(event) {
  event.preventDefault();

  try {
    const productData = {
      name: newProduct.name.trim(),
      sku: newProduct.sku.trim(),
      category: newProduct.category,
      quantity: Number(newProduct.quantity),
      price: Number(newProduct.price),
      minimumStockLevel: Number(newProduct.threshold),
      ...(newProduct.warehouse
        ? { warehouse: newProduct.warehouse }
        : {}),
    };

    const result = await createProduct(productData);
    const saved = result.data;

    const product = {
      id: saved._id,
      name: saved.name,
      sku: saved.sku,
      category: saved.category,
      quantity: saved.quantity,
      price: saved.price,
      threshold: saved.minimumStockLevel,
      warehouse: saved.warehouse || '',
      icon: newProduct.icon || '📦',
    };

    setProducts((current) => [product, ...current]);

    setNewProduct({
      name: '',
      sku: '',
      category: 'Electronics',
      quantity: '',
      price: '',
      threshold: '10',
      warehouse: '',
      icon: '📦',
    });

    setShowModal(false);
    setActivePage('Inventory');

    alert('Product added successfully!');
  } catch (error) {
    alert(error.message || 'Failed to add product.');
  }
}


  // Open the edit form with the selected product's details
  function openEdit(product) {
    setEditingProduct({
      ...product,
      quantity: String(product.quantity),
      price: String(product.price),
      threshold: String(product.threshold),
    });

    setShowEditModal(true);
  }

// Save the edited product
async function saveEdit(event) {
  event.preventDefault();

  if (!editingProduct) return;

  try {
    const productData = {
      name: editingProduct.name.trim(),
      sku: editingProduct.sku.trim(),
      category: editingProduct.category,
      price: Number(editingProduct.price),
      minimumStockLevel: Number(editingProduct.threshold),
      warehouse: editingProduct.warehouse || null,
    };

    const result = await updateProduct(
      editingProduct.id,
      productData
    );

    const saved = result.data;

    const updatedProduct = {
      id: saved._id,
      name: saved.name,
      sku: saved.sku,
      category: saved.category,
      quantity: saved.quantity,
      price: saved.price,
      threshold: saved.minimumStockLevel,
      warehouse: saved.warehouse || '',
      icon: editingProduct.icon || '📦',
    };

    setProducts((current) =>
      current.map((product) =>
        product.id === updatedProduct.id ? updatedProduct : product
      )
    );

    setShowEditModal(false);
    setEditingProduct(null);

    alert('Product updated successfully!');
  } catch (error) {
    alert(error.message || 'Failed to update product.');
  }
}

  // Delete a product after confirmation
async function deleteProduct(product) {
  const confirmed = window.confirm(
    `Are you sure you want to delete "${product.name}"? This action cannot be undone.`
  );

  if (!confirmed) return;

  try {
    await deleteProductApi(product.id);

    setProducts((current) =>
      current.filter((item) => item.id !== product.id)
    );

    alert('Product deleted successfully!');
  } catch (error) {
    alert(error.message || 'Failed to delete product.');
  }
}

  // Create a new company invitation
  async function handleCreateInvitation(event) {
    event.preventDefault();

    setInvitationLoading(true);
    setInvitationError('');
    setInvitationSuccess('');
    setNewInvitationCode(null);

    try {
const result = await createInvitation();

      setNewInvitationCode(result.data.code);
      setInvitationSuccess('Invitation created successfully!');

      const refreshed = await getInvitations();
      setInvitations(refreshed.data || []);
    } catch (error) {
      setInvitationError(
        error.message || 'Failed to create invitation.'
      );
    } finally {
      setInvitationLoading(false);
    }
  }

  // Revoke an existing company invitation
  async function handleRevokeInvitation(invitationId) {
    const confirmed = window.confirm(
      'Are you sure you want to revoke this invitation?'
    );

    if (!confirmed) return;

    setInvitationLoading(true);
    setInvitationError('');
    setInvitationSuccess('');

    try {
      await revokeInvitation(invitationId);

      setInvitationSuccess('Invitation revoked successfully!');

      const refreshed = await getInvitations();
      setInvitations(refreshed.data || []);
    } catch (error) {
      setInvitationError(
        error.message || 'Failed to revoke invitation.'
      );
    } finally {
      setInvitationLoading(false);
    }
  }

  // Send a question to StockWise AI
  async function handleAskStockWiseAI(questionText = aiQuestion) {
    const question = questionText.trim();

    if (!question || aiLoading) return;

    setAiError('');
    setAiQuestion('');

    setAiMessages((previous) => [
      ...previous,
      { role: 'user', content: question }
    ]);

    setAiLoading(true);

    try {
      const result = await askStockWiseAI(question);

      setAiMessages((previous) => [
        ...previous,
        {
          role: 'assistant',
          content: result.data?.answer || 'I could not generate an answer.'
        }
      ]);
    } catch (error) {
      setAiError(error.message || 'Failed to contact StockWise AI.');
    } finally {
      setAiLoading(false);
    }
  }
  // Clear StockWise AI conversation
function handleClearAIChat() {
  if (aiLoading) return;

  setAiMessages([
    {
      role: 'assistant',
      content: 'Hello! I am StockWise AI. Ask me about your inventory, low-stock products, warehouses, or restocking recommendations.'
    }
  ]);

  setAiQuestion('');
  setAiError('');
}

  // Permanently delete an existing company invitation
  async function handleDeleteInvitation(invitationId) {
    const confirmed = window.confirm(
      'Are you sure you want to permanently delete this invitation? This cannot be undone.'
    );

    if (!confirmed) return;

    setInvitationLoading(true);
    setInvitationError('');
    setInvitationSuccess('');

    try {
      await deleteInvitation(invitationId);

      setInvitationSuccess('Invitation deleted successfully!');

      const refreshed = await getInvitations();
      setInvitations(refreshed.data || []);
    } catch (error) {
      setInvitationError(
        error.message || 'Failed to delete invitation.'
      );
    } finally {
      setInvitationLoading(false);
    }
  }
  // Remove a Staff member from the company
  async function handleRemoveMember(member) {
    const confirmed = window.confirm(
      `Are you sure you want to remove ${member.name} (${member.email}) from your company?`
    );

    if (!confirmed) return;

    setMembersLoading(true);
    setMembersError('');
    setMembersSuccess('');

    try {
      await removeCompanyMember(member._id);

      setMembersSuccess(
        `${member.name} was removed from the company successfully.`
      );

      const refreshed = await getCompanyMembers();
      setCompanyMembers(refreshed.data || []);
    } catch (error) {
      setMembersError(
        error.message || 'Failed to remove staff member.'
      );
    } finally {
      setMembersLoading(false);
    }
  }

const navItems = [
  { label: 'Overview', icon: '◫' },
  { label: 'Inventory', icon: '▤' },
  { label: 'Warehouses', icon: '🏭' },
  { label: 'Transactions', icon: '↔' },
  { label: 'Analytics', icon: '▥' },
  { label: 'Reports', icon: '📊' },
  { label: 'Audit Logs', icon: '📋' },
  { label: 'AI Assistant', icon: '✦' },
  ...(user?.role === 'admin' &&
    user?.organization?.type === 'company'
    ? [
    { label: 'Members', icon: '👥' },
    { label: 'Invitations', icon: '✉' },
  ]
    : []),
];

  // Show loading while checking the saved session
  if (authLoading) {
    return (
      <div style={authStyles.loadingPage}>
        <div style={authStyles.brandMark}>S</div>
        <h2>StockWise</h2>
        <p>Checking your session...</p>
      </div>
    );
  }

// Show public StockWise homepage
if (!user && showLanding) {
  return (
    <div className="sw-home">
      <div className="sw-home-glow sw-home-glow-one" />
      <div className="sw-home-glow sw-home-glow-two" />

      <header className="sw-home-nav">
        <a href="#" className="sw-home-brand">
          <span className="sw-home-brand-icon">S</span>
          STOCKWISE
        </a>

        <nav className="sw-home-links">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <a href="#about">About</a>
        </nav>

        <div className="sw-home-nav-actions">
          <button
            className="sw-home-signin"
            onClick={() => {
              setShowLanding(false);
              setShowSignup(false);
            }}
          >
            Sign In
          </button>
          <button
            className="sw-home-getstarted"
            onClick={() => {
              setShowLanding(false);
              setShowSignup(true);
            }}
          >
            Get Started <span>→</span>
          </button>
        </div>
      </header>

      <main>
        <section className="sw-home-hero">
          <div className="sw-home-hero-content">
            <div className="sw-home-pill">
              <span className="sw-home-pulse" />
              SMARTER INVENTORY MANAGEMENT
            </div>

            <h1>
              Your inventory.
              <br />
              <span>Under control.</span>
            </h1>

            <p>
              Manage products, track stock movements, organize warehouses
              and make smarter decisions with AI-powered insights.
              Everything your inventory needs, in one place.
            </p>

            <div className="sw-home-hero-actions">
              <button
                className="sw-home-primary"
                onClick={() => {
                  setShowLanding(false);
                  setShowSignup(true);
                }}
              >
                Get Started Free <span>→</span>
              </button>

              <button
                className="sw-home-secondary"
                onClick={() => {
                  setShowLanding(false);
                  setShowSignup(false);
                }}
              >
                Sign In
              </button>
            </div>

            <div className="sw-home-trust">
              <span>✦</span> Inventory management made simpler.
            </div>
          </div>

          <div className="sw-home-preview">
            <div className="sw-preview-window">
              <div className="sw-preview-topbar">
                <div className="sw-preview-brand">
                  <span>S</span> StockWise
                </div>
                <div className="sw-preview-status">
                  <span /> Live overview
                </div>
              </div>

              <div className="sw-preview-heading">
                <div>
                  <span>WORKSPACE OVERVIEW</span>
                  <h3>Dashboard</h3>
                </div>
                <div className="sw-preview-date">Your inventory at a glance</div>
              </div>

              <div className="sw-preview-stats">
                <div className="sw-preview-stat">
                  <span>Total Products</span>
                  <strong>1,248</strong>
                  <small>Products tracked</small>
                </div>
                <div className="sw-preview-stat">
                  <span>Stock Quantity</span>
                  <strong>8,560</strong>
                  <small>Units in inventory</small>
                </div>
                <div className="sw-preview-stat">
                  <span>Warehouses</span>
                  <strong>12</strong>
                  <small>Storage locations</small>
                </div>
              </div>

              <div className="sw-preview-lower">
                <div className="sw-preview-chart">
                  <span>INVENTORY ACTIVITY</span>
                  <div className="sw-preview-chart-bars">
                    {[35, 55, 42, 75, 48, 88, 62, 70, 95, 60, 78, 48].map(
                      (height, index) => (
                        <div key={index} style={{ height: `${height}%` }} />
                      )
                    )}
                  </div>
                  <div className="sw-preview-chart-labels">
                    <span>Mon</span><span>Wed</span><span>Fri</span><span>Sun</span>
                  </div>
                </div>

                <div className="sw-preview-alert">
                  <span>SMART RESTOCKING</span>
                  <div className="sw-preview-alert-icon">!</div>
                  <strong>Stock alerts</strong>
                  <p>Keep track of products that need attention.</p>
                  <small>View recommendations →</small>
                </div>
              </div>

              <div className="sw-preview-footer">
                <span><i /> Inventory synced</span>
                <span>Powered by StockWise AI ✦</span>
              </div>
            </div>
          </div>
        </section>

        <section className="sw-home-features" id="features">
          <div className="sw-home-section-heading">
            <span>BUILT FOR BETTER CONTROL</span>
            <h2>Everything you need to manage inventory.</h2>
            <p>One platform to organize your stock and understand your operations.</p>
          </div>

          <div className="sw-home-feature-grid">
            <article className="sw-home-feature">
              <div className="sw-feature-icon">▦</div>
              <h3>Inventory Management</h3>
              <p>Manage product details, quantities, categories and stock levels in one place.</p>
            </article>

            <article className="sw-home-feature">
              <div className="sw-feature-icon">⌂</div>
              <h3>Warehouse Management</h3>
              <p>Organize storage locations and keep your warehouse information accessible.</p>
            </article>

            <article className="sw-home-feature">
              <div className="sw-feature-icon">↔</div>
              <h3>Stock Tracking</h3>
              <p>Record incoming and outgoing stock and follow your inventory movements.</p>
            </article>

            <article className="sw-home-feature">
              <div className="sw-feature-icon">✦</div>
              <h3>AI Assistant</h3>
              <p>Ask questions about your inventory and get useful insights and recommendations.</p>
            </article>

            <article className="sw-home-feature">
              <div className="sw-feature-icon">⌁</div>
              <h3>Smart Restocking</h3>
              <p>Identify low-stock products and prioritize items that need replenishment.</p>
            </article>

            <article className="sw-home-feature">
              <div className="sw-feature-icon">▤</div>
              <h3>Reports & Analytics</h3>
              <p>Understand stock activity through reports, summaries and analytics.</p>
            </article>
          </div>
        </section>

        <section className="sw-home-how" id="how-it-works">
          <span>GET STARTED IN MINUTES</span>
          <h2>A simpler way to manage your stock.</h2>
          <div className="sw-home-steps">
            <div><strong>01</strong><h3>Create your workspace</h3><p>Set up a personal or company workspace.</p></div>
            <div><strong>02</strong><h3>Add your inventory</h3><p>Organize products and warehouses.</p></div>
            <div><strong>03</strong><h3>Manage with confidence</h3><p>Track stock and use insights to make decisions.</p></div>
          </div>
        </section>

        <section className="sw-home-cta" id="about">
          <span>TAKE CONTROL WITH STOCKWISE</span>
          <h2>Ready to make inventory management smarter?</h2>
          <p>Bring your products, warehouses and stock insights together.</p>
          <button
            className="sw-home-primary"
            onClick={() => {
              setShowLanding(false);
              setShowSignup(true);
            }}
          >
            Create Your Account <span>→</span>
          </button>
        </section>
      </main>

      <footer className="sw-home-footer">
        <a href="#" className="sw-home-brand">
          <span className="sw-home-brand-icon">S</span> STOCKWISE
        </a>
        <p>© 2026 StockWise. Inventory, simplified.</p>
        <button
          onClick={() => {
            setShowLanding(false);
            setShowSignup(false);
          }}
        >
          Sign In
        </button>
      </footer>
    </div>
  );
}

// Show Sign Up screen
if (!user && showSignup) {
  return (
    <div className="sw-auth-page sw-signup-page">
      <div className="sw-auth-glow sw-glow-one" />
      <div className="sw-auth-glow sw-glow-two" />

      <div className="sw-signup-layout">
        <section className="sw-signup-info">
<button
  type="button"
  className="sw-auth-logo sw-auth-home-link"
  onClick={() => {
    setShowLanding(true);
    setShowSignup(false);
    setLoginError('');
    setSignupError('');
    setSignupSuccess('');
  }}
>
  <span>✦</span> STOCKWISE
</button>

          <div className="sw-signup-intro">
            <span className="sw-eyebrow">GET STARTED WITH STOCKWISE</span>
            <h1>
              Take control of
              <span> your inventory.</span>
            </h1>
            <p>
              Everything you need to manage products, warehouses,
              stock movements and smarter restocking in one place.
            </p>
          </div>

          <div className="sw-benefit-list">
            <div className="sw-benefit">
              <span className="sw-benefit-icon">↗</span>
              <div>
                <h3>Smarter inventory management</h3>
                <p>Keep track of products and stock levels in real time.</p>
              </div>
            </div>

            <div className="sw-benefit">
              <span className="sw-benefit-icon">⌂</span>
              <div>
                <h3>Warehouse organization</h3>
                <p>Manage your warehouses and organize your inventory.</p>
              </div>
            </div>

            <div className="sw-benefit">
              <span className="sw-benefit-icon">✧</span>
              <div>
                <h3>AI-powered insights</h3>
                <p>Discover low stock and make smarter restocking decisions.</p>
              </div>
            </div>
          </div>

          <div className="sw-auth-bottom">
            © 2026 StockWise. Inventory, simplified.
          </div>
        </section>

        <section className="sw-signup-form-panel">
          <div className="sw-signup-form-heading">
            <span className="sw-eyebrow">CREATE YOUR ACCOUNT</span>
            <h2>Join StockWise</h2>
            <p>Set up your account and get started.</p>
          </div>

          <form className="sw-auth-form" onSubmit={handleSignup}>
            <label className="sw-field-label">Full name</label>
            <input
              className="sw-auth-input"
              type="text"
              value={signupName}
              onChange={(event) => setSignupName(event.target.value)}
              placeholder="Enter your full name"
              autoComplete="name"
              required
            />

            <label className="sw-field-label">Email address</label>
            <input
              className="sw-auth-input"
              type="email"
              value={signupEmail}
              onChange={(event) => setSignupEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />

            <label className="sw-field-label">Password</label>
            <input
              className="sw-auth-input"
              type="password"
              value={signupPassword}
              onChange={(event) => setSignupPassword(event.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
            />

            <label className="sw-field-label">Choose your workspace</label>
            <select
              className="sw-auth-input"
              value={workspaceType}
              onChange={(event) => setWorkspaceType(event.target.value)}
              required
            >
              <option value="personal">Create Personal Workspace</option>
              <option value="company">Create Company Workspace</option>
              <option value="join">Join Existing Company</option>
            </select>

            {workspaceType === 'company' && (
              <>
                <label className="sw-field-label">Company name</label>
                <input
                  className="sw-auth-input"
                  type="text"
                  value={workspaceName}
                  onChange={(event) => setWorkspaceName(event.target.value)}
                  placeholder="Enter your company name"
                  maxLength={100}
                  required
                />
              </>
            )}

            {workspaceType === 'join' && (
              <>
                <label className="sw-field-label">Invitation code</label>
                <input
                  className="sw-auth-input"
                  type="text"
                  value={invitationCode}
                  onChange={(event) =>
                    setInvitationCode(event.target.value.toUpperCase())
                  }
                  placeholder="Enter your invitation code"
                  required
                />
              </>
            )}

            {signupError && (
              <p className="sw-auth-error">{signupError}</p>
            )}

            {signupSuccess && (
              <p className="sw-auth-success">{signupSuccess}</p>
            )}

            <button
              type="submit"
              className="sw-auth-submit"
              disabled={signupLoading}
            >
              {signupLoading ? 'Creating account...' : 'Create Account'}
              <span>↗</span>
            </button>

            <p className="sw-auth-switch">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setShowSignup(false);
                  setSignupError('');
                  setSignupSuccess('');
                }}
              >
                Sign in
              </button>
            </p>
          </form>
        </section>
      </div>
    </div>
  );
}

// Show login screen when the user is not authenticated
if (!user) {
  return (
    <div className="sw-auth-page sw-login-page">
      <div className="sw-auth-glow sw-login-glow-one" />
      <div className="sw-auth-glow sw-login-glow-two" />
      <div className="sw-auth-glow sw-login-glow-three" />

      <header className="sw-login-header">
<button
  type="button"
  className="sw-auth-logo sw-auth-home-link"
  onClick={() => {
    setShowLanding(true);
    setShowSignup(false);
    setLoginError('');
    setSignupError('');
    setSignupSuccess('');
  }}
>
  <span>✦</span> STOCKWISE
</button>
        <span className="sw-login-header-note">
          INVENTORY MANAGEMENT PLATFORM
        </span>
      </header>

      <main className="sw-login-main">
        <div className="sw-login-card">
          <div className="sw-login-brand-icon">✦</div>

          <span className="sw-eyebrow">WELCOME BACK</span>
          <h1>Sign In</h1>
          <p className="sw-login-description">
            Access your workspace and take control of your inventory.
          </p>

          <form className="sw-auth-form" onSubmit={handleLogin}>
            <label className="sw-field-label">Email address</label>
            <input
              className="sw-auth-input"
              type="email"
              value={loginEmail}
              onChange={(event) => setLoginEmail(event.target.value)}
              placeholder="Enter your email"
              autoComplete="username"
              required
            />

            <label className="sw-field-label">Password</label>
            <input
              className="sw-auth-input"
              type="password"
              value={loginPassword}
              onChange={(event) => setLoginPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />

            <div className="sw-login-forgot">
              <span>Secure access to your workspace</span>
            </div>

            {loginError && (
              <p className="sw-auth-error">{loginError}</p>
            )}

            <button
              type="submit"
              className="sw-auth-submit"
              disabled={loginLoading}
            >
              {loginLoading ? 'Signing in...' : 'Sign In'}
              <span>↗</span>
            </button>
          </form>

          <div className="sw-auth-divider">
            <span>NEW TO STOCKWISE?</span>
          </div>

          <p className="sw-auth-switch">
            Don't have an account?{' '}
            <button
              type="button"
              onClick={() => {
                setShowSignup(true);
                setLoginError('');
              }}
            >
              Create an account
            </button>
          </p>
        </div>

        <p className="sw-login-footer">
          © 2026 StockWise · Smarter inventory. Better decisions.
        </p>
      </main>
    </div>
  );
}

  const displayName = user.name || user.email || 'StockWise User';
  const displayRole = user.role === 'admin' ? 'Administrator' : 'Staff';
  const displayWorkspaceName = user.organization?.name || 'Personal Workspace';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">S</div>
          <div>
            <div className="brand-name">StockWise<span>.</span></div>
            <div className="brand-caption">INVENTORY INTELLIGENCE</div>
          </div>
        </div>

<div className="workspace-label">WORKSPACE</div>
<div className="workspace-card">
  <div className="workspace-avatar">{initials}</div>
  <div className="workspace-info">
    <strong>{displayWorkspaceName}</strong>
    <span>{displayName} · {displayRole}</span>
  </div>
  <span className="workspace-chevron">⌄</span>
</div>
        <div className="nav-label">MENU</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              key={item.label}
              className={`nav-item ${activePage === item.label ? 'active' : ''}`}
              onClick={() => setActivePage(item.label)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.label === 'Inventory' && (
                <span className="nav-count">{products.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">✦</div>
            <strong>Need a hand?</strong>
            <p>Explore tips to manage your inventory smarter.</p>
            <button onClick={() => setActivePage('Analytics')}>
              Explore insights ↗
            </button>
          </div>


<div className="profile">
  <div className="profile-avatar">{initials}</div>

  <div className="profile-info">
    <strong>{displayName}</strong>
    <span>{displayRole}</span>
  </div>

  <button
    type="button"
    className="logout-button"
    onClick={handleLogout}
  >
    ↪ Logout
  </button>
</div>

        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{activePage}</strong>
          </div>

          <div className="topbar-actions">
            <div className="system-status">
              <span className="status-dot"></span> All systems normal
            </div>
            <div className="notification-wrapper">
  <button
    type="button"
    className="icon-button"
    aria-label="Notifications"
    onClick={() => {
      const nextState = !showNotifications;
      setShowNotifications(nextState);

      if (nextState) {
        loadNotifications();
      }
    }}
  >
    ♧
    <i></i>
    {unreadCount > 0 && (
      <span className="notification-badge">
        {unreadCount > 99 ? '99+' : unreadCount}
      </span>
    )}
  </button>

{showNotifications && (
  <div className="notification-dropdown">
    <div className="notification-header">
      <strong>Notifications</strong>
      {unreadCount > 0 && (
        <button type="button" onClick={handleMarkAllNotificationsRead}>
          Mark all as read
        </button>
      )}
    </div>

    {notificationsLoading ? (
      <div className="notification-empty">Loading notifications...</div>
    ) : notifications.length === 0 ? (
      <div className="notification-empty">You're all caught up!</div>
    ) : (
      <div className="notification-list">
        {notifications.map((notification) => (
          <button
            type="button"
            key={notification._id}
            className={`notification-item ${notification.isRead ? '' : 'unread'}`}
            onClick={() => {
              if (!notification.isRead) {
                handleMarkNotificationRead(notification._id);
              }
            }}
          >
            <div className="notification-item-top">
              <strong>{notification.resourceName}</strong>
              {!notification.isRead && (
                <span className="notification-unread-dot"></span>
              )}
            </div>
            <p>{notification.message}</p>
            <small>
              {notification.actor?.name || 'A team member'} ·{' '}
              {notification.createdAt
                ? new Date(notification.createdAt).toLocaleString()
                : ''}
            </small>
          </button>
        ))}
      </div>
    )}
  </div>
)}
</div>
            <div className="topbar-avatar">{initials}</div>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
<div className="eyebrow">
  {new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).toUpperCase()}
</div>
              <h1>
                {activePage === 'Overview' ? 'Good evening' : activePage}
                <span className="heading-period">.</span>
              </h1>
              <p>
                {activePage === 'Overview'
                  ? 'Here’s what’s happening with your inventory today.'
                  : `Stay on top of your ${activePage.toLowerCase()} and keep your store running smoothly.`}
              </p>
            </div>

            <div className="heading-actions">
              <button
                className="secondary-button"
                onClick={() => setActivePage('Transactions')}
              >
                ↻ Activity
              </button>
              <button
                className="primary-button"
                onClick={() => setShowModal(true)}
              >
                ＋ Add product
              </button>
            </div>
          </div>

          {activePage === 'Overview' && (
            <>
            {user.organization?.type === 'personal' && (
  <section className="panel" style={{ marginBottom: '24px', padding: '24px' }}>
    <h2>Join a Company Workspace</h2>
    <p>Have an invitation code? Enter it to join an existing company.</p>

    <form onSubmit={handleJoinCompany}>
      <input
        type="text"
        value={joinInvitationCode}
        onChange={(event) => setJoinInvitationCode(event.target.value)}
        placeholder="Enter company invitation code"
        required
        style={{
          padding: '12px',
          width: '100%',
          maxWidth: '400px',
          marginBottom: '12px',
          border: '1px solid #ddd',
          borderRadius: '8px',
        }}
      />

      <br />

      <button
        type="submit"
        disabled={joinCompanyLoading}
        className="primary-button"
      >
        {joinCompanyLoading ? 'Joining...' : 'Join Company'}
      </button>
    </form>

    {joinCompanyError && (
      <p style={{ color: '#dc2626' }}>{joinCompanyError}</p>
    )}

    {joinCompanySuccess && (
      <p style={{ color: '#15803d' }}>{joinCompanySuccess}</p>
    )}
  </section>
)}
              <section className="metrics-grid">
                <MetricCard
  label="Total products"
  value={dashboardStats?.totalProducts ?? products.length}
  detail="Unique items in catalogue"
  icon="▤"
  tone="violet"
/>

<MetricCard
  label="Inventory value"
  value={formatMoney(inventoryValue)}
  detail="Based on current unit prices"
  icon="₹"
  tone="green"
/>

<MetricCard
  label="Units in stock"
  value={(dashboardStats?.totalStockQuantity ?? totalUnits).toLocaleString('en-IN')}
  detail="Across all products"
  icon="▦"
  tone="blue"
/>

<MetricCard
  label="Need attention"
  value={(dashboardStats?.lowStockProducts ?? lowStock) + (dashboardStats?.outOfStockProducts ?? outOfStock)}
  detail={
  <>
    <span className="attention-low">
      {dashboardStats?.lowStockProducts ?? lowStock} low stock
    </span>
    {" · "}
    <span className="attention-out">
      {dashboardStats?.outOfStockProducts ?? outOfStock} out of stock
    </span>
  </>
}
  icon="!"
  tone="amber"
  className="attention-metric"
/>
              </section>

              <section className="dashboard-grid">
                <div className="panel stock-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Inventory overview</h2>
                      <p>A snapshot of your stock health</p>
                    </div>
                    <span className="period-select">All products⌄</span>
                  </div>

                  <div className="stock-overview">
                    <div className="donut-wrap">
<div
  className="donut-chart"
  style={{
    background: `conic-gradient(
      #55c6a3 0% ${products.length ? (products.filter((p) => getStatus(p) === 'In stock').length / products.length) * 100 : 0}%,
      #e9b85f ${products.length ? (products.filter((p) => getStatus(p) === 'In stock').length / products.length) * 100 : 0}% ${products.length ? ((products.filter((p) => getStatus(p) === 'In stock').length + lowStock) / products.length) * 100 : 0}%,
      #e58d83 ${products.length ? ((products.filter((p) => getStatus(p) === 'In stock').length + lowStock) / products.length) * 100 : 0}% 100%
    )`,
  }}
>
  <div className="donut-center">
    <strong>{products.length}</strong>
    <span>Products</span>
  </div>
</div>
                    </div>

                    <div className="legend">
                      <Legend color="green" label="In stock" value={products.filter((p) => getStatus(p) === 'In stock').length} />
                      <Legend color="amber" label="Low stock" value={lowStock} />
                      <Legend color="red" label="Out of stock" value={outOfStock} />
                    </div>
                  </div>

                  <div className="panel-footnote">
                    <span className="footnote-dot"></span>
                    Stock levels are calculated using your reorder thresholds.
                  </div>
                </div>

                <div className="panel attention-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Attention needed</h2>
                      <p>Products that may need a restock</p>
                    </div>
                    <span className="attention-count">{lowStock + outOfStock}</span>
                  </div>

                  <div className="attention-list">
                    {products.filter((p) => getStatus(p) !== 'In stock').length === 0 && (
                      <p className="empty-note">Everything looks good!</p>
                    )}

                    {products
                      .filter((p) => getStatus(p) !== 'In stock')
                      .slice(0, 4)
                      .map((product) => (
                        <div className="attention-item" key={product.id}>
                          <div className="product-icon small">{product.icon}</div>
                          <div className="attention-product">
                            <strong>{product.name}</strong>
                            <span>{product.sku}</span>
                          </div>
                          <div className="attention-qty">
                            <strong>{product.quantity}</strong>
                            <span>left</span>
                          </div>
                          <StatusBadge status={getStatus(product)} />
                        </div>
                      ))}
                  </div>

                  <button
                    className="text-link"
                    onClick={() => {
                      setActivePage('Inventory');
                      setFilter('Low stock');
                    }}
                  >
                    View inventory alerts ↗
                  </button>
                </div>
              </section>

              <ProductTable
                products={filteredProducts.slice(0, 5)}
                warehouses={warehouses}
                search={search}
                setSearch={setSearch}
                filter={filter}
                setFilter={setFilter}
                changeStock={changeStock}
                onEdit={openEdit}
                onDelete={deleteProduct}
                onViewAll={() => setActivePage('Inventory')}
                compact
              />
            </>
          )}

          {activePage === 'Inventory' && (
            <ProductTable
              products={filteredProducts}
              warehouses={warehouses}
              search={search}
              setSearch={setSearch}
              filter={filter}
              setFilter={setFilter}
              changeStock={changeStock}
              onEdit={openEdit}
              onDelete={deleteProduct}
              onViewAll={() => setShowModal(true)}
            />
          )}

{activePage === 'Warehouses' && (
<WarehouseTable
  warehouses={warehouses}
  currentUserId={user.id}
  canManageWarehouses={user.role === 'admin'}
    onAdd={() => {
      setEditingWarehouse(null);
      setShowWarehouseModal(true);
    }}
    onEdit={(warehouse) => {
      setEditingWarehouse(warehouse);
      setShowWarehouseModal(true);
    }}
    onDelete={async (warehouse) => {
      const confirmed = window.confirm(
        `Are you sure you want to delete ${warehouse.name}?`
      );

      if (!confirmed) return;

      try {
        await deleteWarehouse(warehouse._id);

        setWarehouses((current) =>
          current.filter((item) => item._id !== warehouse._id)
        );
      } catch (error) {
        alert(error.message || 'Failed to delete warehouse.');
      }
    }}
  />
)}


{activePage === 'Transactions' && (
  <div className="panel transactions-panel" style={{ padding: '24px' }}>
    <div className="panel-heading">
      <div>
        <h2>Stock Movement History</h2>
        <p>Track all stock additions and reductions.</p>
      </div>
    </div>

    {transactions.length === 0 ? (
      <p style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
        No transactions found.
      </p>
    ) : (
      <div style={{ overflowX: 'auto' }}>
        <table className="transactions-table" style={{
          width: '100%',
          borderCollapse: 'collapse',
          color: '#1f2937',
          backgroundColor: '#ffffff'
        }}>
          <thead>
            <tr>
              {['Product', 'Movement Type', 'Quantity', 'Date'].map((heading) => (
                <th
                  key={heading}
                  style={{
                    padding: '14px',
                    textAlign: 'left',
                    borderBottom: '1px solid #e5e7eb',
                    color: '#111827'
                  }}
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {transactions.map((transaction) => (
              <tr key={transaction.id}>
                <td style={{ padding: '14px', borderBottom: '1px solid #e5e7eb' }}>
                  {transaction.product}
                </td>
                <td style={{ padding: '14px', borderBottom: '1px solid #e5e7eb' }}>
                  <span style={{
                    color: transaction.type === 'Stock in' ? '#15803d' : '#dc2626',
                    fontWeight: 600
                  }}>
                    {transaction.type}
                  </span>
                </td>
                <td style={{ padding: '14px', borderBottom: '1px solid #e5e7eb' }}>
                  {transaction.quantity}
                </td>
                <td style={{ padding: '14px', borderBottom: '1px solid #e5e7eb' }}>
                  {transaction.date}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </div>
)}

          {activePage === 'Invitations' &&
            user?.role === 'admin' &&
            user?.organization?.type === 'company' && (
              <div className="panel invitations-panel" style={{ padding: '24px' }}>
                <div className="panel-heading">
                  <div>
                    <h2>Company Invitations</h2>
                    <p>
                      Create invitation codes to let staff join your company workspace.
                    </p>
                  </div>
                </div>

<form onSubmit={handleCreateInvitation}>
  <div style={{
    display: 'flex',
    gap: '16px',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: '20px'
  }}>
    <p style={{ color: '#55c6a3', margin: 0 }}>
      No expiry · Unlimited members
    </p>

    <button
      type="submit"
      className="primary-button"
      disabled={invitationLoading}
    >
      {invitationLoading ? 'Please wait...' : '+ Create invitation'}
    </button>
  </div>
</form>

                {invitationError && (
                  <p style={{ color: '#dc2626', marginTop: '16px' }}>
                    {invitationError}
                  </p>
                )}

                {invitationSuccess && (
                  <p style={{ color: '#16a34a', marginTop: '16px' }}>
                    {invitationSuccess}
                  </p>
                )}

                {newInvitationCode && (
                  <div style={{
                    marginTop: '20px',
                    padding: '16px',
                    border: '1px solid #16a34a',
                    borderRadius: '10px'
                  }}>
                    <strong>New invitation code</strong>
                    <p style={{ fontSize: '20px', fontWeight: 'bold' }}>
                      {newInvitationCode}
                    </p>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(newInvitationCode);
                          alert('Invitation code copied!');
                        } catch {
                          alert('Could not copy automatically. Please copy the code manually.');
                        }
                      }}
                    >
                      Copy code
                    </button>
                    <p>
                      Save this code now. It will not be shown again.
                    </p>
                  </div>
                )}

                <div style={{ marginTop: '30px' }}>
                  <h2 style={{ color: '#ffffff' }}>Invitation history</h2>

                  {invitationLoading && invitations.length === 0 ? (
                    <p>Loading invitations...</p>
                  ) : invitations.length === 0 ? (
                    <p>No invitations created yet.</p>
                  ) : (
                    <div style={{ overflowX: 'auto' }}>
                      <table className="invitations-table" style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        marginTop: '16px',
                        color: '#1f2937',
                        backgroundColor: '#ffffff'
                      }}>
                        <thead>
                          <tr>
<th style={{ textAlign: 'left', padding: '12px' }}>Created</th>
<th style={{ textAlign: 'left', padding: '12px' }}>Expires</th>
<th style={{ textAlign: 'left', padding: '12px' }}>Uses</th>
<th style={{ textAlign: 'left', padding: '12px' }}>Status</th>
<th style={{ textAlign: 'left', padding: '12px' }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {invitations.map((invitation) => {
const status = invitation.revoked ? 'Revoked' : 'Active';

                            return (
                              <tr key={invitation._id || invitation.id}>
                                <td style={{ padding: '12px', color: '#111827' }}>
                                  {new Date(invitation.createdAt).toLocaleDateString()}
                                </td>
<td style={{ padding: '12px' }}>
  Never
</td>
<td style={{ padding: '12px' }}>
  {invitation.usedCount || 0} / Unlimited
</td>
                                <td style={{ padding: '12px' }}>{status}</td>
                                <td style={{ padding: '12px' }}>
<div style={{
  display: 'flex',
  gap: '8px',
  flexWrap: 'wrap'
}}>
  {status === 'Active' && (
    <button
      type="button"
      className="secondary-button"
      disabled={invitationLoading}
      onClick={() =>
        handleRevokeInvitation(
          invitation._id || invitation.id
        )
      }
    >
      Revoke
    </button>
  )}

  <button
    type="button"
    className="secondary-button"
    disabled={invitationLoading}
    onClick={() =>
      handleDeleteInvitation(
        invitation._id || invitation.id
      )
    }
    style={{
      color: '#e58d83',
      borderColor: '#874d4b'
    }}
  >
    Delete
  </button>
</div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

{activePage === 'Members' &&
  user?.role === 'admin' &&
  user?.organization?.type === 'company' && (
    <div className="panel" style={{ padding: '24px' }}>
      <div className="panel-heading">
        <div>
          <h2>Company Members</h2>
          <p>View and manage users who belong to your company workspace.</p>
        </div>
      </div>

      {membersError && (
        <p style={{ color: '#dc2626', marginTop: '16px' }}>
          {membersError}
        </p>
      )}

      {membersSuccess && (
        <p style={{ color: '#16a34a', marginTop: '16px' }}>
          {membersSuccess}
        </p>
      )}

      {membersLoading && companyMembers.length === 0 ? (
        <p>Loading company members...</p>
      ) : companyMembers.length === 0 ? (
        <p>No members found in this company.</p>
      ) : (
        <div style={{ overflowX: 'auto', marginTop: '20px' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              textAlign: 'left',
            }}
          >
            <thead>
              <tr>
                <th style={{ padding: '12px' }}>Name</th>
                <th style={{ padding: '12px' }}>Email</th>
                <th style={{ padding: '12px' }}>Role</th>
                <th style={{ padding: '12px' }}>Action</th>
              </tr>
            </thead>

            <tbody>
              {companyMembers.map((member) => (
                <tr key={member._id}>
                  <td style={{ padding: '12px' }}>{member.name}</td>
                  <td style={{ padding: '12px' }}>{member.email}</td>
                  <td style={{ padding: '12px' }}>
                    {member.role === 'admin' ? 'Admin' : 'Staff'}
                  </td>
                  <td style={{ padding: '12px' }}>
                    {member.role === 'staff' && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(member)}
                        disabled={membersLoading}
                        style={{
                          background: '#dc2626',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '8px 12px',
                          cursor: membersLoading ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Remove
                      </button>
                    )}
                    {member.role === 'admin' && (
                      <span>Company Owner</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )}

{activePage === 'Analytics' && (
  <section className="analytics-grid">

    {/* STOCK DISTRIBUTION */}
    <div className="panel analytics-card">
      <div className="panel-heading">
        <div>
          <h2>Stock distribution</h2>
          <p>Current quantity by product</p>
        </div>
      </div>

      <div className="bar-chart">
        {(inventoryReport?.products ?? []).map((product) => (
          <div className="bar-column" key={product._id}>
            <strong>{product.quantity}</strong>

            <div className="bar-track">
              <div
                className={`bar-fill ${
  product.category === 'Electronics'
    ? 'category-electronics'
    : product.category === 'Home & Living'
    ? 'category-home'
    : product.category === 'Accessories'
    ? 'category-accessories'
    : product.category === 'Office Supplies'
    ? 'category-office'
    : 'category-other'
}`}
                style={{
                  height: `${Math.max(
                    4,
                    (product.quantity /
                      Math.max(inventoryReport?.totalStockQuantity ?? 0, 1)) *
                      100
                  )}%`,
                }}
              ></div>
            </div>

            <span>{product.name.split(' ')[0]}</span>
          </div>
        ))}
      </div>
    </div>

    {/* INVENTORY SUMMARY */}
    <div className="panel analytics-card">
      <div className="panel-heading">
        <div>
          <h2>Inventory summary</h2>
          <p>At a glance</p>
        </div>
      </div>

      <div className="summary-line">
        <span>Total inventory value</span>
        <strong>
          {formatMoney(inventoryReport?.totalStockValue ?? inventoryValue)}
        </strong>
      </div>

      <div className="summary-line">
        <span>Total units</span>
        <strong>
          {inventoryReport?.totalStockQuantity ?? totalUnits}
        </strong>
      </div>

      <div className="summary-line">
        <span>Low-stock products</span>
        <strong>
          {dashboardStats?.lowStockProducts ?? lowStock}
        </strong>
      </div>

      <div className="summary-line">
        <span>Out-of-stock products</span>
        <strong>
          {dashboardStats?.outOfStockProducts ?? outOfStock}
        </strong>
      </div>

      <div className="summary-note">
        Insights are based on live inventory data from MongoDB.
      </div>
    </div>

  </section>
)}


{activePage === 'Reports' && (
  <section className="reports-page">
    <div className="panel">

<div className="panel-heading">
  <div>
    <h2>Inventory report</h2>
    <p>Current inventory position and stock valuation</p>
  </div>

  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
    <button type="button" className="secondary-button" onClick={exportInventoryCsv}>
      Export CSV
    </button>
    <button type="button" className="secondary-button" onClick={exportInventoryPdf}>
      Export PDF
    </button>
  </div>
</div>

      <div className="report-summary-grid">
        <div className="summary-line">
          <span>Total products</span>
          <strong>{inventoryReport?.totalProducts ?? 0}</strong>
        </div>
        <div className="summary-line">
          <span>Total stock units</span>
          <strong>{inventoryReport?.totalStockQuantity ?? 0}</strong>
        </div>
        <div className="summary-line">
          <span>Total stock value</span>
          <strong>{formatMoney(inventoryReport?.totalStockValue ?? 0)}</strong>
        </div>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Category</th>
              <th>Warehouse</th>
              <th>Quantity</th>
              <th>Unit price</th>
              <th>Stock value</th>
            </tr>
          </thead>
          <tbody>
            {(inventoryReport?.products ?? []).map((product) => (
              <tr key={product._id}>
                <td>{product.name}</td>
                <td>{product.sku}</td>
                <td>{product.category}</td>
                <td>{product.warehouse?.name ?? 'Not assigned'}</td>
                <td>{product.quantity}</td>
                <td>{formatMoney(product.price)}</td>
                <td>{formatMoney(product.price * product.quantity)}</td>
              </tr>
            ))}
            {!(inventoryReport?.products ?? []).length && (
              <tr><td colSpan="7">No inventory products found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>

    <div className="panel">
<div className="panel-heading">
  <div>
    <h2>Low-stock report</h2>
    <p>Products at or below their minimum stock threshold (excluding zero stock)</p>
  </div>

  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
    <strong>{lowStockReport?.length ?? 0} products</strong>

    <button
      type="button"
      className="secondary-button"
      onClick={exportLowStockCsv}
    >
      Export CSV
    </button>

    <button
      type="button"
      className="secondary-button"
      onClick={exportLowStockPdf}
    >
      Export PDF
    </button>
  </div>
</div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Warehouse</th>
              <th>Current stock</th>
              <th>Minimum level</th>
              <th>Shortage</th>
            </tr>
          </thead>
          <tbody>
            {(lowStockReport ?? []).map((product) => (
              <tr key={product._id}>
                <td>{product.name}</td>
                <td>{product.sku}</td>
                <td>{product.warehouse?.name ?? 'Not assigned'}</td>
                <td>{product.quantity}</td>
                <td>{product.minimumStockLevel}</td>
                <td>{Math.max(0, product.minimumStockLevel - product.quantity)}</td>
              </tr>
            ))}
            {!(lowStockReport ?? []).length && (
              <tr><td colSpan="6">No low-stock products found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>

    <div className="panel">
<div className="panel-heading">
  <div>
    <h2>Stock movement report</h2>
    <p>Incoming and outgoing stock transaction history</p>
  </div>

  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
    <button
      type="button"
      className="secondary-button"
      onClick={exportStockMovementsCsv}
    >
      Export CSV
    </button>

    <button
      type="button"
      className="secondary-button"
      onClick={exportStockMovementsPdf}
    >
      Export PDF
    </button>
  </div>
</div>

      <div className="report-summary-grid">
        <div className="summary-line">
          <span>Total movements</span>
          <strong>{stockMovementReport?.totalMovements ?? 0}</strong>
        </div>
        <div className="summary-line">
          <span>Total stock in</span>
          <strong>{stockMovementReport?.totalStockIn ?? 0}</strong>
        </div>
        <div className="summary-line">
          <span>Total stock out</span>
          <strong>{stockMovementReport?.totalStockOut ?? 0}</strong>
        </div>
      </div>

<div
  className="table-wrapper stock-movement-scroll"
  ref={movementScrollRef}
  onScroll={(event) => {
    const element = event.currentTarget;
    const distanceFromBottom =
      element.scrollHeight -
      element.scrollTop -
      element.clientHeight;

    if (distanceFromBottom < 80) {
      loadMoreStockMovements();
    }
  }}
  onWheel={(event) => {
    const element = event.currentTarget;
    const distanceFromBottom =
      element.scrollHeight -
      element.scrollTop -
      element.clientHeight;

    if (event.deltaY > 0 && distanceFromBottom < 80) {
      loadMoreStockMovements();
    }
  }}
>
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Movement type</th>
              <th>Quantity</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {(stockMovementReport?.movements ?? []).map((movement) => (
              <tr key={movement._id}>
                <td>{movement.product?.name ?? 'Deleted product'}</td>
                <td>{movement.product?.sku ?? '—'}</td>
                <td>{movement.type}</td>
                <td>{movement.quantity}</td>
                <td>
                  {movement.createdAt
                    ? new Date(movement.createdAt).toLocaleString()
                    : '—'}
                </td>
              </tr>
            ))}
                        {loadingMoreMovements && (
              <tr>
                <td colSpan="5">Loading more movements...</td>
              </tr>
            )}

            {!loadingMoreMovements &&
              !stockMovementHasMore &&
              (stockMovementReport?.movements ?? []).length > 0 && (
                <tr>
                  <td colSpan="5">All movements loaded.</td>
                </tr>
              )}
            {!(stockMovementReport?.movements ?? []).length && (
              <tr><td colSpan="5">No stock movements found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>

    {/* SMART RESTOCKING PRIORITY */}
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h2>✦ Smart Restocking</h2>
          <p>Products ranked by stock urgency and shortage</p>
        </div>
      </div>

      {(() => {
        const restockProducts = (inventoryReport?.products ?? [])
          .filter(
            (product) =>
              product.quantity <= product.minimumStockLevel
          )
          .map((product) => ({
            ...product,
            shortage: Math.max(
              0,
              product.minimumStockLevel - product.quantity
            ),
            stockRatio:
              product.minimumStockLevel > 0
                ? product.quantity / product.minimumStockLevel
                : 1
          }))
          .sort((a, b) => {
            if (a.quantity === 0 && b.quantity !== 0) return -1;
            if (b.quantity === 0 && a.quantity !== 0) return 1;

            return (
              a.stockRatio - b.stockRatio ||
              b.shortage - a.shortage
            );
          });

        return (
          <>
            <div className="report-summary-grid">
              <div className="summary-line">
                <span>Products requiring attention</span>
                <strong>{restockProducts.length}</strong>
              </div>
              <div className="summary-line">
                <span>Out of stock</span>
                <strong>
                  {restockProducts.filter(
                    (product) => product.quantity === 0
                  ).length}
                </strong>
              </div>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Priority</th>
                    <th>Product</th>
                    <th>Warehouse</th>
                    <th>Current stock</th>
                    <th>Minimum level</th>
                    <th>Suggested reorder</th>
                  </tr>
                </thead>
                <tbody>
                  {restockProducts.map((product, index) => (
                    <tr key={product._id}>
                      <td>
                        {product.quantity === 0
                          ? 'Critical'
                          : index === 0
                          ? 'High'
                          : 'Medium'}
                      </td>
                      <td>{product.name}</td>
                      <td>
                        {product.warehouse?.name ?? 'Not assigned'}
                      </td>
                      <td>{product.quantity} units</td>
                      <td>{product.minimumStockLevel} units</td>
                      <td>{product.shortage} units</td>
                    </tr>
                  ))}

                  {!restockProducts.length && (
                    <tr>
                      <td colSpan="6">
                        All products currently meet their minimum stock levels.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="summary-note">
              Recommendations are based on current stock levels and
              minimum stock thresholds. They do not automatically
              change inventory.
            </div>
          </>
        );
      })()}
    </div>

    {reportsLoading && <p>Loading reports...</p>}
    {reportsError && <p className="error-message">{reportsError}</p>}
  </section>
)}
{activePage === 'Audit Logs' && (
  <section className="reports-page">
    <div className="panel">
      <div className="panel-heading">
        <div>
          <h2>Audit Logs</h2>
          <p>Track activity and changes made in your workspace</p>
        </div>
        <button
          className="secondary-button"
          onClick={() => setAuditLogsRefresh((prev) => prev + 1)}
        >
          Refresh
        </button>
      </div>

      {auditLogsLoading && <p>Loading audit logs...</p>}

      {auditLogsError && (
        <p className="error-message">{auditLogsError}</p>
      )}

      {!auditLogsLoading && !auditLogsError && (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>User</th>
                <th>Action</th>
                <th>Item</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr key={log._id}>
                  <td>
                    {log.createdAt
                      ? new Date(log.createdAt).toLocaleString()
                      : '-'}
                  </td>
                  <td>
                    {log.performedBy?.name || 'Unknown'}
                    <br />
                    <small>{log.performedByRole}</small>
                  </td>
                  <td>{log.action?.replace(/_/g, ' ')}</td>
                  <td>
                    <strong>{log.entityName}</strong>
                    <br />
                    <small>{log.entityType}</small>
                  </td>
                  <td>
                    {log.details
                      ? Object.entries(log.details)
                          .map(([key, value]) =>
                            `${key}: ${
                              typeof value === 'object'
                                ? JSON.stringify(value)
                                : value
                            }`
                          )
                          .join(' | ')
                      : '-'}
                  </td>
                </tr>
              ))}

              {auditLogs.length === 0 && (
                <tr>
                  <td colSpan="5">No audit activity found yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  </section>
)}
{activePage === 'AI Assistant' && (
  <section className="ai-assistant-page">
    <div className="panel ai-chat-panel">
      <div className="panel-heading">
        <div>
          <h2>✦ StockWise AI</h2>
          <p>Your intelligent inventory management assistant</p>
        </div>
        <div className="ai-header-actions">
  <span className="ai-status">● AI Online</span>

  <button
    type="button"
    className="ai-clear-button"
    onClick={handleClearAIChat}
    disabled={aiLoading || aiMessages.length <= 1}
  >
    Clear Chat
  </button>
</div>
      </div>

      <div className="ai-welcome">
        <h3>How can I help you today?</h3>
        <p>
          Ask questions about your inventory, stock levels,
          warehouses, demand, and restocking.
        </p>
      </div>

      <div className="ai-suggestions">
        {[
          'How many products do I have?',
          'Which products are low on stock?',
          'Which products should I restock first?',
          'Analyze my warehouse inventory',
          'Give me an inventory summary'
        ].map((question) => (
          <button
            key={question}
            type="button"
            className="ai-suggestion"
            disabled={aiLoading}
            onClick={() => handleAskStockWiseAI(question)}
          >
            ✦ {question}
          </button>
        ))}
      </div>

      <div className="ai-messages">
        {aiMessages.map((message, index) => (
          <div
            key={index}
            className={`ai-message ${
              message.role === 'user'
                ? 'ai-user-message'
                : 'ai-assistant-message'
            }`}
          >
            <div className="ai-message-label">
              {message.role === 'user' ? 'You' : '✦ StockWise AI'}
            </div>
<div className="ai-message-content">
  <ReactMarkdown>
  {message.content.replace(/\\\|/g, '|')}
</ReactMarkdown>
</div>
          </div>
        ))}
<div ref={aiMessagesEndRef} />
{aiLoading && (
  <div className="ai-message ai-assistant-message">
    <div className="ai-message-label">✦ StockWise AI</div>

    <div className="ai-typing">
      <span></span>
      <span></span>
      <span></span>
    </div>
  </div>
)}

        {aiError && (
          <div className="error-message">
            {aiError}
          </div>
        )}
      </div>

      <form
        className="ai-input-area"
        onSubmit={(event) => {
          event.preventDefault();
          handleAskStockWiseAI();
        }}
      >
        <input
          type="text"
          value={aiQuestion}
          onChange={(event) => setAiQuestion(event.target.value)}
          placeholder="Ask StockWise AI anything about your inventory..."
          disabled={aiLoading}
        />
        <button
          type="submit"
          disabled={aiLoading || !aiQuestion.trim()}
        >
          {aiLoading ? 'Thinking...' : 'Send ✦'}
        </button>
      </form>

      <div className="ai-disclaimer">
        AI recommendations are advisory only. Inventory changes
        must be performed manually.
      </div>
    </div>
  </section>
)}

          <footer className="footer">
            <span>© 2026 StockWise</span>
            <span>Inventory, made intelligent. <b>✦</b></span>
          </footer>
        </div>
      </main>

      {/* ADD PRODUCT MODAL */}
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">YOUR CATALOGUE</span>
                <h2>Add a product</h2>
                <p>Enter the details to add a new item to your inventory.</p>
              </div>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>

            <form onSubmit={addProduct}>
              <label>
                Product name
                <input
                  required
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  placeholder="e.g. Wireless Mouse"
                />
              </label>

              <label>
                SKU / Product code
                <input
                  required
                  value={newProduct.sku}
                  onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
                  placeholder="e.g. WM-1024"
                />
              </label>

              <label>
                Category
                <select
                  value={newProduct.category}
                  onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                >
                  <option>Electronics</option>
                  <option>Home & Living</option>
                  <option>Accessories</option>
                  <option>Office Supplies</option>
                  <option>Other</option>
                </select>
              </label>

              <div className="form-row">
                <label>
                  Quantity
                  <input
                    required
                    min="0"
                    type="number"
                    value={newProduct.quantity}
                    onChange={(e) => setNewProduct({ ...newProduct, quantity: e.target.value })}
                    placeholder="0"
                  />
                </label>

                <label>
                  Unit price (₹)
                  <input
                    required
                    min="0"
                    type="number"
                    value={newProduct.price}
                    onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                    placeholder="0"
                  />
                </label>
              </div>

<label>
  Assign warehouse
  <select
    value={newProduct.warehouse}
    onChange={(e) =>
      setNewProduct({
        ...newProduct,
        warehouse: e.target.value,
      })
    }
  >
    <option value="">No warehouse assigned</option>

    {warehouses.map((warehouse) => (
      <option key={warehouse._id} value={warehouse._id}>
        {warehouse.name} - {warehouse.location}
      </option>
    ))}
  </select>
</label>

              <label>
                Low-stock alert threshold
                <input
                  required
                  min="0"
                  type="number"
                  value={newProduct.threshold}
                  onChange={(e) => setNewProduct({ ...newProduct, threshold: e.target.value })}
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  Add product →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PRODUCT MODAL */}
      {showEditModal && editingProduct && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setShowEditModal(false);
            setEditingProduct(null);
          }}
        >
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <span className="eyebrow">UPDATE CATALOGUE</span>
                <h2>Edit product</h2>
                <p>Make changes to your product details.</p>
              </div>
              <button
                className="modal-close"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingProduct(null);
                }}
              >
                ×
              </button>
            </div>

            <form onSubmit={saveEdit}>
              <label>
                Product name
                <input
                  required
                  value={editingProduct.name}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, name: e.target.value })
                  }
                  placeholder="Product name"
                />
              </label>

              <label>
                SKU / Product code
                <input
                  required
                  value={editingProduct.sku}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, sku: e.target.value })
                  }
                  placeholder="Product code"
                />
              </label>

              <label>
                Category
                <select
                  value={editingProduct.category}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, category: e.target.value })
                  }
                >
                  <option>Electronics</option>
                  <option>Home & Living</option>
                  <option>Accessories</option>
                  <option>Office Supplies</option>
                  <option>Other</option>
                </select>
              </label>

              <div className="form-row">
                <label>
                  Quantity
                  <input
                    required
                    min="0"
                    type="number"
                    value={editingProduct.quantity}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, quantity: e.target.value })
                    }
                  />
                </label>

                <label>
                  Unit price (₹)
                  <input
                    required
                    min="0"
                    type="number"
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, price: e.target.value })
                    }
                  />
                </label>
              </div>

<label>
  Assign warehouse
  <select
    value={editingProduct.warehouse || ''}
    onChange={(e) =>
      setEditingProduct({
        ...editingProduct,
        warehouse: e.target.value,
      })
    }
  >
    <option value="">No warehouse assigned</option>

    {warehouses.map((warehouse) => (
      <option key={warehouse._id} value={warehouse._id}>
        {warehouse.name} - {warehouse.location}
      </option>
    ))}
  </select>
</label>

              <label>
                Low-stock alert threshold
                <input
                  required
                  min="0"
                  type="number"
                  value={editingProduct.threshold}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, threshold: e.target.value })
                  }
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingProduct(null);
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  Save changes →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT WAREHOUSE MODAL */}
      {showWarehouseModal && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setShowWarehouseModal(false);
            setEditingWarehouse(null);
          }}
        >
          <div
            className="modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <span className="eyebrow">WAREHOUSE MANAGEMENT</span>
                <h2>
                  {editingWarehouse ? 'Edit warehouse' : 'Add warehouse'}
                </h2>
                <p>
                  Enter your warehouse details below.
                </p>
              </div>

              <button
                className="modal-close"
                type="button"
                onClick={() => {
                  setShowWarehouseModal(false);
                  setEditingWarehouse(null);
                }}
              >
                ×
              </button>
            </div>

            <form
              onSubmit={async (event) => {
                event.preventDefault();

                const formData = new FormData(event.currentTarget);

                const warehouseData = {
                  name: formData.get('name').trim(),
                  location: formData.get('location').trim(),
                  capacity: Number(formData.get('capacity')),
                };

                try {
                  if (editingWarehouse) {
                    await updateWarehouse(
                      editingWarehouse._id,
                      warehouseData
                    );
                  } else {
                    await createWarehouse(warehouseData);
                  }

                  const result = await getWarehouses();
                  setWarehouses(result.data);

                  setShowWarehouseModal(false);
                  setEditingWarehouse(null);

                  alert(
                    editingWarehouse
                      ? 'Warehouse updated successfully!'
                      : 'Warehouse added successfully!'
                  );
                } catch (error) {
                  alert(error.message || 'Failed to save warehouse.');
                }
              }}
            >
              <label>
                Warehouse name
                <input
                  required
                  name="name"
                  defaultValue={editingWarehouse?.name || ''}
                  placeholder="e.g. Main Warehouse"
                />
              </label>

              <label>
                Location
                <input
                  required
                  name="location"
                  defaultValue={editingWarehouse?.location || ''}
                  placeholder="e.g. Hyderabad"
                />
              </label>

              <label>
                Storage capacity (units)
                <input
                  required
                  name="capacity"
                  type="number"
                  min="0"
                  defaultValue={editingWarehouse?.capacity ?? ''}
                  placeholder="e.g. 1000"
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    setShowWarehouseModal(false);
                    setEditingWarehouse(null);
                  }}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button">
                  {editingWarehouse ? 'Save changes →' : 'Add warehouse →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

const authStyles = {
  loadingPage: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#f6f8f7',
    color: '#263b32',
    fontFamily: 'Inter, sans-serif',
  },
  loginPage: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    background: 'linear-gradient(135deg, #f4f7f5 0%, #eaf2ed 100%)',
    fontFamily: 'Inter, sans-serif',
  },
  loginCard: {
    width: '100%',
    maxWidth: '420px',
    padding: '40px',
    background: '#ffffff',
    border: '1px solid #e3ebe6',
    borderRadius: '18px',
    boxShadow: '0 16px 50px rgba(30, 60, 45, 0.09)',
    display: 'flex',
    flexDirection: 'column',
  },
  brandMark: {
    width: '48px',
    height: '48px',
    borderRadius: '13px',
    background: '#276749',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '25px',
    fontWeight: 800,
    marginBottom: '24px',
  },
  loginTitle: {
    color: '#20352b',
    fontSize: '26px',
    margin: '0 0 8px',
  },
  loginDescription: {
    color: '#718078',
    fontSize: '14px',
    margin: '0 0 28px',
  },
  label: {
    color: '#34483d',
    fontSize: '13px',
    fontWeight: 600,
    marginBottom: '8px',
  },
  input: {
  width: '100%',
  boxSizing: 'border-box',
  padding: '13px 14px',
  marginBottom: '20px',
  border: '1px solid #52675c',
  borderRadius: '9px',
  outlineColor: '#276749',
  fontSize: '14px',
  color: '#ffffff',
  background: '#263b32',
  caretColor: '#ffffff',
  },
  error: {
    color: '#c0392b',
    background: '#fff1f0',
    border: '1px solid #f3d0cc',
    padding: '11px',
    borderRadius: '8px',
    fontSize: '13px',
    margin: '0 0 16px',
  },
  loginButton: {
    width: '100%',
    border: 'none',
    borderRadius: '9px',
    padding: '14px',
    background: '#276749',
    color: '#ffffff',
    fontSize: '15px',
    fontWeight: 700,
    marginTop: '4px',
  },
  loginFooter: {
    textAlign: 'center',
    color: '#87938c',
    fontSize: '12px',
    margin: '22px 0 0',
  },
};

function MetricCard({ label, value, detail, icon, tone, className = "" }) {
  return (
    <div className={`metric-card ${className}`}>
      <div className="metric-top">
        <span>{label}</span>
        <div className={`metric-icon ${tone}`}>{icon}</div>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-detail">{detail}</div>
    </div>
  );
}

function Legend({ color, label, value }) {
  return (
    <div className="legend-row">
      <span className={`legend-dot ${color}`}></span>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function StatusBadge({ status }) {
  const className = status === 'In stock'
    ? 'success'
    : status === 'Low stock'
      ? 'warning'
      : 'danger';

  return <span className={`status-badge ${className}`}>{status}</span>;
}

function ProductTable({
  products,
  warehouses = [],
  search,
  setSearch,
  filter,
  setFilter,
  changeStock,
  onEdit,
  onDelete,
  onViewAll,
  compact,
}) {
    function handleStockChange(productId, direction) {
    const quantityInput = window.prompt(
      direction > 0
        ? 'Enter quantity to add:'
        : 'Enter quantity to remove:',
      '1'
    );

    if (quantityInput === null) return;

    const quantity = Number(quantityInput);

    if (!Number.isInteger(quantity) || quantity <= 0) {
      alert('Please enter a valid positive whole number.');
      return;
    }

    changeStock(productId, direction * quantity);
  }
  return (
    <section className="panel inventory-panel">
      <div className="inventory-heading">
        <div>
          <h2>{compact ? 'Recent inventory' : 'Product inventory'}</h2>
          <p>
            {compact
              ? 'A quick look at your products'
              : 'Manage your products and stock levels'}
          </p>
        </div>
        {compact && (
          <button className="text-link" onClick={onViewAll}>
            View all products ↗
          </button>
        )}
      </div>

      <div className="table-toolbar">
        <div className="search-box">
          <span>⌕</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products, SKU..."
          />
        </div>

        <select
          className="filter-select"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option>All products</option>
          <option>In stock</option>
          <option>Low stock</option>
          <option>Out of stock</option>
        </select>

        {!compact && (
          <button className="primary-button small-button" onClick={onViewAll}>
            ＋ Add product
          </button>
        )}
      </div>

      <div className="table-scroll">
        <table>
<thead>
  <tr>
    <th>PRODUCT</th>
    <th>SKU</th>
    <th>CATEGORY</th>
    <th>WAREHOUSE</th>
    <th>UNIT PRICE</th>
    <th>QUANTITY</th>
    <th>STATUS</th>
    <th>UPDATE STOCK</th>
    <th>ACTIONS</th>
  </tr>
</thead>


          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>
                  <div className="table-product">
                    <div className="product-icon">{product.icon}</div>
                    <strong>{product.name}</strong>
                  </div>
                </td>

                <td className="sku-cell">{product.sku}</td>

<td>{product.category}</td>

<td>
  {warehouses.find(
    (warehouse) =>
      warehouse._id ===
      (typeof product.warehouse === 'object'
        ? product.warehouse?._id
        : product.warehouse)
  )?.name || 'Unassigned'}
</td>

<td className="price-cell">{formatMoney(product.price)}</td>


                <td>
                  <strong>{product.quantity}</strong>
                  {' '}
                  <span className="unit-label">units</span>
                </td>

                <td>
                  <StatusBadge status={getStatus(product)} />
                </td>

                <td>
                  <div className="stock-controls">
                    <button
                      onClick={() => handleStockChange(product.id, -1)}
                      aria-label="Remove one unit"
                    >
                      −
                    </button>
                    <button
                      onClick={() => handleStockChange(product.id, 1)}
                      aria-label="Add one unit"
                    >
                      ＋
                    </button>
                  </div>
                </td>

                <td>
                  <div style={{ display: 'flex', gap: '7px', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => onEdit(product)}
                      title="Edit product"
                      aria-label={`Edit ${product.name}`}
                      style={{
                        border: '1px solid #d8e2dc',
                        background: '#f1f7f3',
                        color: '#276749',
                        borderRadius: '7px',
                        padding: '7px 10px',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      ✎ Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => onDelete(product)}
                      title="Delete product"
                      aria-label={`Delete ${product.name}`}
                      style={{
                        border: '1px solid #f1d5d5',
                        background: '#fff4f4',
                        color: '#c0392b',
                        borderRadius: '7px',
                        padding: '7px 10px',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      × Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {products.length === 0 && (
              <tr>
                <td colSpan="9" className="empty-table">
                  No products found. Try another search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="table-bottom">
        <span>
          Showing <strong>{products.length}</strong> products
        </span>
        <span>Stock values update instantly in this demo.</span>
      </div>
    </section>
  );
}

function WarehouseTable({
  warehouses,
  currentUserId,
  canManageWarehouses,
  onAdd,
  onEdit,
  onDelete,
}) {
  return (
    <section className="panel inventory-panel">
      <div className="inventory-heading">
        <div>
          <h2>Warehouse management</h2>
          <p>Manage your storage locations and capacity</p>
        </div>

        <button
          className="primary-button small-button"
          onClick={onAdd}
        >
          ＋ Add warehouse
        </button>
      </div>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>WAREHOUSE</th>
              <th>LOCATION</th>
              <th>CAPACITY</th>
              <th>ACTIONS</th>
            </tr>
          </thead>

          <tbody>
            {warehouses.map((warehouse) => (
              <tr key={warehouse._id}>
                <td>
                  <div className="table-product">
                    <div className="product-icon">🏭</div>
                    <strong>{warehouse.name}</strong>
                  </div>
                </td>

                <td>{warehouse.location}</td>

                <td>
                  <strong>{warehouse.capacity}</strong>
                  {' '}
                  <span className="unit-label">units</span>
                </td>

                <td>
{(canManageWarehouses ||
  String(warehouse.createdBy) === String(currentUserId)) && (
  <div style={{
    display: 'flex',
    gap: '7px',
    alignItems: 'center'
  }}>
    <button
      type="button"
      onClick={() => onEdit(warehouse)}
      style={{
        border: '1px solid #d8e2dc',
        background: '#f1f7f3',
        color: '#276749',
        borderRadius: '7px',
        padding: '7px 10px',
        cursor: 'pointer',
        fontWeight: 600,
      }}
    >
      ✎ Edit
    </button>

    <button
      type="button"
      onClick={() => onDelete(warehouse)}
      style={{
        border: '1px solid #f1d5d5',
        background: '#fff4f4',
        color: '#c0392b',
        borderRadius: '7px',
        padding: '7px 10px',
        cursor: 'pointer',
        fontWeight: 600,
      }}
    >
      × Delete
    </button>
  </div>
)}
                </td>
              </tr>
            ))}

            {warehouses.length === 0 && (
              <tr>
                <td colSpan="4" className="empty-table">
                  No warehouses found. Add your first warehouse.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="table-bottom">
        <span>
          Showing <strong>{warehouses.length}</strong> warehouses
        </span>
        <span>Warehouse data is loaded from MongoDB.</span>
      </div>
    </section>
  );
}


export default App;
