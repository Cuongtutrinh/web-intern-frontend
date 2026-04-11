document.addEventListener("DOMContentLoaded", function() {
    const userRole = getUserRole();
    console.log('Current user role:', userRole);
    
    if (userRole !== 'ADMIN') {
        notify.error('Truy cập bị từ chối!: Chỉ Admin có thể truy cập trang này' + userRole, 3000);
        setTimeout(() => {
            window.location.href = '../pages/products.html';
        }, 3000);
        return;
    }

    const productForm = document.getElementById("add-product-form");
    const productList = document.getElementById("product-list");
    const categorySelect = document.getElementById("productCategory");
    const formTitle = document.getElementById("form-title");
    const submitButton = document.getElementById("submit-button");
    const cancelButton = document.getElementById("cancel-button");
    
    // SEARCH ELEMENTS
    const searchProductInput = document.getElementById("searchProductInput");
    const clearSearchProduct = document.getElementById("clearSearchProduct");
    const productSearchCount = document.getElementById("productSearchCount");
    
    // IMAGE ELEMENTS
    const productImageInput = document.getElementById("productImage");
    const imagePreview = document.getElementById("imagePreview");
    const previewImg = document.getElementById("previewImg");
    const removeImageBtn = document.getElementById('removeImageBtn');
    const currentImageUrlInput = document.getElementById('currentImageUrl');
    
    let isEditing = false;
    let editingProductId = null;
    let allProducts = [];
    
    // Setup image preview
    if (productImageInput) {
        productImageInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    previewImg.src = e.target.result;
                    imagePreview.style.display = 'block';
                };
                reader.readAsDataURL(file);
            } else {
                imagePreview.style.display = 'none';
            }
        });
    }
    let currentSearchTerm = '';

    function setupImagePreview() {
        if (!productImageInput) return;
        
        // Handle file selection
        productImageInput.addEventListener('change', handleImageSelect);
        
        // Handle remove image button
        if (removeImageBtn) {
            removeImageBtn.addEventListener('click', handleRemoveImage);
        }
    }

    function handleImageSelect(e) {
        const file = e.target.files[0];
        
        if (!file) {
            hideImagePreview();
            return;
        }
        
        // Validate file
        const validation = validateImageFile(file);
        if (!validation.valid) {
            showImageError(validation.message);
            productImageInput.value = '';
            hideImagePreview();
            return;
        }
        
        // Show preview
        const reader = new FileReader();
        reader.onload = function(e) {
            previewImg.src = e.target.result;
            showImagePreview();
            showImageSuccess('Image selected successfully');
        };
        reader.onerror = function() {
            showImageError('Failed to read image file');
        };
        reader.readAsDataURL(file);
    }

    function handleRemoveImage() {
        productImageInput.value = '';
        hideImagePreview();

        if (isEditing) {
            currentImageUrlInput.value = '';
        }
    }

    function validateImageFile(file) {
        // Check if file exists
        if (!file) {
            return { valid: false, message: 'No file selected' };
        }
        
        // Check file type
        const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (!validTypes.includes(file.type)) {
            return { 
                valid: false, 
                message: 'Invalid file type. Please upload JPG, PNG, GIF, or WebP' 
            };
        }
        
        // Check file size (max 10MB)
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (file.size > maxSize) {
            return { 
                valid: false, 
                message: 'File size too large. Maximum size is 10MB' 
            };
        }
        
        return { valid: true };
    }

    function showImagePreview() {
        if (imagePreview) {
            imagePreview.style.display = 'block';
        }
    }

    function hideImagePreview() {
        if (imagePreview) {
            imagePreview.style.display = 'none';
        }
        if (previewImg) {
            previewImg.src = '';
        }
    }

    function loadImageForEdit(imageUrl) {
        if (!imageUrl) {
            hideImagePreview();
            return;
        }
        
        previewImg.src = imageUrl;
        currentImageUrlInput.value = imageUrl;
        showImagePreview();
    }

    function resetImageForm() {
        if (productImageInput) {
            productImageInput.value = '';
        }
        if (currentImageUrlInput) {
            currentImageUrlInput.value = '';
        }
        hideImagePreview();
        clearImageMessages();
    }

    function showImageError(message) {
        clearImageMessages();
        const errorDiv = document.createElement('div');
        errorDiv.className = 'image-error';
        errorDiv.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
        productImageInput.parentElement.appendChild(errorDiv);
        
        setTimeout(() => errorDiv.remove(), 5000);
    }

    function showImageSuccess(message) {
        clearImageMessages();
        const successDiv = document.createElement('div');
        successDiv.className = 'image-success';
        successDiv.innerHTML = `<i class="fas fa-check-circle"></i> ${message}`;
        productImageInput.parentElement.appendChild(successDiv);
        
        setTimeout(() => successDiv.remove(), 3000);
    }

    function clearImageMessages() {
        const existing = productImageInput?.parentElement.querySelectorAll('.image-error, .image-success');
        existing?.forEach(el => el.remove());
    }

    async function createProductWithImage(formData) {
        const token = localStorage.getItem('token');
        
        const response = await fetch('http://localhost:8080/api/products/createProduct', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to create product');
        }
        
        return await response.json();
    }

    function buildProductFormData() {
        const formData = new FormData();
        
        // Get form values
        const name = document.getElementById('productName').value.trim();
        const description = document.getElementById('productDescription').value.trim();
        const price = document.getElementById('productPrice').value.trim();
        const categoryId = document.getElementById('productCategory').value;
        const imageFile = productImageInput.files[0];
        
        // Append text fields
        formData.append('name', name);
        formData.append('description', description);
        formData.append('price', price);
        
        if (categoryId) {
            formData.append('danhmucId', categoryId);
        }
        
        // Append image
        if (imageFile) {
            formData.append('image', imageFile);
        } else if (isEditing && currentImageUrlInput.value) {
            // Keep current image when editing
            formData.append('currentImageUrl', currentImageUrlInput.value);
        }
        
        return formData;
    }

    // INITIALIZE FROM URL PARAMS
    function initFromURLParams() {
        const urlParams = new URLSearchParams(window.location.search);
        const searchParam = urlParams.get('search');
        
        if (searchParam) {
            currentSearchTerm = searchParam;
            searchProductInput.value = searchParam;
            clearSearchProduct.style.display = 'block';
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

    // REMOVE ACCENTS FUNCTION
    function removeAccents(str) {
        if (!str) return '';
        return str.normalize('NFD')
                  .replace(/[\u0300-\u036f]/g, '')
                  .replace(/đ/g, 'd')
                  .replace(/Đ/g, 'D');
    }

    // SEARCH SETUP
    function setupSearch() {
        if (!searchProductInput || !clearSearchProduct) {
            console.warn('Search elements not found');
            return;
        }

        let searchTimeout;
        searchProductInput.addEventListener('input', function() {
            const searchTerm = this.value.trim();
            currentSearchTerm = searchTerm;
            
            if (searchTerm.length > 0) {
                clearSearchProduct.style.display = 'block';
                updateURL();
                
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    searchProductsFromAPI(searchTerm);
                }, 300);
            } else {
                clearSearchProduct.style.display = 'none';
                currentSearchTerm = '';
                updateURL();
                fetchProducts();
            }
        });

        clearSearchProduct.addEventListener('click', function() {
            searchProductInput.value = '';
            currentSearchTerm = '';
            this.style.display = 'none';
            updateURL();
            fetchProducts();
        });
    }

    // SEARCH FROM API
    function searchProductsFromAPI(keyword) {
        const token = localStorage.getItem('token');
        
        productList.innerHTML = `
            <tr>
                <td colspan="7" class="text-center">
                    <i class="fas fa-spinner fa-spin"></i> Đang tìm kiếm...
                </td>
            </tr>
        `;
        
        fetch(`http://localhost:8080/api/products/admin/search?keyword=${encodeURIComponent(keyword)}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        })
            .then(response => response.json())
            .then(data => {
                const products = data.result || data;
                if (Array.isArray(products)) {
                    allProducts = products;
                    renderProductTable(products);
                    updateSearchCount(products.length, keyword);
                }
            })
            .catch(error => {
                console.error("Error searching products:", error);
                productList.innerHTML = '<tr><td colspan="7" class="text-center text-danger">Lỗi tìm kiếm sản phẩm</td></tr>';
            });
    }

    // SEARCH FUNCTION
    function performSearch(searchTerm) {
        const normalizedSearch = removeAccents(searchTerm.toLowerCase());
        
        const filtered = allProducts.filter(product => {
            const normalizedName = removeAccents(product.name.toLowerCase());
            const normalizedDesc = removeAccents((product.description || '').toLowerCase());
            const categoryName = product.danhmuc ? removeAccents(product.danhmuc.name.toLowerCase()) : '';
            
            return normalizedName.includes(normalizedSearch) || 
                   normalizedDesc.includes(normalizedSearch) ||
                   categoryName.includes(normalizedSearch);
        });

        renderProductTable(filtered);
        updateSearchCount(filtered.length, searchTerm);
    }

    // UPDATE SEARCH COUNT
    function updateSearchCount(count, searchTerm) {
        if (!productSearchCount) return;
        
        if (searchTerm) {
            productSearchCount.innerHTML = `
                Tìm thấy <strong>${count}</strong> sản phẩm cho từ khóa "<strong>${searchTerm}</strong>"
            `;
        } else {
            productSearchCount.innerHTML = `
                Hiển thị <strong>${count}</strong> sản phẩm
            `;
        }
    }

    function loadCategories() {
        const token = localStorage.getItem('token');
        fetch('http://localhost:8080/api/danhmucs', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        })
            .then(response => response.json())
            .then(data => {
                categorySelect.innerHTML = '<option value="">Chọn danh mục</option>';
                const categories = data.result || data;
                if (Array.isArray(categories)) {
                    categories.forEach(category => {
                        const option = document.createElement('option');
                        option.value = category.id;
                        option.textContent = category.name;
                        categorySelect.appendChild(option);
                    });
                }
            })
            .catch(error => console.error("Error loading categories:", error));
    }

    function fetchProducts() {
        const token = localStorage.getItem('token');
        
        productList.innerHTML = `
            <tr>
                <td colspan="7" class="text-center">
                    <i class="fas fa-spinner fa-spin"></i> Đang tải...
                </td>
            </tr>
        `;
        
        fetch('http://localhost:8080/api/products', {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        })
            .then(response => response.json())
            .then(data => {
                const products = data.result || data;
                if (Array.isArray(products)) {
                    allProducts = products;
                    
                    if (currentSearchTerm) {
                        searchProductsFromAPI(currentSearchTerm);
                    } else {
                        renderProductTable(products);
                        updateSearchCount(products.length, '');
                    }
                }
            })
            .catch(error => console.error("Error fetching products:", error));
    }

    // RENDER PRODUCT TABLE
    function renderProductTable(products) {
        productList.innerHTML = "";
        
        if (!Array.isArray(products) || products.length === 0) {
            productList.innerHTML = '<tr><td colspan="7" class="text-center">Không có sản phẩm nào</td></tr>';
            return;
        }
        
        products.forEach(product => {
            const tr = document.createElement("tr");
            
            const imageCell = product.imageUrl 
                ? `<img src="${product.imageUrl}" alt="${product.name}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px;" onerror="this.src='https://via.placeholder.com/50?text=No+Image'">` 
                : `<span class="text-muted"><i class="fas fa-image"></i></span>`;
            
            const description = product.description 
                ? (product.description.length > 50 ? product.description.substring(0, 50) + '...' : product.description)
                : '<span class="text-muted">Không có mô tả</span>';
            
            const formattedPrice = formatPrice(product.price);
            
            let productName = product.name;
            if (currentSearchTerm) {
                const regex = new RegExp(`(${currentSearchTerm})`, 'gi');
                productName = product.name.replace(regex, '<mark>$1</mark>');
            }
            
            tr.innerHTML = `
                <td>${product.id}</td>
                <td>${imageCell}</td>
                <td>${productName}</td>
                <td>${description}</td>
                <td>${product.danhmuc ? product.danhmuc.name : 'N/A'}</td>
                <td><strong class="text-success">${formattedPrice}</strong></td>
                <td>
                    <button class="btn btn-sm btn-warning" onclick="editProduct(${product.id}, '${escapeHtml(product.name)}', ${product.danhmuc ? product.danhmuc.id : 0}, ${product.price}, '${escapeHtml(product.description || '')}', '${escapeHtml(product.imageUrl || '')}')">
                        <i class="fas fa-edit"></i> Sửa
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteProduct(${product.id})">
                        <i class="fas fa-trash"></i> Xóa
                    </button>
                </td>
            `;
            productList.appendChild(tr);
        });
    }

    function escapeHtml(text) {
        if (!text) return '';
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    productForm.addEventListener("submit", async function(event) {
        event.preventDefault();
        
        const productName = document.getElementById("productName").value.trim();
        const categoryId = document.getElementById("productCategory").value;
        const productPrice = document.getElementById("productPrice").value;
        const productDescription = document.getElementById("productDescription").value.trim();

        if (!productName || !categoryId || !productPrice) {
            notify.warning('Hãy nhập đủ thông tin sản phẩm');
            return;
        }

        const token = localStorage.getItem("token");
        
        // CREATE FormData
        const formData = new FormData();
        formData.append('name', productName);
        formData.append('description', productDescription);
        formData.append('price', productPrice);
        formData.append('danhmucId', categoryId);
        
        // Handle image
        if (productImageInput && productImageInput.files && productImageInput.files[0]) {
            // New image uploaded
            formData.append('image', productImageInput.files[0]);
            console.log('New image file added to FormData');
        } else if (currentImageUrlInput && currentImageUrlInput.value) {
            // Keep existing image
            formData.append('currentImageUrl', currentImageUrlInput.value);
            console.log('Keeping existing image URL:', currentImageUrlInput.value);
        }
        
        if (isEditing && editingProductId) {
            // UPDATE PRODUCT
            console.log('Updating product ID:', editingProductId);
            
            try {
                const response = await fetch(`http://localhost:8080/api/products/updateProduct/${editingProductId}`, {
                    method: "PUT",
                    headers: {
                        "Authorization": `Bearer ${token}`
                    },
                    body: formData
                });
                
                const data = await handleResponse(response);
                if (!data) return;
                
                if (data.code === 1000 || data.result) {
                    notify.success('Sản phẩm đã được cập nhật thành công');
                    fetchProducts();
                    resetForm();
                } else {
                    notify.error(data.message || 'Lỗi cập nhật sản phẩm');
                }
            } catch (error) {
                console.error("Error updating product:", error);
                notify.error('Lỗi: ' + error.message);
            }
        } else {
            // CREATE NEW PRODUCT
            console.log('Creating new product');
            
            try {
                const response = await fetch('http://localhost:8080/api/products/createProduct', {
                    method: "POST",
                    headers: {
                        "Authorization": `Bearer ${token}`
                        // DON'T set Content-Type - browser will set it automatically with boundary
                    },
                    body: formData
                });
                
                const data = await handleResponse(response);
                if (!data) return;
                
                if (data.code === 1000 || data.result) {
                    notify.success('Sản phẩm đã được thêm thành công');
                    fetchProducts();
                    resetForm();
                } else {
                    notify.error(data.message || 'Lỗi thêm sản phẩm');
                }
            } catch (error) {
                console.error("Error adding product:", error);
                notify.error('Lỗi thêm sản phẩm: ' + error.message);
            }
        }
    });

    async function handleResponse(response) {
        console.log('Response status:', response.status);
        
        if (!response.ok) {
            let errorMessage = `HTTP error! status: ${response.status}`;
            try {
                const errorData = await response.json();
                console.log('Error response:', errorData);
                errorMessage = errorData.message || errorData.error || errorMessage;
            } catch (e) {
                // If can't parse JSON, use default error message
            }
            throw new Error(errorMessage);
        }

        try {
            const data = await response.json();
            console.log('Success response:', data);
            return data;
        } catch (e) {
            console.error('Error parsing JSON response:', e);
            throw new Error('Invalid response from server');
        }
    }

    function resetForm() {
        isEditing = false;
        editingProductId = null;
        productForm.reset();
        
        // Reset image using elements defined at top
        if (imagePreview) {
            imagePreview.style.display = 'none';
        }
        if (previewImg) {
            previewImg.src = '';
        }
        if (currentImageUrlInput) {
            currentImageUrlInput.value = '';
        }
        if (productImageInput) {
            productImageInput.value = '';
        }
        
        // Reset form UI
        if (formTitle) {
            formTitle.innerHTML = '<i class="fas fa-box-open"></i> Thêm sản phẩm mới';
        }
        if (submitButton) {
            submitButton.innerHTML = '<i class="fas fa-plus me-2"></i> Thêm sản phẩm';
            submitButton.classList.remove('btn-warning');
            submitButton.classList.add('btn-primary');
        }
        if (cancelButton) {
            cancelButton.style.display = 'none';
        }
    }

    cancelButton.addEventListener('click', resetForm);

    window.editProduct = async function(id) {
        isEditing = true;
        editingProductId = id;
        
        try {
            const response = await fetch(`http://localhost:8080/api/products/${id}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                }
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch product');
            }
            
            const apiResponse = await response.json();
            const product = apiResponse.result;
            
            // Populate form fields
            document.getElementById('productName').value = product.name;
            document.getElementById('productPrice').value = product.price;
            document.getElementById('productDescription').value = product.description || '';
            
            // Set category
            if (product.danhmuc && product.danhmuc.id) {
                document.getElementById('productCategory').value = product.danhmuc.id;
            }
            
            // Handle image - use existing elements from top of file
            if (product.imageUrl) {
                if (previewImg) {
                    previewImg.src = product.imageUrl;
                }
                if (currentImageUrlInput) {
                    currentImageUrlInput.value = product.imageUrl;
                }
                if (imagePreview) {
                    imagePreview.style.display = 'block';
                }
            } else {
                if (imagePreview) {
                    imagePreview.style.display = 'none';
                }
            }
            
            // Clear file input
            if (productImageInput) {
                productImageInput.value = '';
            }
            
            // Update form title and button
            if (formTitle) {
                formTitle.textContent = 'Chỉnh sửa sản phẩm';
                formTitle.innerHTML = '<i class="fas fa-edit"></i> Chỉnh sửa sản phẩm';
            }
            if (submitButton) {
                submitButton.innerHTML = '<i class="fas fa-save me-2"></i>Cập nhật';
                submitButton.classList.remove('btn-primary');
                submitButton.classList.add('btn-warning');
            }
            if (cancelButton) {
                cancelButton.style.display = 'inline-block';
            }
            
            // Scroll to form
            if (productForm) {
                productForm.scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'start' 
                });
            }
            
        } catch (error) {
            console.error('Error loading product:', error);
            notify.error('Không thể tải thông tin sản phẩm!');
        }
    };

    window.deleteProduct = async function(id) {
        const confirmed = await confirmDialog.show({
            title: 'Xóa sản phẩm',
            message: 'Bạn có chắc chắn muốn xóa sản phẩm này?',
            confirmText: 'Xóa',
            cancelText: 'Hủy',
            type: 'warning'
        });

        if (!confirmed) return;

        const token = localStorage.getItem("token");
        fetch(`http://localhost:8080/api/products/deleteProduct/${id}`, {
            method: "DELETE",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        })
        .then(handleResponse)
        .then(data => {
            if (!data) return;
            notify.success('Sản phẩm đã được xóa');
            fetchProducts();
        })
        .catch(error => {
            console.error("Error deleting product:", error);
            notify.error('Lỗi xóa sản phẩm: ' + error.message);
        });
    };

    function formatPrice(price) {
        return new Intl.NumberFormat('vi-VN', { 
            style: 'currency', 
            currency: 'VND' 
        }).format(price);
    }

    initFromURLParams();
    loadCategories();
    fetchProducts();
    setupSearch();
});

function getUserRole() {
    const token = localStorage.getItem('token');
    if (token) {
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.scope || 'USER';
        } catch (error) {
            return null;
        }
    }
    return null;
}