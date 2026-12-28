<?php
namespace App\Support;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * Collects what an IT Admin / Super Admin changes during one request, with the old and new values,
 * so the Activity Logs can show exactly what was modified.
 */
class Audit
{
    private const SKIP_MODELS = ['ActivityLog', 'PortalNotification', 'PersonalAccessToken', 'StoredImage', 'BorrowRequestEvent'];
    private const SKIP_FIELDS = ['id', 'created_at', 'updated_at', 'updated_by', 'remember_token', 'seen_at', 'read_at'];
    private const SECRET_FIELDS = ['password'];

    private static bool $active = false;
    private static array $changes = [];
    private static array $logs = [];

    public static function start(): void { self::$active = true; self::$changes = []; self::$logs = []; }
    public static function stop(): void { self::$active = false; self::$changes = []; self::$logs = []; }
    public static function changes(): array { return self::$changes; }
    public static function logs(): array { return self::$logs; }
    public static function logged(Model $log): void { if (self::$active) self::$logs[] = $log; }

    public static function model(string $event, Model $model): void
    {
        $type = class_basename($model);
        if (!self::$active || in_array($type, self::SKIP_MODELS, true) || count(self::$changes) >= 1000) return;

        $after = $event === 'updated' ? $model->getChanges() : $model->getAttributes();
        $fields = [];
        foreach ($after as $field => $value) {
            if (in_array($field, self::SKIP_FIELDS, true)) continue;
            $old = $event === 'created' ? null : $model->getRawOriginal($field);
            $new = $event === 'deleted' ? null : $value;
            if (in_array($field, self::SECRET_FIELDS, true)) { $old = $old === null ? null : '(hidden)'; $new = $new === null ? null : '(changed)'; }
            if (($old === null || $old === '') && ($new === null || $new === '')) continue;
            $fields[$field] = [self::short($old), self::short($new)];
        }
        if (!$fields) return;

        self::$changes[] = ['event' => $event, 'type' => Str::headline($type), 'record' => self::label($model), 'fields' => $fields];
    }

    private static function label(Model $model): string
    {
        foreach (['username', 'reference', 'ticket_number', 'asset_tag', 'item_name', 'name', 'title', 'page', 'module', 'fiscal_year', 'original_name'] as $key) {
            $value = $model->getAttributes()[$key] ?? null;
            if ($value !== null && $value !== '') return Str::limit((string) $value, 80);
        }
        return '#'.$model->getKey();
    }

    private static function short($value): ?string
    {
        if ($value === null) return null;
        if (is_bool($value)) return $value ? '1' : '0';
        if (is_array($value) || is_object($value)) $value = json_encode($value, JSON_UNESCAPED_UNICODE);
        $value = (string) $value;
        return mb_check_encoding($value, 'UTF-8') ? Str::limit($value, 200) : '(file)';
    }
}
