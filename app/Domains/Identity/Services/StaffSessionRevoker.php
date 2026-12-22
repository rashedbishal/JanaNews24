<?php

namespace App\Domains\Identity\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class StaffSessionRevoker
{
    public function revoke(int $userId): void
    {
        if (config('session.driver') !== 'database') {
            Log::warning(
                'Staff session rows were not revoked because the session driver is not database.',
                ['user_id' => $userId, 'session_driver' => config('session.driver')],
            );

            return;
        }

        DB::table('sessions')->where('user_id', $userId)->delete();
    }
}
