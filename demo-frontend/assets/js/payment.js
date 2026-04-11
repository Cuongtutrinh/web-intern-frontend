const API_BASE_URL = 'http://localhost:8080';
let orderCode = null;
let countdownInterval = null;
let stompClient = null;
let remainingSeconds = 900; // 15 minutes

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    const urlParams = new URLSearchParams(window.location.search);
    orderCode = urlParams.get('orderCode');
    
    if (!orderCode) {
        notify.error('Đơn hàng không hợp lệ.');
        window.location.href = 'products.html';
        return;
    }
    
    document.getElementById('orderCode').textContent = orderCode;
    loadQRCode();
    startCountdown();
    connectWebSocket();
});

function checkAuth() {
    const token = localStorage.getItem('token');
    
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const username = payload.sub || 'User';
        document.getElementById('username').textContent = username;
    } catch (error) {
        console.error('Error parsing token:', error);
        notify.error('Phiên đăng nhập không hợp lệ.');
        localStorage.clear();
        window.location.href = 'login.html';
    }
}

async function loadQRCode() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/orders/${orderCode}/qr`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        
        if (data.code === 0) {
            displayQRCode(data.result);
        } else {
            throw new Error(data.message);
        }
    } catch (error) {
        console.error('Error loading QR code:', error);
        document.getElementById('qrCodeContainer').innerHTML = `
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle"></i> Lỗi tải QR code
            </div>
        `;
    }
}

function displayQRCode(qrData) {
    document.getElementById('qrCodeContainer').innerHTML = `
        <img src="${qrData.qrCodeUrl}" alt="QR Code" class="qr-image">
    `;
    
    document.getElementById('bankName').textContent = qrData.bankName;
    document.getElementById('accountNumber').textContent = qrData.accountNumber;
    document.getElementById('accountName').textContent = qrData.accountName;
    document.getElementById('amount').textContent = formatPrice(qrData.amount);
    document.getElementById('transferContent').value = qrData.transferContent;
    
    document.getElementById('paymentInfo').style.display = 'block';
}

function startCountdown() {
    updateCountdownDisplay();
    
    countdownInterval = setInterval(() => {
        remainingSeconds--;
        updateCountdownDisplay();
        
        if (remainingSeconds <= 0) {
            clearInterval(countdownInterval);
            expirePayment();
        }
    }, 1000);
}

function updateCountdownDisplay() {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;
    document.getElementById('countdown').textContent = 
        `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    
    if (remainingSeconds < 300) { // Less than 5 minutes
        document.getElementById('countdown').style.color = '#dc3545';
    }
}

function expirePayment() {
    notify.error('Thanh toán đã hết hạn. Vui lòng thanh toán lại');
    window.location.href = 'products.html';
}

function connectWebSocket() {
    const token = localStorage.getItem('token');
    const socket = new SockJS(`http://localhost:8080/ws`);
    const stompClient = Stomp.over(socket);
        
    stompClient.connect({}, function(frame) {
        console.log('WebSocket connected successfully:', frame);
        
        stompClient.subscribe(`/topic/user/${username}/orders`, function(message) {
            console.log('Received WebSocket message:', message.body);
            
            try {
                const order = JSON.parse(message.body);
                console.log('Order update:', order);
                console.log('Order Code:', order.orderCode);
                console.log('Payment Status:', order.paymentStatus);
                console.log('Current Order Code:', orderCode);
                
                if (order.orderCode === orderCode) {
                    console.log('Order codes match!');
                    
                    if (order.paymentStatus === 'PAID') {
                        console.log('Payment successful! Redirecting...');
                        handlePaymentSuccess();
                    } else {
                        console.log('Payment status not PAID:', order.paymentStatus);
                    }
                }
            } catch (error) {
                console.error('Error parsing WebSocket message:', error);
            }
        });
        
        console.log(`Subscribed to /topic/user/${username}/orders`);
    }, function(error) {
        console.error('WebSocket error:', error);
    });
}

function handlePaymentSuccess() {
    console.log('handlePaymentSuccess() called');
    
    notify.success('Thanh toán thành công! Đơn hàng đã được xác nhận.');
    
    setTimeout(() => {
        window.location.href = 'my-orders.html';
    }, 1000);
}

async function checkPaymentStatus() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/orders/${orderCode}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        
        if (data.code === 0) {
            if (data.result.paymentStatus === 'PAID') {
                handlePaymentSuccess();
            } else {
                notify.warning('Đơn hàng chưa được thanh toán.');
            }
        }
    } catch (error) {
        console.error('Error checking payment status:', error);
        notify.error('Lỗi kiểm tra trạng thái thanh toán');
    }
}

async function cancelOrder() {
    const confirmed = await confirmDialog.show({
        title: 'Hủy đơn hàng',
        message: 'Bạn có chắc chắn muốn hủy đơn hàng này không? Hành động này không thể hoàn tác.',
        confirmText: 'Hủy đơn hàng',
        cancelText: 'Quay lại',
        type: 'danger'
    });

    if (!confirmed) {
        return;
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
                status: 'CANCELLED',
                cancelReason: 'Đã hủy bởi user'
            })
        });

        const data = await response.json();
        
        if (data.code === 0 || data.code === 1000) {
            notify.success('Đơn hàng đã được hủy thành công!', 1000);
            setTimeout(() => {
                window.location.href = 'products.html';
            }, 1000)
        } else {
            notify.error('Error: ' + data.message);
        }
    } catch (error) {
        console.error('Error cancelling order:', error);
        notify.error('Lỗi hủy đơn hàng');
    }
}

function copyTransferContent() {
    const content = document.getElementById('transferContent');
    content.select();
    document.execCommand('copy');
    
    const btn = event.currentTarget;
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-check"></i> Đã sao chép!';
    btn.classList.add('btn-success');
    btn.classList.remove('btn-outline-secondary');
    
    setTimeout(() => {
        btn.innerHTML = originalHTML;
        btn.classList.remove('btn-success');
        btn.classList.add('btn-outline-secondary');
    }, 2000);
}

function formatPrice(price) {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
}

function logout() {
    if (stompClient) {
        stompClient.disconnect();
    }
    localStorage.clear();
    sessionStorage.clear();
    window.location.href = '../index.html';
}

// Cleanup on page unload
window.addEventListener('beforeunload', function() {
    if (stompClient) {
        stompClient.disconnect();
    }
    if (countdownInterval) {
        clearInterval(countdownInterval);
    }
});