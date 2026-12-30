<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
class User extends Authenticatable {
    use HasApiTokens, HasFactory, Notifiable;
    protected $fillable = ['name','username','email','password','role','team','department','is_active','must_change_password','functional_group'];
    protected $hidden = ['password','remember_token'];
    protected function casts(): array { return ['email_verified_at'=>'datetime','password'=>'hashed','is_active'=>'boolean','must_change_password'=>'boolean','last_seen_at'=>'datetime']; }

    public function isItStaff(): bool { return in_array($this->role, ['it_admin','it_super_admin'], true); }

    /**
     * Random temporary password like "K7mQ-x9Tn-Rw4B": 12 characters in 3 groups, at least one upper-case letter,
     * one lower-case letter and one digit, and no look-alike characters (I, l, 1, O, 0).
     */
    public static function generateTemporaryPassword(): string {
        $sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789'];
        $all = implode('', $sets);
        $chars = array_map(fn ($set) => $set[random_int(0, strlen($set) - 1)], $sets);
        while (count($chars) < 12) $chars[] = $all[random_int(0, strlen($all) - 1)];
        for ($i = count($chars) - 1; $i > 0; $i--) { $j = random_int(0, $i); [$chars[$i], $chars[$j]] = [$chars[$j], $chars[$i]]; }
        return implode('-', array_map(fn ($g) => implode('', $g), array_chunk($chars, 4)));
    }

    /** Username stem from names: first initial + middle (or 2nd first-name) initial + last name, e.g. "John Carlo" + "Goco" -> jcgoco. */
    public static function usernameBase(string $first, string $middle, string $last): string {
        $firstParts = preg_split('/\s+/', $first, -1, PREG_SPLIT_NO_EMPTY);
        $middleParts = $middle !== '' ? preg_split('/\s+/', $middle, -1, PREG_SPLIT_NO_EMPTY) : [];
        $stem = mb_substr($firstParts[0] ?? '', 0, 1).mb_substr($middleParts[0] ?? ($firstParts[1] ?? ''), 0, 1).$last;
        return \Illuminate\Support\Str::lower(preg_replace('/[^A-Za-z0-9]/', '', \Illuminate\Support\Str::ascii($stem)));
    }
}
