const API_BASE_URL = 'http://localhost:8080';
let selectedAddressId = null;
let selectedCartItems = [];
let availableAddresses = [];

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadCheckoutItems();
    loadAddresses();
});

function checkAuth() {
    const token = localStorage.getItem('token');
    
    if (!token) {
        notify.warning('Vui lòng đăng nhập trước', 2000);
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
        return;
    }
    
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const username = payload.sub || 'User';
        document.getElementById('username').textContent = username;
    } catch (error) {
        console.error('Error parsing token:', error);
        notify.error('Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.', 2000);
        setTimeout(() => {
            localStorage.clear();
            window.location.href = 'login.html';
        }, 2000);
    }
}

function loadCheckoutItems() {
    const items = JSON.parse(sessionStorage.getItem('checkoutItems') || '[]');
    selectedCartItems = items;
    
    console.log('Checkout items loaded:', items);
    
    if (items.length === 0) {
        notify.warning('Không có sản phẩm để thanh toán', 2000);
        setTimeout(() => {
            window.location.href = 'products.html';
        }, 2000);
        return;
    }
    
    renderCheckoutItems(items);
    updateSummary(items);
}

function renderCheckoutItems(items) {
    const container = document.getElementById('orderItems');
    container.innerHTML = items.map(item => `
        <div class="order-item">
            <img src="${item.productImageUrl || 'https://via.placeholder.com/80'}" 
                 alt="${item.productName}"
                 onerror="this.src='https://via.placeholder.com/80'">
            <div class="order-item-info">
                <h6 class="mb-1">${item.productName}</h6>
                <div class="d-flex align-items-center gap-3">
                    <span class="text-muted">${formatPrice(item.price)} × ${item.quantity}</span>
                    <strong class="text-danger">${formatPrice(item.subTotal)}</strong>
                </div>
            </div>
        </div>
    `).join('');
}

function updateSummary(items) {
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = items.reduce((sum, item) => sum + item.subTotal, 0);
    var Shipprice = 15000;
    const totalPriceWithShipping = formatPrice(totalPrice + Shipprice);
    
    document.getElementById('summaryTotalItems').textContent = totalItems;
    document.getElementById('summaryTotalPrice').textContent = formatPrice(totalPrice);
    document.getElementById('TotalPrice').textContent = totalPriceWithShipping;
}

async function loadAddresses() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/user/addresses`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        console.log('Addresses loaded:', data);
        
        if (data.code === 0 && data.result && data.result.length > 0) {
            availableAddresses = data.result;
            renderAddressSelect(data.result);
            
            // Auto-select default address
            const defaultAddr = data.result.find(addr => addr.isDefault);
            selectedAddressId = defaultAddr ? defaultAddr.id : data.result[0].id;
        } else {
            renderNoAddressMessage();
        }
    } catch (error) {
        console.error('Error loading addresses:', error);
        document.getElementById('addressSelectContainer').innerHTML = `
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle"></i> Lỗi tải địa chỉ
            </div>
        `;
    }
}

function renderAddressSelect(addresses) {
    const container = document.getElementById('addressSelectContainer');
    
    const defaultAddr = addresses.find(addr => addr.isDefault) || addresses[0];
    
    container.innerHTML = `
        <div class="mb-3">
            <label class="form-label fw-bold">Chọn địa chỉ giao hàng:</label>
            <select class="form-select form-select-lg" id="addressSelect" onchange="onAddressChange()">
                ${addresses.map(addr => `
                    <option value="${addr.id}" ${addr.id === defaultAddr.id ? 'selected' : ''}>
                        ${addr.fullName} - ${addr.phoneNumber} - ${addr.address}, ${addr.ward}, ${addr.district}, ${addr.city}
                        ${addr.isDefault ? ' (Mặc định)' : ''}
                    </option>
                `).join('')}
            </select>
        </div>
        <div id="selectedAddressDetail" class="card bg-light">
            <div class="card-body">
                <h6 class="mb-2"><i class="fas fa-map-marker-alt text-primary"></i> Chi tiết địa chỉ:</h6>
                <p class="mb-1"><strong>${defaultAddr.fullName}</strong></p>
                <p class="mb-1"><i class="fas fa-phone text-muted me-2"></i>${defaultAddr.phoneNumber}</p>
                <p class="mb-0 text-muted">
                    ${defaultAddr.address}, ${defaultAddr.ward}, ${defaultAddr.district}, ${defaultAddr.city}
                </p>
            </div>
        </div>
    `;
}

function onAddressChange() {
    const selectElement = document.getElementById('addressSelect');
    selectedAddressId = parseInt(selectElement.value);
    
    const selectedAddress = availableAddresses.find(addr => addr.id === selectedAddressId);
    
    if (selectedAddress) {
        document.getElementById('selectedAddressDetail').innerHTML = `
            <div class="card-body">
                <h6 class="mb-2"><i class="fas fa-map-marker-alt text-primary"></i> Chi tiết địa chỉ:</h6>
                <p class="mb-1"><strong>${selectedAddress.fullName}</strong></p>
                <p class="mb-1"><i class="fas fa-phone text-muted me-2"></i>${selectedAddress.phoneNumber}</p>
                <p class="mb-0 text-muted">
                    ${selectedAddress.address}, ${selectedAddress.ward}, ${selectedAddress.district}, ${selectedAddress.city}
                </p>
            </div>
        `;
    }
}

function renderNoAddressMessage() {
    document.getElementById('addressSelectContainer').innerHTML = `
        <div class="alert alert-warning text-center">
            <i class="fas fa-exclamation-triangle fa-3x mb-3"></i>
            <h5>Không có địa chỉ nào</h5>
            <p>Bạn cần thêm địa chỉ trước khi đặt hàng</p>
            <a href="account-info.html" class="btn btn-primary">
                <i class="fas fa-plus"></i> Thêm địa chỉ ngay
            </a>
        </div>
    `;
    
    // Disable place order button
    const btnPlaceOrder = document.getElementById('btnPlaceOrder');
    btnPlaceOrder.disabled = true;
    btnPlaceOrder.innerHTML = '<i class="fas fa-ban"></i> Hãy thêm địa chỉ trước khi đặt hàng';
}

async function placeOrder() {
    if (!selectedAddressId) {
        notify.warning('Hãy chọn địa chỉ giao hàng trước khi đặt hàng');
        return;
    }
    
    if (selectedCartItems.length === 0) {
        notify.warning('Không có sản phẩm để đặt hàng');
        return;
    }
    
    const cartItemIds = selectedCartItems.map(item => item.id);
    const note = document.getElementById('orderNote').value.trim();
    
    const orderData = {
        cartItemIds: cartItemIds,
        addressId: selectedAddressId,
        note: note || null
    };
    
    console.log('Placing order:', orderData);
    
    try {
        const btnPlaceOrder = document.getElementById('btnPlaceOrder');
        btnPlaceOrder.disabled = true;
        btnPlaceOrder.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang xử lý...';
        
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(orderData)
        });

        const data = await response.json();
        console.log('Order response:', data);
        
        if (data.code === 0 && data.result) {
            sessionStorage.removeItem('checkoutItems');
            sessionStorage.setItem('currentOrder', JSON.stringify(data.result));
            
            notify.success('Đặt hàng thành công!\nMã đơn: ' + data.result.orderCode, 2000);
            setTimeout(() => {
                window.location.href = 'payment.html?orderCode=' + data.result.orderCode;
            }, 2000);
        } else {
            throw new Error(data.message || 'Không thể đặt hàng');
        }
    } catch (error) {
        console.error('Error placing order:', error);
        notify.error('Lỗi đặt hàng: ' + error.message);
        
        const btnPlaceOrder = document.getElementById('btnPlaceOrder');
        btnPlaceOrder.disabled = false;
        btnPlaceOrder.innerHTML = '<i class="fas fa-check-circle"></i> Đặt hàng';
    }
}

function formatPrice(price) {
    return new Intl.NumberFormat('vi-VN', { 
        style: 'currency', 
        currency: 'VND' 
    }).format(price);
}

function logout() {
    localStorage.clear();
    sessionStorage.clear();
    notify.success('Đăng xuất thành công', 1000);
    setTimeout(() => {
        window.location.href = '../index.html';
    }, 1000);
}