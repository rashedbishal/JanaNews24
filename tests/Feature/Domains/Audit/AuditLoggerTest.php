<?php

use App\Domains\Audit\Concerns\Auditable;
use App\Domains\Audit\Models\AuditLog;
use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

class AuditableTestTag extends Model
{
    use Auditable;

    protected $fillable = ['name', 'slug'];

    protected $hidden = ['slug'];

    protected $table = 'tags';
}

it('records the current staff user and request details for model and string entities', function (): void {
    $user = User::factory()->create();
    $tag = new AuditableTestTag(['name' => 'Audit', 'slug' => 'audit']);
    $tag->saveQuietly();

    Route::middleware('web')->get('/_test/audit', function (AuditLogger $logger) use ($tag) {
        return response()->json($logger->log(
            'tag.updated',
            $tag,
            ['name' => 'Old'],
            ['name' => 'New'],
        ));
    });

    $this->actingAs($user)
        ->withServerVariables([
            'REMOTE_ADDR' => '203.0.113.12',
            'HTTP_USER_AGENT' => 'JanaNews test client',
        ])
        ->get('/_test/audit')
        ->assertOk();

    $auditLog = AuditLog::query()->where('action', 'tag.updated')->firstOrFail();

    expect($auditLog->user_id)->toBe($user->id)
        ->and($auditLog->entity_type)->toBe($tag->getMorphClass())
        ->and($auditLog->entity_id)->toBe($tag->id)
        ->and($auditLog->old_values)->toBe(['name' => 'Old'])
        ->and($auditLog->new_values)->toBe(['name' => 'New'])
        ->and($auditLog->ip_address)->toBe('203.0.113.12')
        ->and($auditLog->user_agent)->toBe('JanaNews test client');

    $logger = app(AuditLogger::class);
    $log = $logger->log('system.checked', 'system', null, ['ready' => true]);

    expect($log->entity_type)->toBe('system')
        ->and($log->entity_id)->toBeNull();
});

it('automatically audits opted-in models and excludes hidden values', function (): void {
    $user = User::factory()->create();
    $this->actingAs($user);

    $tag = AuditableTestTag::query()->create([
        'name' => 'First',
        'slug' => 'first',
    ]);
    $tag->update(['name' => 'Second']);
    $tag->delete();

    $logs = AuditLog::query()
        ->where('entity_type', $tag->getMorphClass())
        ->orderBy('id')
        ->get();

    expect($logs->pluck('action')->all())->toBe(['created', 'updated', 'deleted'])
        ->and($logs[0]->new_values['name'])->toBe('First')
        ->and($logs[0]->new_values)->not->toHaveKey('slug')
        ->and($logs[1]->old_values['name'])->toBe('First')
        ->and($logs[1]->new_values['name'])->toBe('Second')
        ->and($logs[2]->old_values['name'])->toBe('Second');
});

it('writes audit records in the caller transaction', function (): void {
    $logger = app(AuditLogger::class);

    try {
        DB::transaction(function () use ($logger): void {
            $logger->log('system.rolled_back', 'system', null, ['changed' => true]);

            throw new RuntimeException('Roll back the caller transaction.');
        });
    } catch (RuntimeException $exception) {
        expect($exception->getMessage())->toBe('Roll back the caller transaction.');
    }

    expect(AuditLog::query()->where('action', 'system.rolled_back')->exists())->toBeFalse();
});
