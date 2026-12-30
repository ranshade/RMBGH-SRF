<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\ServiceRequest;
use App\Models\ServiceRequestProof;
use App\Models\StoredImage;
use App\Support\FunctionalGroups;
use App\Support\ItEmployees;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\ActivityLog;
use App\Models\PortalNotification;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ServiceRequestController extends Controller {
    private const CATEGORIES = ['Hardware Repair','Network/Internet Issues','System/Application Assistance','PC Assistance','User Account Creation','Borrowed Equipment','Others (File Transfer/Backup/System development, etc.)'];
    private const SEVERITIES = ['Low','Medium','High','Critical'];
    private const STATUSES = ['Open','In progress','Waiting for user','Unable to complete','Resolved'];
    private const MAX_PROOFS = 10;

    /** Employee: the reports I filed. */
    public function mine(Request $request) {
        $reports = ServiceRequest::with(['messages','assignee','assistedBy','proofs'])->where('reporter_id',$request->user()->id)->latest()->get();
        return response()->json(['data'=>$reports->map(fn($r)=>$this->shape($r))->values()]);
    }

    /** Admin: every report, with filters. */
    public function index(Request $request) {
        $query = ServiceRequest::with(['messages','assignee','assistedBy','proofs']);
        // Employees see their own requests; staff see their team's; the Super Admin sees every team.
        $user = $request->user();
        if ($user->role === 'it_admin') $query->where(fn($q) => $q->where('reporter_id', $user->id)->orWhere(fn($t) => $t->where('team', $user->team ?: 'it')
            // With a functional group set, only that group's categories (plus work already theirs).
            ->where(fn($g) => $g->whereNull('category')->orWhereNotIn('category', FunctionalGroups::hiddenCategories($user))->orWhere('assigned_to', $user->id)->orWhere('assisted_by', $user->id))));
        elseif ($user->role !== 'it_super_admin') $query->where('reporter_id', $user->id);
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
            'team'=>['sometimes',Rule::in(\App\Support\Teams::keys())],
            'category'=>['exclude_if:team,biomed','required',Rule::in(self::CATEGORIES)],
            'description'=>['required','string','max:10000'],
            'severity'=>['required',Rule::in(self::SEVERITIES)],
            'screenshot'=>['nullable','file','mimes:png,jpg,jpeg,webp,gif','max:5120'],
        ]);
        $user = $request->user();

        $report = DB::transaction(function() use ($request,$data,$user) {
            $screenshot = $request->hasFile('screenshot') ? StoredImage::fromUpload($request->file('screenshot')) : null;
            do { $number = 'SR-'.now()->format('Y').'-'.strtoupper(bin2hex(random_bytes(3))); }
            while (ServiceRequest::where('ticket_number',$number)->exists());
            $report = ServiceRequest::create([
                'ticket_number'=>$number,
                'team'=>$data['team'] ?? 'it',
                'reporter_id'=>$user->id,
                'requester_name'=>$user->name,
                'department'=>$user->department ?: 'Unassigned',
                'title'=>Str::limit(trim(strtok($data['description'],"\n")),80,'…'),
                'category'=>$data['category'] ?? 'Service Request',
                'priority'=>'Normal',
                'severity'=>$data['severity'],
                'description'=>$data['description'],
                'screenshot_image_id'=>$screenshot?->id,
                'status'=>'Open',
            ]);
            $report->messages()->create(['user_id'=>$user->id,'sender_name'=>$user->name,'sender_role'=>'requester','message'=>$data['description']]);
            return $report;
        });
        ActivityLog::record($user, 'Created service request', $report->ticket_number);
        PortalNotification::toItStaff($report, 'new_request', 'New service request', "{$user->name}: ".$report->title, $user->id);
        return response()->json(['message'=>'Service request submitted.','data'=>$this->shape($report->load(['messages','assignee','assistedBy','proofs']))],201);
    }

    /** Screenshots are only reachable through the authenticated API. */
    public function attachment(Request $request, ServiceRequest $serviceRequest) {
        $this->authorizeAccess($request, $serviceRequest);
        $image = $serviceRequest->screenshot;
        abort_unless($image, 404, 'Attachment not found.');
        return $image->toResponse();
    }

    /** IT only: attach an optional photo of the work done. The requester can view it. */
    public function storeProof(Request $request, ServiceRequest $serviceRequest) {
        $data = $request->validate([
            'photo'=>['required','file','mimes:png,jpg,jpeg,webp,gif','max:5120'],
            'caption'=>['nullable','string','max:200'],
        ]);
        $staff = $request->user();
        abort_unless($this->handles($staff, $serviceRequest), 403, 'This request belongs to another team.');
        DB::transaction(function() use ($request,$serviceRequest,$staff,$data) {
            // Lock the request so parallel uploads can't go past the limit.
            ServiceRequest::whereKey($serviceRequest->id)->lockForUpdate()->first();
            if ($serviceRequest->proofs()->count() >= self::MAX_PROOFS) {
                throw ValidationException::withMessages(['photo'=>['A request can have up to '.self::MAX_PROOFS.' photos.']]);
            }
            $serviceRequest->proofs()->create([
                'uploaded_by'=>$staff->id,
                'uploader_name'=>$this->actingName($request),
                'caption'=>$data['caption'] ?? null,
                'image_id'=>StoredImage::fromUpload($request->file('photo'))->id,
            ]);
        });

        ActivityLog::record($staff, 'Added a proof photo', $serviceRequest->ticket_number);
        if ($serviceRequest->reporter_id !== $staff->id) PortalNotification::toUser($serviceRequest->reporter_id, $serviceRequest, 'message', 'IT added a photo', $data['caption'] ?? 'A photo of the work done was added to your request.');
        return response()->json(['data'=>$this->shape($serviceRequest->fresh()->load(['messages','assignee','assistedBy','proofs']))],201);
    }

    public function proof(Request $request, ServiceRequest $serviceRequest, ServiceRequestProof $proof) {
        $this->authorizeAccess($request,$serviceRequest);
        $image = (int) $proof->service_request_id === $serviceRequest->id ? $proof->image : null;
        abort_unless($image, 404, 'Photo not found.');
        return $image->toResponse();
    }

    public function destroyProof(Request $request, ServiceRequest $serviceRequest, ServiceRequestProof $proof) {
        abort_unless((int) $proof->service_request_id === $serviceRequest->id, 404, 'Photo not found.');
        DB::transaction(function() use ($proof) {
            $image = $proof->image;
            $proof->delete();
            $image?->delete();
        });
        ActivityLog::record($request->user(), 'Removed a proof photo', $serviceRequest->ticket_number);
        return response()->json(['data'=>$this->shape($serviceRequest->fresh()->load(['messages','assignee','assistedBy','proofs']))]);
    }

    public function show(Request $request, ServiceRequest $serviceRequest) {
        $this->authorizeAccess($request,$serviceRequest);
        PortalNotification::where('user_id',$request->user()->id)->where('service_request_id',$serviceRequest->id)->whereNull('read_at')->update(['read_at'=>now()]);
        return response()->json(['data'=>$this->shape($serviceRequest->load(['messages','assignee','assistedBy','proofs']))]);
    }

    /** Admin only: change status. */
    public function update(Request $request, ServiceRequest $serviceRequest) {
        $staff = $request->user();
        if ($request->has('troubleshooting_steps')) $request->merge(['troubleshooting_steps'=>trim((string)$request->input('troubleshooting_steps')) ?: null]);
        $data = $request->validate([
            'status'=>['sometimes','required',Rule::in(self::STATUSES)],
            'troubleshooting_steps'=>['sometimes','nullable','string','max:5000'],
            'assisted_by'=>['sometimes','nullable','integer'],
            'assisted_by_name'=>['sometimes','nullable',Rule::in(ItEmployees::names())],
            'unable_reason'=>['sometimes','nullable','string','max:1000'],
        ]);
        if (!$data) return response()->json(['message'=>'Nothing to update.'],422);

        $newStatus = $data['status'] ?? $serviceRequest->status;
        $steps = array_key_exists('troubleshooting_steps',$data) ? $data['troubleshooting_steps'] : $serviceRequest->troubleshooting_steps;
        if (isset($data['status']) && $data['status']==='Resolved' && $serviceRequest->status!=='Resolved' && !$steps) {
            throw ValidationException::withMessages(['troubleshooting_steps'=>['Add the troubleshooting steps taken before marking this request as resolved.']]);
        }

        // "Unable to complete" (broken part, no spare, etc.) always needs a reason.
        $reason = array_key_exists('unable_reason',$data) ? trim((string)$data['unable_reason']) : (string)$serviceRequest->unable_reason;
        if ($newStatus==='Unable to complete' && mb_strlen($reason) < 5) {
            throw ValidationException::withMessages(['unable_reason'=>['Tell why this request cannot be completed (for example, a broken part).']]);
        }

        $update = [];
        $changed = isset($data['status']) && $serviceRequest->status !== $data['status'];
        if (isset($data['status'])) { $update['status']=$data['status']; $update['resolved_at']=$data['status']==='Resolved' ? ($serviceRequest->resolved_at ?? now()) : null;
            $unable = $data['status']==='Unable to complete';
            $update['unable_reason']=$unable ? $reason : null; $update['unable_at']=$unable ? ($serviceRequest->unable_at ?? now()) : null;
        } elseif (array_key_exists('unable_reason',$data) && $serviceRequest->status==='Unable to complete') { $update['unable_reason']=$reason; }
        if (array_key_exists('troubleshooting_steps',$data)) $update['troubleshooting_steps']=$data['troubleshooting_steps'];
        if (array_key_exists('assisted_by_name',$data)) {
            $picked=$data['assisted_by_name'];
            $update['assisted_by']=$picked ? ItEmployees::account($picked)?->id : null; $update['assisted_by_name']=$picked;
        } elseif (array_key_exists('assisted_by',$data)) {
            if ($data['assisted_by'] === null) { $update['assisted_by']=null; $update['assisted_by_name']=null; }
            else {
                $person = User::whereIn('role',['it_admin','it_super_admin'])->where('is_active',true)->find($data['assisted_by']);
                if (!$person) throw ValidationException::withMessages(['assisted_by'=>['Choose an active IT staff member.']]);
                $update['assisted_by']=$person->id; $update['assisted_by_name']=$person->name;
            }
        } elseif ($staff->role === 'it_admin' && !$serviceRequest->assisted_by) {
            // A regular IT Admin working on a ticket is the one assisting. (Super Admin is a shared account, so it picks a name instead.)
            $update['assisted_by']=$staff->id; $update['assisted_by_name']=$staff->name;
        } elseif ($staff->role === 'it_super_admin' && !$serviceRequest->assisted_by_name && in_array($picked = $this->actingName($request), ItEmployees::names(), true)) {
            // Shared account: credit whoever is picked in the header.
            $update['assisted_by']=ItEmployees::account($picked)?->id; $update['assisted_by_name']=$picked;
        }
        $serviceRequest->update($update);

        if ($changed) {
            PortalNotification::toUser($serviceRequest->reporter_id, $serviceRequest, $newStatus==='Resolved' ? 'resolved' : 'status', 'Request status: '.$newStatus, $newStatus==='Unable to complete' ? 'IT could not complete this request: '.$reason : 'IT updated the status of your request.');
            ActivityLog::record($staff, 'Changed request status to '.$newStatus, $serviceRequest->ticket_number);
        }
        if (array_key_exists('troubleshooting_steps',$data)) ActivityLog::record($staff, 'Updated troubleshooting steps', $serviceRequest->ticket_number);
        if (array_key_exists('assisted_by',$data) || array_key_exists('assisted_by_name',$data)) ActivityLog::record($staff, $update['assisted_by_name'] ? 'Set assisting IT to '.$update['assisted_by_name'] : 'Cleared assisting IT', $serviceRequest->ticket_number);
        return response()->json(['data'=>$this->shape($serviceRequest->fresh()->load(['messages','assignee','assistedBy','proofs']))]);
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
        if ($admin) PortalNotification::toUser($serviceRequest->reporter_id, $serviceRequest, 'message', 'New reply from IT', ItEmployees::chatName($user->name).': '.$data['message']);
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
        return response()->json(['message'=>'Message sent.','data'=>$this->shape($serviceRequest->fresh()->load(['messages','assignee','assistedBy','proofs']))],201);
    }

    /** Reporter (or admin): close the report. */
    public function resolve(Request $request, ServiceRequest $serviceRequest) {
        $this->authorizeAccess($request,$serviceRequest);
        $wasResolved = $serviceRequest->status === 'Resolved';
        if (!$wasResolved) $serviceRequest->update(['status'=>'Resolved','resolved_at'=>now(),'unable_reason'=>null,'unable_at'=>null]);
        ActivityLog::record($request->user(), 'Marked request as resolved', $serviceRequest->ticket_number);
        if (!$wasResolved) {
            $actor = $request->user();
            if (in_array($actor->role, ['it_admin','it_super_admin'], true)) PortalNotification::toUser($serviceRequest->reporter_id, $serviceRequest, 'resolved', 'Request resolved', 'IT marked your request as resolved.');
            else PortalNotification::toItStaff($serviceRequest, 'resolved', 'Request resolved by requester', $actor->name.' marked this request as resolved.', $actor->id);
        }
        return response()->json(['data'=>$this->shape($serviceRequest->fresh()->load(['messages','assignee','assistedBy','proofs']))]);
    }

    private function authorizeAccess(Request $request, ServiceRequest $report): void {
        $user = $request->user();
        abort_unless($this->handles($user, $report) || $report->reporter_id === $user->id, 403, 'You cannot access this report.');
    }

    private function handles(User $user, ServiceRequest $report): bool {
        return $user->role === 'it_super_admin' || ($user->role === 'it_admin' && ($user->team ?: 'it') === ($report->team ?: 'it') && FunctionalGroups::receives($user, $report));
    }

    private function actingName(Request $request): string {
        return ItEmployees::acting($request);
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
            'id'=>$t->id,'ticket_number'=>$t->ticket_number,'team'=>$t->team ?: 'it','title'=>$t->title,'description'=>$t->description,
            'category'=>$t->category,'severity'=>$t->severity,'status'=>$t->status,'unable_reason'=>$t->unable_reason,'unable_at'=>$t->unable_at?->toIso8601String(),
            'reporter_id'=>$t->reporter_id,'reporter'=>$t->requester_name,'department'=>$t->department,'assignee'=>$assignee,'chat_partner'=>$lastIt?->sender_name ?? $assignee,
            'troubleshooting_steps'=>$t->troubleshooting_steps,'assisted_by_id'=>$t->assisted_by,'assisted_by'=>$t->assistedBy?->name ?? $t->assisted_by_name,
            'screenshot_url'=>$t->screenshot_image_id ? '/reports/'.rawurlencode($t->ticket_number).'/attachment' : null,
            'proofs'=>$t->proofs->map(fn($p)=>[
                'id'=>$p->id,'caption'=>$p->caption,'uploaded_by'=>$p->uploader_name,'created_at'=>$p->created_at?->toIso8601String(),
                'url'=>'/reports/'.rawurlencode($t->ticket_number).'/proofs/'.$p->id,
            ])->values(),
            'created_at'=>$t->created_at?->toIso8601String(),'updated_at'=>$t->updated_at?->toIso8601String(),
            'resolved_at'=>$t->resolved_at?->toIso8601String(),
            'messages'=>$t->messages->map(fn($m)=>[
                'id'=>$m->id,'from'=>$m->sender_name,'initials'=>$this->initials($m->sender_name),
                'text'=>$m->message,'sender_role'=>$m->sender_role,'created_at'=>$m->created_at?->toIso8601String(),
            ])->values(),
        ];
    }
}