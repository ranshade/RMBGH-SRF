<?php
namespace App\Support;

/** IT staff helpers. Keep NICKNAMES in sync with CHAT_NAMES in frontend/src/lib/format.js. */
class ItEmployees {
    /** Name an employee sees in the chat for people who use a nickname (matched on first and last name). */
    public const NICKNAMES = [
        ['first' => 'colin', 'last' => 'arias', 'nickname' => 'Colin'],
        ['first' => 'sharmaine', 'last' => 'banquiles', 'nickname' => 'Ransh'],
        ['first' => 'john', 'last' => 'goco', 'nickname' => 'JC'],
    ];

    public static function chatName(string $name): string {
        $n = mb_strtolower(trim(preg_replace('/\s+/', ' ', $name)));
        foreach (self::NICKNAMES as $x) if (str_contains($n, $x['first']) && str_contains($n, $x['last'])) return $x['nickname'];
        return trim($name);
    }

    private static function admins() {
        return \App\Models\User::where('role', 'it_admin')->where('is_active', true); // IT Admin and Bio-Med Staff
    }

    /** Names offered in the dropdowns: the active IT Admin accounts. */
    public static function names(): array {
        return self::admins()->orderBy('name')->pluck('name')->all();
    }

    public static function account(string $name): ?\App\Models\User {
        return self::admins()->where('name', $name)->first();
    }

    /** The name picked in the header of the shared Super Admin account, or the account's own name. */
    public static function acting(\Illuminate\Http\Request $request): string {
        $user = $request->user();
        $picked = rawurldecode((string) $request->header('X-IT-Employee'));
        return $user->role === 'it_super_admin' && in_array($picked, self::names(), true) ? $picked : $user->name;
    }
}
