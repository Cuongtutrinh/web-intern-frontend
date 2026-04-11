document.addEventListener('DOMContentLoaded', function() {
    const userRole = getUserRole();
    
    if (userRole !== 'ADMIN') {
        notify.error('Truy cập bị từ chối!: Chỉ Admin có thể truy cập trang này!' + userRole, 3000);
        setTimeout(() => {
            window.location.href = '../index.html';
        }, 3000);
        return;
    }

    const categoryForm = document.getElementById('add-category-form');
    const categoryList = document.getElementById('category-list');
    const trashList = document.getElementById('trash-list');
    const formTitle = document.getElementById('form-title');
    const submitButton = document.getElementById('submit-button');
    const cancelButton = document.getElementById('cancel-button');
    
    const searchCategoryInput = document.getElementById("searchCategoryInput");
    const clearSearchCategory = document.getElementById("clearSearchCategory");
    const categorySearchCount = document.getElementById("categorySearchCount");
    
    let isEditing = false;
    let editingCategoryId = null;
    let allCategories = [];
    let allTrash = [];
    let currentSearchTerm = '';

    // INITIALIZE FROM URL PARAMS
    function initFromURLParams() {
        const urlParams = new URLSearchParams(window.location.search);
        const searchParam = urlParams.get('search');
        const tabParam = urlParams.get('tab');
        
        if (searchParam) {
            currentSearchTerm = searchParam;
            searchCategoryInput.value = searchParam;
            clearSearchCategory.style.display = 'block';
        }
        
        if (tabParam === 'trash') {
            document.getElementById('trash-tab').click();
        }
    }

    // UPDATE URL
    function updateURL() {
        const params = new URLSearchParams();
        
        if (currentSearchTerm) {
            params.set('search', currentSearchTerm);
        }
        
        const activeTab = document.querySelector('.nav-link.active');
        if (activeTab && activeTab.id === 'trash-tab') {
            params.set('tab', 'trash');
        }
        
        const newURL = params.toString() 
            ? `${window.location.pathname}?${params.toString()}`
            : window.location.pathname;
        
        window.history.pushState({}, '', newURL);
    }

    function removeAccents(str) {
        if (!str) return '';
        return str.normalize('NFD')
                  .replace(/[\u0300-\u036f]/g, '')
                  .replace(/đ/g, 'd')
                  .replace(/Đ/g, 'D');
    }

    // Set-up search
    function setupSearch() {
        if (!searchCategoryInput || !clearSearchCategory) {
            console.warn('Search elements not found');
            return;
        }

        let searchTimeout;
        searchCategoryInput.addEventListener('input', function() {
            const searchTerm = this.value.trim();
            currentSearchTerm = searchTerm;
            
            if (searchTerm.length > 0) {
                clearSearchCategory.style.display = 'block';
                updateURL();
                
                clearTimeout(searchTimeout);
                searchTimeout = setTimeout(() => {
                    performSearchFromAPI(searchTerm);
                }, 300);
            } else {
                clearSearchCategory.style.display = 'none';
                currentSearchTerm = '';
                updateURL();
                
                const activeTab = document.querySelector('.nav-link.active');
                if (activeTab && activeTab.id === 'trash-tab') {
                    fetchTrash();
                } else {
                    fetchCategories();
                }
            }
        });

        clearSearchCategory.addEventListener('click', function() {
            searchCategoryInput.value = '';
            currentSearchTerm = '';
            this.style.display = 'none';
            updateURL();
            
            const activeTab = document.querySelector('.nav-link.active');
            if (activeTab && activeTab.id === 'trash-tab') {
                fetchTrash();
            } else {
                fetchCategories();
            }
        });
    }

    function performSearchFromAPI(searchTerm) {
        const activeTab = document.querySelector('.nav-link.active');
        
        if (activeTab && activeTab.id === 'trash-tab') {
            searchDeletedFromAPI(searchTerm);
        } else {
            searchActiveFromAPI(searchTerm);
        }
    }

    function searchActiveFromAPI(keyword) {
        const token = localStorage.getItem('token');
        
        categoryList.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">
                    <i class="fas fa-spinner fa-spin"></i> Đang tìm kiếm...
                </td>
            </tr>
        `;
        
        fetch(`http://localhost:8080/api/danhmucs/search?keyword=${encodeURIComponent(keyword)}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })
        .then(response => response.json())
        .then(data => {
            const categories = data.result || data;
            
            if (Array.isArray(categories)) {
                allCategories = categories;
                renderCategoryTable(categories);
                updateSearchCount(categories.length, keyword, 'category');
            }
        })
        .catch(error => {
            console.error('Error searching categories:', error);
            categoryList.innerHTML = '<tr><td colspan="5" class="text-center text-danger">Lỗi tìm kiếm</td></tr>';
        });
    }

    function performSearch(searchTerm) {
        const normalizedSearch = removeAccents(searchTerm.toLowerCase());
        
        const activeTab = document.querySelector('.nav-link.active');
        
        if (activeTab && activeTab.id === 'trash-tab') {
            const filtered = allTrash.filter(category => {
                const normalizedName = removeAccents(category.name.toLowerCase());
                return normalizedName.includes(normalizedSearch);
            });
            renderTrashTable(filtered);
            updateSearchCount(filtered.length, searchTerm, 'trash');
        } else {
            const filtered = allCategories.filter(category => {
                const normalizedName = removeAccents(category.name.toLowerCase());
                return normalizedName.includes(normalizedSearch);
            });
            renderCategoryTable(filtered);
            updateSearchCount(filtered.length, searchTerm, 'category');
        }
    }

    function updateSearchCount(count, searchTerm, type) {
        if (!categorySearchCount) return;
        
        const itemType = type === 'trash' ? 'danh mục đã xóa' : 'danh mục';
        
        if (searchTerm) {
            categorySearchCount.innerHTML = `
                Tìm thấy <strong>${count}</strong> ${itemType} cho từ khóa "<strong>${searchTerm}</strong>"
            `;
        } else {
            categorySearchCount.innerHTML = `
                Hiển thị <strong>${count}</strong> ${itemType}
            `;
        }
    }

    function fetchCategories() {
        const token = localStorage.getItem('token');
        
        categoryList.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">
                    <i class="fas fa-spinner fa-spin"></i> Đang tải...
                </td>
            </tr>
        `;
        
        fetch('http://localhost:8080/api/danhmucs', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })
        .then(response => response.json())
        .then(data => {
            const categories = data.result || data;
            
            if (Array.isArray(categories)) {
                allCategories = categories;
                
                if (currentSearchTerm) {
                    searchActiveFromAPI(currentSearchTerm);
                } else {
                    renderCategoryTable(categories);
                    updateSearchCount(categories.length, '', 'category');
                }
            }
        })
        .catch(error => {
            console.error('Error fetching categories:', error);
            categoryList.innerHTML = '<tr><td colspan="5" class="text-center text-danger">Không thể tải danh mục</td></tr>';
        });
    }

    function renderCategoryTable(categories) {
        categoryList.innerHTML = '';
        
        if (!Array.isArray(categories) || categories.length === 0) {
            categoryList.innerHTML = '<tr><td colspan="5" class="text-center">Không có danh mục nào</td></tr>';
            return;
        }
        
        categories.forEach(category => {
            const tr = document.createElement('tr');
            const createdDate = new Date(category.createdAt).toLocaleString();
            
            let categoryName = category.name;
            if (currentSearchTerm) {
                const regex = new RegExp(`(${currentSearchTerm})`, 'gi');
                categoryName = category.name.replace(regex, '<mark>$1</mark>');
            }
            
            tr.innerHTML = `
                <td>${category.id}</td>
                <td><strong>${categoryName}</strong></td>
                <td>${createdDate}</td>
                <td><span class="badge badge-success">${category.status}</span></td>
                <td>
                    <button class="btn btn-sm btn-warning" onclick="editCategory(${category.id}, '${escapeHtml(category.name)}')">
                        <i class="fas fa-edit"></i> Sửa
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteCategory(${category.id})">
                        <i class="fas fa-trash"></i> Xóa
                    </button>
                </td>
            `;
            categoryList.appendChild(tr);
        });
    }

    function fetchTrash() {
        const token = localStorage.getItem('token');
        
        trashList.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">
                    <i class="fas fa-spinner fa-spin"></i> Đang tải...
                </td>
            </tr>
        `;
        
        fetch('http://localhost:8080/api/danhmucs/trash', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })
        .then(response => response.json())
        .then(data => {
            const deletedCategories = data.result || data;
            
            if (Array.isArray(deletedCategories)) {
                allTrash = deletedCategories;
                
                if (currentSearchTerm) {
                    searchDeletedFromAPI(currentSearchTerm);
                } else {
                    renderTrashTable(deletedCategories);
                    updateSearchCount(deletedCategories.length, '', 'trash');
                }
            }
        })
        .catch(error => {
            console.error('Error fetching trash:', error);
            trashList.innerHTML = '<tr><td colspan="5" class="text-center text-danger">Error loading trash</td></tr>';
        });
    }

    function renderTrashTable(deletedCategories) {
        trashList.innerHTML = '';
        
        if (!Array.isArray(deletedCategories) || deletedCategories.length === 0) {
            trashList.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Trash is empty</td></tr>';
            return;
        }
        
        deletedCategories.forEach(category => {
            const tr = document.createElement('tr');
            const createdDate = new Date(category.createdAt).toLocaleString();
            const deletedDate = category.expiredAt ? new Date(category.expiredAt).toLocaleString() : 'N/A';
            
            let categoryName = category.name;
            if (currentSearchTerm) {
                const regex = new RegExp(`(${currentSearchTerm})`, 'gi');
                categoryName = category.name.replace(regex, '<mark>$1</mark>');
            }
            
            tr.innerHTML = `
                <td>${category.id}</td>
                <td><strong class="text-muted">${categoryName}</strong></td>
                <td>${createdDate}</td>
                <td><span class="text-danger">${deletedDate}</span></td>
                <td>
                    <button class="btn btn-sm btn-success" onclick="restoreCategory(${category.id})">
                        <i class="fas fa-undo"></i> Khôi phục
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="permanentDeleteCategory(${category.id})">
                        <i class="fas fa-trash-alt"></i> Xóa vĩnh viễn
                    </button>
                </td>
            `;
            trashList.appendChild(tr);
        });
    }

    document.getElementById('trash-tab').addEventListener('click', function() {
        updateURL();
        fetchTrash();
        if (currentSearchTerm) {
            setTimeout(() => performSearch(currentSearchTerm), 100);
        }
    });

    document.getElementById('active-tab').addEventListener('click', function() {
        updateURL();
        if (currentSearchTerm) {
            setTimeout(() => performSearch(currentSearchTerm), 100);
        }
    });

    function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    categoryForm.addEventListener('submit', function(event) {
        event.preventDefault();
        
        const categoryName = document.getElementById('categoryName').value.trim();
        
        if (!categoryName) {
            notify.warning('Hãy nhập tên danh mục');
            return;
        }

        const categoryData = { name: categoryName };
        const token = localStorage.getItem('token');
        
        if (isEditing && editingCategoryId) {
            fetch(`http://localhost:8080/api/danhmucs/updateDanhmuc/${editingCategoryId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(categoryData)
            })
            .then(handleResponse)
            .then(data => {
                if (data) {
                    notify.success('Danh mục đã được cập nhật thành công');
                    fetchCategories();
                    resetForm();
                }
            })
            .catch(error => notify.error('Error: ' + error.message));
        } else {
            fetch('http://localhost:8080/api/danhmucs/createDanhmuc', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(categoryData)
            })
            .then(handleResponse)
            .then(data => {
                if (data) {
                    notify.success('Danh mục đã được thêm thành công');
                    fetchCategories();
                    categoryForm.reset();
                }
            })
            .catch(error => notify.error('Error: ' + error.message));
        }
    });

    async function handleResponse(response) {
        if (response.status === 401 || response.status === 403) {
            notify.error('Truy cập bị từ chối!: Vui lòng đăng nhập lại!');
            localStorage.clear();
            window.location.href = 'login.html';
            return null;
        }
        if (!response.ok) {
            const errorText = await response.text();
            const errorData = JSON.parse(errorText);
            throw new Error(errorData.message || 'Request failed');
        }
        return response.json();
    }

    function resetForm() {
        isEditing = false;
        editingCategoryId = null;
        categoryForm.reset();
        
        formTitle.innerHTML = '<i class="fas fa-folder-plus"></i> Thêm danh mục mới';
        submitButton.innerHTML = '<i class="fas fa-plus mr-2"></i> Thêm danh mục';
        submitButton.classList.remove('btn-warning');
        submitButton.classList.add('btn-primary');
        cancelButton.style.display = 'none';
    }

    cancelButton.addEventListener('click', resetForm);

    window.editCategory = function(id, name) {
        isEditing = true;
        editingCategoryId = id;
        
        document.getElementById('categoryName').value = name;
        
        formTitle.innerHTML = '<i class="fas fa-edit"></i> Sửa danh mục';
        submitButton.innerHTML = '<i class="fas fa-save mr-2"></i> Cập nhật danh mục';
        submitButton.classList.remove('btn-primary');
        submitButton.classList.add('btn-warning');
        cancelButton.style.display = 'inline-block';
        
        categoryForm.scrollIntoView({ behavior: 'smooth' });
    };

    window.deleteCategory = async function(id) {
        const confirmed = await confirmDialog.show({
            title: 'Xóa danh muc',
            message: 'Bạn có chắc chắn muốn xóa danh mục này?',
            confirmText: 'Xóa',
            cancelText: 'Hủy',
            type: 'warning'
        });

        if (!confirmed) return;

        const token = localStorage.getItem('token');
        fetch(`http://localhost:8080/api/danhmucs/deleteDanhmuc/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        })
        .then(handleResponse)
        .then(data => {
            if (data) {
                notify.success('Danh mục đã được xóa');
                fetchCategories();
                fetchTrash();
            }
        })
        .catch(error => notify.error('Error: ' + error.message));
    };

    window.restoreCategory = async function(id) {
        const confirmed = await confirmDialog.show({
            title: 'Khôi phục danh mục',
            message: 'Bạn có muốn khôi phục danh mục này?',
            confirmText: 'Khôi phục danh mục',
            cancelText: 'Hủy',
            type: 'warning'
        });

        if (!confirmed) return;

        const token = localStorage.getItem('token');
        fetch(`http://localhost:8080/api/danhmucs/restore/${id}`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${token}` }
        })
        .then(handleResponse)
        .then(data => {
            if (data) {
                notify.success('Danh mục đã được khôi phục');
                fetchCategories();
                fetchTrash();
            }
        })
        .catch(error => notify.error('Error: ' + error.message));
    };

    window.permanentDeleteCategory = async function(id) {
        const confirmed = await confirmDialog.show({
            title: 'Xóa vĩnh viễn',
            message: 'Bạn có chắc chắn muốn xóa vĩnh viễn danh mục này? Hành động này KHÔNG THỂ HOÀN TÁC!',
            confirmText: 'Xóa vĩnh viễn',
            cancelText: 'Hủy',
            type: 'danger'
        });

        if (!confirmed) return;

        const token = localStorage.getItem('token');
        fetch(`http://localhost:8080/api/danhmucs/permanent/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        })
        .then(handleResponse)
        .then(data => {
            if (data || true) {
                notify.success('Danh mục đã được xóa vĩnh viễn');
                fetchTrash();
            }
        })
        .catch(error => notify.error('Error: ' + error.message));
    };

    initFromURLParams();
    fetchCategories();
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