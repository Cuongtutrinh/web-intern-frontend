const API_BASE_URL = 'http://localhost:8080';

let revenueChart = null;
let productStatusChart = null;
let currentYear = 2026;

document.addEventListener('DOMContentLoaded', function() {
    checkAdminAuth();
    initializeDashboard();
});

function checkAdminAuth() {
    const token = localStorage.getItem('token');
    const userRole = localStorage.getItem('userRole');
    
    if (!token || userRole !== 'ADMIN') {
        alert('Bạn không có quyền truy cập trang này!');
        window.location.href = '../pages/login.html';
        return;
    }
}

async function initializeDashboard() {
    // Setup year selector
    setupYearSelector();
    
    // Load all statistics
    await loadStatistics();
    
    // Initialize charts
    initializeCharts();
    
    // Load chart data
    await loadRevenueChart(currentYear);
    await loadProductStatusChart();
}

function setupYearSelector() {
    const yearSelect = document.getElementById('yearSelect');
    yearSelect.addEventListener('change', function() {
        currentYear = parseInt(this.value);
        loadRevenueChart(currentYear);
    });
}

async function loadStatistics() {
    try {
        const token = localStorage.getItem('token');
        
        // Load overall statistics
        const response = await fetch(`${API_BASE_URL}/api/admin/statistics/overview`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to load statistics');
        }
        
        const data = await response.json();
        
        if (data.code === 1000 && data.result) {
            const stats = data.result;
            
            // Update statistics cards
            document.getElementById('totalOrders').textContent = stats.totalOrders || 0;
            document.getElementById('paidOrders').textContent = stats.paidOrders || 0;
            document.getElementById('totalProductsSold').textContent = stats.totalProductsSold || 0;
            document.getElementById('totalRevenue').textContent = formatPrice(stats.totalRevenue || 0);
            
            // Update additional info
            document.getElementById('avgOrderValue').textContent = formatPrice(stats.avgOrderValue || 0);
            document.getElementById('cancellationRate').textContent = (stats.cancellationRate || 0).toFixed(2) + '%';
            document.getElementById('totalProducts').textContent = stats.totalProducts || 0;
        }
    } catch (error) {
        console.error('Error loading statistics:', error);
        showError('Không thể tải thống kê tổng quan');
    }
}

function initializeCharts() {
    // Bar Chart
    const revenueCtx = document.getElementById('revenueChart').getContext('2d');
    revenueChart = new Chart(revenueCtx, {
        type: 'bar',
        data: {
            labels: ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 
                     'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'],
            datasets: [{
                label: 'Giá trị trung bình (₫)',
                data: [],
                backgroundColor: 'rgba(113, 107, 70, 0.8)',
                borderColor: 'rgba(113, 107, 70, 1)',
                borderWidth: 2,
                borderRadius: 5,
                hoverBackgroundColor: 'rgba(113, 107, 70, 1)',
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'Trung bình: ' + formatPrice(context.parsed.y);
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return formatPrice(value);
                        }
                    }
                }
            }
        }
    });
    
    // Initialize Product Status Chart (Pie Chart)
    const productCtx = document.getElementById('productStatusChart').getContext('2d');
    productStatusChart = new Chart(productCtx, {
        type: 'doughnut',
        data: {
            labels: ['Sản phẩm đã bán', 'Sản phẩm đã hủy'],
            datasets: [{
                data: [],
                backgroundColor: [
                    'rgba(16, 185, 129, 0.8)',  // Green for sold
                    'rgba(239, 68, 68, 0.8)'     // Red for cancelled
                ],
                borderColor: [
                    'rgba(16, 185, 129, 1)',
                    'rgba(239, 68, 68, 1)'
                ],
                borderWidth: 2,
                hoverOffset: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

async function loadRevenueChart(year) {
    try {
        const token = localStorage.getItem('token');
        
        const response = await fetch(`${API_BASE_URL}/api/admin/statistics/revenue-by-month?year=${year}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to load revenue data');
        }
        
        const data = await response.json();
        
        if (data.code === 1000 && data.result) {
            // data.result should be an array of 12 elements (one for each month)
            // Each element is the average order value for that month
            const monthlyData = data.result;
            
            // Update chart
            revenueChart.data.datasets[0].data = monthlyData;
            revenueChart.update();
        }
    } catch (error) {
        console.error('Error loading revenue chart:', error);
        showError('Không thể tải biểu đồ doanh thu');
    }
}

async function loadProductStatusChart() {
    try {
        const token = localStorage.getItem('token');
        
        const response = await fetch(`${API_BASE_URL}/api/admin/statistics/product-sales-status`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            throw new Error('Failed to load product status data');
        }
        
        const data = await response.json();
        
        if (data.code === 1000 && data.result) {
            const { soldCount, cancelledCount } = data.result;
            
            // Update chart
            productStatusChart.data.datasets[0].data = [soldCount, cancelledCount];
            productStatusChart.update();
            
            // Update legend
            document.getElementById('soldCount').textContent = soldCount || 0;
            document.getElementById('cancelledCount').textContent = cancelledCount || 0;
        }
    } catch (error) {
        console.error('Error loading product status chart:', error);
        showError('Không thể tải biểu đồ trạng thái sản phẩm');
    }
}

function formatPrice(price) {
    if (price === 0 || price === null || price === undefined) {
        return '0₫';
    }
    return Math.round(price).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '₫';
}

function showError(message) {
    alert(message);
}

function logout() {
    localStorage.clear();
    sessionStorage.clear();
    notify.success('Đăng xuất thành công', 1000);
    setTimeout(() => {
        window.location.href = '../index.html';
    }, 1000);
}
