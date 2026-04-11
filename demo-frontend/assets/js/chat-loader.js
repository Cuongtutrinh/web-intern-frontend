(function() {
    'use strict';
    
    console.log('[Chat Loader] Initializing...');

    function shouldLoadChat() {
        const token = localStorage.getItem('token');
        const userRole = localStorage.getItem('userRole');
        
        console.log('[Chat Loader] Token exists:', !!token);
        console.log('[Chat Loader] User role:', userRole);

        if (token && userRole !== 'ADMIN') {
            console.log('[Chat Loader] ✅ Chat widget will be loaded');
            return true;
        }
        
        console.log('[Chat Loader] ❌ Chat widget will NOT be loaded');
        return false;
    }

    function loadCSS(href) {
        return new Promise((resolve, reject) => {
            if (document.querySelector(`link[href="${href}"]`)) {
                console.log('[Chat Loader] CSS already loaded:', href);
                resolve();
                return;
            }
            
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = href;
            link.onload = () => {
                console.log('[Chat Loader] CSS loaded:', href);
                resolve();
            };
            link.onerror = () => {
                console.error('[Chat Loader] CSS load error:', href);
                reject(new Error(`Failed to load CSS: ${href}`));
            };
            document.head.appendChild(link);
        });
    }

    function loadScript(src) {
        return new Promise((resolve, reject) => {
            if (document.querySelector(`script[src="${src}"]`)) {
                console.log('[Chat Loader] Script already loaded:', src);
                resolve();
                return;
            }
            
            const script = document.createElement('script');
            script.src = src;
            script.onload = () => {
                console.log('[Chat Loader] Script loaded:', src);
                resolve();
            };
            script.onerror = () => {
                console.error('[Chat Loader] Script load error:', src);
                reject(new Error(`Failed to load script: ${src}`));
            };
            document.body.appendChild(script);
        });
    }

    function getAssetPath(filename) {
        const currentPath = window.location.pathname;
        const isInPages = currentPath.includes('/pages/');
        const basePath = isInPages ? '../assets' : './assets';
        return `${basePath}/${filename}`;
    }
    
    async function loadChatWidget() {
        if (!shouldLoadChat()) {
            return;
        }
        
        try {
            console.log('[Chat Loader] Starting to load chat widget...');

            await loadCSS(getAssetPath('css/chat-widget.css'));
  
            if (typeof SockJS === 'undefined') {
                await loadScript('https://cdn.jsdelivr.net/npm/sockjs-client@1/dist/sockjs.min.js');
            }
            
            if (typeof Stomp === 'undefined') {
                await loadScript('https://cdn.jsdelivr.net/npm/stompjs@2.3.3/lib/stomp.min.js');
            }

            await loadScript(getAssetPath('js/chat-widget.js'));
            
            console.log('[Chat Loader] ✅ Chat widget loaded successfully!');
            
        } catch (error) {
            console.error('[Chat Loader] ❌ Failed to load chat widget:', error);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loadChatWidget);
    } else {
        loadChatWidget();
    }

    window.loadChatWidget = loadChatWidget;
    
})();