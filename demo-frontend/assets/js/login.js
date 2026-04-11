document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');

    loginForm.addEventListener('submit', async function(event) {
        event.preventDefault();
        
        const username = usernameInput.value.trim();
        const password = passwordInput.value.trim();

        if (username === '' || password === '') {
            notify.warning('Hãy nhập đầy đủ thông tin đăng nhập');
            return;
        }

        try {
            console.log('Attempting login...');
            
            const response = await fetch('http://localhost:8080/auth/token', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });

            console.log('Response status:', response.status); 

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Đăng nhập thất bại.');
            }

            const data = await response.json();
            console.log('Login response:', data); 
            
            // Lưu token từ response
            if (data.result && data.result.token) {
                const token = data.result.token;
                localStorage.setItem('token', token);
                localStorage.setItem('authenticated', data.result.authenticated);
                
                // Decode JWT để lấy role
                try {
                    const payload = JSON.parse(atob(token.split('.')[1]));
                    console.log('JWT Payload:', payload); 
                    
                    const scope = payload.scope || '';
                    console.log('Scope from JWT:', scope); 
                    
                    localStorage.setItem('userRole', scope);
                    
                    console.log('User role saved:', scope); 
                    
                    notify.success('Đăng nhập thành công: ', 2000);
                    
                   setTimeout(() => {
                        if (scope === 'ADMIN') {
                            window.location.href = 'admin-dashboard.html';
                        } else {
                            window.location.href = 'products.html';
                        }
                    }, 2000);
                } catch (decodeError) {
                    console.error('Error decoding token:', decodeError);
                    notify.error('Lỗi khi đăng nhập', 2000);
                    setTimeout(() => {
                        window.location.href = '../pages/products.html';
                    }, 2000);
                }
            } else {
                throw new Error('Invalid response from server');
            }
        } catch (error) {
            console.error('Login error:', error);
            if (error.message === 'Failed to fetch') {
                notify.error('Không thể kết nối đến máy chủ.', 5000);
            } else {
                notify.error(error.message);
            }
        }
    });
});