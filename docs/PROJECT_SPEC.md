# Zenshop — Project Specification & Conventions

Tài liệu quy ước gốc cho dự án website thương mại điện tử thiết bị công nghệ **Zenshop**.

## 1. Tech Stack & Hạ tầng
- **Backend:** Laravel 11 (PHP 8.2+)
- **Frontend:** Laravel Breeze (React + Inertia.js + Tailwind CSS) + `lucide-react`
- **Database:** MySQL 8.0 (local) / TiDB Cloud (production), hỗ trợ cột `JSON`
- **Cache & Queue:** Redis (local tạm dùng `database` trong `.env` nếu chưa bật Redis)
- **Deploy tương lai:** Render (Docker + Nginx) & Cloudinary (lưu trữ ảnh)

### Bảng màu & Typography (Tailwind CSS)
- `zen-navy`: `#0F2137` (Topbar, Footer, Admin Sidebar)
- `zen-navy-light`: `#17304D`
- `zen-cyan`: `#0891B2` (Nút chính, giá khuyến mãi)
- `zen-cyan-hover`: `#0E7490`
- `zen-surface`: `#F1F5F9` (Nền sáng)
- **Font mặc định:** `"Be Vietnam Pro"`, `"Inter"`, `sans-serif`

---

## 2. Danh sách chính xác 18 bảng CSDL
1. `users`
2. `categories`
3. `brands`
4. `products`
5. `product_variants`
6. `coupons`
7. `banners`
8. `carts`
9. `cart_items`
10. `inventory_receipts`
11. `receipt_details`
12. `product_serials`
13. `orders`
14. `order_items`
15. `warranties`
16. `call_logs`
17. `store_info`
18. `blogs`

---

## 3. Phân quyền RBAC (4 vai trò trong `users.role`)
- `admin`
- `sales`
- `warehouse`
- `customer`

---

## 4. Nghiệp vụ cốt lõi
- **Thông số kỹ thuật động:** Lưu kiểu `JSON` tại `categories.attribute_schema` và `products.specifications`.
- **PC Builder:** Kiểm tra tương thích gồm khớp `socket` (CPU – Mainboard), chuẩn `DDR` (Mainboard – RAM), và công suất nguồn `PSU >= Tổng TDP * 1.2`.
- **Nhập kho theo lô:** Cộng trực tiếp `stock_quantity` thông qua `inventory_receipts` + `receipt_details`, **KHÔNG** quét Serial lúc nhập.
- **Xuất bán & Bảo hành:** Khi xuất bán mới quét Serial/IMEI vào `product_serials` (trạng thái `sold`) và gán vào `order_items`; khi hoàn thành đơn hàng thì tự động kích hoạt bảo hành vào `warranties`.
- **Đặt hàng & Thanh toán:** Đặt hàng sử dụng `DB::transaction` + `lockForUpdate()` để chống bán âm kho; thanh toán trực tuyến qua **Chuyển khoản ngân hàng (VietQR - SePay Payment Gateway Sandbox + IPN Webhook)** và nhận hàng trực tiếp tại cửa hàng.

---

## 5. Quy ước cấu trúc thư mục dự kiến
- `app/Http/Controllers/Client/`, `app/Http/Controllers/Admin/`
- `app/Services/`: `PcBuilderService`, `OrderService`, `InventoryService`, `SePayService`, `WarrantyService`
- `app/Http/Middleware/`: `RoleMiddleware` (phân quyền 4 vai trò)
- `resources/js/Layouts/`: `ClientLayout.jsx`, `AdminLayout.jsx`
- `resources/js/Components/Client/`: `Header.jsx`, `MegaMenu.jsx`, `MiniCart.jsx`, `Footer.jsx`, `ProductCard.jsx`, `ZaloWidget.jsx`
- `resources/js/Components/Admin/`: `Sidebar.jsx`, `StatCard.jsx`
- `resources/js/Pages/Client/`: `Products/`, `PcBuilder/`, `Cart/`, `Checkout/`, `Warranty/`, `Blogs/`, `Account/`
- `resources/js/Pages/Admin/`: `Dashboard/`, `Products/`, `Categories/`, `Brands/`, `Inventory/`, `Orders/`, `Warranties/`, `Coupons/`, `Banners/`, `Blogs/`, `Users/`, `CallLogs/`, `StoreInfo/`
- `docker/`: Cấu hình Nginx/Docker deploy lên Render
- `docs/`: Tài liệu dự án
