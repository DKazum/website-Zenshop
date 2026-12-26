#!/usr/bin/env bash
set -e

cd /var/www/html

PORT="${PORT:-80}"

# Cập nhật cổng Apache an toàn (hỗ trợ cả lần khởi động đầu và các lần restart container)
sed -i "s/^Listen [0-9]\+/Listen ${PORT}/" /etc/apache2/ports.conf
sed -i "s/<VirtualHost \*:[0-9]\+>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/*.conf

# Xóa file Vite dev server (nếu có) và tạo lại symlink storage an toàn
rm -f public/hot
rm -rf public/storage && php artisan storage:link || true

# Đảm bảo đầy đủ cây thư mục và quyền ghi cho Apache (www-data)
mkdir -p \
    storage/framework/sessions \
    storage/framework/views \
    storage/framework/cache/data \
    storage/logs \
    storage/app/public \
    bootstrap/cache

chown -R www-data:www-data storage bootstrap/cache
chmod -R 775 storage bootstrap/cache

# Nạp cấu hình từ Environment Variables của Render và tối ưu cache runtime
php artisan config:clear
php artisan config:cache
php artisan view:cache
(php artisan route:cache || php artisan route:clear)

# Chỉ bỏ dấu # dòng dưới khi cần tự động chạy migration mới lên TiDB Cloud (KHÔNG dùng migrate:fresh hay db:seed):
# php artisan migrate --force

exec apache2-foreground
