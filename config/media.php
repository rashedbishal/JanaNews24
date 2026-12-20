<?php

return [
    'default_image_mb' => 10,
    'default_video_mb' => 200,
    'absolute_max_image_mb' => (int) env('MEDIA_ABSOLUTE_MAX_IMAGE_MB', 100),
    'absolute_max_video_mb' => (int) env('MEDIA_ABSOLUTE_MAX_VIDEO_MB', 2048),
    'chunk_bytes' => (int) env('MEDIA_UPLOAD_CHUNK_BYTES', 524288),
    'min_chunk_bytes' => (int) env('MEDIA_UPLOAD_MIN_CHUNK_BYTES', 131072),
    'max_chunk_bytes' => (int) env('MEDIA_UPLOAD_MAX_CHUNK_BYTES', 1048576),
    'max_chunks' => (int) env('MEDIA_UPLOAD_MAX_CHUNKS', 20000),
    'max_active_sessions' => (int) env('MEDIA_UPLOAD_MAX_ACTIVE_SESSIONS', 5),
    'session_ttl_hours' => (int) env('MEDIA_UPLOAD_SESSION_TTL_HOURS', 24),
    'assembly_timeout_minutes' => (int) env('MEDIA_UPLOAD_ASSEMBLY_TIMEOUT_MINUTES', 180),
    'disk_safety_margin_bytes' => (int) env('MEDIA_UPLOAD_DISK_SAFETY_MARGIN_BYTES', 67108864),
    'max_image_pixels' => 12_000_000,
];
