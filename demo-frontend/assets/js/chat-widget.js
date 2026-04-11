const CHAT_API_BASE = 'http://localhost:8080';

class ChatWidget {
    constructor() {
        this.isOpen = false;
        this.stompClient = null;
        this.username = null;
        this.unreadCount = 0;
        this.messages = [];
        this.isConnected = false;
        
        this.init();
    }

    init() {
        console.log('[Chat Widget] Initializing...');
        
        const token = localStorage.getItem('token');
        
        if (!token) {
            console.error('[Chat Widget] No token found');
            return;
        }
        
        this.username = this.getUsernameFromToken(token);
        
        if (!this.username) {
            console.error('[Chat Widget] Cannot extract username from token');
            return;
        }
        
        console.log('[Chat Widget] Username from token:', this.username);
        
        this.createChatWidget();
        this.connectWebSocket();
        this.loadChatHistory();
        this.loadUnreadCount();
    }

    getUsernameFromToken(token) {
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            console.log('[Chat Widget] JWT Payload:', payload);
            return payload.sub;
        } catch (error) {
            console.error('[Chat Widget] Error parsing token:', error);
            return null;
        }
    }

    createChatWidget() {
        console.log('[Chat Widget] Creating UI...');
        
        if (document.getElementById('chat-widget-container')) {
            console.log('[Chat Widget] Widget already exists');
            return;
        }

        const widgetHTML = `
            <div id="chat-widget-container" class="chat-widget-container">
                <button class="chat-button" id="chatButton">
                    <i class="fas fa-comments"></i>
                    <span class="chat-badge" id="chatBadge" style="display: none;">0</span>
                </button>

                <div class="chat-window" id="chatWindow" style="display: none;">
                    <div class="chat-header">
                        <div class="chat-header-info">
                            <i class="fas fa-headset"></i>
                            <div>
                                <h4>Hỗ trợ khách hàng</h4>
                                <span class="chat-status" id="chatStatus">
                                    <i class="fas fa-circle"></i> Đang kết nối...
                                </span>
                            </div>
                        </div>
                        <button class="chat-close" id="chatClose">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>

                    <div class="chat-messages" id="chatMessages">
                        <div class="chat-welcome">
                            <i class="fas fa-comments"></i>
                            <p>Xin chào! Chúng tôi có thể giúp gì cho bạn?</p>
                        </div>
                    </div>

                    <div class="chat-input-container">
                        <textarea 
                            id="chatInput" 
                            class="chat-input" 
                            placeholder="Nhập tin nhắn..."
                            rows="1"
                        ></textarea>
                        <button class="chat-send-btn" id="chatSendBtn">
                            <i class="fas fa-paper-plane"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', widgetHTML);
        console.log('[Chat Widget] UI created successfully');

        this.setupEventListeners();
    }

    setupEventListeners() {
        const chatButton = document.getElementById('chatButton');
        const chatClose = document.getElementById('chatClose');
        const chatSendBtn = document.getElementById('chatSendBtn');
        const chatInput = document.getElementById('chatInput');

        if (chatButton) {
            chatButton.addEventListener('click', () => this.toggleChat());
        }

        if (chatClose) {
            chatClose.addEventListener('click', () => this.closeChat());
        }

        if (chatSendBtn) {
            chatSendBtn.addEventListener('click', () => this.sendMessage());
        }

        if (chatInput) {
            chatInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
            });

            chatInput.addEventListener('input', function() {
                this.style.height = 'auto';
                this.style.height = Math.min(this.scrollHeight, 120) + 'px';
            });
        }

        console.log('[Chat Widget] Event listeners setup complete');
    }

    async toggleChat() {
        this.isOpen = !this.isOpen;
        const chatWindow = document.getElementById('chatWindow');
        const chatButton = document.getElementById('chatButton');

        if (chatWindow && chatButton) {
            if (this.isOpen) {
                chatWindow.style.display = 'flex';
                chatButton.style.display = 'none';

                await this.markMessagesAsRead();
                
                setTimeout(() => {
                    document.getElementById('chatInput')?.focus();
                }, 100);
            } else {
                chatWindow.style.display = 'none';
                chatButton.style.display = 'flex';
            }
        }
    }

    closeChat() {
        this.isOpen = false;
        const chatWindow = document.getElementById('chatWindow');
        const chatButton = document.getElementById('chatButton');

        if (chatWindow && chatButton) {
            chatWindow.style.display = 'none';
            chatButton.style.display = 'flex';
        }
    }

    connectWebSocket() {
        console.log('[Chat Widget] Connecting to WebSocket...');

        if (typeof SockJS === 'undefined' || typeof Stomp === 'undefined') {
            console.error('[Chat Widget] SockJS or Stomp.js not loaded');
            this.updateConnectionStatus('offline');
            return;
        }

        try {
            const socket = new SockJS(`${CHAT_API_BASE}/ws`);
            this.stompClient = Stomp.over(socket);

            this.stompClient.connect({}, 
                () => this.onConnected(),
                (error) => this.onError(error)
            );
        } catch (error) {
            console.error('[Chat Widget] WebSocket connection error:', error);
            this.updateConnectionStatus('offline');
        }
    }

    onConnected() {
        console.log('[Chat Widget] WebSocket connected');
        this.isConnected = true;
        this.updateConnectionStatus('online');

        const userChannel = `/topic/user/${this.username}/messages`;
        this.stompClient.subscribe(userChannel, (message) => {
            const notification = JSON.parse(message.body);
            console.log('[Chat Widget] New message received:', notification);
            this.handleNewMessage(notification);
        });
        
        console.log(`[Chat Widget] Subscribed to ${userChannel}`);
    }

    onError(error) {
        console.error('[Chat Widget] WebSocket error:', error);
        this.isConnected = false;
        this.updateConnectionStatus('offline');

        setTimeout(() => {
            console.log('[Chat Widget] Retrying connection...');
            this.connectWebSocket();
        }, 5000);
    }

    updateConnectionStatus(status) {
        const statusElement = document.getElementById('chatStatus');
        if (statusElement) {
            if (status === 'online') {
                statusElement.innerHTML = '<i class="fas fa-circle"></i> Đang hoạt động';
                statusElement.classList.add('online');
            } else {
                statusElement.innerHTML = '<i class="fas fa-circle"></i> Ngoại tuyến';
                statusElement.classList.remove('online');
            }
        }
    }

    async loadChatHistory() {
        const token = localStorage.getItem('token');
        if (!token) return;

        try {
            const response = await fetch(`${CHAT_API_BASE}/api/chat/user/messages`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                if (data.code === 0) {
                    this.messages = data.result || [];
                    this.renderMessages();
                    console.log('[Chat Widget] Loaded', this.messages.length, 'messages');
                }
            }
        } catch (error) {
            console.error('[Chat Widget] Error loading chat history:', error);
        }
    }

    async loadUnreadCount() {
        const token = localStorage.getItem('token');
        if (!token) return;

        try {
            const response = await fetch(`${CHAT_API_BASE}/api/chat/unread-count`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                if (data.code === 0) {
                    this.updateUnreadBadge(data.result);
                }
            }
        } catch (error) {
            console.error('[Chat Widget] Error loading unread count:', error);
        }
    }

    renderMessages() {
        const messagesContainer = document.getElementById('chatMessages');
        if (!messagesContainer) return;

        const welcome = messagesContainer.querySelector('.chat-welcome');
        messagesContainer.innerHTML = '';
        if (welcome && this.messages.length === 0) {
            messagesContainer.appendChild(welcome);
        }

        this.messages.forEach(msg => {
            this.appendMessage(msg);
        });

        this.scrollToBottom();
    }

    appendMessage(message) {
        const messagesContainer = document.getElementById('chatMessages');
        if (!messagesContainer) return;

        const isFromUser = message.senderUsername === this.username;
        const messageDiv = document.createElement('div');
        messageDiv.className = `chat-message ${isFromUser ? 'user' : 'admin'}`;

        const time = new Date(message.timestamp).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit'
        });

        messageDiv.innerHTML = `
            <div class="message-content">
                <p>${this.escapeHtml(message.content)}</p>
                <span class="message-time">${time}</span>
            </div>
        `;

        messagesContainer.appendChild(messageDiv);
        this.scrollToBottom();
    }

    handleNewMessage(message) {
        console.log('[Chat Widget] Handling new message:', message);
        
        const exists = this.messages.some(m => 
            m.id === message.id || 
            (m.content === message.content && 
             Math.abs(new Date(m.timestamp) - new Date(message.timestamp)) < 1000)
        );
        
        if (!exists) {
            this.messages.push(message);
            console.log('[Chat Widget] Message added to list');

            if (this.isOpen) {
                this.appendMessage(message);
                this.markMessagesAsRead();
            } else {
                this.loadUnreadCount();
            }
        }
    }

    async sendMessage() {
        const input = document.getElementById('chatInput');
        if (!input) return;

        const content = input.value.trim();
        if (!content) return;

        const message = {
            content: content,
            senderUsername: this.username,
            senderRole: 'USER',
            receiverUsername: null,
            receiverRole: 'ADMIN'
        };

        console.log('[Chat Widget] Sending message:', message);

        try {
            if (this.isConnected && this.stompClient) {
                this.stompClient.send('/app/chat.send', {}, JSON.stringify(message));
                
                const tempMessage = {
                    ...message,
                    id: Date.now(),
                    timestamp: new Date().toISOString(),
                    status: 'SENT'
                };
                this.messages.push(tempMessage);
                this.appendMessage(tempMessage);
                
                input.value = '';
                input.style.height = 'auto';
                
                console.log('[Chat Widget] Message sent');
            }
        } catch (error) {
            console.error('[Chat Widget] Error sending message:', error);
        }
    }

    async markMessagesAsRead() {
        const token = localStorage.getItem('token');
        if (!token) return;

        try {
            const response = await fetch(`${CHAT_API_BASE}/api/chat/user/mark-read`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                console.log('[Chat Widget] Messages marked as read');
                this.unreadCount = 0;
                this.updateUnreadBadge(0);
            }
        } catch (error) {
            console.error('[Chat Widget] Error marking messages as read:', error);
        }
    }

    updateUnreadBadge(count) {
        this.unreadCount = count;
        const badge = document.getElementById('chatBadge');
        
        if (badge) {
            if (count > 0) {
                badge.textContent = count > 99 ? '99+' : count;
                badge.style.display = 'flex';
            } else {
                badge.style.display = 'none';
            }
        }
    }

    scrollToBottom() {
        const messagesContainer = document.getElementById('chatMessages');
        if (messagesContainer) {
            setTimeout(() => {
                messagesContainer.scrollTop = messagesContainer.scrollHeight;
            }, 100);
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

console.log('[Chat Widget] Script loaded, auto-initializing...');

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        console.log('[Chat Widget] DOM ready, creating widget...');
        window.chatWidget = new ChatWidget();
    });
} else {
    console.log('[Chat Widget] DOM already ready, creating widget...');
    window.chatWidget = new ChatWidget();
}