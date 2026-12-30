<?php

namespace App\Domains\Media\Services;

use App\Domains\Media\Support\DiskSpace;
use App\Domains\Media\Support\IniSize;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class UploadServerDiagnostics
{
    /**
     * @return array<string, mixed>
     */
    public function inspect(): array
    {
        $temporaryDirectory = ini_get('upload_tmp_dir') ?: sys_get_temp_dir();
        $chunkDirectory = storage_path('app/private/media-uploads');
        $chunkParent = dirname($chunkDirectory);
        $freeBytes = app(DiskSpace::class)->freeBytes($chunkParent);
        $sessionTableExists = Schema::hasTable('media_upload_sessions');

        return [
            'uploadMaxFilesize' => $this->iniLimit('upload_max_filesize'),
            'postMaxSize' => $this->iniLimit('post_max_size'),
            'memoryLimit' => $this->iniLimit('memory_limit'),
            'maxExecutionTime' => (int) ini_get('max_execution_time'),
            'maxFileUploads' => (int) ini_get('max_file_uploads'),
            'fileUploads' => filter_var(ini_get('file_uploads'), FILTER_VALIDATE_BOOLEAN),
            'uploadTempDirectory' => $temporaryDirectory,
            'uploadTempWritable' => is_dir($temporaryDirectory) && is_writable($temporaryDirectory),
            'chunkStorageWritable' => is_dir($chunkDirectory)
                ? is_writable($chunkDirectory)
                : is_dir($chunkParent) && is_writable($chunkParent),
            'chunkBytes' => (int) config('media.chunk_bytes'),
            'singleRequestMaxBytes' => app(MediaUploadLimits::class)->singleRequestMaxBytes(),
            'diskSafetyMarginBytes' => (int) config('media.disk_safety_margin_bytes'),
            'freeDiskBytes' => $freeBytes,
            'staleSessions' => $sessionTableExists
                ? DB::table('media_upload_sessions')
                    ->where(static fn ($query) => $query
                        ->where('expires_at', '<=', now())
                        ->orWhere('status', 'failed')
                        ->orWhere(static function ($query): void {
                            $query->where('status', 'assembling')
                                ->where(
                                    'updated_at',
                                    '<=',
                                    now()->subMinutes((int) config('media.assembly_timeout_minutes')),
                                );
                        }))
                    ->count()
                : 0,
            'sessionTableInstalled' => $sessionTableExists,
            'imagePixelCap' => (int) config('media.max_image_pixels'),
            'estimatedImageDecodeMb' => (int) ceil(
                ((int) config('media.max_image_pixels') * 4) / 1024 / 1024,
            ),
        ];
    }

    /**
     * @return array{value: string, bytes: int|null, unlimited: bool}
     */
    private function iniLimit(string $key): array
    {
        $value = (string) ini_get($key);
        $bytes = IniSize::toBytes($value);

        return [
            'value' => $value,
            'bytes' => $bytes,
            'unlimited' => $bytes === null,
        ];
    }
}
