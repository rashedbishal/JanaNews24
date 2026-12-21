<?php

namespace App\Domains\Settings\Actions;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use PDO;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use RuntimeException;
use SplFileInfo;
use ZipArchive;

class CreateBackupArchive
{
    public function handle(): string
    {
        if (! class_exists(ZipArchive::class)) {
            throw new RuntimeException('The PHP ZipArchive extension is required to create backups.');
        }

        $sqlPath = tempnam(sys_get_temp_dir(), 'jananews-db-');
        $archivePath = tempnam(sys_get_temp_dir(), 'jananews-backup-');

        if (! is_string($sqlPath) || ! is_string($archivePath)) {
            throw new RuntimeException('Could not allocate temporary backup files.');
        }

        $sql = fopen($sqlPath, 'wb');
        if (! is_resource($sql)) {
            throw new RuntimeException('Could not open the temporary database dump.');
        }

        try {
            fwrite($sql, "-- JanaNews24 database backup\n");
            fwrite($sql, '-- Generated at '.now()->toIso8601String()."\n\n");
            fwrite($sql, "SET FOREIGN_KEY_CHECKS=0;\n\n");

            $pdo = DB::connection()->getPdo();
            $tableStatement = $pdo->query(
                "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'",
            );
            if (! $tableStatement instanceof \PDOStatement) {
                throw new RuntimeException('Could not enumerate database tables for backup.');
            }
            $tableNames = $tableStatement->fetchAll(PDO::FETCH_COLUMN);

            foreach ($tableNames as $tableName) {
                if (! is_string($tableName) || $tableName === '') {
                    continue;
                }

                $escapedTable = $this->quoteIdentifier($tableName);
                $createStatement = $pdo->query("SHOW CREATE TABLE {$escapedTable}");
                if (! $createStatement instanceof \PDOStatement) {
                    continue;
                }
                $create = $createStatement->fetch(PDO::FETCH_ASSOC);
                if (! is_array($create) || ! isset($create['Create Table'])) {
                    continue;
                }

                fwrite($sql, "DROP TABLE IF EXISTS {$escapedTable};\n");
                fwrite($sql, (string) $create['Create Table'].";\n\n");

                $statement = $pdo->query("SELECT * FROM {$escapedTable}");
                if (! $statement instanceof \PDOStatement) {
                    continue;
                }

                $columns = null;
                $insertBuffer = [];
                while (($row = $statement->fetch(PDO::FETCH_ASSOC)) !== false) {
                    if ($row === []) {
                        continue;
                    }

                    if ($columns === null) {
                        $columns = array_map(
                            fn (string $column): string => $this->quoteIdentifier($column),
                            array_keys($row),
                        );
                    }

                    $values = array_map(
                        fn (mixed $value): string => $this->quoteValue($pdo, $value),
                        array_values($row),
                    );
                    $insertBuffer[] = '('.implode(', ', $values).')';

                    if (count($insertBuffer) >= 500) {
                        fwrite($sql, "INSERT INTO {$escapedTable} (".implode(', ', $columns).') VALUES '.implode(",\n", $insertBuffer).";\n");
                        $insertBuffer = [];
                    }
                }

                if ($insertBuffer !== []) {
                    fwrite($sql, "INSERT INTO {$escapedTable} (".implode(', ', $columns).') VALUES '.implode(",\n", $insertBuffer).";\n");
                }
                fwrite($sql, "\n");
            }

            fwrite($sql, "SET FOREIGN_KEY_CHECKS=1;\n");
        } finally {
            fclose($sql);
        }

        $zip = new ZipArchive;
        if ($zip->open($archivePath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            @unlink($sqlPath);
            throw new RuntimeException('Could not create the temporary backup archive.');
        }

        $zip->addFile($sqlPath, 'database.sql');

        $mediaRoot = (string) Storage::disk('media')->path('');
        if (is_dir($mediaRoot)) {
            $iterator = new RecursiveIteratorIterator(
                new RecursiveDirectoryIterator($mediaRoot, RecursiveDirectoryIterator::SKIP_DOTS),
            );

            foreach ($iterator as $file) {
                if (! $file instanceof SplFileInfo || ! $file->isFile()) {
                    continue;
                }

                $absolutePath = $file->getPathname();
                $relativePath = ltrim(str_replace('\\', '/', substr($absolutePath, strlen(rtrim($mediaRoot, '/\\')))), '/');
                $zip->addFile($absolutePath, 'media/'.$relativePath);
            }
        }

        $zip->close();
        @unlink($sqlPath);

        return $archivePath;
    }

    private function quoteIdentifier(string $identifier): string
    {
        return '`'.str_replace('`', '``', $identifier).'`';
    }

    private function quoteValue(PDO $pdo, mixed $value): string
    {
        if ($value === null) {
            return 'NULL';
        }

        if (is_int($value) || is_float($value)) {
            return (string) $value;
        }

        if (is_bool($value)) {
            return $value ? '1' : '0';
        }

        if (is_resource($value)) {
            $contents = stream_get_contents($value);

            return is_string($contents) ? "X'".bin2hex($contents)."'" : 'NULL';
        }

        $quoted = $pdo->quote((string) $value);

        return is_string($quoted) ? $quoted : 'NULL';
    }
}
