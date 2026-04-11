// Product Image Upload Helper Functions

/**
 * Create Product with Image Upload
 */
async function createProductWithImage(formData) {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch('http://localhost:8080/api/products/createProduct', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData  // Send as FormData, not JSON
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to create product');
        }

        return await response.json();
    } catch (error) {
        console.error('Error creating product:', error);
        throw error;
    }
}

/**
 * Update Product with Image Upload
 */
async function updateProductWithImage(productId, formData) {
    const token = localStorage.getItem('token');
    
    try {
        const response = await fetch(`http://localhost:8080/api/products/updateProduct/${productId}`, {
            method: 'PUT',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData  // Send as FormData, not JSON
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to update product');
        }

        return await response.json();
    } catch (error) {
        console.error('Error updating product:', error);
        throw error;
    }
}

/**
 * Build FormData from form inputs
 */
function buildProductFormData(isEditing, currentImageUrl = null) {
    const formData = new FormData();
    
    const name = document.getElementById('productName').value.trim();
    const description = document.getElementById('productDescription').value.trim();
    const price = document.getElementById('productPrice').value.trim();
    const categoryId = document.getElementById('productCategory').value;
    const imageFile = document.getElementById('productImage').files[0];
    
    formData.append('name', name);
    formData.append('description', description);
    formData.append('price', price);
    
    if (categoryId) {
        formData.append('danhmucId', categoryId);
    }
    
    // Add image file if selected
    if (imageFile) {
        formData.append('image', imageFile);
    }
    
    // If editing and no new image, send current image URL
    if (isEditing && !imageFile && currentImageUrl) {
        formData.append('currentImageUrl', currentImageUrl);
    }
    
    return formData;
}

/**
 * Setup image preview
 */
function setupImagePreview() {
    const productImageInput = document.getElementById('productImage');
    const imagePreview = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    
    if (productImageInput) {
        productImageInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                // Validate file type
                if (!file.type.startsWith('image/')) {
                    alert('Vui lòng chọn file ảnh!');
                    productImageInput.value = '';
                    return;
                }
                
                // Validate file size (max 5MB)
                if (file.size > 5 * 1024 * 1024) {
                    alert('Kích thước ảnh không được vượt quá 5MB!');
                    productImageInput.value = '';
                    return;
                }
                
                // Show preview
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
}

/**
 * Reset image preview
 */
function resetImagePreview() {
    const productImageInput = document.getElementById('productImage');
    const imagePreview = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    const currentImageUrl = document.getElementById('currentImageUrl');
    
    if (productImageInput) {
        productImageInput.value = '';
    }
    if (imagePreview) {
        imagePreview.style.display = 'none';
    }
    if (previewImg) {
        previewImg.src = '';
    }
    if (currentImageUrl) {
        currentImageUrl.value = '';
    }
}

/**
 * Load image for editing
 */
function loadImageForEdit(imageUrl) {
    const imagePreview = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    const currentImageUrl = document.getElementById('currentImageUrl');
    
    if (imageUrl) {
        previewImg.src = imageUrl;
        imagePreview.style.display = 'block';
        currentImageUrl.value = imageUrl;
    } else {
        imagePreview.style.display = 'none';
        currentImageUrl.value = '';
    }
}
