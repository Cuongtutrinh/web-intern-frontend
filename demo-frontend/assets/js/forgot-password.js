const API_BASE_URL = 'http://localhost:8080';

let currentStep = 1;
let userEmail = '';
let otpToken = '';
let timerInterval = null;
let resendTimerInterval = null;
let timeRemaining = 180;
let resendTimeRemaining = 60;

document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
    showStep(1);
});

function initializeEventListeners() {
    document.getElementById('emailForm').addEventListener('submit', handleSendOTP);
    document.getElementById('otpForm').addEventListener('submit', handleVerifyOTP);
    document.getElementById('resendOtpBtn').addEventListener('click', handleResendOTP);
    document.getElementById('resetPasswordForm').addEventListener('submit', handleResetPassword);
    document.getElementById('confirmPassword').addEventListener('input', validatePasswordMatch);
}

// SEND OTP
async function handleSendOTP(event) {
    event.preventDefault();
    
    const email = document.getElementById('emailInput').value.trim();
    
    if (!email) {
        notify.warning('Vui lòng nhập email');
        return;
    }
    
    const sendBtn = document.getElementById('sendOtpBtn');
    sendBtn.disabled = true;
    sendBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang gửi...';
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/forgot-password/send-otp`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email: email })
        });
        
        console.log('Response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Send OTP response:', data);
        
        if (data.code === 0 && data.result) {
            // Check message from result
            if (data.result.message === "Mã OTP đã được gửi đến email của bạn") {
                userEmail = email;
                notify.success(data.result.message);
                showStep(2);
                startTimer();
            } else {
                // Error case (email not found, send failed, etc.)
                notify.error(data.result.message);
            }
        } else {
            notify.error(data.message || 'Có lỗi xảy ra');
        }
    } catch (error) {
        console.error('Error sending OTP:', error);
        notify.error('Lỗi kết nối server. Vui lòng kiểm tra lại!');
    } finally {
        sendBtn.disabled = false;
        sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Gửi mã xác minh';
    }
}

// VERIFY OTP
async function handleVerifyOTP(event) {
    event.preventDefault();
    
    const otp = document.getElementById('otpInput').value.trim();
    
    if (!otp || otp.length !== 6) {
        notify.warning('Vui lòng nhập đủ 6 số');
        return;
    }
    
    const verifyBtn = document.getElementById('verifyOtpBtn');
    verifyBtn.disabled = true;
    verifyBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang xác minh...';
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/forgot-password/verify-otp`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                email: userEmail,
                otp: otp 
            })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Verify OTP response:', data);
        
        if (data.code === 0 && data.result) {
            if (data.result.message === "Xác minh OTP thành công") {
                otpToken = otp;
                stopTimer();
                notify.success(data.result.message);
                showStep(3);
            } else {
                notify.error(data.result.message);
            }
        } else {
            notify.error(data.message || 'Có lỗi xảy ra');
        }
    } catch (error) {
        console.error('Error verifying OTP:', error);
        notify.error('Lỗi xác minh. Vui lòng thử lại!');
    } finally {
        verifyBtn.disabled = false;
        verifyBtn.innerHTML = '<i class="fas fa-check"></i> Xác minh';
    }
}

async function handleResendOTP() {
    const resendBtn = document.getElementById('resendOtpBtn');
    resendBtn.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/forgot-password/send-otp`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email: userEmail })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.code === 0 && data.result && data.result.message === "Mã OTP đã được gửi đến email của bạn") {
            notify.success('Đã gửi lại mã xác minh!');
            document.getElementById('otpInput').value = '';
            startTimer();
            startResendTimer();
        } else {
            notify.error(data.result?.message || 'Không thể gửi lại mã');
        }
    } catch (error) {
        console.error('Error resending OTP:', error);
        notify.error('Lỗi gửi lại mã. Vui lòng thử lại!');
    }
}

// RESET PASSWORD
async function handleResetPassword(event) {
    event.preventDefault();
    
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (newPassword.length < 6) {
        notify.warning('Mật khẩu phải có ít nhất 6 ký tự');
        return;
    }
    
    if (newPassword !== confirmPassword) {
        notify.warning('Mật khẩu không khớp');
        document.getElementById('passwordMatchError').style.display = 'block';
        return;
    }
    
    const resetBtn = document.getElementById('resetPasswordBtn');
    resetBtn.disabled = true;
    resetBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Đang xử lý...';
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/forgot-password/reset`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                email: userEmail,
                otp: document.getElementById('otpInput').value,
                newPassword: newPassword
            })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Reset password response:', data);
        
        if (data.code === 0 && data.result && data.result.message === "Đặt lại mật khẩu thành công") {
            notify.success('Đặt lại mật khẩu thành công! Đang chuyển đến trang đăng nhập...', 2000);
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
        } else {
            notify.error(data.result?.message || 'Không thể đặt lại mật khẩu');
        }
    } catch (error) {
        console.error('Error resetting password:', error);
        notify.error('Lỗi đặt lại mật khẩu. Vui lòng thử lại!');
    } finally {
        resetBtn.disabled = false;
        resetBtn.innerHTML = '<i class="fas fa-check-circle"></i> Đặt lại mật khẩu';
    }
}

// TIMER FUNCTIONS
function startTimer() {
    timeRemaining = 180;
    updateTimerDisplay();
    
    timerInterval = setInterval(() => {
        timeRemaining--;
        updateTimerDisplay();
        
        if (timeRemaining <= 0) {
            stopTimer();
            handleTimerExpired();
        }
    }, 1000);
    
    startResendTimer();
}

function stopTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    if (resendTimerInterval) {
        clearInterval(resendTimerInterval);
        resendTimerInterval = null;
    }
}

function updateTimerDisplay() {
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;
    const timerElement = document.getElementById('timer');
    timerElement.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    
    const timerDisplay = document.getElementById('timerDisplay');
    if (timeRemaining < 60) {
        timerDisplay.classList.add('timer-expired');
    } else {
        timerDisplay.classList.remove('timer-expired');
    }
}

function handleTimerExpired() {
    notify.error('Mã xác minh đã hết hạn. Vui lòng gửi lại mã mới!');
    document.getElementById('timer').textContent = '00:00';
    document.getElementById('verifyOtpBtn').disabled = true;
    document.getElementById('resendOtpBtn').disabled = false;
}

function startResendTimer() {
    resendTimeRemaining = 60;
    const resendBtn = document.getElementById('resendOtpBtn');
    resendBtn.disabled = true;
    
    resendTimerInterval = setInterval(() => {
        resendTimeRemaining--;
        document.getElementById('resendTimer').textContent = resendTimeRemaining;
        
        if (resendTimeRemaining <= 0) {
            clearInterval(resendTimerInterval);
            resendBtn.disabled = false;
            resendBtn.innerHTML = '<i class="fas fa-redo"></i> Gửi lại mã';
        }
    }, 1000);
}

// UI FUNCTIONS
function showStep(step) {
    document.querySelectorAll('[id^="step"]').forEach(el => {
        el.classList.remove('active');
    });
    
    document.getElementById(`step${step}`).classList.add('active');
    
    for (let i = 1; i <= 3; i++) {
        const indicator = document.getElementById(`stepIndicator${i}`);
        indicator.classList.remove('active', 'completed');
        
        if (i < step) {
            indicator.classList.add('completed');
        } else if (i === step) {
            indicator.classList.add('active');
        }
    }
    
    currentStep = step;
}

function validatePasswordMatch() {
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const errorElement = document.getElementById('passwordMatchError');
    
    if (confirmPassword && newPassword !== confirmPassword) {
        errorElement.style.display = 'block';
    } else {
        errorElement.style.display = 'none';
    }
}

function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    const button = input.nextElementSibling;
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