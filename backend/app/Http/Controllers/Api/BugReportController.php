<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\ServiceRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class BugReportController extends Controller {
    private const SEVERITIES = ['Low','Medium','High','Critical'];
    private const STATUSES = ['Open','In progress','Waiting for user','Resolved'];

    /** Employee: the reports I filed. */
    public function mine(Request $request) {
        $reports = ServiceRequest::with(['messages','assignee'])->where('reporter_id',$request->user()->id)->latest()->get();
        return response()->json(['data'=>$reports->map(fn($r)=>$this->shape($r))->values()]);
    }

    /** Admin: every report, with filters. */
    public function index(Request $request) {
        $query = ServiceRequest::with(['messages','assignee']);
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
        $path = $request->hasFile('screenshot') ? $request->file('screenshot')->store('bug-screenshots','public') : null;

        $report = DB::transaction(function() use ($data,$user,$path) {
            do { $number = 'BR-'.now()->format('Y').'-'.strtoupper(bin2hex(random_bytes(3))); }
            while (ServiceRequest::where('ticket_number',$number)->exists());
            $report = ServiceRequest::create([
                'ticket_number'=>$number,
                'reporter_id'=>$user->id,
                'requester_name'=>$user->name,
                'department'=>$user->department ?: 'Unassigned',
                'title'=>Str::limit(trim(strtok($data['description'],"\n")),80,'…'),
                'category'=>'Bug Report',
                'priority'=>'Normal',
                'severity'=>$data['severity'],
                'description'=>$data['description'],
                'screenshot_path'=>$path,
                'status'=>'Open',
            ]);
            $report->messages()->create(['user_id'=>$user->id,'sender_name'=>$user->name,'sender_role'=>'requester','message'=>$data['description']]);
            return $report;
        });
        return response()->json(['message'=>'Bug report submitted.','data'=>$this->shape($report->load(['messages','assignee']))],201);
    }

    public function show(Request $request, ServiceRequest $serviceRequest) {
        $this->authorizeAccess($request,$serviceRequest);
        return response()->json(['data'=>$this->shape($serviceRequest->load(['messages','assignee']))]);
    }

    /** Admin only: change status. */
    public function update(Request $request, ServiceRequest $serviceRequest) {
        $data = $request->validate(['status'=>['required',Rule::in(self::STATUSES)]]);
        $serviceRequest->update($data + ['resolved_at'=>$data['status']==='Resolved' ? now() : null]);
        return response()->json(['data'=>$this->shape($serviceRequest->fresh()->load(['messages','assignee']))]);
    }

    /** Reporter or admin: send a chat message. */
    public function addMessage(Request $request, ServiceRequest $serviceRequest) {
        $this->authorizeAccess($request,$serviceRequest);
        $data = $request->validate(['message'=>['required','string','max:10000']]);
        $user = $request->user();
        $admin = $user->role === 'it_super_admin';
        if ($serviceRequest->status === 'Resolved') {
            return response()->json(['message'=>'This report is already resolved.'],422);
        }
        $serviceRequest->messages()->create([
            'user_id'=>$user->id,'sender_name'=>$user->name,
            'sender_role'=>$admin ? 'it_super_admin' : 'requester','message'=>$data['message'],
        ]);
        if ($admin) {
            $changes = [];
            if (!$serviceRequest->assigned_to) $changes['assigned_to'] = $user->id;
            if ($serviceRequest->status === 'Open') $changes['status'] = 'In progress';
            if ($changes) $serviceRequest->update($changes);
        } elseif ($serviceRequest->status === 'Waiting for user') {
            $serviceRequest->update(['status'=>'In progress']);
        }
        return response()->json(['message'=>'Message sent.','data'=>$this->shape($serviceRequest->fresh()->load(['messages','assignee']))],201);
    }

    /** Reporter (or admin): close the report. */
    public function resolve(Request $request, ServiceRequest $serviceRequest) {
        $this->authorizeAccess($request,$serviceRequest);
        if ($serviceRequest->status !== 'Resolved') $serviceRequest->update(['status'=>'Resolved','resolved_at'=>now()]);
        return response()->json(['data'=>$this->shape($serviceRequest->fresh()->load(['messages','assignee']))]);
    }

    private function authorizeAccess(Request $request, ServiceRequest $report): void {
        $user = $request->user();
        abort_unless($user->role === 'it_super_admin' || $report->reporter_id === $user->id, 403, 'You cannot access this report.');
    }

    private function initials(string $name): string {
        return collect(explode(' ',$name))->filter()->take(2)->map(fn($x)=>mb_strtoupper(mb_substr($x,0,1)))->implode('');
    }

    private function shape(ServiceRequest $t): array {
        $assignee = $t->assignee?->name ?? User::where('role','it_super_admin')->orderBy('id')->value('name') ?? 'IT Support';
        return [
            'id'=>$t->id,'ticket_number'=>$t->ticket_number,'title'=>$t->title,'description'=>$t->description,
            'severity'=>$t->severity,'status'=>$t->status,
            'reporter'=>$t->requester_name,'department'=>$t->department,'assignee'=>$assignee,
            'screenshot_url'=>$t->screenshot_path ? Storage::disk('public')->url($t->screenshot_path) : null,
            'created_at'=>$t->created_at?->toIso8601String(),'updated_at'=>$t->updated_at?->toIso8601String(),
            'resolved_at'=>$t->resolved_at?->toIso8601String(),
            'messages'=>$t->messages->map(fn($m)=>[
                'id'=>$m->id,'from'=>$m->sender_name,'initials'=>$this->initials($m->sender_name),
                'text'=>$m->message,'sender_role'=>$m->sender_role,'created_at'=>$m->created_at?->toIso8601String(),
            ])->values(),
        ];
    }
}
