<?php
namespace App\Support;

/**
 * The pages the Super Admin can turn off while they are being updated. Keys are the sidebar names used by the app.
 * Pages only the Super Admin can open (Users, Settings…) are not listed: nobody else would see them anyway.
 */
class PortalPages {
    public const LIST = [
        'Dashboard'              => ['audience' => 'Everyone',  'description' => 'The home page with the summary of requests.', 'hideable' => false],
        'Service Requests'       => ['audience' => 'IT staff',  'description' => 'Active requests: assign, reply, update the status.'],
        'Resolved Requests'      => ['audience' => 'IT staff',  'description' => 'Requests that are already resolved.'],
        'Unable to Complete'     => ['audience' => 'IT staff',  'description' => 'Requests that could not be finished, with the reason.'],
        'Reports & Analytics'    => ['audience' => 'IT staff',  'description' => 'Charts, KPIs and the Excel report.'],
        'Borrow Requests'        => ['audience' => 'IT staff',  'description' => 'Approve and release equipment borrow requests.'],
        'Borrow Inventory'       => ['audience' => 'IT staff',  'description' => 'The equipment that can be borrowed.'],
        'New Request'            => ['audience' => 'Employees', 'description' => 'The form for sending a service request.'],
        'Request History'        => ['audience' => 'Employees', 'description' => 'The requests a person has sent.'],
        'Borrow Equipment'       => ['audience' => 'Employees', 'description' => 'The catalog for borrowing equipment.'],
        'My Borrows'             => ['audience' => 'Employees', 'description' => 'The equipment a person borrowed.'],
        'Request Items'          => ['audience' => 'Everyone',  'description' => 'Departments ask for new items, for example when they do not have enough PCs.'],
        'System Requests'        => ['audience' => 'Everyone',  'description' => 'Departments request a new system or a change (BRD form).'],
        'Item Requests'          => ['audience' => 'IT staff',  'description' => 'Approve or reject the new-item requests of departments.'],
    ];
    public static function keys(): array { return array_keys(self::LIST); }
    /** The home page cannot be hidden: people need somewhere to land. */
    public static function hideable(string $page): bool { return self::LIST[$page]['hideable'] ?? true; }
}
