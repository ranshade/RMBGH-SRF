<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\ModulePermission;
use App\Models\SystemRequest;
use App\Models\SystemRequestFile;
use App\Models\User;
use App\Support\ItEmployees;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SystemRequestController extends Controller {
    /** Set by the Super Admin in Settings, Role permissions. */
    private function reviewer(Request $request, string $level = 'view'): bool {
        return ModulePermission::allows($request->user(), $level, ['System Requests']);
    }
    private function shape(SystemRequest $r, Request $request): array {
        return ['id' => $r->id, 'reference' => $r->reference, 'department' => $r->department, 'title' => $r->title, 'status' => $r->status,
            'data' => $r->data, 'it' => $r->it ?? (object) [], 'mine' => $r->requester_id === $request->user()->id,
            'files' => $r->files->map(fn($f) => $this->fileShape($f))->values()];
    }
    private function validated(Request $request): array {
        $request->validate([
            'data' => ['required', 'array'], 'data.title' => ['required', 'string', 'max:200'], 'data.type' => ['required', 'string'],
            'data.urgency' => ['required', Rule::in(['High', 'Medium', 'Low'])], 'data.summary' => ['required', 'string'], 'data.problem' => ['required', 'string'],
            'data.checklist' => ['required', 'array', 'size:7'],
        ]);
        $data = $request->input('data');
        $data['prepared_by'] = $data['sign_prepared'] = $request->user()->name;
        abort_if(strlen(json_encode($data)) > 200000, 422, 'The form is too long.');
        return $data;
    }

    /** IT sees every request; everyone else sees only their own. */
    public function index(Request $request) {
        $q = SystemRequest::with('files')->orderByDesc('id');
        if (!$this->reviewer($request)) $q->where('requester_id', $request->user()->id);
        return response()->json(['data' => $q->limit(500)->get()->map(fn($r) => $this->shape($r, $request))->values()]);
    }
    /** Names in the requester's own department, for the Department Head field. */
    public function people(Request $request) {
        $dept = trim((string) $request->user()->department);
        $names = $dept === '' ? collect() : User::where('department', $dept)->where('is_active', true)->orderBy('name')->pluck('name');
        return response()->json(['data' => $names->values()]);
    }
    public function store(Request $request) {
        $user = $request->user();
        $dept = trim((string) $user->department);
        abort_if($dept === '', 422, 'Your account has no department. Ask the IT Department to set it first.');
        $data = $this->validated($request);
        $r = SystemRequest::create(['requester_id' => $user->id, 'department' => $dept, 'title' => $data['title'], 'data' => $data, 'status' => 'Submitted']);
        $r->update(['reference' => sprintf('SRM-%s-%05d', date('Y'), $r->id)]);
        ActivityLog::record($user, 'Submitted a system request', $r->reference);
        return response()->json(['data' => $this->shape($r->fresh(), $request)], 201);
    }
    public function update(Request $request, SystemRequest $systemRequest) {
        abort_unless($systemRequest->requester_id === $request->user()->id && $systemRequest->status === 'Returned', 403, 'Only your returned requests can be edited.');
        $data = $this->validated($request);
        $systemRequest->update(['title' => $data['title'], 'data' => $data, 'status' => 'Submitted']);
        ActivityLog::record($request->user(), 'Resubmitted a system request', $systemRequest->reference);
        return response()->json(['data' => $this->shape($systemRequest, $request)]);
    }
    public function review(Request $request, SystemRequest $systemRequest) {
        abort_unless($this->reviewer($request, 'edit'), 403, 'You need edit access to System Requests. Ask the Super Admin.');
        $v = $request->validate(['status' => ['required', Rule::in(['Submitted', 'Under review', 'Returned', 'Approved', 'Deferred', 'Not recommended'])], 'it' => ['present', 'array']]);
        // Names come from the accounts, not from what the browser sends.
        $user = $request->user();
        $today = now('Asia/Manila')->format('d F Y');
        $old = $systemRequest->it ?? [];
        $name = ItEmployees::acting($request);
        $v['it']['evaluator'] = $name.', '.$today;
        $v['it']['evaluator_id'] = $name === $user->name ? $user->id : ItEmployees::account($name)?->id;
        // The approver is whichever account makes the decision; saving notes keeps the earlier name.
        if ($v['status'] !== $systemRequest->status) {
            $v['it']['approver'] = in_array($v['status'], ['Approved', 'Deferred', 'Not recommended'], true) ? $name.', '.$v['status'].', '.$today : null;
        } else {
            $v['it']['approver'] = $old['approver'] ?? null;
        }
        $systemRequest->update($v);
        ActivityLog::record($request->user(), 'Reviewed a system request', $systemRequest->reference.' · '.$v['status'].' · '.$name);
        return response()->json(['data' => $this->shape($systemRequest, $request)]);
    }

    private function fileShape(SystemRequestFile $f): array { return ['id' => $f->id, 'name' => $f->name, 'size' => $f->size]; }

    /** Only the requester may change attachments, and only before IT starts the review or after a return. */
    private function canAttach(Request $request, SystemRequest $r): void {
        abort_unless($r->requester_id === $request->user()->id && in_array($r->status, ['Submitted', 'Returned'], true), 403, 'Files can no longer be changed on this request.');
    }
    public function storeFile(Request $request, SystemRequest $systemRequest) {
        $this->canAttach($request, $systemRequest);
        $request->validate(['file' => ['required', 'file', 'max:5120', 'mimes:pdf,doc,docx,xls,xlsx,csv,txt,png,jpg,jpeg,webp', 'extensions:pdf,doc,docx,xls,xlsx,csv,png,jpg,jpeg,webp']]);
        abort_if($systemRequest->files()->count() >= 10, 422, 'A request can have 10 files at most.');
        $up = $request->file('file');
        $file = $systemRequest->files()->create(['name' => mb_substr($up->getClientOriginalName(), -200), 'size' => $up->getSize(), 'data' => $up->getContent()]);
        return response()->json(['data' => $this->fileShape($file)], 201);
    }
    public function file(Request $request, SystemRequest $systemRequest, int $file) {
        abort_unless($systemRequest->requester_id === $request->user()->id || $this->reviewer($request), 403, 'You cannot open this file.');
        $f = $systemRequest->files()->select('*')->findOrFail($file);
        return response()->streamDownload(function () use ($f) { echo $f->data; }, str_replace(['/', '\\', '%'], '-', $f->name), ['Content-Type' => 'application/octet-stream', 'X-Content-Type-Options' => 'nosniff']);
    }
    public function destroyFile(Request $request, SystemRequest $systemRequest, int $file) {
        $this->canAttach($request, $systemRequest);
        $systemRequest->files()->findOrFail($file)->delete();
        return response()->json(['ok' => true]);
    }
}
