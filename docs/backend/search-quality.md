# Bangla Search Quality

The integration test `tests/Unit/ArticleSearchTest.php` exercises the MySQL
ngram full-text search against 30 authored Bangla sentences. The test database
uses MySQL with `ngram_token_size=2`. Each query below is expected to return
exactly the three fixture articles in its topic group; the observed counts are
from the passing integration test.

| Query   | Expected hits | Actual hits |
| ------- | ------------: | ----------: |
| ঘূর্ণিঝড়  |             3 |           3 |
| ক্রিকেট  |             3 |           3 |
| ধান      |             3 |           3 |
| চিকিৎসা  |             3 |           3 |
| নির্বাচন  |             3 |           3 |
| বন্যা     |             3 |           3 |
| শিক্ষার্থী |             3 |           3 |
| যানজট    |             3 |           3 |
| রপ্তানি   |             3 |           3 |
| বিদ্যুৎ   |             3 |           3 |

The test also checks that draft articles do not appear in results, Boolean
operators supplied by the user are stripped, one-character queries fall back
to title matching, and category/date filters are applied. See
`tests/Fixtures/bangla-search-sentences.php` for the complete test corpus.
