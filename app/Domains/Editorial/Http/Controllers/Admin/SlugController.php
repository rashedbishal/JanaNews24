<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Support\Slug\BanglaTransliterator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SlugController
{
    public function transliterate(Request $request, BanglaTransliterator $transliterator): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:120'],
        ]);

        return response()->json([
            'slug' => $transliterator->transliterate($validated['title']),
        ]);
    }
}
