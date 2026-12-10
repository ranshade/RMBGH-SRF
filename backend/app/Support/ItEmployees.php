<?php
namespace App\Support;

/** IT employees who share the Super Admin account. Keep NAMES in sync with frontend/src/lib/itEmployees.js, and NICKNAMES with CHAT_NAMES in frontend/src/lib/format.js. */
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

    public const NAMES = [
        'Colin Arias',
        'Sharmaine Dy Banquiles',
        'Jan Bert Doquenia',
        'John Benedict Fernando',
        'John Carlo Goco',
        'Ruel Subaran',
        'Michael Villamor',
    ];
}
