<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class RoleAccountSeeder extends Seeder
{
    /**
     * Safely ensure all 4 RBAC test accounts exist without overwriting other database tables.
     */
    public function run(): void
    {
        $password = Hash::make('Password@123');

        $accounts = [
            [
                'name' => 'Quản trị viên Zenshop',
                'email' => 'admin@zenshop.vn',
                'phone' => '0901000001',
                'role' => 'admin',
            ],
            [
                'name' => 'Nhân viên Bán hàng & CSKH',
                'email' => 'sales@zenshop.vn',
                'phone' => '0901000002',
                'role' => 'sales',
            ],
            [
                'name' => 'Nhân viên Kho',
                'email' => 'warehouse@zenshop.vn',
                'phone' => '0901000003',
                'role' => 'warehouse',
            ],
            [
                'name' => 'Nguyễn Hoài An',
                'email' => 'khachhang@zenshop.vn',
                'phone' => '0901000004',
                'role' => 'customer',
            ],
        ];

        foreach ($accounts as $acc) {
            $user = User::updateOrCreate(
                ['email' => $acc['email']],
                [
                    'name' => $acc['name'],
                    'phone' => $acc['phone'],
                    'role' => $acc['role'],
                    'is_active' => true,
                    'password' => $password,
                ]
            );

            if ($user->email_verified_at === null) {
                $user->forceFill(['email_verified_at' => now()])->save();
            }
        }
    }
}
