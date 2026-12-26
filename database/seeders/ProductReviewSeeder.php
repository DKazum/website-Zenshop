<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\ProductReview;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class ProductReviewSeeder extends Seeder
{
    /**
     * Seed 7 realistic sample reviews (4-5 stars) idempotently without wiping existing data.
     */
    public function run(): void
    {
        $products = Product::query()
            ->where('is_active', true)
            ->orderBy('id')
            ->get(['id', 'name', 'slug']);

        if ($products->isEmpty()) {
            return;
        }

        $password = Hash::make('Password@123');

        $reviewers = [
            User::firstOrCreate(
                ['email' => 'khachhang@zenshop.vn'],
                [
                    'name' => 'Nguyễn Hoài An',
                    'phone' => '0901000004',
                    'role' => 'customer',
                    'is_active' => true,
                    'password' => $password,
                ]
            ),
            User::firstOrCreate(
                ['email' => 'minhkhoa.kh@zenshop.vn'],
                [
                    'name' => 'Trần Minh Khoa',
                    'phone' => '0908112233',
                    'role' => 'customer',
                    'is_active' => true,
                    'password' => $password,
                ]
            ),
            User::firstOrCreate(
                ['email' => 'thanhha.kh@zenshop.vn'],
                [
                    'name' => 'Lê Thanh Hà',
                    'phone' => '0908223344',
                    'role' => 'customer',
                    'is_active' => true,
                    'password' => $password,
                ]
            ),
            User::firstOrCreate(
                ['email' => 'quocbao.kh@zenshop.vn'],
                [
                    'name' => 'Phạm Quốc Bảo',
                    'phone' => '0908334455',
                    'role' => 'customer',
                    'is_active' => true,
                    'password' => $password,
                ]
            ),
        ];

        $sampleComments = [
            [
                'product_index' => 0,
                'reviewer_index' => 0,
                'rating' => 5,
                'comment' => 'Máy nguyên seal chính hãng, đến cửa hàng Zenshop nhận máy được kỹ thuật viên kiểm tra điểm chết màn hình và kích hoạt bảo hành Serial rất chu đáo.',
            ],
            [
                'product_index' => 0,
                'reviewer_index' => 1,
                'rating' => 5,
                'comment' => 'Tản nhiệt mát, chiến mượt các tựa game AAA ở Full HD. Thanh toán chuyển khoản VietQR - SePay tự động xác nhận nhanh gọn, nhận máy tại quầy chưa tới 10 phút.',
            ],
            [
                'product_index' => 1,
                'reviewer_index' => 2,
                'rating' => 4,
                'comment' => 'Hiệu năng rất ổn định trong tầm giá, bàn phím gõ đầm tay. Điểm cộng lớn là công cụ tra cứu bảo hành điện tử theo Serial cực kỳ rõ ràng.',
            ],
            [
                'product_index' => 2,
                'reviewer_index' => 3,
                'rating' => 5,
                'comment' => 'Mình dùng tính năng PC Builder trên web để ghép cấu hình, hệ thống báo chuẩn Socket và công suất nguồn nên yên tâm đặt luôn.',
            ],
            [
                'product_index' => 4,
                'reviewer_index' => 0,
                'rating' => 5,
                'comment' => 'Hiệu năng đa nhân tốt, nhiệt độ full-load mát mẻ. Hàng fullbox chính hãng, giá khuyến mãi ở Zenshop rất cạnh tranh.',
            ],
            [
                'product_index' => 6,
                'reviewer_index' => 1,
                'rating' => 5,
                'comment' => 'Bo mạch chủ hoàn thiện chắc chắn, khe M.2 có giáp tản nhiệt dày, bắt sóng Wi-Fi ổn định, lên XMP/EXPO DDR5 một phát ăn ngay.',
            ],
            [
                'product_index' => 9,
                'reviewer_index' => 2,
                'rating' => 4,
                'comment' => 'Linh kiện chạy êm, ổn định cho dàn PC làm đồ họa 24/7. Nhân viên kỹ thuật Zenshop hỗ trợ lắp sẵn gọn dây trước khi mình ghé lấy.',
            ],
        ];

        $productCount = $products->count();

        foreach ($sampleComments as $entry) {
            $product = $products[$entry['product_index'] % $productCount];
            $reviewer = $reviewers[$entry['reviewer_index'] % count($reviewers)];

            ProductReview::updateOrCreate(
                [
                    'product_id' => $product->id,
                    'user_id' => $reviewer->id,
                ],
                [
                    'rating' => $entry['rating'],
                    'comment' => $entry['comment'],
                    'is_visible' => true,
                ]
            );
        }
    }
}
