const API_BASE_URL = 'http://localhost:8080';
let stompClient = null;
let currentSearchTerm = '';

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    initFromURLParams();
    loadOrders();
    setupSearch();
    connectWebSocket();
});

// INITIALIZE FROM URL PARAMS
function initFromURLParams() {
    const urlParams = new URLSearchParams(window.location.search);
    const searchParam = urlParams.get('search');
    
    if (searchParam) {
        currentSearchTerm = searchParam;
        document.getElementById('searchOrderInput').value = searchParam;
        document.getElementById('clearSearchOrder').style.display = 'block';
    }
}

// UPDATE URL
function updateURL() {
    const params = new URLSearchParams();
    
    if (currentSearchTerm) {
        params.set('search', currentSearchTerm);
    }
    
    const newURL = params.toString() 
        ? `${window.location.pathname}?${params.toString()}`
        : window.location.pathname;
    
    window.history.pushState({}, '', newURL);
}

// SEARCH SETUP
function setupSearch() {
    const searchInput = document.getElementById('searchOrderInput');
    const clearBtn = document.getElementById('clearSearchOrder');
    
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
        
        const response = await fetch(`${API_BASE_URL}/api/orders/search?keyword=${encodeURIComponent(keyword)}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        
        if (data.code === 0) {
            renderOrders(data.result);
            updateSearchCount(data.result.length, keyword);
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
    const countElement = document.getElementById('orderSearchCount');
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

function checkAuth() {
    const token = localStorage.getItem('token');
    
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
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
                <p class="mt-3">Đang tải đơn hàng...</p>
            </div>
        `;
        
        if (currentSearchTerm) {
            await searchOrders(currentSearchTerm);
            return;
        }
        
        const response = await fetch(`${API_BASE_URL}/api/orders`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        
        if (data.code === 0) {
            renderOrders(data.result);
            updateSearchCount(data.result.length, '');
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

function renderOrders(orders) {
    const container = document.getElementById('ordersContainer');
    
    if (orders.length === 0) {
        container.innerHTML = `
            <div class="text-center text-muted">
                <i class="fas fa-shopping-bag" style="font-size: 64px;"></i>
                <p class="mt-3">Không tìm thấy đơn hàng nào</p>
                ${currentSearchTerm ? '<p class="small">Thử tìm kiếm với từ khóa khác</p>' : '<a href="products.html" class="btn btn-primary">Bắt đầu mua sắm</a>'}
            </div>
        `;
        return;
    }
    
    container.innerHTML = orders.map(order => {
        let orderCode = order.orderCode;
        if (currentSearchTerm) {
            const regex = new RegExp(`(${currentSearchTerm})`, 'gi');
            orderCode = order.orderCode.replace(regex, '<mark>$1</mark>');
        }
        
        return `
        <div class="order-card" data-order-code="${order.orderCode}">
            <div class="order-header">
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <h6 class="mb-1">Đơn hàng #${orderCode}</h6>
                        <small class="text-muted">${formatDate(order.createdAt)}</small>
                    </div>
                    <div class="text-end">
                        <span class="status-badge status-${order.status}">${formatStatus(order.status)}</span>
                        <div class="mt-1">
                            <span class="badge payment-${order.paymentStatus}">${formatPaymentStatus(order.paymentStatus)}</span>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="order-body">
                ${order.items.map(item => {
                    let productName = item.productName;
                    if (currentSearchTerm) {
                        const regex = new RegExp(`(${currentSearchTerm})`, 'gi');
                        productName = item.productName.replace(regex, '<mark>$1</mark>');
                    }
                    
                    return `
                    <div class="order-item">
                        <img src="${item.productImageUrl || 'https://via.placeholder.com/60'}" alt="${item.productName}">
                        <div class="flex-grow-1">
                            <h6 class="mb-1">${productName}</h6>
                            <p class="text-muted mb-0 small">${formatPrice(item.price)} x ${item.quantity}</p>
                            ${order.status === 'DELIVERED' ? `
                                <button class="btn btn-sm btn-outline-warning mt-2" 
                                        onclick="openReviewModal(${order.id}, ${item.productId}, '${order.orderCode}', '${item.productName}')">
                                    <i class="fas fa-star"></i> Đánh giá
                                </button>
                            ` : ''}
                        </div>
                        <div class="text-end">
                            <strong class="text-danger">${formatPrice(item.subTotal)}</strong>
                        </div>
                    </div>
                    `;
                }).join('')}
            </div>
            
            <div class="p-3 bg-light">
                <div class="d-flex justify-content-between align-items-center">
                    <div>
                        <small class="text-muted">Tổng (${order.totalItems} items)</small>
                        <h5 class="mb-0 text-danger">${formatPrice(order.totalPrice)}</h5>
                    </div>
                    <div>
                        ${order.paymentStatus === 'PENDING' ? `
                            <button class="btn btn-primary btn-sm" onclick="payNow('${order.orderCode}')">
                                <i class="fas fa-credit-card"></i> Thanh toán
                            </button>
                        ` : ''}
                        <button class="btn btn-outline-secondary btn-sm" onclick="viewOrderDetails('${order.orderCode}')">
                            <i class="fas fa-info-circle"></i> Mã đơn
                        </button>
                    </div>
                </div>
                
                ${order.status !== 'CANCELLED' && order.status !== 'DELIVERED' ? `
                    <div class="mt-3">
                        <div class="progress" style="height: 5px;">
                            <div class="progress-bar" style="width: ${getProgressWidth(order.status)}%"></div>
                        </div>
                        <div class="d-flex justify-content-between mt-2">
                            <small class="${order.status === 'PENDING' || order.status === 'CONFIRMED' || order.status === 'PREPARING' || order.status === 'SHIPPING' || order.status === 'DELIVERED' ? 'text-primary fw-bold' : 'text-muted'}">Đang chờ</small>
                            <small class="${order.status === 'CONFIRMED' || order.status === 'PREPARING' || order.status === 'SHIPPING' || order.status === 'DELIVERED' ? 'text-primary fw-bold' : 'text-muted'}">Đã xác nhận</small>
                            <small class="${order.status === 'PREPARING' || order.status === 'SHIPPING' || order.status === 'DELIVERED' ? 'text-primary fw-bold' : 'text-muted'}">Đang chuẩn bị</small>
                            <small class="${order.status === 'SHIPPING' || order.status === 'DELIVERED' ? 'text-primary fw-bold' : 'text-muted'}">Đang giao</small>
                            <small class="${order.status === 'DELIVERED' ? 'text-primary fw-bold' : 'text-muted'}">Đã giao</small>
                        </div>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
    }).join('');
}

function openReviewModal(orderId, productId, orderCode, productName) {
    // Check if already reviewed
    checkCanReview(orderId, productId).then(canReview => {
        if (!canReview) {
            notify.warning('Bạn đã đánh giá sản phẩm này rồi!');
            return;
        }
        
        const modal = `
            <div class="modal fade" id="reviewModal" tabindex="-1" role="dialog" data-backdrop="static">
                <div class="modal-dialog modal-dialog-centered" role="document">
                    <div class="modal-content" style="border-radius: 15px; border: none;">
                        <div class="modal-header" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 15px 15px 0 0;">
                            <h5 class="modal-title">
                                <i class="fas fa-star"></i> Đánh giá sản phẩm
                            </h5>
                            <button type="button" class="close text-white" data-dismiss="modal">
                                <span>&times;</span>
                            </button>
                        </div>
                        <div class="modal-body" style="padding: 30px;">
                            <div class="text-center mb-4">
                                <h6 class="mb-3">${productName}</h6>
                                <p class="text-muted small">Đơn hàng: ${orderCode}</p>
                            </div>
                            
                            <div class="form-group text-center mb-4">
                                <label class="font-weight-bold mb-3">Đánh giá của bạn</label>
                                <div class="rating-stars" id="ratingStars">
                                    ${[1,2,3,4,5].map(star => `
                                        <i class="far fa-star rating-star" data-rating="${star}" 
                                           style="font-size: 32px; color: #fbbf24; cursor: pointer; margin: 0 5px;"
                                           onmouseover="hoverRating(${star})"
                                           onmouseout="resetRating()"
                                           onclick="selectRating(${star})"></i>
                                    `).join('')}
                                </div>
                                <input type="hidden" id="selectedRating" value="0">
                                <small class="text-muted d-block mt-2" id="ratingText">Chọn số sao</small>
                            </div>
                            
                            <div class="form-group">
                                <label class="font-weight-bold">Nhận xét của bạn</label>
                                <textarea class="form-control" id="reviewComment" rows="4" 
                                          placeholder="Chia sẻ trải nghiệm của bạn về sản phẩm này..."
                                          maxlength="1000"></textarea>
                                <small class="text-muted">Tối đa 1000 ký tự</small>
                            </div>
                        </div>
                        <div class="modal-footer" style="border-top: 1px solid #e9ecef;">
                            <button type="button" class="btn btn-secondary" data-dismiss="modal">
                                <i class="fas fa-times"></i> Hủy
                            </button>
                            <button type="button" class="btn btn-primary" 
                                    onclick="submitReview(${orderId}, ${productId})"
                                    style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border: none;">
                                <i class="fas fa-paper-plane"></i> Gửi đánh giá
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        const existingModal = document.getElementById('reviewModal');
        if (existingModal) existingModal.remove();
        
        document.body.insertAdjacentHTML('beforeend', modal);
        $('#reviewModal').modal('show');
        
        $('#reviewModal').on('hidden.bs.modal', function() {
            this.remove();
        });
    });
}

let selectedRating = 0;
let hoveringRating = 0;

function hoverRating(rating) {
    hoveringRating = rating;
    updateStarsDisplay(rating);
}

function resetRating() {
    hoveringRating = 0;
    updateStarsDisplay(selectedRating);
}

function selectRating(rating) {
    selectedRating = rating;
    document.getElementById('selectedRating').value = rating;
    updateStarsDisplay(rating);
    
    const ratingText = document.getElementById('ratingText');
    const texts = ['', 'Rất tệ', 'Tệ', 'Bình thường', 'Tốt', 'Rất tốt'];
    ratingText.textContent = texts[rating];
    ratingText.style.color = '#667eea';
    ratingText.style.fontWeight = 'bold';
}

function updateStarsDisplay(rating) {
    const stars = document.querySelectorAll('.rating-star');
    stars.forEach((star, index) => {
        if (index < rating) {
            star.classList.remove('far');
            star.classList.add('fas');
        } else {
            star.classList.remove('fas');
            star.classList.add('far');
        }
    });
}

async function checkCanReview(orderId, productId) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(
            `${API_BASE_URL}/api/reviews/can-review?orderId=${orderId}&productId=${productId}`,
            {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            }
        );
        
        const data = await response.json();
        return data.result;
    } catch (error) {
        console.error('Error checking review permission:', error);
        return false;
    }
}

async function submitReview(orderId, productId) {
    const rating = parseInt(document.getElementById('selectedRating').value);
    const comment = document.getElementById('reviewComment').value.trim();
    
    if (rating === 0) {
        notify.warning('Vui lòng chọn số sao đánh giá!');
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/reviews`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                orderId: orderId,
                productId: productId,
                rating: rating,
                comment: comment || null
            })
        });
        
        const data = await response.json();
        
        if (response.ok && (data.code === 0 || data.code === 1000)) {
            notify.success('Cảm ơn bạn đã đánh giá!');
            $('#reviewModal').modal('hide');
            loadOrders(); 
        } else {
            notify.error(data.message || 'Không thể gửi đánh giá');
        }
    } catch (error) {
        console.error('Error submitting review:', error);
        notify.error('Lỗi kết nối. Vui lòng thử lại.');
    }
}

function connectWebSocket() {
    const username = localStorage.getItem('username');
    const socket = new SockJS(`http://localhost:8080/ws`);
    stompClient = Stomp.over(socket);
    
    stompClient.connect({}, function(frame) {
        console.log('WebSocket connected:', frame);
        
        stompClient.subscribe(`/topic/user/${username}/orders`, function(message) {
            const order = JSON.parse(message.body);
            console.log('Received order update:', order);
            updateOrderCard(order);
            showNotification(order);
        });
    }, function(error) {
        console.error('WebSocket error:', error);
    });
}

function updateOrderCard(order) {
    const card = document.querySelector(`[data-order-code="${order.orderCode}"]`);
    if (card) {
        loadOrders();
    }
}

function showNotification(order) {
    const message = getNotificationMessage(order);
    
    if (Notification.permission === 'granted') {
        new Notification('Đơn hàng mới', {
            body: message,
            icon: '/favicon.ico'
        });
    } else {
        notify.info(message);
    }
}

function getNotificationMessage(order) {
    switch(order.status) {
        case 'CONFIRMED': return `Order #${order.orderCode} đã được xác nhận!`;
        case 'PREPARING': return `Your order #${order.orderCode} đang được chuẩn bị!`;
        case 'SHIPPING': return `Order #${order.orderCode} đang được giao!`;
        case 'DELIVERED': return `Order #${order.orderCode} đã được giao!`;
        case 'CANCELLED': return `Order #${order.orderCode} đã hủy`;
        default: return `Order #${order.orderCode} trạng thái đã thay đổi!`;
    }
}

function getProgressWidth(status) {
    switch(status) {
        case 'PENDING': return 20;
        case 'CONFIRMED': return 40;
        case 'PREPARING': return 60;
        case 'SHIPPING': return 80;
        case 'DELIVERED': return 100;
        default: return 0;
    }
}

function formatStatus(status) {
    const statusMap = {
        'PENDING': 'Đang chờ',
        'CONFIRMED': 'Đã xác nhận',
        'PREPARING': 'Đang chuẩn bị',
        'SHIPPING': 'Đang giao',
        'DELIVERED': 'Đã giao',
        'CANCELLED': 'Đã hủy'
    };
    return statusMap[status] || status;
}

function formatPaymentStatus(status) {
    return status === 'PAID' ? 'Paid' : 'Unpaid';
}

function payNow(orderCode) {
    window.location.href = `payment.html?orderCode=${orderCode}`;
}

function viewOrderDetails(orderCode) {
    notify.info(`Chi tiết đơn hàng: ${orderCode}`);
}

function formatPrice(price) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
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