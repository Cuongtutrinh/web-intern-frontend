const CHAT_API_BASE = 'http://localhost:8080';

class AdminChatManager {
    constructor() {
        this.conversations = [];
        this.currentConversation = null;
        this.messages = {};
        this.stompClient = null;
        this.adminUsername = null;
        this.init();
    }

    async init() {
        this.adminUsername = this.getUsernameFromToken();
        console.log('Admin username:', this.adminUsername);
        
        await this.connectWebSocket();
        await this.loadConversations();
        this.attachEventListeners();
    }

    getUsernameFromToken() {
        const token = localStorage.getItem('token');
        if (!token) return null;
        
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.sub;
        } catch (error) {
            console.error('Error parsing token:', error);
            return null;
        }
    }

    connectWebSocket() {
        return new Promise((resolve, reject) => {
            const token = localStorage.getItem('token');
            if (!token) {
                reject('No token');
                return;
            }

            const socket = new SockJS(`${CHAT_API_BASE}/ws`);
            this.stompClient = Stomp.over(socket);
            
            this.stompClient.connect(
                {},
                (frame) => {
                    console.log('Admin chat WebSocket Connected:', frame);

                    this.stompClient.subscribe('/topic/admin/messages', (message) => {
                        const chatMessage = JSON.parse(message.body);
                        console.log('Received message:', chatMessage);
                        this.handleIncomingMessage(chatMessage);
                    });
                    
                    resolve();
                },
                (error) => {
                    console.error('WebSocket Connection Error:', error);
                    reject(error);
                    setTimeout(() => this.connectWebSocket(), 5000);
                }
            );
        });
    }

    async loadConversations() {
        const token = localStorage.getItem('token');
        
        try {
            const response = await fetch(`${CHAT_API_BASE}/api/chat/admin/conversations`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                const data = await response.json();
                if (data.code === 0 && data.result) {
                    this.conversations = data.result;
                    this.renderConversations();
                }
            }
        } catch (error) {
            console.error('Error loading conversations:', error);
        }
    }

    renderConversations() {
        const container = document.getElementById('conversationsList');
        if (!container) return;

        if (this.conversations.length === 0) {
            container.innerHTML = `
                <div class="empty-conversations">
                    <i class="fas fa-comments"></i>
                    <p>Chưa có cuộc trò chuyện nào</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.conversations.map(conv => `
            <div class="conversation-item ${this.currentConversation?.username === conv.username ? 'active' : ''}" 
                 data-username="${conv.username}"
                 onclick="adminChat.selectConversation('${conv.username}')">
                <div class="conversation-avatar">
                    <i class="fas fa-user"></i>
                </div>
                <div class="conversation-info">
                    <div class="conversation-name">${this.escapeHtml(conv.username)}</div>
                    <div class="conversation-preview">${this.escapeHtml(conv.lastMessage || 'Chưa có tin nhắn')}</div>
                </div>
                <div class="conversation-meta">
                    <div class="conversation-time">${this.formatTime(conv.lastMessageTime)}</div>
                    ${conv.unreadCount > 0 ? `<div class="conversation-unread">${conv.unreadCount}</div>` : ''}
                </div>
            </div>
        `).join('');
    }

    async selectConversation(username) {
        const conversation = this.conversations.find(c => c.username === username);
        if (!conversation) return;

        this.currentConversation = conversation;

        document.querySelectorAll('.conversation-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-username="${username}"]`)?.classList.add('active');

        const header = document.getElementById('chatPanelHeader');
        const inputContainer = document.getElementById('chatInputContainer');
        const emptyState = document.querySelector('.empty-chat-state');
        
        if (header) header.style.display = 'flex';
        if (inputContainer) inputContainer.style.display = 'block';
        if (emptyState) emptyState.style.display = 'none';

        const usernameEl = document.getElementById('chatUsername');
        const emailEl = document.getElementById('chatUserEmail');
        if (usernameEl) usernameEl.textContent = username;
        if (emailEl) emailEl.textContent = conversation.email || '';

        await this.loadMessages(username);
        
        // ✅ Gọi mark as read sau khi load messages
        await this.markAsRead(username);
    }

    async loadMessages(username) {
        const token = localStorage.getItem('token');

        try {
            const response = await fetch(`${CHAT_API_BASE}/api/chat/admin/messages/${username}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (response.ok) {
                const data = await response.json();
                if (data.code === 0 && data.result) {
                    this.messages[username] = data.result;
                    this.renderMessages();
                }
            }
        } catch (error) {
            console.error('Error loading messages:', error);
        }
    }

    renderMessages() {
        const container = document.getElementById('chatMessagesContainer');
        if (!container || !this.currentConversation) return;

        const messages = this.messages[this.currentConversation.username] || [];
        const messagesDiv = container.querySelector('.admin-chat-messages');

        if (!messagesDiv) return;

        if (messages.length === 0) {
            messagesDiv.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #6c757d;">
                    <i class="fas fa-comment-dots" style="font-size: 48px; opacity: 0.3; margin-bottom: 15px;"></i>
                    <p>Chưa có tin nhắn. Bắt đầu cuộc trò chuyện!</p>
                </div>
            `;
            return;
        }

        const messagesHTML = messages.map(msg => `
            <div class="admin-chat-message ${msg.senderRole === 'ADMIN' ? 'sent' : 'received'}">
                ${msg.senderRole !== 'ADMIN' ? `
                    <div class="admin-message-avatar">
                        <i class="fas fa-user"></i>
                    </div>
                ` : ''}
                <div class="admin-message-content">
                    <div class="admin-message-bubble">
                        ${this.escapeHtml(msg.content)}
                    </div>
                    <span class="admin-message-time">${this.formatTime(msg.timestamp)}</span>
                </div>
                ${msg.senderRole === 'ADMIN' ? `
                    <div class="admin-message-avatar">
                        <i class="fas fa-user-tie"></i>
                    </div>
                ` : ''}
            </div>
        `).join('');

        messagesDiv.innerHTML = messagesHTML;
        this.scrollToBottom();
    }

    attachEventListeners() {
        const input = document.getElementById('adminChatInput');
        const sendBtn = document.getElementById('adminChatSendBtn');
        const searchInput = document.getElementById('conversationSearch');

        if (sendBtn) {
            sendBtn.addEventListener('click', () => this.sendMessage());
        }

        if (input) {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.sendMessage();
                }
            });
        }

        if (searchInput) {
            searchInput.addEventListener('input', (e) => this.searchConversations(e.target.value));
        }
    }

    async sendMessage() {
        const input = document.getElementById('adminChatInput');
        const message = input.value.trim();

        if (!message || !this.currentConversation) return;

        const chatMessage = {
            content: message,
            senderUsername: this.adminUsername,
            senderRole: 'ADMIN',
            receiverUsername: this.currentConversation.username,
            receiverRole: 'USER'
        };

        console.log('Sending message:', chatMessage);

        try {
            if (this.stompClient && this.stompClient.connected) {
                this.stompClient.send('/app/chat.send', {}, JSON.stringify(chatMessage));

                const tempMessage = {
                    ...chatMessage,
                    id: Date.now(),
                    timestamp: new Date().toISOString(),
                    status: 'SENT'
                };

                const username = this.currentConversation.username;
                if (!this.messages[username]) {
                    this.messages[username] = [];
                }
                this.messages[username].push(tempMessage);
                this.renderMessages();

                input.value = '';
                
                console.log('Message sent successfully');
                
            } else {
                console.error('WebSocket not connected');
                alert('Kết nối chat bị gián đoạn. Vui lòng tải lại trang.');
            }

        } catch (error) {
            console.error('Error sending message:', error);
            alert('Không thể gửi tin nhắn. Vui lòng thử lại.');
        }
    }

    handleIncomingMessage(message) {
        console.log('Handling incoming message:', message);
        
        let username;
        if (message.senderRole === 'USER') {
            username = message.senderUsername;
        } else {
            username = message.receiverUsername;
        }
        
        console.log('Conversation username:', username);
        
        if (!this.messages[username]) {
            this.messages[username] = [];
        }
        
        const exists = this.messages[username].some(m => 
            m.id === message.id || 
            (m.content === message.content && 
             Math.abs(new Date(m.timestamp) - new Date(message.timestamp)) < 1000)
        );
        
        if (!exists) {
            this.messages[username].push(message);
            console.log('Message added to conversation:', username);
        }

        if (this.currentConversation?.username === username) {
            this.renderMessages();
            // ✅ Tự động mark as read nếu đang xem conversation này
            this.markAsRead(username);
        }

        // ✅ Reload conversations để update badge
        this.loadConversations();

        if (message.senderRole === 'USER') {
            this.playNotificationSound();
        }
    }

    async markAsRead(username) {
        const token = localStorage.getItem('token');
        
        try {
            const response = await fetch(`${CHAT_API_BASE}/api/chat/admin/mark-read/${username}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (response.ok) {
                console.log(`✅ Marked messages from ${username} as read`);
                // ✅ Reload conversations để update badge ngay lập tức
                await this.loadConversations();
            }
            
        } catch (error) {
            console.error('Error marking messages as read:', error);
        }
    }

    searchConversations(query) {
        const items = document.querySelectorAll('.conversation-item');
        const lowerQuery = query.toLowerCase();

        items.forEach(item => {
            const name = item.querySelector('.conversation-name').textContent.toLowerCase();
            if (name.includes(lowerQuery)) {
                item.style.display = 'flex';
            } else {
                item.style.display = 'none';
            }
        });
    }

    scrollToBottom() {
        const container = document.getElementById('chatMessagesContainer');
        if (container) {
            setTimeout(() => {
                container.scrollTop = container.scrollHeight;
            }, 100);
        }
    }

    formatTime(timestamp) {
        if (!timestamp) return '';
        
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);

        if (diffMins < 1) return 'Vừa xong';
        if (diffMins < 60) return `${diffMins} phút trước`;
        
        const diffHours = Math.floor(diffMins / 60);
        if (diffHours < 24) return `${diffHours} giờ trước`;

        return date.toLocaleDateString('vi-VN', { 
            day: '2-digit', 
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    playNotificationSound() {
        try {
            const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBTGH0fPTgjMGHm7A7+OZSBAQV6vp6q1aFAo9md7xwGwjBjiR1/LNeSsFI3fH8N2RQAoTXrTp66hVFApGn+DyvmwhBTGH0fPTgjMGK');
            audio.volume = 0.3;
            audio.play().catch(() => {});
        } catch (error) {
            console.error('Error playing sound:', error);
        }
    }

    destroy() {
        if (this.stompClient && this.stompClient.connected) {
            this.stompClient.disconnect();
        }
    }
}

let adminChat;
document.addEventListener('DOMContentLoaded', function() {
    adminChat = new AdminChatManager();
});

window.addEventListener('beforeunload', function() {
    if (adminChat) {
        adminChat.destroy();
    }
});