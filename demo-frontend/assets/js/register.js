document.addEventListener('DOMContentLoaded', function() {
    const registrationForm = document.getElementById('registerForm');

    registrationForm.addEventListener('submit', async function(event) {
        event.preventDefault();

        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value.trim();
        const email = document.getElementById('email').value.trim();

        if (!username || !password || !email) {
            notify.warning('Hãy nhập đầy đủ thông tin đăng ký');
            return;
        }

        try {
            const response = await fetch('http://localhost:8080/api/users/createUser', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password, email })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Registration failed');
            }

            if (data.code === 1000) {
                notify.success('Đăng ký thành công! Đang chuyển đến trang đăng nhập...', 2000);
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);
            } else {
                throw new Error(data.message || 'Registration failed');
            }
        } catch (error) {
            notify.error(error.message);
        }
    });
});