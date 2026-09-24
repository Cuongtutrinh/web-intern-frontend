# ShopApp Frontend

Frontend của hệ thống thương mại điện tử **ShopApp**, xây dựng bằng HTML, CSS và JavaScript thuần. Ứng dụng cung cấp giao diện cho khách hàng và quản trị viên: đăng nhập, duyệt sản phẩm, tìm kiếm, giỏ hàng, checkout, thanh toán VietQR, theo dõi đơn hàng, đánh giá sản phẩm và quản trị hệ thống.

Frontend giao tiếp với backend Spring Boot thông qua REST API tại `http://localhost:8080`, đồng thời sử dụng WebSocket STOMP để nhận cập nhật đơn hàng và thông báo theo thời gian thực.

## Tính năng

### Người dùng

- Đăng nhập và đăng ký tài khoản.
- Đăng xuất và kiểm tra phiên đăng nhập bằng JWT.
- Đăng nhập OAuth2 với Google/Facebook.
- Xem danh sách sản phẩm và chi tiết sản phẩm.
- Tìm kiếm sản phẩm có gợi ý.
- Lọc sản phẩm theo danh mục.
- Phân trang danh sách sản phẩm.
- Thêm sản phẩm vào giỏ hàng.
- Cập nhật số lượng hoặc xóa sản phẩm khỏi giỏ hàng.
- Chọn sản phẩm cần thanh toán.
- Chọn địa chỉ giao hàng.
- Tạo đơn hàng.
- Thanh toán bằng VietQR.
- Theo dõi trạng thái đơn hàng.
- Nhận thông báo khi đơn hàng thay đổi trạng thái.
- Đánh giá sản phẩm sau khi đơn hàng được giao.
- Đổi mật khẩu và khôi phục mật khẩu.

### Quản trị viên

- Truy cập dashboard quản trị.
- Quản lý danh mục.
- Quản lý sản phẩm.
- Quản lý đơn hàng.
- Quản lý tin nhắn/chat.
- Xem các chức năng thống kê và vận hành hệ thống.

## Công nghệ sử dụng

- HTML5
- CSS3
- JavaScript ES6+
- Bootstrap 4 và Bootstrap 5
- Font Awesome
- Fetch API
- SockJS
- STOMP.js
- Local Storage và Session Storage

## Cấu trúc thư mục

```text
demo-frontend/
├── index.html                     # Trang chủ, navbar và trạng thái đăng nhập
├── oauth2-callback.html           # Xử lý callback sau OAuth2
├── components/
│   └── footer.html                # Footer dùng chung
├── pages/
│   ├── login.html                 # Đăng nhập
│   ├── register.html              # Đăng ký
│   ├── forgot-password.html       # Quên mật khẩu
│   ├── products.html              # Danh sách sản phẩm
│   ├── product-detail.html        # Chi tiết sản phẩm
│   ├── checkout.html              # Xác nhận đơn hàng
│   ├── payment.html               # Thanh toán VietQR
│   ├── my-orders.html             # Lịch sử đơn hàng
│   ├── account-info.html          # Thông tin tài khoản
│   ├── change-password.html       # Đổi mật khẩu
│   ├── admin-dashboard.html       # Dashboard admin
│   ├── admin-products.html        # Quản lý sản phẩm
│   ├── admin-danhmuc.html         # Quản lý danh mục
│   ├── admin-ordermanagement.html # Quản lý đơn hàng
│   └── admin-chat.html             # Quản lý chat
├── assets/
│   ├── css/                       # CSS theo từng trang/chức năng
│   ├── js/
│   │   ├── api/                   # Hàm gọi API, authentication
│   │   ├── login.js               # Luồng đăng nhập
│   │   ├── products.js            # Tìm kiếm, lọc, phân trang sản phẩm
│   │   ├── cart.js                # Quản lý giỏ hàng
│   │   ├── checkout.js            # Tạo đơn hàng
│   │   ├── payment.js             # QR payment và WebSocket payment
│   │   ├── my-orders.js            # Lịch sử và trạng thái đơn hàng
│   │   ├── admin-*.js              # Chức năng quản trị
│   │   ├── notification.js         # Thông báo dạng toast
│   │   └── chat-*.js               # Giao diện chat
│   └── images/                    # Hình ảnh giao diện
└── .gitignore
```

## Luồng hệ thống

### Khởi tạo trang

Mỗi trang HTML nạp CSS, thư viện bên ngoài và các JavaScript module cần thiết. Các trang dùng `footer.html` được tải động bằng `fetch()` và chèn vào `#footer-placeholder`.

Các script dùng chung gồm:

- `notification.js` — tạo `window.notify` để hiển thị thông báo.
- `cart.js` — khởi tạo đối tượng giỏ hàng dùng chung.
- `footer.js` — xử lý footer và nút quay lại đầu trang.
- `chat-loader.js` — tải giao diện chatbot.

### Đăng nhập

1. Người dùng nhập username và password tại `pages/login.html`.
2. `assets/js/login.js` gửi request:

   ```http
   POST http://localhost:8080/auth/token
   ```

3. Backend trả về JWT trong `result.token`.
4. Frontend lưu token vào `localStorage`.
5. JWT được giải mã ở phía client để lấy `scope`.
6. User thường được chuyển tới `products.html`.
7. Admin được chuyển tới `admin-dashboard.html`.

Các hàm authentication dùng trong `assets/js/api/auth.js`:

- `login(username, password)`
- `register(username, password, email)`
- `introspect(token)`
- `logout()`

### Hiển thị sản phẩm

`products.js` gọi các API sản phẩm và danh mục:

```text
GET /api/products/paginated/search
GET /api/products/search
GET /api/danhmucs
```

Người dùng có thể:

1. Tìm kiếm theo từ khóa.
2. Chọn danh mục.
3. Xem gợi ý sản phẩm sau khi nhập từ khóa.
4. Chuyển trang bằng pagination.
5. Mở `product-detail.html?id=<productId>`.
6. Thêm sản phẩm vào giỏ hàng.

URL được cập nhật bằng `history.pushState()` để giữ lại từ khóa, danh mục và trang hiện tại.

### Giỏ hàng

`cart.js` quản lý giỏ hàng qua REST API:

```text
GET    /api/cart
POST   /api/cart/add
PUT    /api/cart/items/{id}?quantity={quantity}
DELETE /api/cart/items/{id}
```

Flow:

```text
Product card
    │
    ▼
Kiểm tra token và role
    │
    ▼
POST /api/cart/add
    │
    ▼
Cập nhật cartData
    │
    ▼
Render modal giỏ hàng + badge số lượng
    │
    ▼
Lưu các item được chọn vào sessionStorage
```

Admin không được phép mua hàng. Người dùng chưa đăng nhập sẽ được chuyển về trang login.

### Checkout và tạo đơn

`checkout.js` đọc `checkoutItems` từ `sessionStorage`, tải địa chỉ giao hàng và hiển thị phần tóm tắt đơn.

Khi người dùng đặt hàng:

```http
POST /api/orders
```

Request gồm:

```json
{
  "cartItemIds": [1, 2],
  "addressId": 1,
  "note": "Giao trong giờ hành chính"
}
```

Nếu tạo đơn thành công:

1. Xóa `checkoutItems` khỏi `sessionStorage`.
2. Lưu đơn hiện tại vào `currentOrder`.
3. Chuyển tới `payment.html?orderCode=<orderCode>`.

### Thanh toán VietQR

`payment.js` thực hiện:

1. Kiểm tra JWT.
2. Đọc `orderCode` từ query string.
3. Gọi API tạo/lấy QR:

   ```http
   GET /api/orders/{orderCode}/qr
   ```

4. Hiển thị ngân hàng, số tài khoản, số tiền và nội dung chuyển khoản.
5. Chạy countdown 15 phút.
6. Kết nối WebSocket STOMP tới `/ws`.
7. Subscribe topic:

   ```text
   /topic/user/{username}/orders
   ```

8. Khi `paymentStatus` chuyển thành `PAID`, thông báo thành công và chuyển tới `my-orders.html`.

### Theo dõi đơn hàng

`my-orders.js` tải danh sách đơn hàng từ:

```http
GET /api/orders
```

Chức năng gồm:

- Tìm kiếm đơn hàng.
- Hiển thị trạng thái thanh toán.
- Hiển thị tiến trình đơn hàng.
- Thanh toán lại đơn chưa thanh toán.
- Đánh giá sản phẩm trong đơn đã giao.
- Nhận cập nhật qua WebSocket.

Các trạng thái đơn hàng được hiển thị gồm:

```text
PENDING → CONFIRMED → PREPARING → SHIPPING → DELIVERED
```

Đơn hàng cũng có thể chuyển sang `CANCELLED`.

### Phân quyền giao diện

Frontend đọc claim `scope` từ JWT:

```text
USER
ADMIN
```

Khi là `ADMIN`, navbar hiển thị các liên kết quản trị như:

- Dashboard.
- Quản lý danh mục.
- Quản lý sản phẩm.
- Quản lý đơn hàng.
- Quản lý chat.

Việc ẩn/hiện menu chỉ là kiểm soát giao diện. Backend vẫn phải kiểm tra quyền bằng Spring Security.

## Cài đặt và chạy

Frontend là static website, không có `package.json`. Có thể chạy bằng một static server.

### Clone repository

```bash
git clone https://github.com/Cuongtutrinh/web-intern-frontend.git
cd web-intern-frontend
```

### Chạy bằng Python

```bash
cd demo-frontend
python -m http.server 5500
```

Mở:

```text
http://localhost:5500
```

### Chạy bằng VS Code Live Server

1. Mở thư mục `demo-frontend` bằng VS Code.
2. Cài extension Live Server.
3. Mở `index.html`.
4. Chọn **Open with Live Server**.

## Cấu hình backend URL

Các file JavaScript hiện đang sử dụng URL mặc định:

```javascript
const API_BASE_URL = 'http://localhost:8080';
```

Nếu backend chạy ở host hoặc port khác, cần cập nhật các file liên quan trong `assets/js`, đặc biệt:

- `api/auth.js`
- `cart.js`
- `products.js`
- `checkout.js`
- `payment.js`
- `my-orders.js`

Nên gom URL vào một file cấu hình chung trước khi deploy production.

## Lưu ý

- Không lưu thông tin nhạy cảm trong frontend.
- JWT hiện được lưu ở `localStorage`; production nên đánh giá rủi ro XSS và cân nhắc HttpOnly cookie.
- Cấu hình CORS của backend phải cho phép origin frontend.
- Callback OAuth2 phải trỏ đúng về frontend.
- Frontend và backend cần thống nhất response format, đặc biệt các trường `code`, `result`, `message`.
- Một số endpoint được hard-code theo port `8080`.

## Giấy phép

Repository hiện chưa khai báo giấy phép. Hãy bổ sung `LICENSE` nếu dự án được phân phối hoặc sử dụng lại.
