<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\ServiceRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use App\Models\ActivityLog;
use App\Models\PortalNotification;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ServiceRequestController extends Controller {
    private const SEVERITIES = ['Low','Medium','High','Critical'];
    private const STATUSES = ['Open','In progress','Waiting for user','Resolved'];

    /** Employee: the reports I filed. */
    public function mine(Request $request) {
        $reports = ServiceRequest::with(['messages','assignee','assistedBy'])->where('reporter_id',$request->user()->id)->latest()->get();
        return response()->json(['data'=>$reports->map(fn($r)=>$this->shape($r))->values()]);
    }

    /** Admin: every report, with filters. */
    public function index(Request $request) {
        $query = ServiceRequest::with(['messages','assignee','assistedBy']);
        if ($request->filled('status')) $query->where('status',$request->input('status'));
        if ($request->filled('severity')) $query->where('severity',$request->input('severity'));
        if ($request->filled('from')) $query->whereDate('created_at','>=',$request->input('from'));
        if ($request->filled('to')) $query->whereDate('created_at','<=',$request->input('to'));
        if ($request->filled('search')) {
            $s = '%'.addcslashes($request->string('search')->toString(),'%_\\').'%';
            $query->where(fn($q)=>$q->where('ticket_number','like',$s)->orWhere('title','like',$s)->orWhere('requester_name','like',$s)->orWhere('department','like',$s));
        }
        return response()->json(['data'=>$query->latest()->get()->map(fn($r)=>$this->shape($r))->values()]);
    }

    public function store(Request $request) {
        $data = $request->validate([
            'description'=>['required','string','max:10000'],
            'severity'=>['required',Rule::in(self::SEVERITIES)],
            'screenshot'=>['nullable','file','mimes:png,jpg,jpeg,webp,gif','max:5120'],
        ]);
        $user = $request->user();
        $path = $request->hasFile('screenshot') ? $request->file('screenshot')->store('request-attachments','public') : null;

        $report = DB::transaction(function() use ($data,$user,$path) {
            do { $number = 'SR-'.now()->format('Y').'-'.strtoupper(bin2hex(random_bytes(3))); }
            while (ServiceRequest::where('ticket_number',$number)->exists());
            $report = ServiceRequest::create([
                'ticket_number'=>$number,
                'reporter_id'=>$user->id,
                'requester_name'=>$user->name,
                'department'=>$user->department ?: 'Unassigned',
                'title'=>Str::limit(trim(strtok($data['description'],"\n")),80,'…'),
                'category'=>'Service Request',
                'priority'=>'Normal',
                'severity'=>$data['severity'],
                'description'=>$data['description'],
                'screenshot_path'=>$path,
                'status'=>'Open',
            ]);
            $report->messages()->create(['user_id'=>$user->id,'sender_name'=>$user->name,'sender_role'=>'requester','message'=>$data['description']]);
            return $report;
        });
        ActivityLog::record($user, 'Created service request', $report->ticket_number);
        PortalNotification::toItStaff($report, 'new_request', 'New service request', "{$user->name}: ".$report->title, $user->id);
        return response()->json(['message'=>'Service request submitted.','data'=>$this->shape($report->load(['messages','assignee','assistedBy']))],201);
    }

    /** Serve an uploaded screenshot through the authenticated API so private/local storage does not return 403. */
    public function attachment(Request $request, ServiceRequest $serviceRequest) {
        $this->authorizeAccess($request, $serviceRequest);
        abort_unless($serviceRequest->screenshot_path && Storage::disk('public')->exists($serviceRequest->screenshot_path), 404, 'Attachment not found.');
        $path = Storage::disk('public')->path($serviceRequest->screenshot_path);
        return response()->file($path, ['Cache-Control'=>'private, max-age=300']);
    }

    public function show(Request $request, ServiceRequest $serviceRequest) {
        $this->authorizeAccess($request,$serviceRequest);
        PortalNotification::where('user_id',$request->user()->id)->where('service_request_id',$serviceRequest->id)->whereNull('read_at')->update(['read_at'=>now()]);
        return response()->json(['data'=>$this->shape($serviceRequest->load(['messages','assignee','assistedBy']))]);
    }

    /** Admin only: change status. */
    public function update(Request $request, ServiceRequest $serviceRequest) {
        $staff = $request->user();
        if ($request->has('troubleshooting_steps')) $request->merge(['troubleshooting_steps'=>trim((string)$request->input('troubleshooting_steps')) ?: null]);
        $data = $request->validate([
            'status'=>['sometimes','required',Rule::in(self::STATUSES)],
            'troubleshooting_steps'=>['sometimes','nullable','string','max:5000'],
            'assisted_by'=>['sometimes','nullable','integer'],
        ]);
        if (!$data) return response()->json(['message'=>'Nothing to update.'],422);

        $newStatus = $data['status'] ?? $serviceRequest->status;
        $steps = array_key_exists('troubleshooting_steps',$data) ? $data['troubleshooting_steps'] : $serviceRequest->troubleshooting_steps;
        if (isset($data['status']) && $data['status']==='Resolved' && $serviceRequest->status!=='Resolved' && !$steps) {
            throw ValidationException::withMessages(['troubleshooting_steps'=>['Add the troubleshooting steps taken before marking this request as resolved.']]);
        }

        $update = [];
        $changed = isset($data['status']) && $serviceRequest->status !== $data['status'];
        if (isset($data['status'])) { $update['status']=$data['status']; $update['resolved_at']=$data['status']==='Resolved' ? ($serviceRequest->resolved_at ?? now()) : null; }
        if (array_key_exists('troubleshooting_steps',$data)) $update['troubleshooting_steps']=$data['troubleshooting_steps'];
        if (array_key_exists('assisted_by',$data)) {
            if ($data['assisted_by'] === null) { $update['assisted_by']=null; $update['assisted_by_name']=null; }
            else {
                $person = User::whereIn('role',['it_admin','it_super_admin'])->where('is_active',true)->find($data['assisted_by']);
                if (!$person) throw ValidationException::withMessages(['assisted_by'=>['Choose an active IT staff member.']]);
                $update['assisted_by']=$person->id; $update['assisted_by_name']=$person->name;
            }
        } elseif ($staff->role === 'it_admin' && !$serviceRequest->assisted_by) {
            // A regular IT Admin working on a ticket is the one assisting. (Super Admin is a shared account, so it picks a name instead.)
            $update['assisted_by']=$staff->id; $update['assisted_by_name']=$staff->name;
        }
        $serviceRequest->update($update);

        if ($changed) {
            PortalNotification::toUser($serviceRequest->reporter_id, $serviceRequest, $newStatus==='Resolved' ? 'resolved' : 'status', 'Request status: '.$newStatus, 'IT updated the status of your request.');
            ActivityLog::record($staff, 'Changed request status to '.$newStatus, $serviceRequest->ticket_number);
        }
        if (array_key_exists('troubleshooting_steps',$data)) ActivityLog::record($staff, 'Updated troubleshooting steps', $serviceRequest->ticket_number);
        if (array_key_exists('assisted_by',$data)) ActivityLog::record($staff, $update['assisted_by_name'] ? 'Set assisting IT to '.$update['assisted_by_name'] : 'Cleared assisting IT', $serviceRequest->ticket_number);
        return response()->json(['data'=>$this->shape($serviceRequest->fresh()->load(['messages','assignee','assistedBy']))]);
    }

    /** IT staff who can be credited on a report (for the "Assisted by" dropdowns). */
    public function staff() {
        $rows = User::whereIn('role',['it_admin','it_super_admin'])->where('is_active',true)
            ->orderByRaw("CASE WHEN role = 'it_admin' THEN 0 ELSE 1 END")->orderBy('name')->get(['id','name','role']);
        return response()->json(['data'=>$rows->map(fn($u)=>['id'=>$u->id,'name'=>$u->name,'role'=>$u->role])->values()]);
    }
    public function addMessage(Request $request, ServiceRequest $serviceRequest) {
        $this->authorizeAccess($request,$serviceRequest);
        $data = $request->validate(['message'=>['required','string','max:10000']]);
        $user = $request->user();
        $admin = in_array($user->role, ['it_admin','it_super_admin'], true);
        if ($serviceRequest->status === 'Resolved') {
            return response()->json(['message'=>'This report is already resolved.'],422);
        }
        $serviceRequest->messages()->create([
            'user_id'=>$user->id,'sender_name'=>$user->name,
            'sender_role'=>$admin ? $user->role : 'requester','message'=>$data['message'],
        ]);
        ActivityLog::record($user, 'Sent a request message', $serviceRequest->ticket_number);
        if ($admin) PortalNotification::toUser($serviceRequest->reporter_id, $serviceRequest, 'message', 'New reply from IT', $user->name.': '.$data['message']);
        else PortalNotification::toItStaff($serviceRequest, 'message', 'New message from requester', $user->name.': '.$data['message'], $user->id);
        if ($admin) {
            $changes = [];
            if (!$serviceRequest->assigned_to) $changes['assigned_to'] = $user->id;
            if ($user->role === 'it_admin' && !$serviceRequest->assisted_by) { $changes['assisted_by'] = $user->id; $changes['assisted_by_name'] = $user->name; }
            if ($serviceRequest->status === 'Open') $changes['status'] = 'In progress';
            if ($changes) $serviceRequest->update($changes);
        } elseif ($serviceRequest->status === 'Waiting for user') {
            $serviceRequest->update(['status'=>'In progress']);
        }
        return response()->json(['message'=>'Message sent.','data'=>$this->shape($serviceRequest->fresh()->load(['messages','assignee','assistedBy']))],201);
    }

    /** Reporter (or admin): close the report. */
    public function resolve(Request $request, ServiceRequest $serviceRequest) {
        $this->authorizeAccess($request,$serviceRequest);
        $wasResolved = $serviceRequest->status === 'Resolved';
        if (!$wasResolved) $serviceRequest->update(['status'=>'Resolved','resolved_at'=>now()]);
        ActivityLog::record($request->user(), 'Marked request as resolved', $serviceRequest->ticket_number);
        if (!$wasResolved) {
            $actor = $request->user();
            if (in_array($actor->role, ['it_admin','it_super_admin'], true)) PortalNotification::toUser($serviceRequest->reporter_id, $serviceRequest, 'resolved', 'Request resolved', 'IT marked your request as resolved.');
            else PortalNotification::toItStaff($serviceRequest, 'resolved', 'Request resolved by requester', $actor->name.' marked this request as resolved.', $actor->id);
        }
        return response()->json(['data'=>$this->shape($serviceRequest->fresh()->load(['messages','assignee','assistedBy']))]);
    }

    private function authorizeAccess(Request $request, ServiceRequest $report): void {
        $user = $request->user();
        abort_unless(in_array($user->role, ['it_admin','it_super_admin'], true) || $report->reporter_id === $user->id, 403, 'You cannot access this report.');
    }

    private function initials(string $name): string {
        return collect(explode(' ',$name))->filter()->take(2)->map(fn($x)=>mb_strtoupper(mb_substr($x,0,1)))->implode('');
    }

    private ?string $fallbackAssignee = null;

    private function shape(ServiceRequest $t): array {
        $this->fallbackAssignee ??= User::whereIn('role',['it_admin','it_super_admin'])->where('is_active',true)->orderByRaw("CASE WHEN role = 'it_admin' THEN 0 ELSE 1 END")->orderBy('id')->value('name') ?? 'IT Support';
        $assignee = $t->assignee?->name ?? $this->fallbackAssignee;
        // The IT staff member the requester is talking to: whoever replied last, otherwise the assignee.
        $lastIt = $t->messages->whereIn('sender_role',['it_admin','it_super_admin'])->last();
        return [
            'id'=>$t->id,'ticket_number'=>$t->ticket_number,'title'=>$t->title,'description'=>$t->description,
            'severity'=>$t->severity,'status'=>$t->status,
            'reporter'=>$t->requester_name,'department'=>$t->department,'assignee'=>$assignee,'chat_partner'=>$lastIt?->sender_name ?? $assignee,
            'troubleshooting_steps'=>$t->troubleshooting_steps,'assisted_by_id'=>$t->assisted_by,'assisted_by'=>$t->assistedBy?->name ?? $t->assisted_by_name,
            'screenshot_url'=>$t->screenshot_path ? '/reports/'.rawurlencode($t->ticket_number).'/attachment' : null,
            'created_at'=>$t->created_at?->toIso8601String(),'updated_at'=>$t->updated_at?->toIso8601String(),
            'resolved_at'=>$t->resolved_at?->toIso8601String(),
            'messages'=>$t->messages->map(fn($m)=>[
                'id'=>$m->id,'from'=>$m->sender_name,'initials'=>$this->initials($m->sender_name),
                'text'=>$m->message,'sender_role'=>$m->sender_role,'created_at'=>$m->created_at?->toIso8601String(),
            ])->values(),
        ];
    }
}
