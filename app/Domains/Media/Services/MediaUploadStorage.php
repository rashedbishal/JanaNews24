<?php

namespace App\Domains\Media\Services;

use Illuminate\Filesystem\Filesystem;
use RuntimeException;

class MediaUploadStorage
{
    public function __construct(private readonly Filesystem $files) {}

    public function root(): string
    {
        return storage_path('app/private/media-uploads');
    }

    public function ensureRoot(): void
    {
        $this->files->ensureDirectoryExists($this->root(), 0700, true);
    }

    public function ensureSessionDirectory(string $id): string
    {
        $this->ensureRoot();
        $path = $this->directory($id);
        $this->files->ensureDirectoryExists($path, 0700, true);

        return $path;
    }

    public function directory(string $id): string
    {
        $this->assertValidId($id);

        return $this->root().DIRECTORY_SEPARATOR.$id;
    }

    public function chunk(string $id, int $index): string
    {
        if ($index < 0) {
            throw new RuntimeException('Upload chunk indexes cannot be negative.');
        }

        return $this->directory($id).DIRECTORY_SEPARATOR.$index.'.part';
    }

    public function removeSessionDirectory(string $id): void
    {
        $directory = $this->directory($id);

        if (is_dir($directory) && ! $this->files->deleteDirectory($directory)) {
            throw new RuntimeException('Could not remove the private media upload directory.');
        }
    }

    private function assertValidId(string $id): void
    {
        if (preg_match('/\A[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\z/i', $id) !== 1) {
            throw new RuntimeException('The upload session id is invalid.');
        }
    }
}
