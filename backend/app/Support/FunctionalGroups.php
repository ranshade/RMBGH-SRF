<?php
namespace App\Support;

use App\Models\ServiceRequest;
use App\Models\User;

/**
 * IT functional groups and which service requests each one receives.
 * An IT Admin with no group set receives everything for the team, as before.
 */
class FunctionalGroups
{
    public const LABELS = [
        'infrastructure' => 'Infrastructure & Networking',
        'system_development' => 'System Development & Application Support',
        'administration' => 'Administration & Documentation',
        'management' => 'Management (IT Head)',
    ];

    /** Categories not listed here (Others) go to every group. */
    private const ROUTES = [
        'Hardware Repair' => 'infrastructure',
        'Network/Internet Issues' => 'infrastructure',
        'PC Assistance' => 'infrastructure',
        'System/Application Assistance' => 'system_development',
        'User Account Creation' => 'system_development',
        'Borrowed Equipment' => 'administration',
    ];

    /** Groups that have at least one active IT Admin who can receive the group's requests. */
    private static function covered(string $group): bool
    {
        return User::where('role', 'it_admin')->where('is_active', true)->where('team', 'it')
            ->where(fn ($q) => $q->whereNull('functional_group')->orWhereIn('functional_group', [$group, 'management']))->exists();
    }

    /** Categories hidden from this person: routed to another group that has someone to take them. */
    public static function hiddenCategories(User $user): array
    {
        $group = $user->functional_group;
        if ($user->role !== 'it_admin' || ($user->team ?: 'it') !== 'it' || !$group || $group === 'management') return [];
        $covered = [];
        return array_keys(array_filter(self::ROUTES, function ($target) use ($group, &$covered) {
            return $target !== $group && ($covered[$target] ??= self::covered($target));
        }));
    }

    public static function receives(User $user, ServiceRequest $request): bool
    {
        // Work already credited to this person stays with them.
        if (in_array($user->id, [$request->assigned_to, $request->assisted_by], false)) return true;
        return !in_array($request->category, self::hiddenCategories($user), true);
    }
}
