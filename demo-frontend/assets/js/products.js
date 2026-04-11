document.addEventListener('DOMContentLoaded', function() {
    const productList = document.getElementById('product-list');
    const categoryFilter = document.getElementById('category-filter');
    const productCount = document.getElementById('product-count');
    const searchInput = document.getElementById('search-input');
    const searchForm = document.getElementById('search-form');
    const searchSuggestions = document.getElementById('search-suggestions');
    const clearSearchBtn = document.getElementById('clear-search');
    
    let allProducts = []; 
    let allCategories = [];
    let currentSearchTerm = '';
    let currentCategoryId = '';
    let currentPage = 0;
    let totalPages = 0;
    let pageSize = 12;

    function initFromURLParams() {
        const urlParams = new URLSearchParams(window.location.search);
        const searchParam = urlParams.get('search');
        const categoryParam = urlParams.get('category');
        const pageParam = urlParams.get('page');
        
        if (searchParam) {
            currentSearchTerm = searchParam;
            searchInput.value = searchParam;
            clearSearchBtn.classList.add('show');
        }
        
        if (categoryParam) {
            currentCategoryId = categoryParam;
        }
        
        if (pageParam) {
            currentPage = parseInt(pageParam);
        }
    }

    function updateURL() {
        const params = new URLSearchParams();
        
        if (currentSearchTerm) {
            params.set('search', currentSearchTerm);
        }
        
        if (currentCategoryId) {
            params.set('category', currentCategoryId);
        }
        
        if (currentPage > 0) {
            params.set('page', currentPage);
        }
        
        const newURL = params.toString() 
            ? `${window.location.pathname}?${params.toString()}`
            : window.location.pathname;
        
        window.history.pushState({}, '', newURL);
    }

    function removeAccents(str) {
        return str.normalize('NFD')
                  .replace(/[\u0300-\u036f]/g, '')
                  .replace(/đ/g, 'd')
                  .replace(/Đ/g, 'D');
    }

    function setupSearch() {
        let searchTimeout;
        
        searchInput.addEventListener('input', function() {
            const searchTerm = this.value.trim();
            
            if (searchTerm.length > 0) {
                clearSearchBtn.classList.add('show');
                
                // Debounce search suggestions
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    fetchSearchSuggestions(searchTerm);
                }, 300);
            } else {
                clearSearchBtn.classList.remove('show');
                hideSuggestions();
            }
        });

        searchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            performSearch();
        });

        clearSearchBtn.addEventListener('click', function() {
            searchInput.value = '';
            currentSearchTerm = '';
            currentPage = 0;
            clearSearchBtn.classList.remove('show');
            hideSuggestions();
            updateURL();
            fetchProductsPaginated();
        });

        document.addEventListener('click', function(e) {
            if (!searchInput.contains(e.target) && !searchSuggestions.contains(e.target)) {
                hideSuggestions();
            }
        });
    }

    // FETCH ALL PRODUCTS FOR SEARCH SUGGESTIONS
    function fetchSearchSuggestions(searchTerm) {
        
        // Show loading in suggestions
        searchSuggestions.innerHTML = `
            <div class="text-center p-3">
                <i class="fas fa-spinner fa-spin"></i> Đang tìm kiếm...
            </div>
        `;
        searchSuggestions.classList.add('show');
        
        let url = `http://localhost:8080/api/products/search?keyword=${encodeURIComponent(searchTerm)}`;
        
        if (currentCategoryId) {
            url += `&categoryId=${currentCategoryId}`;
        }
        
        fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        })
            .then(response => {
                if (!response.ok) {
                    throw new Error('Failed to fetch suggestions');
                }
                return response.json();
            })
            .then(data => {
                const products = data.result || data;
                showSuggestions(searchTerm, products);
            })
            .catch(error => {
                console.error('Error fetching suggestions:', error);
                searchSuggestions.innerHTML = `
                    <div class="text-center text-muted p-3">
                        <i class="fas fa-exclamation-triangle"></i> Lỗi tìm kiếm
                    </div>
                `;
            });
    }

    function showSuggestions(searchTerm, products) {
        if (!products || products.length === 0) {
            searchSuggestions.innerHTML = `
                <div class="no-results">
                    <i class="fas fa-search" style="font-size: 48px; color: #dee2e6; margin-bottom: 10px;"></i>
                    <p>Không tìm thấy sản phẩm nào</p>
                    <small class="text-muted">Thử tìm kiếm với từ khóa khác</small>
                </div>
            `;
            searchSuggestions.classList.add('show');
            return;
        }

        const limitedMatches = products.slice(0, 8);
        
        const suggestionsHTML = limitedMatches.map(product => {
            const categoryName = product.danhmuc && product.danhmuc.name 
                ? product.danhmuc.name 
                : 'Uncategorized';
            
            const imageUrl = product.imageUrl 
                ? product.imageUrl 
                : 'https://via.placeholder.com/50x50?text=No+Image';
            
            const formattedPrice = formatPrice(product.price);
            
            const regex = new RegExp(`(${escapeRegex(searchTerm)})`, 'gi');
            const highlightedName = product.name.replace(regex, '<strong>$1</strong>');
            
            return `
                <div class="suggestion-item" data-product-id="${product.id}">
                    <img src="${imageUrl}" 
                         alt="${product.name}" 
                         class="suggestion-img"
                         onerror="this.src='https://via.placeholder.com/50x50?text=No+Image'">
                    <div class="suggestion-info">
                        <div class="suggestion-name">${highlightedName}</div>
                        <div class="suggestion-category">
                            <i class="fas fa-tag"></i> ${categoryName}
                        </div>
                    </div>
                    <div class="suggestion-price">${formattedPrice}</div>
                </div>
            `;
        }).join('');

        const footer = products.length > 8 
            ? `<div class="suggestion-footer">
                   <button class="btn btn-sm btn-primary btn-block" onclick="document.getElementById('search-form').dispatchEvent(new Event('submit'))">
                       Xem tất cả ${products.length} kết quả
                   </button>
               </div>`
            : '';

        searchSuggestions.innerHTML = suggestionsHTML + footer;
        searchSuggestions.classList.add('show');

        const suggestionItems = searchSuggestions.querySelectorAll('.suggestion-item');
        suggestionItems.forEach(item => {
            item.addEventListener('click', function() {
                const productId = this.getAttribute('data-product-id');
                const product = products.find(p => p.id == productId);
                
                if (product) {
                    searchInput.value = product.name;
                    currentSearchTerm = product.name;
                    hideSuggestions();
                    performSearch();
                }
            });
        });
    }

    function escapeRegex(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function hideSuggestions() {
        searchSuggestions.classList.remove('show');
        setTimeout(() => {
            searchSuggestions.innerHTML = '';
        }, 300);
    }

    function performSearch() {
        const searchTerm = searchInput.value.trim();
        currentSearchTerm = searchTerm;
        currentPage = 0; 
        hideSuggestions();
        updateURL();
        
        if (searchTerm) {
            notify.success(`Đang tìm kiếm: "${searchTerm}"`, 1500);
        }
        
        fetchProductsPaginated();
    }

    function fetchCategories() {
        fetch('http://localhost:8080/api/danhmucs', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        })
            .then(response => {
                if (!response.ok) {
                    throw new Error('Failed to load categories');
                }
                return response.json();
            })
            .then(data => {
                allCategories = data.result || data;
                renderCategoryFilter(allCategories);
            })
            .catch(error => {
                console.error('Error loading categories:', error);
                if (categoryFilter) {
                    categoryFilter.innerHTML = '<option value="">Lỗi tải danh mục</option>';
                }
            });
    }

    function renderCategoryFilter(categories) {
        if (!categoryFilter) {
            return;
        }
        
        categoryFilter.innerHTML = '<option value="">Tất cả danh mục</option>';
        
        if (Array.isArray(categories) && categories.length > 0) {
            categories.forEach(category => {
                const option = document.createElement('option');
                option.value = category.id;
                option.textContent = category.name;
                categoryFilter.appendChild(option);
            });
        } else {
            categoryFilter.innerHTML += '<option value="" disabled>Không có danh mục nào</option>';
        }
        
        if (currentCategoryId) {
            categoryFilter.value = currentCategoryId;
        }
        
        categoryFilter.addEventListener('change', function() {
            currentCategoryId = this.value;
            currentPage = 0; 
            updateURL();
            fetchProductsPaginated();
        });
    }

    // FETCH PRODUCTS WITH PAGINATION
    function fetchProductsPaginated() {
        
        productList.innerHTML = `
            <div class="col-12">
                <div class="loading-state">
                    <i class="fas fa-spinner spinner"></i>
                    <p>Đang tải sản phẩm...</p>
                </div>
            </div>
        `;
        
        let url = `http://localhost:8080/api/products/paginated/search?page=${currentPage}&size=${pageSize}`;
        
        if (currentSearchTerm) {
            url += `&keyword=${encodeURIComponent(currentSearchTerm)}`;
        }
        
        if (currentCategoryId) {
            url += `&categoryId=${currentCategoryId}`;
        }
        
        fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json'
            }
        })
            .then(response => {
                if (!response.ok) {
                    throw new Error('Failed to load products');
                }
                return response.json();
            })
            .then(data => {
                const pageData = data.result;
                totalPages = pageData.totalPages;
                
                renderProducts(pageData.products);
                renderPagination(pageData);
                updateProductCount(pageData);
            })
            .catch(error => {
                console.error('Error loading products:', error);
                productList.innerHTML = '<div class="col-12"><p class="text-danger">Lỗi tải sản phẩm</p></div>';
            });
    }

    function updateProductCount(pageData) {
        if (!productCount) return;
        
        const searchText = currentSearchTerm ? ` cho "${currentSearchTerm}"` : '';
        const categoryText = currentCategoryId ? ` trong danh mục` : '';
        
        const startIndex = pageData.currentPage * pageData.pageSize + 1;
        const endIndex = Math.min(startIndex + pageData.products.length - 1, pageData.totalElements);
        
        productCount.innerHTML = `
            Hiển thị <strong>${startIndex}-${endIndex}</strong> 
            trong tổng số <strong>${pageData.totalElements}</strong> sản phẩm${searchText}${categoryText}
        `;
    }

    function renderProducts(products) {
        productList.innerHTML = '';
        
        if (!Array.isArray(products) || products.length === 0) {
            productList.innerHTML = `
                <div class="col-12">
                    <div class="text-center text-muted" style="padding: 60px 20px;">
                        <i class="fas fa-box-open" style="font-size: 80px; color: #dee2e6; margin-bottom: 20px;"></i>
                        <h4>Không có sản phẩm nào</h4>
                        <p>Không tìm thấy sản phẩm phù hợp với tiêu chí tìm kiếm của bạn</p>
                        ${currentSearchTerm || currentCategoryId ? `
                            <button class="btn btn-primary mt-3" onclick="window.location.href='products.html'">
                                <i class="fas fa-redo"></i> Xem tất cả sản phẩm
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
            return;
        }
        
        products.forEach(product => {
            const productItem = document.createElement('div');
            productItem.className = 'col-md-4 mb-4';
            
            const categoryName = product.danhmuc && product.danhmuc.name 
                ? product.danhmuc.name 
                : 'Uncategorized';
            
            const categoryBadgeClass = product.danhmuc 
                ? 'badge-info' 
                : 'badge-secondary';
            
            const description = product.description 
                ? (product.description.length > 100 
                    ? product.description.substring(0, 100) + '...' 
                    : product.description)
                : 'No description available';
            
            const imageUrl = product.imageUrl 
                ? product.imageUrl 
                : 'https://via.placeholder.com/300x200?text=No+Image';
            
            const formattedPrice = formatPrice(product.price);
            
            productItem.innerHTML = `
                <div class="card h-100 shadow-sm product-card" style="cursor: pointer; transition: transform 0.3s;">
                    <div class="product-clickable-area" data-product-id="${product.id}">
                        <img src="${imageUrl}" 
                            class="card-img-top" 
                            alt="${product.name}"
                            style="height: 200px; object-fit: cover;"
                            onerror="this.src='https://via.placeholder.com/300x200?text=No+Image'">
                        <div class="card-body d-flex flex-column">
                            <div class="mb-2">
                                <span class="badge ${categoryBadgeClass}">${categoryName}</span>
                            </div>
                            <h5 class="card-title">${product.name}</h5>
                            <p class="card-text text-muted" style="font-size: 0.9em;">
                                ${description}
                            </p>
                            <div class="mt-auto">
                                <p class="card-text mb-2">
                                    <strong class="text-success" style="font-size: 1.3em;">${formattedPrice}</strong>
                                </p>
                            </div>
                        </div>
                    </div>
                    <div class="card-footer bg-white border-0 pb-3">
                        <button class="btn btn-primary btn-block btn-add-to-cart" 
                                data-product-id="${product.id}"
                                data-product-name="${product.name}"
                                data-product-price="${product.price}"
                                data-product-image="${imageUrl}">
                            <i class="fas fa-shopping-cart"></i> Mua ngay
                        </button>
                    </div>
                </div>
            `;
            productList.appendChild(productItem);
        });

        document.querySelectorAll('.product-card').forEach(card => {
            card.addEventListener('mouseenter', function() {
                this.style.transform = 'translateY(-5px)';
                this.style.boxShadow = '0 8px 16px rgba(0,0,0,0.15)';
            });
            card.addEventListener('mouseleave', function() {
                this.style.transform = 'translateY(0)';
                this.style.boxShadow = '';
            });
        });

        setupProductNavigation();
    }

    function setupProductNavigation() {
        document.querySelectorAll('.product-clickable-area').forEach(area => {
            area.addEventListener('click', function(e) {
                // Prevent navigation if clicking on image or text
                const productId = this.getAttribute('data-product-id');
                if (productId) {
                    window.location.href = `product-detail.html?id=${productId}`;
                }
            });
        });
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

    // RENDER PAGINATION
    function renderPagination(pageData) {
        const existingPagination = document.querySelector('.pagination-container');
        if (existingPagination) {
            existingPagination.remove();
        }
        
        if (pageData.totalPages <= 1) {
            return;
        }
        
        const paginationContainer = document.createElement('div');
        paginationContainer.className = 'col-12 pagination-container';
        
        let paginationHTML = '<nav><ul class="pagination justify-content-center">';
        
        paginationHTML += `
            <li class="page-item ${!pageData.hasPrevious ? 'disabled' : ''}">
                <a class="page-link" href="#" data-page="${pageData.currentPage - 1}">
                    <i class="fas fa-chevron-left"></i> Trước
                </a>
            </li>
        `;
        
        const maxPagesToShow = 5;
        let startPage = Math.max(0, pageData.currentPage - Math.floor(maxPagesToShow / 2));
        let endPage = Math.min(pageData.totalPages - 1, startPage + maxPagesToShow - 1);
        
        if (endPage - startPage < maxPagesToShow - 1) {
            startPage = Math.max(0, endPage - maxPagesToShow + 1);
        }
        
        if (startPage > 0) {
            paginationHTML += `
                <li class="page-item">
                    <a class="page-link" href="#" data-page="0">1</a>
                </li>
            `;
            if (startPage > 1) {
                paginationHTML += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
            }
        }
        
        for (let i = startPage; i <= endPage; i++) {
            paginationHTML += `
                <li class="page-item ${i === pageData.currentPage ? 'active' : ''}">
                    <a class="page-link" href="#" data-page="${i}">${i + 1}</a>
                </li>
            `;
        }
        
        if (endPage < pageData.totalPages - 1) {
            if (endPage < pageData.totalPages - 2) {
                paginationHTML += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
            }
            paginationHTML += `
                <li class="page-item">
                    <a class="page-link" href="#" data-page="${pageData.totalPages - 1}">${pageData.totalPages}</a>
                </li>
            `;
        }

        paginationHTML += `
            <li class="page-item ${!pageData.hasNext ? 'disabled' : ''}">
                <a class="page-link" href="#" data-page="${pageData.currentPage + 1}">
                    Sau <i class="fas fa-chevron-right"></i>
                </a>
            </li>
        `;
        
        paginationHTML += '</ul></nav>';
        
        paginationContainer.innerHTML = paginationHTML;
        productList.parentElement.appendChild(paginationContainer);
        
        const pageLinks = paginationContainer.querySelectorAll('.page-link');
        pageLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                const page = parseInt(this.getAttribute('data-page'));
                
                if (!isNaN(page) && page >= 0 && page < totalPages) {
                    currentPage = page;
                    updateURL();
                    fetchProductsPaginated();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
            });
        });
    }
    
    function formatPrice(price) {
        return new Intl.NumberFormat('vi-VN', { 
            style: 'currency', 
            currency: 'VND' 
        }).format(price);
    }
    
    initFromURLParams(); 
    setupSearch();
    fetchCategories();
    fetchProductsPaginated();
});