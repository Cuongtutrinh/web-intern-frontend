const API_BASE_URL = 'http://localhost:8080';
let allOrders = [];
let currentFilter = 'ALL';
let currentSearchTerm = '';
let stompClient = null;

document.addEventListener('DOMContentLoaded', function() {
    checkAdminAuth();
    initFromURLParams();
    loadOrders();
    setupSearch();
    connectWebSocket();
});

// INITIALIZE FROM URL PARAMS
function initFromURLParams() {
    const urlParams = new URLSearchParams(window.location.search);
    const searchParam = urlParams.get('search');
    const filterParam = urlParams.get('filter');
    
    if (searchParam) {
        currentSearchTerm = searchParam;
        document.getElementById('searchAdminOrderInput').value = searchParam;
        document.getElementById('clearSearchAdminOrder').style.display = 'block';
    }
    
    if (filterParam) {
        currentFilter = filterParam;
        // Set active tab
        document.querySelectorAll('#orderTabs .nav-link').forEach(link => {
            if (link.getAttribute('data-filter') === filterParam) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }
}

// UPDATE URL
function updateURL() {
    const params = new URLSearchParams();
    
    if (currentSearchTerm) {
        params.set('search', currentSearchTerm);
    }
    
    if (currentFilter && currentFilter !== 'ALL') {
        params.set('filter', currentFilter);
    }
    
    const newURL = params.toString() 
        ? `${window.location.pathname}?${params.toString()}`
        : window.location.pathname;
    
    window.history.pushState({}, '', newURL);
}

// SEARCH SETUP
function setupSearch() {
    const searchInput = document.getElementById('searchAdminOrderInput');
    const clearBtn = document.getElementById('clearSearchAdminOrder');
    
    if (!searchInput || !clearBtn) return;

    let searchTimeout;
    searchInput.addEventListener('input', function() {
        const searchTerm = this.value.trim();
        currentSearchTerm = searchTerm;
        
        if (searchTerm.length > 0) {
            clearBtn.style.display = 'block';
            updateURL();
            
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                searchOrders(searchTerm);
            }, 300);
        } else {
            clearBtn.style.display = 'none';
            currentSearchTerm = '';
            updateURL();
            loadOrders();
        }
    });

    clearBtn.addEventListener('click', function() {
        searchInput.value = '';
        currentSearchTerm = '';
        this.style.display = 'none';
        updateURL();
        loadOrders();
    });
}

// SEARCH ORDERS
async function searchOrders(keyword) {
    try {
        const token = localStorage.getItem('token');
        const container = document.getElementById('ordersContainer');
        
        container.innerHTML = `
            <div class="text-center">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Đang tìm kiếm...</span>
                </div>
                <p class="mt-3">Đang tìm kiếm...</p>
            </div>
        `;
        
        const response = await fetch(`${API_BASE_URL}/api/orders/admin/search?keyword=${encodeURIComponent(keyword)}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        
        if (data.code === 0) {
            allOrders = data.result;
            updateStatistics();
            
            // Apply current filter
            const filtered = currentFilter === 'ALL' 
                ? allOrders 
                : allOrders.filter(o => o.status === currentFilter);
            
            renderOrders(filtered);
            updateSearchCount(filtered.length, keyword);
        } else {
            throw new Error(data.message);
        }
    } catch (error) {
        console.error('Error searching orders:', error);
        document.getElementById('ordersContainer').innerHTML = `
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle"></i> Lỗi tìm kiếm đơn hàng
            </div>
        `;
    }
}

// UPDATE SEARCH COUNT
function updateSearchCount(count, keyword) {
    const countElement = document.getElementById('adminOrderSearchCount');
    if (!countElement) return;
    
    if (keyword) {
        countElement.innerHTML = `
            Tìm thấy <strong>${count}</strong> đơn hàng cho từ khóa "<strong>${keyword}</strong>"
        `;
    } else {
        countElement.innerHTML = `
            Hiển thị <strong>${count}</strong> đơn hàng
        `;
    }
}

function checkAdminAuth() {
    const userRole = getUserRole();
    console.log('Current user role:', userRole);
    
    if (userRole !== 'ADMIN') {
        notify.error('Truy cập bị từ chối!', 3000);
        setTimeout(() => {
            window.location.href = '../index.html';
        }, 3000);
        return;
    }
    
    console.log('Admin access granted');
}

function getUserRole() {
    const token = localStorage.getItem('token');
    if (token) {
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.scope || 'USER';
        } catch (error) {
            console.error('Error parsing token:', error);
            return null;
        }
    }
    return null;
}

async function loadOrders() {
    try {
        const token = localStorage.getItem('token');
        const container = document.getElementById('ordersContainer');
        
        container.innerHTML = `
            <div class="text-center">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Đang tải...</span>
                </div>
                <p class="mt-3">Đang tải...</p>
            </div>
        `;
        
        if (currentSearchTerm) {
            await searchOrders(currentSearchTerm);
            return;
        }
        
        const response = await fetch(`${API_BASE_URL}/api/orders/admin/all`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        
        if (data.code === 0) {
            allOrders = data.result;
            updateStatistics();
            
            // Apply current filter
            const filtered = currentFilter === 'ALL' 
                ? allOrders 
                : allOrders.filter(o => o.status === currentFilter);
            
            renderOrders(filtered);
            updateSearchCount(filtered.length, '');
        } else {
            throw new Error(data.message);
        }
    } catch (error) {
        console.error('Error loading orders:', error);
        document.getElementById('ordersContainer').innerHTML = `
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle"></i> Lỗi tải đơn hàng
            </div>
        `;
    }
}

function updateStatistics() {
    document.getElementById('totalOrders').textContent = allOrders.length;
    document.getElementById('pendingOrders').textContent = 
        allOrders.filter(o => o.status === 'PENDING').length;
    document.getElementById('deliveredOrders').textContent = 
        allOrders.filter(o => o.status === 'DELIVERED').length;
}

function filterOrders(status) {
    currentFilter = status;
    updateURL();
    
    // Update active tab
    document.querySelectorAll('#orderTabs .nav-link').forEach(link => {
        link.classList.remove('active');
    });
    event.currentTarget.classList.add('active');
    
    const filtered = status === 'ALL' 
        ? allOrders 
        : allOrders.filter(o => o.status === status);
    
    renderOrders(filtered);
    updateSearchCount(filtered.length, currentSearchTerm);
}

function renderOrders(orders) {
    const container = document.getElementById('ordersContainer');
    
    if (orders.length === 0) {
        container.innerHTML = `
            <div class="text-center text-muted">
                <i class="fas fa-inbox" style="font-size: 64px;"></i>
                <p class="mt-3">Không có đơn hàng nào</p>
                ${currentSearchTerm ? '<p class="small">Thử tìm kiếm với từ khóa khác</p>' : ''}
            </div>
        `;
        return;
    }
    
    container.innerHTML = orders.map(order => {
        // Highlight search term
        let orderCode = order.orderCode;
        let username = order.username;
        if (currentSearchTerm) {
            const regex = new RegExp(`(${currentSearchTerm})`, 'gi');
            orderCode = order.orderCode.replace(regex, '<mark>$1</mark>');
            username = order.username.replace(regex, '<mark>$1</mark>');
        }
        
        return `
        <div class="order-card" data-order-id="${order.id}">
            <div class="order-header">
                <div class="row align-items-center">
                    <div class="col-md-3">
                        <h6 class="mb-1">#${orderCode}</h6>
                        <small class="text-muted">${formatDate(order.createdAt)}</small>
                    </div>
                    <div class="col-md-2">
                        <small class="text-muted">Khách hàng</small>
                        <div class="fw-bold">${username}</div>
                    </div>
                    <div class="col-md-2">
                        <small class="text-muted">Tổng</small>
                        <div class="fw-bold text-danger">${formatPrice(order.totalPrice)}</div>
                    </div>
                    <div class="col-md-2">
                        <small class="text-muted">Thanh toán</small>
                        <div>
                            <span class="badge ${order.paymentStatus === 'PAID' ? 'bg-success' : 'bg-warning'}">
                                ${order.paymentStatus}
                            </span>
                        </div>
                    </div>
                    <div class="col-md-3 text-end">
                        <select class="form-select form-select-sm status-select" 
                                onchange="updateOrderStatus('${order.orderCode}', this.value)"
                                ${order.status === 'CANCELLED' || order.status === 'DELIVERED' ? 'disabled' : ''}>
                            <option value="PENDING" ${order.status === 'PENDING' ? 'selected' : ''}>Đang chờ</option>
                            <option value="CONFIRMED" ${order.status === 'CONFIRMED' ? 'selected' : ''}>Đã xác nhận</option>
                            <option value="PREPARING" ${order.status === 'PREPARING' ? 'selected' : ''}>Đang chuẩn bị</option>
                            <option value="SHIPPING" ${order.status === 'SHIPPING' ? 'selected' : ''}>Đang giao</option>
                            <option value="DELIVERED" ${order.status === 'DELIVERED' ? 'selected' : ''}>Đã giao</option>
                            <option value="CANCELLED" ${order.status === 'CANCELLED' ? 'selected' : ''}>Đã hủy</option>
                        </select>
                        <button class="btn btn-sm btn-outline-primary mt-2" onclick="viewOrderDetail('${order.orderCode}')">
                            <i class="fas fa-eye"></i> Xem chi tiết
                        </button>
                    </div>
                </div>
            </div>
            <div class="p-3">
                <div class="row">
                    <div class="col-md-6">
                        <small class="text-muted">Đơn hàng (${order.totalItems})</small>
                        <div class="mt-2">
                            ${order.items.slice(0, 2).map(item => {
                                let productName = item.productName;
                                if (currentSearchTerm) {
                                    const regex = new RegExp(`(${currentSearchTerm})`, 'gi');
                                    productName = item.productName.replace(regex, '<mark>$1</mark>');
                                }
                                return `
                                <div class="d-flex align-items-center mb-2">
                                    <img src="${item.productImageUrl}" style="width: 40px; height: 40px; object-fit: cover; border-radius: 5px;" class="me-2">
                                    <small>${productName} x${item.quantity}</small>
                                </div>
                                `;
                            }).join('')}
                            ${order.items.length > 2 ? `<small class="text-muted">+${order.items.length - 2} more items</small>` : ''}
                        </div>
                    </div>
                    <div class="col-md-6">
                        <small class="text-muted">Địa chỉ giao hàng</small>
                        <div class="mt-2">
                            <div><strong>${order.deliveryName}</strong> - ${order.deliveryPhone}</div>
                            <div class="text-muted small">${order.deliveryFullAddress}</div>
                        </div>
                        ${order.note ? `
                            <div class="mt-2">
                                <small class="text-muted">Ghi chú:</small>
                                <div class="small">${order.note}</div>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        </div>
    `;
    }).join('');
}

function connectWebSocket() {
    const socket = new SockJS(`http://localhost:8080/ws`);
    stompClient = Stomp.over(socket);
    
    stompClient.connect({}, function(frame) {
        console.log('Admin WebSocket connected:', frame);
        
        stompClient.subscribe('/topic/admin/orders', function(message) {
            const order = JSON.parse(message.body);
            console.log('Received new order:', order);
            
            playNotificationSound();
            loadOrders();
            showNotification('Đơn hàng mới', `Đơn hàng #${order.orderCode} đã được đặt!`);
        });
    }, function(error) {
        console.error('WebSocket error:', error);
    });
}

async function updateOrderStatus(orderCode, newStatus) {
    let cancelReason = null;
    
    if (newStatus === 'CANCELLED') {
        cancelReason = prompt('Lý do hủy đơn hàng:');
        if (!cancelReason) {
            loadOrders();
            return;
        }
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/orders/admin/${orderCode}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                status: newStatus,
                cancelReason: cancelReason
            })
        });

        const data = await response.json();
        
        if (data.code === 0 || data.code === 1000) {
            notify.success(`Đơn hàng #${orderCode} đã được cập nhật trạng thái thành công: ${newStatus}`); 
            loadOrders();
        } else {
            notify.error('Lỗi cập nhật trạng thái: ' + data.message); 
        }
    } catch (error) {
        console.error('Error updating status:', error);
        notify.error('Lỗi cập nhật trạng thái: ' + error.message);
        loadOrders();
    }
}

async function viewOrderDetail(orderCode) {
    const order = allOrders.find(o => o.orderCode === orderCode);
    
    if (!order) return;
    
    const content = `
        <div class="row">
            <div class="col-md-6">
                <h6>Thông tin đơn hàng</h6>
                <table class="table table-sm">
                    <tr><td>Mã đơn hàng:</td><td><strong>${order.orderCode}</strong></td></tr>
                    <tr><td>Ngày đặt:</td><td>${formatDate(order.createdAt)}</td></tr>
                    <tr><td>Khách hàng:</td><td>${order.username}</td></tr>
                    <tr><td>Trạng thái:</td><td><span class="badge bg-primary">${order.status}</span></td></tr>
                    <tr><td>Thanh toán:</td><td><span class="badge ${order.paymentStatus === 'PAID' ? 'bg-success' : 'bg-warning'}">${order.paymentStatus}</span></td></tr>
                </table>
            </div>
            <div class="col-md-6">
                <h6>Thông tin giao hàng</h6>
                <table class="table table-sm">
                    <tr><td>Tên:</td><td>${order.deliveryName}</td></tr>
                    <tr><td>Số điện thoại:</td><td>${order.deliveryPhone}</td></tr>
                    <tr><td>Địa chỉ:</td><td>${order.deliveryFullAddress}</td></tr>
                </table>
            </div>
        </div>
        
        <h6 class="mt-3">Đơn hàng</h6>
        <table class="table">
            <thead>
                <tr>
                    <th>Sản phẩm</th>
                    <th>Giá</th>
                    <th>Số lượng</th>
                    <th>Tổng tiền</th>
                </tr>
            </thead>
            <tbody>
                ${order.items.map(item => `
                    <tr>
                        <td>
                            <img src="${item.productImageUrl}" style="width: 40px; height: 40px; object-fit: cover; border-radius: 5px;" class="me-2">
                            ${item.productName}
                        </td>
                        <td>${formatPrice(item.price)}</td>
                        <td>${item.quantity}</td>
                        <td>${formatPrice(item.subTotal)}</td>
                    </tr>
                `).join('')}
            </tbody>
            <tfoot>
                <tr class="fw-bold">
                    <td colspan="3" class="text-end">Tổng:</td>
                    <td class="text-danger">${formatPrice(order.totalPrice)}</td>
                </tr>
            </tfoot>
        </table>
        
        ${order.note ? `
            <div class="alert alert-info">
                <strong>Ghi chú:</strong> ${order.note}
            </div>
        ` : ''}
    `;
    
    document.getElementById('orderDetailContent').innerHTML = content;
    new bootstrap.Modal(document.getElementById('orderDetailModal')).show();
}

function playNotificationSound() {
    const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhCQFt0eeaOAYmgdT03Z9pHAY8kdvy0H8yBSJ1yu/ajTkKEl+46+ylXhoHRaHh77BtKBEBAQ==');
    audio.play().catch(e => console.log('Audio play failed:', e));
}

function showNotification(title, message) {
    if (Notification.permission === 'granted') {
        new Notification(title, {
            body: message,
            icon: '/favicon.ico'
        });
    }
}

function formatPrice(price) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN');
}

function logout() {
    if (stompClient) {
        stompClient.disconnect();
    }
    localStorage.clear();
    sessionStorage.clear();
    notify.success('Đăng xuất thành công!', 1000);
    setTimeout(() => {
        window.location.href = '../index.html';
    }, 1000);
}

if (Notification.permission === 'default') {
    Notification.requestPermission();
}

window.addEventListener('beforeunload', function() {
    if (stompClient) {
        stompClient.disconnect();
    }
});