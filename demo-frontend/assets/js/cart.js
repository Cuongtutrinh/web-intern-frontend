const API_BASE_URL = 'http://localhost:8080';

class ShoppingCart {
    constructor() {
        this.cartData = null;
        this.selectedItems = new Set();
        this.init();
    }

    init() {
        this.createCartModal();
        this.attachEventListeners();
        this.loadCart();
    }

    createCartModal() {
        const modalHTML = `
            <div class="cart-overlay" id="cartOverlay" onclick="cart.closeCart()"></div>
            <div class="cart-modal" id="cartModal">
                <div class="cart-header">
                    <h3><i class="fas fa-shopping-cart"></i> Giỏ hàng của tôi</h3>
                    <button class="cart-close" onclick="cart.closeCart()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>

                <div class="cart-select-all" id="cartSelectAll" style="display:none;">
                    <input type="checkbox" id="selectAllCheckbox" onchange="cart.toggleSelectAll(this)">
                    <label for="selectAllCheckbox">Chọn tất cả</label>
                </div>

                <div class="cart-body" id="cartBody">
                    <div class="cart-empty">
                        <i class="fas fa-shopping-cart"></i>
                        <h4>Giỏ hàng trống</h4>
                        <p>Hãy thêm sản phẩm vào giỏ hàng!</p>
                    </div>
                </div>

                <div class="cart-footer" id="cartFooter" style="display:none;">
                    <div class="cart-summary">
                        <div class="cart-summary-row">
                            <span>Đã chọn:</span>
                            <span id="selectedCount">0 sản phẩm</span>
                        </div>
                        <div class="cart-summary-row total">
                            <span>Tổng tiền:</span>
                            <span class="cart-total-value" id="cartTotal">0 VND</span>
                        </div>
                    </div>
                    <button class="btn-checkout" onclick="cart.checkout()" id="btnCheckout" disabled>
                        <i class="fas fa-credit-card mr-2"></i> Thanh toán
                    </button>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }

    attachEventListeners() {
        document.addEventListener('click', (e) => {
            const button = e.target.closest('.btn-add-to-cart');
            if (button && !button.disabled) {
                e.preventDefault();
                e.stopPropagation();
                
                const token = localStorage.getItem('token');
                if (!token) {
                    notify.warning('Vui lòng đăng nhập để thêm vào giỏ hàng');
                    setTimeout(() => {
                        window.location.href = 'login.html';
                    }, 1500);
                    return;
                }
                
                // Check role
                const role = this.getUserRole();
                if (role === 'ADMIN') {
                    notify.error('Admin không thể mua hàng');
                    return;
                }
                
                const productId = button.dataset.productId;
                const productImage = button.dataset.productImage;
                const productName = button.dataset.productName;
                this.addToCart(productId, 1, button, productImage, productName);
            }
        });
    }

    async loadCart() {
        const token = localStorage.getItem('token');
        if (!token) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/cart`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.cartData = data.result;
                this.updateCartUI();
                this.updateCartBadge();
            }
        } catch (error) {
            console.error('Error loading cart:', error);
        }
    }

    async addToCart(productId, quantity, buttonElement, productImage, productName) {
        const token = localStorage.getItem('token');
        if (!token) {
            notify.warning('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng!');
            window.location.href = '/demo-frontend/pages/login.html';
            return;
        }

        const originalHTML = buttonElement.innerHTML;
        buttonElement.disabled = true;
        buttonElement.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang thêm...';

        try {
            // Flying animation
            this.createFlyingProduct(buttonElement, productImage);

            const response = await fetch(`${API_BASE_URL}/api/cart/add`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ productId: parseInt(productId), quantity })
            });

            if (response.ok) {
                const data = await response.json();
                this.cartData = data.result;
                this.updateCartUI();
                this.updateCartBadge();
                
                // Show success feedback on button
                buttonElement.innerHTML = '<i class="fas fa-check"></i> Đã thêm';
                buttonElement.classList.remove('btn-primary');
                buttonElement.classList.add('btn-success');
                
                const notifyMsg = productName ? `Đã thêm "${productName}" vào giỏ hàng` : 'Đã thêm vào giỏ hàng!';
                notify.success(notifyMsg);
                
                setTimeout(() => {
                    buttonElement.innerHTML = originalHTML;
                    buttonElement.classList.remove('btn-success');
                    buttonElement.classList.add('btn-primary');
                    buttonElement.disabled = false;
                }, 2000);
            } else {
                throw new Error('Không thể thêm vào giỏ hàng');
            }
        } catch (error) {
            console.error('Error adding to cart:', error);
            notify.error('Có lỗi xảy ra. Vui lòng thử lại!');
            
            buttonElement.innerHTML = originalHTML;
            buttonElement.disabled = false;
        }
    }

    createFlyingProduct(startElement, imageUrl) {
        const cartIcon = document.querySelector('.cart-icon');
        if (!cartIcon) return;

        const startRect = startElement.getBoundingClientRect();
        const endRect = cartIcon.getBoundingClientRect();

        const flyingDiv = document.createElement('div');
        flyingDiv.className = 'flying-product';
        flyingDiv.style.left = `${startRect.left}px`;
        flyingDiv.style.top = `${startRect.top}px`;
        flyingDiv.innerHTML = `<img src="${imageUrl || '/demo-frontend/assets/images/placeholder.png'}" alt="Product">`;

        document.body.appendChild(flyingDiv);

        // Animate
        setTimeout(() => {
            flyingDiv.style.transition = 'all 1s cubic-bezier(0.5, 0, 0.5, 1)';
            flyingDiv.style.left = `${endRect.left}px`;
            flyingDiv.style.top = `${endRect.top}px`;
            flyingDiv.style.transform = 'scale(0.2)';
            flyingDiv.style.opacity = '0';
        }, 10);

        setTimeout(() => {
            flyingDiv.remove();
        }, 1000);
    }

    updateCartUI() {
        const cartBody = document.getElementById('cartBody');
        const cartFooter = document.getElementById('cartFooter');
        const cartSelectAll = document.getElementById('cartSelectAll');

        if (!this.cartData || this.cartData.items.length === 0) {
            cartBody.innerHTML = `
                <div class="cart-empty">
                    <i class="fas fa-shopping-cart"></i>
                    <h4>Giỏ hàng trống</h4>
                    <p>Hãy thêm sản phẩm vào giỏ hàng!</p>
                </div>
            `;
            cartFooter.style.display = 'none';
            cartSelectAll.style.display = 'none';
            return;
        }

        cartSelectAll.style.display = 'flex';
        
        cartBody.innerHTML = this.cartData.items.map(item => `
            <div class="cart-item">
                <input type="checkbox" 
                       class="cart-item-checkbox" 
                       data-item-id="${item.id}"
                       data-product-id="${item.productId}"
                       data-product-name="${item.productName}"
                       data-product-image="${item.productImageUrl || ''}"
                       data-price="${item.price}"
                       data-quantity="${item.quantity}"
                       data-subtotal="${item.subTotal}"
                       ${this.selectedItems.has(item.id) ? 'checked' : ''}
                       onchange="cart.toggleItemSelection(${item.id})">
                <img src="${item.productImageUrl || '/demo-frontend/assets/images/placeholder.png'}" 
                     alt="${item.productName}" 
                     class="cart-item-image"
                     onerror="this.src='/demo-frontend/assets/images/placeholder.png'">
                <div class="cart-item-details">
                    <div class="cart-item-name">${item.productName}</div>
                    <div class="cart-item-price">${this.formatPrice(item.price)}</div>
                    <div class="cart-item-quantity">
                        <button class="qty-btn" onclick="cart.updateQuantity(${item.id}, ${item.quantity - 1})">-</button>
                        <span class="qty-value">${item.quantity}</span>
                        <button class="qty-btn" onclick="cart.updateQuantity(${item.id}, ${item.quantity + 1})">+</button>
                        <button class="cart-item-remove" onclick="cart.removeItem(${item.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `).join('');

        this.updateCartSummary();
        cartFooter.style.display = 'block';
        this.updateSelectAllCheckbox();
    }

    toggleItemSelection(itemId) {
        if (this.selectedItems.has(itemId)) {
            this.selectedItems.delete(itemId);
        } else {
            this.selectedItems.add(itemId);
        }
        this.updateCartSummary();
        this.updateSelectAllCheckbox();
    }

    toggleSelectAll(checkbox) {
        const allCheckboxes = document.querySelectorAll('.cart-item-checkbox');
        
        if (checkbox.checked) {
            this.selectedItems.clear();
            allCheckboxes.forEach(cb => {
                const itemId = parseInt(cb.dataset.itemId);
                this.selectedItems.add(itemId);
                cb.checked = true;
            });
        } else {
            this.selectedItems.clear();
            allCheckboxes.forEach(cb => cb.checked = false);
        }
        
        this.updateCartSummary();
    }

    updateSelectAllCheckbox() {
        const selectAllCheckbox = document.getElementById('selectAllCheckbox');
        const allCheckboxes = document.querySelectorAll('.cart-item-checkbox');
        
        if (allCheckboxes.length === 0) return;
        
        const allChecked = Array.from(allCheckboxes).every(cb => cb.checked);
        selectAllCheckbox.checked = allChecked;
    }

    updateCartSummary() {
        const selectedCheckboxes = document.querySelectorAll('.cart-item-checkbox:checked');
        const count = selectedCheckboxes.length;
        
        let total = 0;
        selectedCheckboxes.forEach(cb => {
            total += parseFloat(cb.dataset.subtotal);
        });
        
        document.getElementById('selectedCount').textContent = `${count} sản phẩm`;
        document.getElementById('cartTotal').textContent = this.formatPrice(total);
        
        const btnCheckout = document.getElementById('btnCheckout');
        btnCheckout.disabled = count === 0;
    }

    updateCartBadge() {
        const badge = document.querySelector('.cart-badge');
        if (badge && this.cartData) {
            badge.textContent = this.cartData.totalItems || 0;
            badge.style.display = this.cartData.totalItems > 0 ? 'flex' : 'none';
        }
    }

    async updateQuantity(itemId, newQuantity) {
        const token = localStorage.getItem('token');
        if (newQuantity < 1) return;

        try {
            const response = await fetch(`${API_BASE_URL}/api/cart/items/${itemId}?quantity=${newQuantity}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.cartData = data.result;
                this.updateCartUI();
                this.updateCartBadge();
            }
        } catch (error) {
            console.error('Error updating quantity:', error);
        }
    }

    async removeItem(itemId) {
        const confirmed = await confirmDialog.show({
            title: 'Xóa sản phẩm này khỏi giỏ hàng',
            message: 'Bạn có chắc chắn muốn xóa sản phẩm này?',
            confirmText: 'Xóa',
            cancelText: 'Hủy',
            type: 'danger'
        });

        if (!confirmed) return;

        const token = localStorage.getItem('token');
        try {
            const response = await fetch(`${API_BASE_URL}/api/cart/items/${itemId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.cartData = data.result;
                this.selectedItems.delete(itemId);
                this.updateCartUI();
                this.updateCartBadge();
                this.showNotification('Đã xóa khỏi giỏ hàng!');
            }
        } catch (error) {
            console.error('Error removing item:', error);
        }
    }

    openCart() {
        document.getElementById('cartModal').classList.add('show');
        document.getElementById('cartOverlay').classList.add('show');
    }

    closeCart() {
        document.getElementById('cartModal').classList.remove('show');
        document.getElementById('cartOverlay').classList.remove('show');
    }

    checkout() {
        const selectedCheckboxes = document.querySelectorAll('.cart-item-checkbox:checked');
        
        if (selectedCheckboxes.length === 0) {
            notify.warning('Vui lòng chọn sản phẩm để thanh toán!');
            return;
        }
        
        const selectedItems = Array.from(selectedCheckboxes).map(cb => ({
            id: parseInt(cb.dataset.itemId),
            productId: parseInt(cb.dataset.productId),
            productName: cb.dataset.productName,
            productImageUrl: cb.dataset.productImage,
            price: parseFloat(cb.dataset.price),
            quantity: parseInt(cb.dataset.quantity),
            subTotal: parseFloat(cb.dataset.subtotal)
        }));
        
        console.log('Selected items for checkout:', selectedItems);
        
        sessionStorage.setItem('checkoutItems', JSON.stringify(selectedItems));
        
        this.closeCart();
        window.location.href = 'checkout.html';
    }

    formatPrice(price) {
        return new Intl.NumberFormat('vi-VN', { 
            style: 'currency', 
            currency: 'VND' 
        }).format(price);
    }

    getUserRole() {
        const token = localStorage.getItem('token');
        if (!token) return null;
        
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.scope || 'USER';
        } catch (error) {
            console.error('Error decoding token:', error);
            return null;
        }
    }

    showNotification(message) {
        // Simple notification
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            background: linear-gradient(135deg, #10b981, #059669);
            color: white;
            padding: 15px 25px;
            border-radius: 10px;
            box-shadow: 0 5px 20px rgba(16, 185, 129, 0.3);
            z-index: 10000;
            font-weight: 600;
            animation: slideInRight 0.3s ease-out;
        `;
        notification.innerHTML = `<i class="fas fa-check-circle mr-2"></i>${message}`;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease-out';
            setTimeout(() => notification.remove(), 300);
        }, 2000);
    }
}

const cart = new ShoppingCart();
window.cart = cart;