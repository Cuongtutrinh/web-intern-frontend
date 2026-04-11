const API_URL = 'http://localhost:8080/api';

document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    setupPasswordValidation();
    setupFormSubmit();
});

function checkAuth() {
    const token = localStorage.getItem('token');
    if (!token) {
        notify.warning('Vui lòng đăng nhập để đổi mật khẩu!', 3000);
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 3000);
        return;
    }
}

function setupPasswordValidation() {
    const currentPassword = document.getElementById('currentPassword');
    const newPassword = document.getElementById('newPassword');
    const confirmPassword = document.getElementById('confirmPassword');

    // Real-time validation
    newPassword.addEventListener('input', function() {
        validatePassword();
    });

    confirmPassword.addEventListener('input', function() {
        validatePassword();
    });

    currentPassword.addEventListener('input', function() {
        validatePassword();
    });
}

function validatePassword() {
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Clear previous errors
    document.getElementById('current-password-error').textContent = '';
    document.getElementById('new-password-error').textContent = '';
    document.getElementById('confirm-password-error').textContent = '';

    let isValid = true;

    // Check length
    const lengthCheck = document.getElementById('length-check');
    if (newPassword.length >= 6) {
        lengthCheck.classList.add('valid');
    } else {
        lengthCheck.classList.remove('valid');
        if (newPassword.length > 0) {
            isValid = false;
        }
    }

    // Check if passwords match
    const matchCheck = document.getElementById('match-check');
    if (newPassword && confirmPassword && newPassword === confirmPassword) {
        matchCheck.classList.add('valid');
        document.getElementById('confirm-password-error').textContent = '';
    } else {
        matchCheck.classList.remove('valid');
        if (confirmPassword.length > 0 && newPassword !== confirmPassword) {
            document.getElementById('confirm-password-error').textContent = 'Mật khẩu không khớp';
            isValid = false;
        }
    }

    // Check if new password is different from current
    const differentCheck = document.getElementById('different-check');
    if (currentPassword && newPassword && currentPassword !== newPassword) {
        differentCheck.classList.add('valid');
    } else {
        differentCheck.classList.remove('valid');
        if (currentPassword && newPassword && currentPassword === newPassword) {
            document.getElementById('new-password-error').textContent = 'Mật khẩu mới phải khác mật khẩu hiện tại';
            isValid = false;
        }
    }

    // Enable/disable submit button
    const submitBtn = document.getElementById('submit-btn');
    if (isValid && currentPassword && newPassword.length >= 6 && newPassword === confirmPassword) {
        submitBtn.disabled = false;
    } else {
        submitBtn.disabled = true;
    }

    return isValid;
}

function setupFormSubmit() {
    const form = document.getElementById('change-password-form');
    form.addEventListener('submit', handleChangePassword);
}

async function handleChangePassword(event) {
    event.preventDefault();

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    // Final validation
    if (newPassword.length < 6) {
        document.getElementById('new-password-error').textContent = 'Mật khẩu phải có ít nhất 6 ký tự';
        return;
    }

    if (newPassword !== confirmPassword) {
        document.getElementById('confirm-password-error').textContent = 'Mật khẩu không khớp';
        return;
    }

    if (currentPassword === newPassword) {
        document.getElementById('new-password-error').textContent = 'Mật khẩu mới phải khác mật khẩu hiện tại';
        return;
    }

    // Show loading state
    const submitBtn = document.getElementById('submit-btn');
    const originalBtnText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Đang xử lý...';

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_URL}/users/change-password`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                currentPassword: currentPassword,
                newPassword: newPassword
            })
        });

        const data = await response.json();

        if (response.status === 401) {
            notify.error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại!', 3000); 
            setTimeout(() => {
                localStorage.clear();
                window.location.href = 'login.html';
            }, 3000);
            return;
        }

        if (data.code === 0) {
            notify.success('Đổi mật khẩu thành công! Vui lòng đăng nhập lại.', 3000);
            setTimeout(() => {
                localStorage.clear();
                window.location.href = 'login.html';
            }, 3000);
        } else {
            // Handle specific error messages
            if (data.message.includes('current password') || data.message.includes('Mật khẩu hiện tại')) {
                document.getElementById('current-password-error').textContent = 'Mật khẩu hiện tại không đúng';
            } else {
                notify.error('Lỗi: ' + data.message);
            }
            
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnText;
        }

    } catch (error) {
        console.error('Error changing password:', error);
        notify.error('Đã xảy ra lỗi khi đổi mật khẩu. Vui lòng thử lại!');
        
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
    }
}

function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    const button = input.nextElementSibling.querySelector('button');
    const icon = button.querySelector('i');

    if (input.type === 'password') {
        input.type = 'text';
        icon.classList.remove('fa-eye');
        icon.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        icon.classList.remove('fa-eye-slash');
        icon.classList.add('fa-eye');
    }
}