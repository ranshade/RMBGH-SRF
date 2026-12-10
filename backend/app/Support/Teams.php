<?php
namespace App\Support;

/** The two teams that receive service requests. A staff account belongs to one team; a Super Admin sees both. */
class Teams {
    public const IT = 'it';
    public const BIOMED = 'biomed';
    public const ALL = [
        self::IT => ['label' => 'Information Technology', 'short' => 'IT'],
        self::BIOMED => ['label' => 'Bio-Medical', 'short' => 'Bio-Med'],
    ];
    public static function keys(): array { return array_keys(self::ALL); }
    public static function label(?string $team): string { return self::ALL[$team ?: self::IT]['label'] ?? self::ALL[self::IT]['label']; }
    public static function short(?string $team): string { return self::ALL[$team ?: self::IT]['short'] ?? 'IT'; }
}
