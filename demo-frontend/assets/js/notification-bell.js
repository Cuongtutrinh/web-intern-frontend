const NOTIFICATION_API = 'http://localhost:8080/api/notifications';
let notificationStompClient = null;

class NotificationBell {
    constructor() {
        this.notifications = [];
        this.unreadCount = 0;
        this.username = null;
        this.init();
    }

    async init() {
        const token = localStorage.getItem('token');
        if (!token) {
            console.log('No token found, notification bell disabled');
            return;
        }

        this.username = this.getUsernameFromToken();
    
        const role = this.getUserRole();
        if (role === 'ADMIN') {
            return; 
        }

        this.createBellElement();
        await this.loadNotifications();
        await this.updateUnreadCount();
        this.connectWebSocket();
        this.attachEventListeners();
    }

    getUserRole() {
        const token = localStorage.getItem('token');
        if (!token) return null;
        
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.scope || 'USER';
        } catch (error) {
            console.error('Cannot decode token:', error);
            return null;
        }
    }

    createBellElement() {
        const bellHTML = `
            <li class="nav-item notification-bell" id="notificationBell">
                <a class="nav-link position-relative" href="#" onclick="notificationBell.toggleDropdown(); return false;">
                    <i class="fas fa-bell bell-icon" id="bellIcon"></i>
                    <span class="bell-badge" id="bellBadge" style="display:none;">0</span>
                </a>
                
                <div class="notification-dropdown" id="notificationDropdown">
                    <div class="notification-header">
                        <h5><i class="fas fa-bell"></i> Thông báo</h5>
                        <button class="mark-all-read" onclick="notificationBell.markAllAsRead(); return false;">
                            <i class="fas fa-check-double"></i> Đánh dấu đã đọc
                        </button>
                    </div>
                    <div class="notification-body" id="notificationBody">
                        <div class="notification-empty">
                            <i class="fas fa-spinner fa-spin"></i>
                            <p>Đang tải...</p>
                        </div>
                    </div>
                    <div class="notification-footer" style="display:none;">
                        <a href="#" class="view-all-notifications">Xem tất cả thông báo</a>
                    </div>
                </div>
            </li>
        `;

        const navbar = document.querySelector('.navbar-nav:last-child');
        if (navbar) {
            const cartMenu = document.getElementById('cart-menu');
            const loginMenu = document.getElementById('login-menu');
            
            if (cartMenu) {
                cartMenu.insertAdjacentHTML('beforebegin', bellHTML);
            } else if (loginMenu) {
                loginMenu.insertAdjacentHTML('beforebegin', bellHTML);
            } else {
                navbar.insertAdjacentHTML('afterbegin', bellHTML);
            }
        }
    }

    attachEventListeners() {
        document.addEventListener('click', (e) => {
            const bell = document.getElementById('notificationBell');
            const dropdown = document.getElementById('notificationDropdown');
            
            if (bell && dropdown && !bell.contains(e.target)) {
                dropdown.classList.remove('show');
            }
        });
    }

    async loadNotifications() {
        const token = localStorage.getItem('token');
        
        try {
            console.log('Loading notifications...');
            const response = await fetch(NOTIFICATION_API, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            console.log('Notifications response:', data);
            
            if (data.code === 0 || data.code === 1000) {
                this.notifications = data.result || [];
                console.log('Loaded', this.notifications.length, 'notifications');
                this.renderNotifications();
            } else {
                console.error('API error:', data.message);
                this.showError(data.message || 'Không thể tải thông báo');
            }
        } catch (error) {
            console.error('Error loading notifications:', error);
            this.showError('Lỗi kết nối');
        }
    }

    async updateUnreadCount() {
        const token = localStorage.getItem('token');
        
        try {
            console.log('Fetching unread count...');
            const response = await fetch(`${NOTIFICATION_API}/unread-count`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();
            console.log('Unread count response:', data);
            
            if (data.code === 0 || data.code === 1000) {
                this.unreadCount = data.result || 0;
                console.log('Unread count:', this.unreadCount);
                this.updateBadge();
            }
        } catch (error) {
            console.error('Error loading unread count:', error);
        }
    }

    updateBadge() {
        const badge = document.getElementById('bellBadge');
        const bellIcon = document.getElementById('bellIcon');
        
        if (!badge || !bellIcon) return;
        
        console.log('Updating badge, count:', this.unreadCount);
        
        if (this.unreadCount > 0) {
            badge.textContent = this.unreadCount > 99 ? '99+' : this.unreadCount;
            badge.style.display = 'flex';
            bellIcon.classList.add('has-notification');
        } else {
            badge.style.display = 'none';
            bellIcon.classList.remove('has-notification');
        }
    }

    renderNotifications() {
        const body = document.getElementById('notificationBody');
        if (!body) return;
        
        if (this.notifications.length === 0) {
            body.innerHTML = `
                <div class="notification-empty">
                    <i class="fas fa-bell-slash"></i>
                    <p>Không có thông báo</p>
                </div>
            `;
            return;
        }

        body.innerHTML = this.notifications.map(notif => this.createNotificationHTML(notif)).join('');
    }

    createNotificationHTML(notif) {
        const iconClass = this.getIconClass(notif.type);
        const timeAgo = this.getTimeAgo(notif.createdAt);
        const unreadClass = notif.isRead ? 'read' : 'unread';
        
        return `
            <div class="notification-item ${unreadClass}" onclick="notificationBell.handleNotificationClick(${notif.id}, '${notif.link || ''}'); return false;">
                <div class="notification-icon ${notif.type.toLowerCase()}">
                    <i class="fas ${iconClass}"></i>
                </div>
                <div class="notification-content">
                    <div class="notification-title">${notif.title}</div>
                    <div class="notification-message">${notif.message}</div>
                    <div class="notification-time">${timeAgo}</div>
                </div>
            </div>
        `;
    }

    getIconClass(type) {
        const icons = {
            'SUCCESS': 'fa-check-circle',
            'INFO': 'fa-info-circle',
            'WARNING': 'fa-exclamation-triangle',
            'ERROR': 'fa-times-circle'
        };
        return icons[type] || 'fa-bell';
    }

    getTimeAgo(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const seconds = Math.floor((now - date) / 1000);
        
        if (seconds < 60) return 'Vừa xong';
        if (seconds < 3600) return Math.floor(seconds / 60) + ' phút trước';
        if (seconds < 86400) return Math.floor(seconds / 3600) + ' giờ trước';
        if (seconds < 604800) return Math.floor(seconds / 86400) + ' ngày trước';
        return date.toLocaleDateString('vi-VN');
    }

    toggleDropdown() {
        const dropdown = document.getElementById('notificationDropdown');
        if (dropdown) {
            dropdown.classList.toggle('show');
        }
    }

    async handleNotificationClick(id, link) {
        console.log('Notification clicked:', id, link);
        await this.markAsRead(id);
        
        if (link && link !== 'null' && link !== '') {

            let cleanLink = link.split('?')[0]; 
            
            const currentPath = window.location.pathname;
            const isInPagesFolder = currentPath.includes('/pages/');
            
            if (!cleanLink.includes('/') && !cleanLink.startsWith('http')) {
                if (isInPagesFolder) {
                    window.location.href = cleanLink;
                } else {
                    window.location.href = 'pages/' + cleanLink;
                }
            } else {
                window.location.href = cleanLink;
            }
        }
    }

    async markAsRead(id) {
        const token = localStorage.getItem('token');
        
        try {
            const response = await fetch(`${NOTIFICATION_API}/${id}/read`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (response.ok) {
                console.log('Marked notification', id, 'as read');
                
                // Update local state
                const notif = this.notifications.find(n => n.id === id);
                if (notif && !notif.isRead) {
                    notif.isRead = true;
                    this.unreadCount = Math.max(0, this.unreadCount - 1);
                    this.renderNotifications();
                    this.updateBadge();
                }
            }
        } catch (error) {
            console.error('Error marking as read:', error);
        }
    }

    async markAllAsRead() {
        const token = localStorage.getItem('token');
        
        try {
            const response = await fetch(`${NOTIFICATION_API}/read-all`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });
            
            if (response.ok) {
                console.log('Marked all notifications as read');
                
                if (typeof notify !== 'undefined') {
                    notify.success('Đã đánh dấu tất cả là đã đọc');
                }
                
                // Update local state
                this.notifications.forEach(n => n.isRead = true);
                this.unreadCount = 0;
                this.renderNotifications();
                this.updateBadge();
            }
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    }

    connectWebSocket() {
        if (typeof SockJS === 'undefined' || typeof Stomp === 'undefined') {
            console.error('WebSocket libraries not loaded');
            return;
        }

        try {
            console.log('Connecting notification WebSocket for user:', this.username);
            
            const socket = new SockJS('http://localhost:8080/ws');
            notificationStompClient = Stomp.over(socket);
            
            notificationStompClient.debug = null;
            
            notificationStompClient.connect({}, () => {
                console.log('Notification WebSocket connected');
                
                const topic = `/topic/user/${this.username}/notifications`;
                console.log('Subscribing to:', topic);
                
                notificationStompClient.subscribe(topic, (message) => {
                    console.log('New notification received:', message.body);
                    const notification = JSON.parse(message.body);
                    this.handleNewNotification(notification);
                });
            }, (error) => {
                console.error('WebSocket connection error:', error);
            });
        } catch (error) {
            console.error('Error connecting WebSocket:', error);
        }
    }

    handleNewNotification(notification) {
        console.log('Handling new notification:', notification);
        
        this.playNotificationSound();
        this.showBrowserNotification(notification);
        
        this.notifications.unshift(notification);
        this.unreadCount++;
        
        this.renderNotifications();
        this.updateBadge();
        
        const bellIcon = document.getElementById('bellIcon');
        if (bellIcon) {
            bellIcon.classList.add('has-notification');
            setTimeout(() => bellIcon.classList.remove('has-notification'), 1000);
        }
    }

    playNotificationSound() {
        try {
            const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhCQFt0eeaOAYmgdT03Z9pHAY8kdvy0H8yBSJ1yu/ajTkKEl+46+ylXhoHRaHh77BtKBEBAQ==');
            audio.play().catch(e => console.log('Audio play failed:', e));
        } catch (e) {
            console.log('Cannot play sound:', e);
        }
    }

    showBrowserNotification(notification) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(notification.title, {
                body: notification.message,
                icon: '/favicon.ico',
                badge: '/favicon.ico'
            });
        }
    }

    showError(message) {
        const body = document.getElementById('notificationBody');
        if (body) {
            body.innerHTML = `
                <div class="notification-empty">
                    <i class="fas fa-exclamation-triangle text-warning"></i>
                    <p>${message}</p>
                </div>
            `;
        }
    }

    getUsernameFromToken() {
        const token = localStorage.getItem('token');
        if (!token) return null;
        
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.sub;
        } catch (error) {
            console.error('Cannot decode token:', error);
            return null;
        }
    }
}

// Initialize
let notificationBell;
document.addEventListener('DOMContentLoaded', function() {
    const token = localStorage.getItem('token');
    if (token) {
        console.log('Initializing Notification Bell...');
        notificationBell = new NotificationBell();
        
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().then(permission => {
                console.log('Notification permission:', permission);
            });
        }
    } else {
        console.log('No token, notification bell disabled');
    }
});

// Cleanup
window.addEventListener('beforeunload', function() {
    if (notificationStompClient && notificationStompClient.connected) {
        console.log('Disconnecting notification WebSocket...');
        notificationStompClient.disconnect();
    }
});