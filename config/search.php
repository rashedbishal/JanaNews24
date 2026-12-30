<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Article search engine
    |--------------------------------------------------------------------------
    |
    | "auto" uses the MySQL ngram full-text index and falls back to LIKE matching
    | on MariaDB, which has no ngram parser (for example Hostinger). Set "like"
    | or "fulltext" to force one of them.
    |
    */

    'articles' => env('ARTICLE_SEARCH_DRIVER', 'auto'),

];
