<?php

namespace Database\Seeders;

use App\Models\Banner;
use App\Models\Blog;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\StoreInfo;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database idempotently.
     */
    public function run(): void
    {
        DB::transaction(function (): void {
            $users = $this->seedUsers();
            $this->seedStoreInfo();
            $categories = $this->seedCategories();
            $brands = $this->seedBrands();
            $this->seedProducts($categories, $brands);
            $coupons = $this->seedCoupons();
            $this->seedBanners($coupons);
            $this->seedBlogs($users['admin']);
        });
    }

    /**
     * @return array<string, User>
     */
    private function seedUsers(): array
    {
        $password = Hash::make('Password@123');

        $accounts = [
            'admin' => [
                'name' => 'Quản trị viên Zenshop',
                'email' => 'admin@zenshop.vn',
                'phone' => '0901000001',
                'role' => 'admin',
            ],
            'sales' => [
                'name' => 'Nhân viên Bán hàng & CSKH',
                'email' => 'sales@zenshop.vn',
                'phone' => '0901000002',
                'role' => 'sales',
            ],
            'warehouse' => [
                'name' => 'Nhân viên Kho',
                'email' => 'warehouse@zenshop.vn',
                'phone' => '0901000003',
                'role' => 'warehouse',
            ],
            'customer' => [
                'name' => 'Nguyễn Hoài An',
                'email' => 'khachhang@zenshop.vn',
                'phone' => '0901000004',
                'role' => 'customer',
            ],
        ];

        $seeded = [];

        foreach ($accounts as $key => $account) {
            $user = User::updateOrCreate(
                ['email' => $account['email']],
                [
                    'name' => $account['name'],
                    'phone' => $account['phone'],
                    'role' => $account['role'],
                    'is_active' => true,
                    'password' => $password,
                ]
            );

            if ($user->email_verified_at === null) {
                $user->forceFill(['email_verified_at' => now()])->save();
            }

            $seeded[$key] = $user;
        }

        return $seeded;
    }

    private function seedStoreInfo(): void
    {
        StoreInfo::updateOrCreate(
            ['email' => 'hello@zenshop.example'],
            [
                'company_name' => 'Công ty TNHH Công Nghệ Zenshop',
                'business_license' => '0312345678',
                'issue_date' => '2024-01-15',
                'address' => '268 Lý Thường Kiệt, Phường 14, Quận 10, TP. Hồ Chí Minh',
                'phone' => '1900 0000',
            ]
        );
    }

    /**
     * @return array<string, Category>
     */
    private function seedCategories(): array
    {
        $items = [
            [
                'name' => 'Laptop',
                'slug' => 'laptop',
                'description' => 'Laptop Gaming, đồ họa và văn phòng chính hãng.',
                'attribute_schema' => [
                    ['key' => 'cpu', 'label' => 'CPU', 'type' => 'text'],
                    ['key' => 'ram', 'label' => 'RAM', 'type' => 'text'],
                    ['key' => 'storage', 'label' => 'Ổ cứng', 'type' => 'text'],
                    ['key' => 'gpu', 'label' => 'Card đồ họa', 'type' => 'text'],
                    ['key' => 'screen', 'label' => 'Màn hình', 'type' => 'text'],
                ],
            ],
            [
                'name' => 'CPU',
                'slug' => 'cpu',
                'description' => 'Bộ vi xử lý Intel và AMD cho PC.',
                'attribute_schema' => [
                    ['key' => 'socket', 'label' => 'Socket', 'type' => 'select', 'options' => ['LGA1700', 'AM5', 'AM4']],
                    ['key' => 'cores_threads', 'label' => 'Nhân / Luồng', 'type' => 'text'],
                    ['key' => 'base_clock', 'label' => 'Xung cơ bản', 'type' => 'text'],
                    ['key' => 'boost_clock', 'label' => 'Xung tối đa', 'type' => 'text'],
                    ['key' => 'tdp', 'label' => 'TDP (W)', 'type' => 'number'],
                ],
            ],
            [
                'name' => 'Mainboard',
                'slug' => 'mainboard',
                'description' => 'Bo mạch chủ tương thích nhiều thế hệ CPU.',
                'attribute_schema' => [
                    ['key' => 'socket', 'label' => 'Socket', 'type' => 'select', 'options' => ['LGA1700', 'AM5', 'AM4']],
                    ['key' => 'chipset', 'label' => 'Chipset', 'type' => 'text'],
                    ['key' => 'ram_type', 'label' => 'Chuẩn RAM', 'type' => 'select', 'options' => ['DDR4', 'DDR5']],
                    ['key' => 'form_factor', 'label' => 'Kích thước', 'type' => 'text'],
                    ['key' => 'tdp', 'label' => 'Công suất tiêu thụ (W)', 'type' => 'number'],
                ],
            ],
            [
                'name' => 'RAM',
                'slug' => 'ram',
                'description' => 'Bộ nhớ trong DDR4 và DDR5 hiệu năng cao.',
                'attribute_schema' => [
                    ['key' => 'ram_type', 'label' => 'Chuẩn RAM', 'type' => 'select', 'options' => ['DDR4', 'DDR5']],
                    ['key' => 'capacity', 'label' => 'Dung lượng', 'type' => 'text'],
                    ['key' => 'bus_speed', 'label' => 'Tốc độ Bus', 'type' => 'text'],
                    ['key' => 'tdp', 'label' => 'TDP (W)', 'type' => 'number'],
                ],
            ],
            [
                'name' => 'VGA',
                'slug' => 'vga',
                'description' => 'Card đồ họa rời NVIDIA GeForce và AMD Radeon.',
                'attribute_schema' => [
                    ['key' => 'gpu_chip', 'label' => 'Chip đồ họa', 'type' => 'text'],
                    ['key' => 'vram', 'label' => 'Bộ nhớ VRAM', 'type' => 'text'],
                    ['key' => 'tdp', 'label' => 'TDP (W)', 'type' => 'number'],
                    ['key' => 'recommended_psu', 'label' => 'Nguồn khuyến nghị (W)', 'type' => 'number'],
                ],
            ],
            [
                'name' => 'SSD',
                'slug' => 'ssd',
                'description' => 'Ổ cứng thể rắn NVMe PCIe tốc độ cao.',
                'attribute_schema' => [
                    ['key' => 'capacity', 'label' => 'Dung lượng', 'type' => 'text'],
                    ['key' => 'interface', 'label' => 'Chuẩn giao tiếp', 'type' => 'text'],
                    ['key' => 'form_factor', 'label' => 'Kích thước', 'type' => 'text'],
                    ['key' => 'read_speed', 'label' => 'Tốc độ đọc', 'type' => 'text'],
                    ['key' => 'tdp', 'label' => 'TDP (W)', 'type' => 'number'],
                ],
            ],
            [
                'name' => 'PSU',
                'slug' => 'psu',
                'description' => 'Nguồn máy tính đạt chuẩn 80 Plus ổn định.',
                'attribute_schema' => [
                    ['key' => 'psu_wattage', 'label' => 'Công suất (W)', 'type' => 'number'],
                    ['key' => 'efficiency', 'label' => 'Chứng nhận hiệu suất', 'type' => 'text'],
                    ['key' => 'modular', 'label' => 'Chuẩn dây', 'type' => 'text'],
                ],
            ],
        ];

        $categories = [];

        foreach ($items as $item) {
            $categories[$item['slug']] = Category::updateOrCreate(
                ['slug' => $item['slug']],
                [
                    'name' => $item['name'],
                    'attribute_schema' => $item['attribute_schema'],
                    'description' => $item['description'],
                    'is_active' => true,
                ]
            );
        }

        return $categories;
    }

    /**
     * @return array<string, Brand>
     */
    private function seedBrands(): array
    {
        $names = [
            'ASUS',
            'MSI',
            'Gigabyte',
            'Intel',
            'AMD',
            'Lenovo',
            'Acer',
            'Corsair',
            'Kingston',
            'Samsung',
        ];

        $brands = [];

        foreach ($names as $name) {
            $slug = Str::slug($name);
            $brands[$name] = Brand::updateOrCreate(
                ['slug' => $slug],
                [
                    'name' => $name,
                    'logo_url' => "https://placehold.co/240x80/0F2137/F1F5F9?text={$name}",
                    'is_active' => true,
                ]
            );
        }

        return $brands;
    }

    /**
     * @param  array<string, Category>  $categories
     * @param  array<string, Brand>  $brands
     */
    private function seedProducts(array $categories, array $brands): void
    {
        $catalog = [
            [
                'category' => 'laptop',
                'brand' => 'ASUS',
                'name' => 'ASUS TUF Gaming A15',
                'warranty_months' => 24,
                'thumbnail' => 'https://placehold.co/600x600/0F2137/F1F5F9?text=ASUS+TUF+A15',
                'description' => 'Laptop gaming bền bỉ chuẩn quân đội với hiệu năng Ryzen 7 và RTX 4050.',
                'specifications' => [
                    'cpu' => 'AMD Ryzen 7 7735HS',
                    'ram' => '16GB DDR5 4800MHz',
                    'storage' => '512GB NVMe PCIe 4.0',
                    'gpu' => 'NVIDIA GeForce RTX 4050 6GB',
                    'screen' => '15.6 inch FHD 144Hz',
                ],
                'variants' => [
                    [
                        'sku' => 'ZEN-LAP-ASUS-A15',
                        'variant_name' => 'R7-7735HS / 16GB / 512GB / RTX 4050',
                        'price' => 22490000,
                        'sale_price' => null,
                        'stock_quantity' => 12,
                    ],
                ],
            ],
            [
                'category' => 'laptop',
                'brand' => 'Lenovo',
                'name' => 'Lenovo LOQ 15IRX9',
                'warranty_months' => 24,
                'thumbnail' => 'https://placehold.co/600x600/0F2137/F1F5F9?text=Lenovo+LOQ+15',
                'description' => 'Laptop Lenovo LOQ tối ưu tản nhiệt, màn hình 100% sRGB sắc nét.',
                'specifications' => [
                    'cpu' => 'Intel Core i5-13450HX',
                    'ram' => '16GB DDR5 4800MHz',
                    'storage' => '512GB SSD NVMe',
                    'gpu' => 'NVIDIA GeForce RTX 4050 6GB',
                    'screen' => '15.6 inch FHD IPS 144Hz',
                ],
                'variants' => [
                    [
                        'sku' => 'ZEN-LAP-LEN-LOQ15',
                        'variant_name' => 'i5-13450HX / 16GB / 512GB / RTX 4050',
                        'price' => 23990000,
                        'sale_price' => null,
                        'stock_quantity' => 10,
                    ],
                ],
            ],
            [
                'category' => 'laptop',
                'brand' => 'Acer',
                'name' => 'Acer Nitro V 15',
                'warranty_months' => 24,
                'thumbnail' => 'https://placehold.co/600x600/0F2137/F1F5F9?text=Acer+Nitro+V15',
                'description' => 'Laptop gaming tầm trung thiết kế gọn nhẹ, phù hợp học tập và giải trí.',
                'specifications' => [
                    'cpu' => 'Intel Core i5-13420H',
                    'ram' => '16GB DDR5 5200MHz',
                    'storage' => '512GB SSD NVMe',
                    'gpu' => 'NVIDIA GeForce RTX 4050 6GB',
                    'screen' => '15.6 inch FHD IPS 144Hz',
                ],
                'variants' => [
                    [
                        'sku' => 'ZEN-LAP-ACER-NV15',
                        'variant_name' => 'i5-13420H / 16GB / 512GB / RTX 4050',
                        'price' => 20490000,
                        'sale_price' => null,
                        'stock_quantity' => 15,
                    ],
                ],
            ],
            [
                'category' => 'laptop',
                'brand' => 'MSI',
                'name' => 'MSI Katana 15',
                'warranty_months' => 24,
                'thumbnail' => 'https://placehold.co/600x600/0F2137/F1F5F9?text=MSI+Katana+15',
                'description' => 'Hiệu năng mạnh mẽ với Intel Core i7 Gen 13 và RTX 4060 8GB.',
                'specifications' => [
                    'cpu' => 'Intel Core i7-13620H',
                    'ram' => '16GB DDR5 5200MHz',
                    'storage' => '1TB SSD NVMe PCIe 4.0',
                    'gpu' => 'NVIDIA GeForce RTX 4060 8GB',
                    'screen' => '15.6 inch FHD 144Hz',
                ],
                'variants' => [
                    [
                        'sku' => 'ZEN-LAP-MSI-KAT15',
                        'variant_name' => 'i7-13620H / 16GB / 1TB / RTX 4060',
                        'price' => 27990000,
                        'sale_price' => null,
                        'stock_quantity' => 8,
                    ],
                ],
            ],
            [
                'category' => 'cpu',
                'brand' => 'Intel',
                'name' => 'Intel Core i5-13400F',
                'warranty_months' => 36,
                'thumbnail' => 'https://placehold.co/600x600/0F2137/F1F5F9?text=Intel+i5-13400F',
                'description' => 'CPU 10 nhân 16 luồng quốc dân cho cấu hình gaming và đồ họa tầm trung.',
                'specifications' => [
                    'socket' => 'LGA1700',
                    'cores_threads' => '10 nhân / 16 luồng',
                    'base_clock' => '2.5 GHz',
                    'boost_clock' => '4.6 GHz',
                    'tdp' => 65,
                ],
                'variants' => [
                    [
                        'sku' => 'ZEN-CPU-I5-13400F',
                        'variant_name' => 'Box Chính Hãng (No iGPU)',
                        'price' => 4990000,
                        'sale_price' => 4590000,
                        'stock_quantity' => 20,
                    ],
                ],
            ],
            [
                'category' => 'cpu',
                'brand' => 'AMD',
                'name' => 'AMD Ryzen 5 7600',
                'warranty_months' => 36,
                'thumbnail' => 'https://placehold.co/600x600/0F2137/F1F5F9?text=Ryzen+5+7600',
                'description' => 'Vi xử lý kiến trúc Zen 4 trên nền tảng AM5 hỗ trợ DDR5 và PCIe 5.0.',
                'specifications' => [
                    'socket' => 'AM5',
                    'cores_threads' => '6 nhân / 12 luồng',
                    'base_clock' => '3.8 GHz',
                    'boost_clock' => '5.1 GHz',
                    'tdp' => 65,
                ],
                'variants' => [
                    [
                        'sku' => 'ZEN-CPU-R5-7600',
                        'variant_name' => 'Box Chính Hãng (Kèm tản Wraith)',
                        'price' => 5490000,
                        'sale_price' => 4990000,
                        'stock_quantity' => 18,
                    ],
                ],
            ],
            [
                'category' => 'mainboard',
                'brand' => 'MSI',
                'name' => 'MSI B760M GAMING PLUS WIFI DDR5',
                'warranty_months' => 36,
                'thumbnail' => 'https://placehold.co/600x600/0F2137/F1F5F9?text=MSI+B760M',
                'description' => 'Bo mạch chủ mATX socket LGA1700 trang bị Wi-Fi 6E và hỗ trợ RAM DDR5.',
                'specifications' => [
                    'socket' => 'LGA1700',
                    'chipset' => 'Intel B760',
                    'ram_type' => 'DDR5',
                    'form_factor' => 'mATX',
                    'tdp' => 30,
                ],
                'variants' => [
                    [
                        'sku' => 'ZEN-MB-MSI-B760M',
                        'variant_name' => 'DDR5 / Wi-Fi 6E / mATX',
                        'price' => 4290000,
                        'sale_price' => 3890000,
                        'stock_quantity' => 14,
                    ],
                ],
            ],
            [
                'category' => 'mainboard',
                'brand' => 'Gigabyte',
                'name' => 'Gigabyte B650M Gaming X AX',
                'warranty_months' => 36,
                'thumbnail' => 'https://placehold.co/600x600/0F2137/F1F5F9?text=Gigabyte+B650M',
                'description' => 'Bo mạch chủ AM5 tản VRM lớn, hỗ trợ ép xung RAM DDR5 EXPO.',
                'specifications' => [
                    'socket' => 'AM5',
                    'chipset' => 'AMD B650',
                    'ram_type' => 'DDR5',
                    'form_factor' => 'mATX',
                    'tdp' => 35,
                ],
                'variants' => [
                    [
                        'sku' => 'ZEN-MB-GB-B650M',
                        'variant_name' => 'DDR5 / Wi-Fi 6E / mATX',
                        'price' => 4890000,
                        'sale_price' => 4490000,
                        'stock_quantity' => 12,
                    ],
                ],
            ],
            [
                'category' => 'ram',
                'brand' => 'Corsair',
                'name' => 'Corsair Vengeance 32GB DDR5',
                'warranty_months' => 36,
                'thumbnail' => 'https://placehold.co/600x600/0F2137/F1F5F9?text=Corsair+32GB+DDR5',
                'description' => 'Kit RAM 32GB (2x16GB) DDR5 bus 5600MHz tản nhiệt nhôm tối giản.',
                'specifications' => [
                    'ram_type' => 'DDR5',
                    'capacity' => '32GB (2x16GB)',
                    'bus_speed' => '5600MHz',
                    'tdp' => 10,
                ],
                'variants' => [
                    [
                        'sku' => 'ZEN-RAM-COR-32GD5',
                        'variant_name' => '32GB (2x16GB) DDR5 5600MHz Đen',
                        'price' => 3190000,
                        'sale_price' => null,
                        'stock_quantity' => 0,
                    ],
                ],
            ],
            [
                'category' => 'ram',
                'brand' => 'Kingston',
                'name' => 'Kingston Fury Beast 16GB DDR5 RGB',
                'warranty_months' => 36,
                'thumbnail' => 'https://placehold.co/600x600/0F2137/F1F5F9?text=Kingston+16GB+DDR5',
                'description' => 'Thanh RAM DDR5 16GB có LED RGB đồng bộ, hỗ trợ Intel XMP 3.0 & AMD EXPO.',
                'specifications' => [
                    'ram_type' => 'DDR5',
                    'capacity' => '16GB (1x16GB)',
                    'bus_speed' => '5600MHz',
                    'tdp' => 6,
                ],
                'variants' => [
                    [
                        'sku' => 'ZEN-RAM-KIN-16GD5R',
                        'variant_name' => '16GB DDR5 5600MHz RGB',
                        'price' => 1690000,
                        'sale_price' => 1490000,
                        'stock_quantity' => 15,
                    ],
                ],
            ],
            [
                'category' => 'vga',
                'brand' => 'MSI',
                'name' => 'MSI GeForce RTX 4060 VENTUS 2X BLACK 8GB',
                'warranty_months' => 36,
                'thumbnail' => 'https://placehold.co/600x600/0F2137/F1F5F9?text=MSI+RTX+4060',
                'description' => 'Card đồ họa kiến trúc Ada Lovelace hỗ trợ DLSS 3 và Ray Tracing tiết kiệm điện.',
                'specifications' => [
                    'gpu_chip' => 'NVIDIA GeForce RTX 4060',
                    'vram' => '8GB GDDR6',
                    'tdp' => 115,
                    'recommended_psu' => 550,
                ],
                'variants' => [
                    [
                        'sku' => 'ZEN-VGA-MSI-4060-V2X',
                        'variant_name' => '8GB GDDR6 OC 2 Fan',
                        'price' => 8490000,
                        'sale_price' => 7990000,
                        'stock_quantity' => 10,
                    ],
                ],
            ],
            [
                'category' => 'ssd',
                'brand' => 'Samsung',
                'name' => 'Samsung 990 EVO 1TB NVMe PCIe 4.0',
                'warranty_months' => 60,
                'thumbnail' => 'https://placehold.co/600x600/0F2137/F1F5F9?text=Samsung+990+EVO',
                'description' => 'Ổ cứng SSD M.2 NVMe tốc độ đọc lên tới 5000 MB/s, độ bền cao.',
                'specifications' => [
                    'capacity' => '1TB',
                    'interface' => 'PCIe 4.0 x4 / 5.0 x2 NVMe',
                    'form_factor' => 'M.2 2280',
                    'read_speed' => '5000 MB/s',
                    'tdp' => 5,
                ],
                'variants' => [
                    [
                        'sku' => 'ZEN-SSD-SAM-990EVO1T',
                        'variant_name' => '1TB M.2 2280 NVMe',
                        'price' => 2490000,
                        'sale_price' => 2190000,
                        'stock_quantity' => 25,
                    ],
                ],
            ],
            [
                'category' => 'psu',
                'brand' => 'Corsair',
                'name' => 'Corsair CX550 550W 80 Plus Bronze',
                'warranty_months' => 36,
                'thumbnail' => 'https://placehold.co/600x600/0F2137/F1F5F9?text=Corsair+550W',
                'description' => 'Bộ nguồn 550W đạt chuẩn hiệu suất 80 Plus Bronze ổn định cho PC tầm trung.',
                'specifications' => [
                    'psu_wattage' => 550,
                    'efficiency' => '80 Plus Bronze',
                    'modular' => 'Non-Modular',
                ],
                'variants' => [
                    [
                        'sku' => 'ZEN-PSU-COR-550W',
                        'variant_name' => '550W 80 Plus Bronze',
                        'price' => 1390000,
                        'sale_price' => 1190000,
                        'stock_quantity' => 16,
                    ],
                ],
            ],
            [
                'category' => 'psu',
                'brand' => 'MSI',
                'name' => 'MSI MAG A750GL PCIE5 750W 80 Plus Gold',
                'warranty_months' => 60,
                'thumbnail' => 'https://placehold.co/600x600/0F2137/F1F5F9?text=MSI+750W',
                'description' => 'Bộ nguồn Full Modular công suất thực 750W chuẩn ATX 3.0 & PCIe 5.0.',
                'specifications' => [
                    'psu_wattage' => 750,
                    'efficiency' => '80 Plus Gold',
                    'modular' => 'Full Modular',
                ],
                'variants' => [
                    [
                        'sku' => 'ZEN-PSU-MSI-750W',
                        'variant_name' => '750W 80 Plus Gold Full Modular',
                        'price' => 2690000,
                        'sale_price' => 2490000,
                        'stock_quantity' => 14,
                    ],
                ],
            ],
        ];

        foreach ($catalog as $item) {
            $product = Product::updateOrCreate(
                ['slug' => Str::slug($item['name'])],
                [
                    'category_id' => $categories[$item['category']]->id,
                    'brand_id' => $brands[$item['brand']]->id,
                    'name' => $item['name'],
                    'thumbnail' => $item['thumbnail'],
                    'specifications' => $item['specifications'],
                    'warranty_months' => $item['warranty_months'],
                    'description' => $item['description'],
                    'is_active' => true,
                ]
            );

            foreach ($item['variants'] as $variant) {
                ProductVariant::updateOrCreate(
                    ['sku' => $variant['sku']],
                    [
                        'product_id' => $product->id,
                        'variant_name' => $variant['variant_name'],
                        'price' => $variant['price'],
                        'sale_price' => $variant['sale_price'],
                        'stock_quantity' => $variant['stock_quantity'],
                        'image_url' => $item['thumbnail'],
                    ]
                );
            }
        }
    }

    /**
     * @return array<string, Coupon>
     */
    private function seedCoupons(): array
    {
        $items = [
            [
                'code' => 'LAPTOP8',
                'discount_type' => 'fixed',
                'discount_value' => 800000,
                'min_order_amount' => 15000000,
                'max_usage' => 100,
                'start_date' => now()->subDays(7)->startOfDay(),
                'end_date' => now()->addMonths(6)->endOfDay(),
            ],
            [
                'code' => 'ZENPC500',
                'discount_type' => 'fixed',
                'discount_value' => 500000,
                'min_order_amount' => 10000000,
                'max_usage' => 150,
                'start_date' => now()->subDays(7)->startOfDay(),
                'end_date' => now()->addMonths(6)->endOfDay(),
            ],
            [
                'code' => 'ZENNEW10',
                'discount_type' => 'percent',
                'discount_value' => 10,
                'min_order_amount' => 2000000,
                'max_usage' => 200,
                'start_date' => now()->subDays(7)->startOfDay(),
                'end_date' => now()->addMonths(3)->endOfDay(),
            ],
            [
                'code' => 'FREESHIP50',
                'discount_type' => 'fixed',
                'discount_value' => 50000,
                'min_order_amount' => 500000,
                'max_usage' => 500,
                'start_date' => now()->subDays(7)->startOfDay(),
                'end_date' => now()->addMonths(6)->endOfDay(),
            ],
        ];

        $coupons = [];

        foreach ($items as $item) {
            $coupons[$item['code']] = Coupon::updateOrCreate(
                ['code' => $item['code']],
                [
                    'discount_type' => $item['discount_type'],
                    'discount_value' => $item['discount_value'],
                    'min_order_amount' => $item['min_order_amount'],
                    'max_usage' => $item['max_usage'],
                    'used_count' => 0,
                    'start_date' => $item['start_date'],
                    'end_date' => $item['end_date'],
                    'is_active' => true,
                ]
            );
        }

        return $coupons;
    }

    /**
     * @param  array<string, Coupon>  $coupons
     */
    private function seedBanners(array $coupons): void
    {
        $banners = [
            [
                'title' => 'Ưu đãi Laptop Gaming RTX 40 Series - Nhập mã LAPTOP8 giảm ngay 800.000đ',
                'coupon_id' => $coupons['LAPTOP8']->id,
                'image_url' => 'https://placehold.co/1200x400/0F2137/0891B2?text=ZENSHOP+LAPTOP+GAMING+-+LAPTOP8',
                'target_url' => '/products?category=laptop',
                'sort_order' => 1,
            ],
            [
                'title' => 'Build PC Chuẩn Kỹ Thuật Zenshop - Tặng mã ZENPC500 giảm 500.000đ',
                'coupon_id' => $coupons['ZENPC500']->id,
                'image_url' => 'https://placehold.co/1200x400/17304D/F1F5F9?text=ZENSHOP+PC+BUILDER+-+ZENPC500',
                'target_url' => '/pc-builder',
                'sort_order' => 2,
            ],
        ];

        foreach ($banners as $banner) {
            Banner::updateOrCreate(
                ['title' => $banner['title']],
                [
                    'coupon_id' => $banner['coupon_id'],
                    'image_url' => $banner['image_url'],
                    'target_url' => $banner['target_url'],
                    'sort_order' => $banner['sort_order'],
                    'is_active' => true,
                ]
            );
        }
    }

    private function seedBlogs(User $author): void
    {
        $posts = [
            [
                'title' => 'Hướng dẫn chọn cấu hình PC Gaming tối ưu hiệu năng năm 2026',
                'thumbnail' => 'https://placehold.co/800x450/0F2137/F1F5F9?text=Build+PC+2026',
                'content' => '<p>Khi xây dựng bộ PC Gaming mới, yếu tố quan trọng nhất là sự tương thích giữa CPU, Mainboard, RAM và công suất nguồn dự phòng tối thiểu 20% tổng TDP để hệ thống vận hành ổn định lâu dài.</p>',
                'published_at' => now()->subDays(5),
            ],
            [
                'title' => 'So sánh Intel Core i5-13400F và AMD Ryzen 5 7600: Chọn nền tảng nào?',
                'thumbnail' => 'https://placehold.co/800x450/0F2137/0891B2?text=Intel+vs+AMD',
                'content' => '<p>Intel Core i5-13400F trên socket LGA1700 có lợi thế đa nhân và chi phí hợp lý, trong khi AMD Ryzen 5 7600 trên nền tảng AM5 mang lại khả năng nâng cấp lâu dài cùng xung nhịp đơn nhân ấn tượng.</p>',
                'published_at' => now()->subDays(3),
            ],
            [
                'title' => 'Kinh nghiệm chọn Laptop Gaming RTX 4050 và RTX 4060 cho sinh viên kỹ thuật',
                'thumbnail' => 'https://placehold.co/800x450/17304D/F1F5F9?text=Laptop+RTX+40',
                'content' => '<p>Các dòng laptop như ASUS TUF Gaming A15, Lenovo LOQ 15IRX9 hay Acer Nitro V 15 đều trang bị RAM DDR5 và GPU RTX 40 Series, đáp ứng tốt cả đồ họa CAD/3D lẫn giải trí Full HD 144Hz.</p>',
                'published_at' => now()->subDay(),
            ],
        ];

        foreach ($posts as $post) {
            Blog::updateOrCreate(
                ['slug' => Str::slug($post['title'])],
                [
                    'author_id' => $author->id,
                    'title' => $post['title'],
                    'thumbnail' => $post['thumbnail'],
                    'content' => $post['content'],
                    'is_active' => true,
                    'published_at' => $post['published_at'],
                ]
            );
        }
    }
}
