<?php

use App\Domains\Identity\Models\User;
use App\Domains\Media\Actions\StoreMediaUploadChunk;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Request;

require dirname(__DIR__, 2).'/vendor/autoload.php';

$app = require dirname(__DIR__, 2).'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

$uploadId = (string) ($argv[1] ?? '');
$userId = (int) ($argv[2] ?? 0);
$index = (int) ($argv[3] ?? -1);
$user = User::query()->findOrFail($userId);
$request = Request::create(
    '/admin/media/uploads/'.$uploadId.'/chunks/'.$index,
    'PUT',
    [],
    [],
    [],
    ['CONTENT_TYPE' => 'application/octet-stream'],
    stream_get_contents(STDIN),
);

$result = $app->make(StoreMediaUploadChunk::class)->handle(
    $request,
    $user,
    $uploadId,
    $index,
);

fwrite(STDOUT, json_encode($result, JSON_THROW_ON_ERROR));
