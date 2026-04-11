class ConfirmDialog {
    constructor() {
        this.createOverlay();
    }

    createOverlay() {
        if (!document.getElementById('confirm-overlay')) {
            const overlay = document.createElement('div');
            overlay.id = 'confirm-overlay';
            overlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                z-index: 99998;
                display: none;
                align-items: center;
                justify-content: center;
                animation: fadeIn 0.3s ease-out;
            `;
            document.body.appendChild(overlay);
        }
    }

    show(options = {}) {
        return new Promise((resolve) => {
            const {
                title = 'Xác nhận',
                message = 'Bạn có chắc chắn muốn thực hiện hành động này?',
                confirmText = 'Đồng ý',
                cancelText = 'Hủy',
                type = 'warning' // warning, danger, info
            } = options;

            const overlay = document.getElementById('confirm-overlay');
            
            const icons = {
                warning: { icon: 'fa-exclamation-triangle', color: '#f59e0b' },
                danger: { icon: 'fa-exclamation-circle', color: '#dc3545' },
                info: { icon: 'fa-info-circle', color: '#3b82f6' }
            };

            const { icon, color } = icons[type] || icons.warning;

            const dialog = document.createElement('div');
            dialog.style.cssText = `
                background: white;
                border-radius: 12px;
                box-shadow: 0 10px 40px rgba(0,0,0,0.3);
                max-width: 450px;
                width: 90%;
                padding: 0;
                animation: slideDown 0.3s ease-out;
                overflow: hidden;
            `;

            dialog.innerHTML = `
                <div style="padding: 30px 30px 20px 30px; text-align: center;">
                    <div style="
                        width: 70px;
                        height: 70px;
                        border-radius: 50%;
                        background: ${color}15;
                        margin: 0 auto 20px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                    ">
                        <i class="fas ${icon}" style="
                            font-size: 35px;
                            color: ${color};
                        "></i>
                    </div>
                    <h3 style="
                        margin: 0 0 15px 0;
                        font-size: 22px;
                        font-weight: 600;
                        color: #333;
                    ">${title}</h3>
                    <p style="
                        margin: 0;
                        color: #666;
                        font-size: 15px;
                        line-height: 1.6;
                    ">${message}</p>
                </div>
                <div style="
                    display: flex;
                    border-top: 1px solid #e5e7eb;
                ">
                    <button id="confirm-cancel-btn" style="
                        flex: 1;
                        padding: 16px;
                        border: none;
                        background: white;
                        color: #6b7280;
                        font-size: 15px;
                        font-weight: 600;
                        cursor: pointer;
                        transition: all 0.2s;
                        border-right: 1px solid #e5e7eb;
                    ">${cancelText}</button>
                    <button id="confirm-ok-btn" style="
                        flex: 1;
                        padding: 16px;
                        border: none;
                        background: white;
                        color: ${color};
                        font-size: 15px;
                        font-weight: 600;
                        cursor: pointer;
                        transition: all 0.2s;
                    ">${confirmText}</button>
                </div>
            `;

            overlay.innerHTML = '';
            overlay.appendChild(dialog);
            overlay.style.display = 'flex';

            // Add hover effects
            const cancelBtn = dialog.querySelector('#confirm-cancel-btn');
            const okBtn = dialog.querySelector('#confirm-ok-btn');

            cancelBtn.addEventListener('mouseenter', () => {
                cancelBtn.style.background = '#f3f4f6';
            });
            cancelBtn.addEventListener('mouseleave', () => {
                cancelBtn.style.background = 'white';
            });

            okBtn.addEventListener('mouseenter', () => {
                okBtn.style.background = `${color}10`;
            });
            okBtn.addEventListener('mouseleave', () => {
                okBtn.style.background = 'white';
            });

            // Handle clicks
            const close = (result) => {
                overlay.style.animation = 'fadeOut 0.2s ease-out';
                dialog.style.animation = 'slideUp 0.2s ease-out';
                setTimeout(() => {
                    overlay.style.display = 'none';
                    overlay.style.animation = '';
                    resolve(result);
                }, 200);
            };

            cancelBtn.addEventListener('click', () => close(false));
            okBtn.addEventListener('click', () => close(true));
            
            // Click outside to cancel
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    close(false);
                }
            });

            // ESC key to cancel
            const handleEsc = (e) => {
                if (e.key === 'Escape') {
                    close(false);
                    document.removeEventListener('keydown', handleEsc);
                }
            };
            document.addEventListener('keydown', handleEsc);
        });
    }
}

// Global instance
window.confirmDialog = new ConfirmDialog();