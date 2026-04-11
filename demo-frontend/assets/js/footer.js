// Load Footer Component
document.addEventListener('DOMContentLoaded', function() {
    loadFooter();
    setupBackToTop();
    adjustFooterLinks();
});

function loadFooter() {
    const footerPlaceholder = document.getElementById('footer-placeholder');
    
    if (!footerPlaceholder) {
        console.warn('Footer placeholder not found');
        return;
    }

    fetch('./components/footer.html')
        .then(response => {
            if (!response.ok) {
                throw new Error('Failed to load footer');
            }
            return response.text();
        })
        .then(html => {
            footerPlaceholder.innerHTML = html;
            // Sau khi load footer, điều chỉnh links
            adjustFooterLinks();
        })
        .catch(error => {
            console.error('Error loading footer:', error);
        });
}

function adjustFooterLinks() {
    const currentPath = window.location.pathname;
    
    // Xác định base path dựa trên URL hiện tại
    let basePath = '';
    
    // Kiểm tra URL hiện tại
    if (currentPath.endsWith('index.html') || 
        currentPath.endsWith('/') ||
        (currentPath.includes('/demo-frontend/') && !currentPath.includes('/pages/'))) {
        // Đang ở trang chủ (root)
        basePath = './pages/';
    } else if (currentPath.includes('/pages/')) {
        // Đang ở trong thư mục pages
        basePath = '';
    }
    
    // 1. Điều chỉnh link chính sách trong footer
    const footerPolicyLinks = document.querySelectorAll('.footer-links a[data-page]');
    if (footerPolicyLinks.length > 0) {
        footerPolicyLinks.forEach(link => {
            const pageName = link.getAttribute('data-page');
            link.href = basePath + pageName + '.html';
        });
    }
    
    // 2. Điều chỉnh link trang chủ và sản phẩm trong footer
    const homeLink = document.querySelector('.footer-links a[href*="index.html"]');
    if (homeLink) {
        if (currentPath.includes('/pages/')) {
            homeLink.href = '../index.html';
        } else {
            homeLink.href = './index.html';
        }
    }
    
    const productsLink = document.querySelector('.footer-links a[href*="products.html"]');
    if (productsLink) {
        if (currentPath.endsWith('index.html') || currentPath.endsWith('/')) {
            productsLink.href = './pages/products.html';
        } else if (currentPath.includes('/pages/')) {
            productsLink.href = 'products.html';
        }
    }
}

// Back to Top Button
function setupBackToTop() {
    const backToTopButton = document.getElementById('backToTop');
    
    if (!backToTopButton) {
        // Create button if not exists in footer
        const btn = document.createElement('button');
        btn.id = 'backToTop';
        btn.className = 'back-to-top';
        btn.innerHTML = '<i class="fas fa-arrow-up"></i>';
        document.body.appendChild(btn);
    }

    window.addEventListener('scroll', function() {
        const backToTop = document.getElementById('backToTop');
        if (backToTop) {
            if (window.pageYOffset > 300) {
                backToTop.classList.add('show');
            } else {
                backToTop.classList.remove('show');
            }
        }
    });

    document.addEventListener('click', function(e) {
        if (e.target.id === 'backToTop' || e.target.closest('#backToTop')) {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        }
    });
}