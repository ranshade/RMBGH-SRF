<?php
namespace App\Providers;
use App\Support\Audit;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\ServiceProvider;
class AppServiceProvider extends ServiceProvider {
    public function register(): void {}
    public function boot(): void {
        // Old and new values of everything staff change, for the Activity Logs (see AuditStaffChanges).
        foreach (['created', 'updated', 'deleted'] as $event) {
            Event::listen("eloquent.{$event}: *", fn (string $name, array $payload) => Audit::model($event, $payload[0]));
        }
    }
}
