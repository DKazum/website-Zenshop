<?php

namespace App\Services;

use App\Models\ProductVariant;

class PcBuilderService
{
    public const SLOT_SLUGS = ['cpu', 'mainboard', 'ram', 'vga', 'ssd', 'psu'];

    /**
     * Check compatibility among selected component variants.
     *
     * @param  array<int|string, int|null>  $variantIds
     * @return array<string, mixed>
     */
    public function checkCompatibility(array $variantIds): array
    {
        $ids = collect($variantIds)
            ->filter(fn ($id) => is_numeric($id) && (int) $id > 0)
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        $variants = empty($ids)
            ? collect()
            : ProductVariant::query()
                ->with(['product.category:id,name,slug', 'product.brand:id,name,slug'])
                ->whereIn('id', $ids)
                ->get();

        $bySlot = [];
        $totalPrice = 0.0;

        foreach ($variants as $variant) {
            $slug = strtolower((string) ($variant->product?->category?->slug ?? ''));
            if (in_array($slug, self::SLOT_SLUGS, true) && ! isset($bySlot[$slug])) {
                $bySlot[$slug] = $variant;
            }
            $effectivePrice = ($variant->sale_price !== null && (float) $variant->sale_price > 0)
                ? (float) $variant->sale_price
                : (float) $variant->price;
            $totalPrice += $effectivePrice;
        }

        $cpu = $bySlot['cpu'] ?? null;
        $mainboard = $bySlot['mainboard'] ?? null;
        $ram = $bySlot['ram'] ?? null;
        $vga = $bySlot['vga'] ?? null;
        $psu = $bySlot['psu'] ?? null;

        $warnings = [];

        // 1. Socket check (CPU <-> Mainboard)
        $cpuSocket = $cpu?->product?->specifications['socket'] ?? null;
        $mbSocket = $mainboard?->product?->specifications['socket'] ?? null;
        $socketCheck = [
            'status' => 'pending',
            'message' => 'Chọn CPU & Mainboard để kiểm tra Socket',
        ];

        if ($cpu && $mainboard && $cpuSocket && $mbSocket) {
            if (strcasecmp((string) $cpuSocket, (string) $mbSocket) !== 0) {
                $msg = "Lệch Socket: CPU dùng socket {$cpuSocket} nhưng Mainboard hỗ trợ socket {$mbSocket}.";
                $warnings[] = $msg;
                $socketCheck = ['status' => 'error', 'message' => $msg];
            } else {
                $socketCheck = ['status' => 'ok', 'message' => "Khớp Socket ({$cpuSocket})"];
            }
        }

        // 2. RAM DDR check (Mainboard <-> RAM)
        $mbRamType = $mainboard?->product?->specifications['ram_type'] ?? null;
        $ramType = $ram?->product?->specifications['ram_type'] ?? null;
        $ramCheck = [
            'status' => 'pending',
            'message' => 'Chọn Mainboard & RAM để kiểm tra chuẩn DDR',
        ];

        if ($mainboard && $ram && $mbRamType && $ramType) {
            if (strcasecmp((string) $mbRamType, (string) $ramType) !== 0) {
                $msg = "Lệch chuẩn RAM: Mainboard hỗ trợ {$mbRamType} nhưng RAM là chuẩn {$ramType}.";
                $warnings[] = $msg;
                $ramCheck = ['status' => 'error', 'message' => $msg];
            } else {
                $ramCheck = ['status' => 'ok', 'message' => "Khớp chuẩn RAM ({$ramType})"];
            }
        }

        // 3. PSU wattage check: psu_wattage >= (CPU.tdp + VGA.tdp + 50) * 1.2
        $hasAnyPart = count($bySlot) > 0;
        $cpuTdp = (int) ($cpu?->product?->specifications['tdp'] ?? 0);
        $vgaTdp = (int) ($vga?->product?->specifications['tdp'] ?? 0);
        $estimatedTdp = $hasAnyPart ? ($cpuTdp + $vgaTdp + 50) : 0;
        $recommendedPsu = $hasAnyPart ? (int) ceil($estimatedTdp * 1.2) : 0;
        $psuWattage = (int) ($psu?->product?->specifications['psu_wattage'] ?? 0);

        $psuCheck = [
            'status' => 'pending',
            'message' => $hasAnyPart
                ? "Cần nguồn tối thiểu {$recommendedPsu}W (ước tính {$estimatedTdp}W × 1.2)"
                : 'Chọn linh kiện và PSU để kiểm tra công suất nguồn',
        ];

        if ($psu && $hasAnyPart) {
            if ($psuWattage < ($estimatedTdp * 1.2)) {
                $msg = "Công suất nguồn chưa đủ: PSU {$psuWattage}W thấp hơn mức khuyến nghị {$recommendedPsu}W (Tổng TDP {$estimatedTdp}W × 1.2).";
                $warnings[] = $msg;
                $psuCheck = ['status' => 'error', 'message' => $msg];
            } else {
                $psuCheck = [
                    'status' => 'ok',
                    'message' => "Nguồn {$psuWattage}W đạt chuẩn an toàn (khuyến nghị ≥ {$recommendedPsu}W)",
                ];
            }
        }

        return [
            'has_selection' => $hasAnyPart,
            'is_compatible' => count($warnings) === 0,
            'warnings' => $warnings,
            'checks' => [
                'socket' => $socketCheck,
                'ram' => $ramCheck,
                'psu' => $psuCheck,
            ],
            'estimated_tdp' => $estimatedTdp,
            'recommended_psu' => $recommendedPsu,
            'psu_wattage' => $psuWattage,
            'total_price' => $totalPrice,
        ];
    }
}
