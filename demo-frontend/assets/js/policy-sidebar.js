// assets/js/policy-sidebar.js
function adjustPolicySidebarLinks() {
    const currentPath = window.location.pathname;
    const policyLinks = document.querySelectorAll('.policy-menu a[data-page]');
    
    // Xác định base path
    let basePath = '';
    
    if (currentPath.endsWith('index.html') || 
        currentPath.endsWith('/') ||
        (currentPath.includes('/demo-frontend/') && !currentPath.includes('/pages/'))) {
        basePath = './pages/';
    } else if (currentPath.includes('/pages/')) {
        basePath = '';
    }
    
    // Cập nhật đường dẫn
    if (policyLinks.length > 0) {
        policyLinks.forEach(link => {
            const pageName = link.getAttribute('data-page');
            link.href = basePath + pageName + '.html';
        });
        
        // Cập nhật class active
        policyLinks.forEach(link => link.classList.remove('active'));
        const currentPage = currentPath.split('/').pop();
        policyLinks.forEach(link => {
            const pageName = link.getAttribute('data-page');
            if (currentPage === pageName + '.html') {
                link.classList.add('active');
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', adjustPolicySidebarLinks);