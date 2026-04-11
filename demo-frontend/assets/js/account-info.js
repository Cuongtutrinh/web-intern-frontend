const API_URL = 'http://localhost:8080/api';
let editingAddressId = null;

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadAccountInfo();
    loadAddresses();
});

function checkAuth() {
    const token = localStorage.getItem('token');
    if (!token) {
        notify.warning('Vui lòng đăng nhập để xem thông tin tài khoản!', 3000);
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 3000);
        return;
    }
}

async function loadAccountInfo() {
    const token = localStorage.getItem('token');
    const loadingSpinner = document.getElementById('loading-spinner');
    const accountContent = document.getElementById('account-content');
    const errorMessage = document.getElementById('error-message');

    try {
        const response = await fetch(`${API_URL}/users/myinfo`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.status === 401) {
            notify.error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại!', 3000);
            setTimeout(() => {
                localStorage.clear();
                window.location.href = 'login.html';
            }, 3000);
            return;
        }

        const data = await response.json();

        if (data.code === 1000 || data.code === 0 && data.result) {
            const user = data.result;

            document.getElementById('user-username').innerHTML = 
                `<strong>${user.username || 'N/A'}</strong>`;
            
            document.getElementById('user-email').innerHTML = 
                `<strong>${user.email || 'Chưa cập nhật'}</strong>`;

            if (user.createdAt) {
                const createdDate = new Date(user.createdAt);
                document.getElementById('user-created').innerHTML = 
                     `<strong>${createdDate.toLocaleDateString('vi-VN', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    })}</strong>`;
            }

            loadingSpinner.style.display = 'none';
            accountContent.style.display = 'block';

        } else {
            throw new Error(data.message || 'Không thể tải thông tin tài khoản');
        }

    } catch (error) {
        console.error('Error loading account info:', error);
        
        loadingSpinner.style.display = 'none';
        errorMessage.style.display = 'block';
        document.getElementById('error-text').textContent = 
            error.message || 'Đã xảy ra lỗi khi tải thông tin tài khoản';
    }
}

// ADDRESS MANAGEMENT 

async function loadAddresses() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_URL}/user/addresses`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        console.log('Addresses loaded:', data);
        
        if (data.code === 0 && data.result && data.result.length > 0) {
            renderAddresses(data.result);
        } else {
            document.getElementById('addressList').innerHTML = `
                <div class="text-center text-muted py-5">
                    <i class="fas fa-map-marker-alt" style="font-size: 64px; opacity: 0.2;"></i>
                    <p class="mt-3">Chưa có địa chỉ nào</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading addresses:', error);
        document.getElementById('addressList').innerHTML = `
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle"></i> Lỗi tải địa chỉ
            </div>
        `;
    }
}

function renderAddresses(addresses) {
    const container = document.getElementById('addressList');
    container.innerHTML = addresses.map(addr => `
        <div class="card mb-3">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start">
                    <div class="flex-grow-1">
                        <h5 class="mb-2">
                            ${addr.fullName}
                            ${addr.isDefault ? '<span class="badge badge-primary ml-2">Mặc định</span>' : ''}
                        </h5>
                        <p class="mb-1">
                            <i class="fas fa-phone text-muted mr-2"></i>${addr.phoneNumber}
                        </p>
                        <p class="mb-0 text-muted">
                            <i class="fas fa-map-marker-alt mr-2"></i>
                            ${addr.address}, ${addr.ward}, ${addr.district}, ${addr.city}
                        </p>
                    </div>
                    <div class="btn-group-vertical ml-3">
                        <button class="btn btn-sm btn-outline-primary mb-2" onclick="editAddress(${addr.id})">
                            <i class="fas fa-edit"></i> Sửa
                        </button>
                        <button class="btn btn-sm btn-outline-danger" onclick="deleteAddress(${addr.id})">
                            <i class="fas fa-trash"></i> Xóa
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

function openAddressModal() {
    editingAddressId = null;
    document.getElementById('addressModalTitle').innerHTML = '<i class="fas fa-plus-circle"></i> Thêm địa chỉ mới';
    document.getElementById('addressForm').reset();
    document.getElementById('addressId').value = '';
}

async function editAddress(addressId) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_URL}/user/addresses/${addressId}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        
        if (data.code === 0 && data.result) {
            const addr = data.result;
            editingAddressId = addressId;
            
            document.getElementById('addressModalTitle').innerHTML = '<i class="fas fa-edit"></i> Sửa địa chỉ';
            document.getElementById('addressId').value = addr.id;
            document.getElementById('fullName').value = addr.fullName;
            document.getElementById('phoneNumber').value = addr.phoneNumber;
            document.getElementById('city').value = addr.city;
            document.getElementById('district').value = addr.district;
            document.getElementById('ward').value = addr.ward;
            document.getElementById('address').value = addr.address;
            document.getElementById('isDefault').checked = addr.isDefault;
            
            $('#addressModal').modal('show');
        }
    } catch (error) {
        console.error('Error loading address:', error);
        notify.error('Lỗi tải thông tin địa chỉ');
    }
}

async function saveAddress() {
    const form = document.getElementById('addressForm');
    
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const addressData = {
        fullName: document.getElementById('fullName').value.trim(),
        phoneNumber: document.getElementById('phoneNumber').value.trim(),
        city: document.getElementById('city').value.trim(),
        district: document.getElementById('district').value.trim(),
        ward: document.getElementById('ward').value.trim(),
        address: document.getElementById('address').value.trim(),
        isDefault: document.getElementById('isDefault').checked
    };
    
    try {
        const token = localStorage.getItem('token');
        const url = editingAddressId 
            ? `${API_URL}/user/addresses/${editingAddressId}` 
            : `${API_URL}/user/addresses`;
        
        const method = editingAddressId ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(addressData)
        });

        const data = await response.json();
        
        if (data.code === 0) {
            $('#addressModal').modal('hide');
            loadAddresses();
            notify.success(editingAddressId ? 'Cập nhật địa chỉ thành công!' : 'Thêm địa chỉ thành công!');
        } else {
            notify.error('Lỗi: ' + (data.message || 'Không thể lưu địa chỉ'));
        }
    } catch (error) {
        console.error('Error saving address:', error);
        notify.error('Lỗi lưu địa chỉ: ' + error.message);
    }
}

async function deleteAddress(addressId) {
    const confirmed = await confirmDialog.show({
        title: 'Xóa địa chỉ',
        message: 'Bạn có chắc chắn muốn xóa địa chỉ này không?',
        confirmText: 'Xóa',
        cancelText: 'Hủy',
        type: 'warning'
    });

    if (!confirmed) return;

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_URL}/user/addresses/${addressId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();
        
        if (data.code === 0) {
            loadAddresses();
            notify.success('Xóa địa chỉ thành công!');
        } else {
            notify.error('Lỗi: ' + (data.message || 'Không thể xóa địa chỉ'));
        }
    } catch (error) {
        console.error('Error deleting address:', error);
        notify.error('Lỗi xóa địa chỉ');
    }
}