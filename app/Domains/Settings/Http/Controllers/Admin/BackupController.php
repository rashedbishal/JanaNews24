<?php

namespace App\Domains\Settings\Http\Controllers\Admin;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Settings\Actions\CreateBackupArchive;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class BackupController
{
    public function download(CreateBackupArchive $backup, AuditLogger $auditLogger): BinaryFileResponse
    {
        $archivePath = $backup->handle();

        $auditLogger->log(
            'backup.downloaded',
            'settings',
            null,
            ['file_name' => basename($archivePath)],
        );

        return response()->download(
            $archivePath,
            'jananews24-backup-'.now()->format('Y-m-d-His').'.zip',
            ['Content-Type' => 'application/zip'],
        )->deleteFileAfterSend(true);
    }
}
