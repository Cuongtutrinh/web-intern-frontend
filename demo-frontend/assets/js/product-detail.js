const API_BASE_URL_DETAILS = 'http://localhost:8080';
let currentProduct = null;
let currentQuantity = 1;

document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('token');
    if (!token) {
        notify.warning('Vui lòng đăng nhập để xem chi tiết sản phẩm', 2000);
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 2000);
        return;
    }

    loadProductDetail();
});

function getProductIdFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('id');
}

async function loadProductDetail() {
    const productId = getProductIdFromURL();
    
    if (!productId) {
        showError('Không tìm thấy sản phẩm');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL_DETAILS}/api/products/detail/${productId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to load product');
        }

        const data = await response.json();
        
        if (data.code === 0 || data.code === 1000) {
            currentProduct = data.result;
            renderProductDetail(currentProduct);
            renderReviews(currentProduct);
        } else {
            showError(data.message || 'Không thể tải sản phẩm');
        }
    } catch (error) {
        console.error('Error loading product:', error);
        showError('Lỗi kết nối. Vui lòng thử lại sau.');
    }
}

function renderProductDetail(product) {
    document.getElementById('breadcrumb-product').textContent = product.name;
    document.title = `${product.name} - ShopApp`;

    const container = document.getElementById('productDetailContainer');
    
    const html = `
        <div class="product-detail-container">
            <div class="row no-gutters">
                <div class="col-md-6">
                    <div class="product-image-section">
                        <img src="${product.imageUrl}" alt="${product.name}" onerror="this.src='https://via.placeholder.com/500?text=No+Image'">
                    </div>
                </div>
                
                <div class="col-md-6">
                    <div class="product-info-section">
                        <div class="product-category">
                            <i class="fas fa-tag"></i> ${product.categoryName}
                        </div>
                        
                        <h1 class="product-title">${product.name}</h1>
                        
                        <div class="product-rating">
                            <div class="stars">
                                ${renderStars(product.averageRating || 0)}
                            </div>
                            <span class="rating-text">
                                ${product.averageRating ? product.averageRating.toFixed(1) : '0.0'} 
                                (${product.reviewCount || 0} đánh giá)
                            </span>
                        </div>
                        
                        <div class="product-price">
                            ${formatPrice(product.price)} <span>VNĐ</span>
                        </div>
                        
                        <div class="product-description">
                            <h5><i class="fas fa-info-circle"></i> Mô tả sản phẩm</h5>
                            <p>${product.description || 'Chưa có mô tả'}</p>
                        </div>
                        
                        <div class="quantity-selector">
                            <span class="quantity-label">Số lượng:</span>
                            <div class="quantity-controls">
                                <button class="quantity-btn" onclick="decreaseQuantity()">
                                    <i class="fas fa-minus"></i>
                                </button>
                                <input type="number" class="quantity-input" id="quantityInput" 
                                       value="1" min="1" max="99" readonly>
                                <button class="quantity-btn" onclick="increaseQuantity()">
                                    <i class="fas fa-plus"></i>
                                </button>
                            </div>
                        </div>
                        
                        <div class="action-buttons">
                            <button class="btn-add-cart btn-add-to-cart-detail" 
                                    data-product-id="${product.id}"
                                    data-product-name="${product.name}"
                                    data-product-image="${product.imageUrl}"
                                    style="width: 100%; max-width: 400px; margin: 0 auto; display: block;">
                                <i class="fas fa-shopping-cart"></i>
                                Thêm vào giỏ hàng
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    container.innerHTML = html;
    
    setupAddToCartButton();
}

function setupAddToCartButton() {
    const addToCartBtn = document.querySelector('.btn-add-to-cart-detail');
    
    if (!addToCartBtn) return;
    
    addToCartBtn.addEventListener('click', async function(e) {
        e.preventDefault();
        
        const token = localStorage.getItem('token');
        
        if (!token) {
            notify.warning('Vui lòng đăng nhập để thêm vào giỏ hàng', 2000);
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
            return;
        }
        
        const role = getUserRole();
        if (role === 'ADMIN') {
            notify.error('Admin không thể thêm vào giỏ hàng');
            return;
        }
        
        if (addToCartBtn.disabled) return;
        
        const originalHTML = addToCartBtn.innerHTML;
        addToCartBtn.disabled = true;
        addToCartBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang thêm...';
        
        const productId = addToCartBtn.dataset.productId;
        const productName = addToCartBtn.dataset.productName;
        const productImage = addToCartBtn.dataset.productImage;
        
        try {
            if (typeof cart !== 'undefined' && cart.addToCart) {
                await cart.addToCart(productId, currentQuantity, addToCartBtn, productImage);
                notify.success(`Đã thêm ${currentQuantity} sản phẩm vào giỏ hàng!`);
            } else {
                const response = await fetch(`${API_BASE_URL_DETAILS}/api/cart/add`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        productId: productId,
                        quantity: currentQuantity
                    })
                });
                
                const data = await response.json();
                
                if (response.ok && (data.code === 0 || data.code === 1000)) {
                    notify.success(`Đã thêm ${currentQuantity} sản phẩm vào giỏ hàng!`);
                    
                    // Update cart badge if cart object exists
                    if (typeof cart !== 'undefined') {
                        await cart.updateCartBadge();
                    }
                } else {
                    throw new Error(data.message || 'Không thể thêm vào giỏ hàng');
                }
            }
        } catch (error) {
            console.error('Error adding to cart:', error);
            notify.error(error.message || 'Lỗi kết nối. Vui lòng thử lại.');
        } finally {
            addToCartBtn.innerHTML = originalHTML;
            addToCartBtn.disabled = false;
        }
    });
}

function renderReviews(product) {
    const reviewsSection = document.getElementById('reviewsSection');
    const reviewsList = document.getElementById('reviewsList');
    const reviewCount = document.getElementById('reviewCount');
    const averageRating = document.getElementById('averageRating');
    const averageStars = document.getElementById('averageStars');
    const reviewSummary = document.getElementById('reviewSummary');
    
    reviewsSection.style.display = 'block';
    
    const totalReviews = product.reviewCount || 0;
    const avgRating = product.averageRating || 0;
    
    reviewCount.textContent = totalReviews;
    averageRating.textContent = avgRating.toFixed(1);
    averageStars.innerHTML = renderStars(avgRating);
    
    if (totalReviews > 0) {
        reviewSummary.textContent = `Dựa trên ${totalReviews} đánh giá`;
    } else {
        reviewSummary.textContent = 'Chưa có đánh giá';
    }
    
    if (!product.reviews || !Array.isArray(product.reviews) || product.reviews.length === 0) {
        reviewsList.innerHTML = `
            <div class="no-reviews text-center py-5">
                <i class="fas fa-comment-slash fa-4x text-muted mb-3"></i>
                <h4>Sản phẩm này chưa có đánh giá</h4>
                <p class="text-muted">Hãy là người đầu tiên đánh giá sản phẩm này sau khi mua hàng!</p>
            </div>
        `;
        return;
    }
    
    const reviewsHTML = product.reviews.map(review => `
        <div class="review-item border-bottom pb-3 mb-3">
            <div class="review-header d-flex justify-content-between align-items-start mb-2">
                <div class="review-user d-flex">
                    <div class="review-avatar bg-primary text-white rounded-circle d-flex align-items-center justify-content-center mr-3" 
                         style="width: 50px; height: 50px; font-size: 1.5rem;">
                        ${review.username ? review.username.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div class="review-user-info">
                        <h6 class="mb-0">${review.username || 'Anonymous'}</h6>
                        <small class="review-date text-muted">
                            <i class="far fa-clock"></i> ${formatReviewDate(review.createdAt)}
                        </small>
                    </div>
                </div>
                <div class="review-rating text-warning">
                    ${renderStars(review.rating || 0)}
                </div>
            </div>
            
            ${review.comment ? `
                <div class="review-comment mt-2 mb-2">
                    <p class="mb-0">${review.comment}</p>
                </div>
            ` : '<div class="review-comment text-muted"><em>Không có nhận xét</em></div>'}
        
        </div>
    `).join('');
    
    reviewsList.innerHTML = reviewsHTML;
}

function renderStars(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
    
    let starsHTML = '';
    
    for (let i = 0; i < fullStars; i++) {
        starsHTML += '<i class="fas fa-star"></i>';
    }
    
    if (hasHalfStar) {
        starsHTML += '<i class="fas fa-star-half-alt"></i>';
    }
    
    for (let i = 0; i < emptyStars; i++) {
        starsHTML += '<i class="far fa-star"></i>';
    }
    
    return starsHTML;
}

function decreaseQuantity() {
    const input = document.getElementById('quantityInput');
    if (currentQuantity > 1) {
        currentQuantity--;
        input.value = currentQuantity;
    }
}

function increaseQuantity() {
    const input = document.getElementById('quantityInput');
    if (currentQuantity < 99) {
        currentQuantity++;
        input.value = currentQuantity;
    }
}

function getUserRole() {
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

function formatPrice(price) {
    return new Intl.NumberFormat('vi-VN').format(price);
}

function formatReviewDate(dateString) {
    const date = new Date(dateString);
    
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return `${day}/${month}/${year} ${hours}:${minutes}`;
}

function showError(message) {
    const container = document.getElementById('productDetailContainer');
    container.innerHTML = `
        <div class="alert alert-danger text-center">
            <i class="fas fa-exclamation-circle fa-3x mb-3"></i>
            <h4>${message}</h4>
            <a href="products.html" class="btn btn-primary mt-3">
                <i class="fas fa-arrow-left"></i> Quay lại danh sách sản phẩm
            </a>
        </div>
    `;
}