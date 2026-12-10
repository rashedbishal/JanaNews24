<?php

namespace Database\Seeders;

use App\Domains\Geography\Models\District;
use App\Domains\Geography\Models\Division;
use App\Domains\Geography\Models\Upazila;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use JsonException;
use RuntimeException;

class GeographySeeder extends Seeder
{
    /**
     * @var array<string, string>
     */
    private const DIVISIONS = [
        'Barishal' => 'বরিশাল',
        'Chattogram' => 'চট্টগ্রাম',
        'Dhaka' => 'ঢাকা',
        'Khulna' => 'খুলনা',
        'Mymensingh' => 'ময়মনসিংহ',
        'Rajshahi' => 'রাজশাহী',
        'Rangpur' => 'রংপুর',
        'Sylhet' => 'সিলেট',
    ];

    public function run(): void
    {
        $directory = database_path('data/geography');
        $paths = [
            'divisions' => $directory.'/divisions.json',
            'districts' => $directory.'/districts.json',
            'upazilas' => $directory.'/upazilas.json',
        ];
        $missingFiles = array_values(array_filter($paths, static fn (string $path): bool => ! is_file($path)));

        if ($missingFiles !== []) {
            throw new RuntimeException(
                'Verified geography seed files are missing: '.implode(', ', $missingFiles).'. '
                .'Provide official or verified JSON data; this seeder will not invent records. '
                .'Expected arrays of objects: divisions [{name, name_en, slug?}], '
                .'districts [{name, name_en, division_name_en, slug?}], '
                .'upazilas [{name, name_en, district_name_en, slug?}].',
            );
        }

        $divisionRows = $this->readRows($paths['divisions']);
        $districtRows = $this->readRows($paths['districts']);
        $upazilaRows = $this->readRows($paths['upazilas']);

        $divisions = $this->normalizeDivisions($divisionRows);
        $districts = $this->normalizeDistricts($districtRows);
        $upazilas = $this->normalizeUpazilas($upazilaRows);

        $divisionNames = array_fill_keys(array_column($divisions, 'name_en'), true);
        $districtNames = [];

        foreach ($districts as $district) {
            if (! isset($divisionNames[$district['division_name_en']])) {
                throw new RuntimeException(
                    "District [{$district['name_en']}] references unknown division [{$district['division_name_en']}].",
                );
            }

            if (isset($districtNames[$district['name_en']])) {
                throw new RuntimeException("District name_en [{$district['name_en']}] must be unique.");
            }

            $districtNames[$district['name_en']] = true;
        }

        foreach ($upazilas as $upazila) {
            if (! isset($districtNames[$upazila['district_name_en']])) {
                throw new RuntimeException(
                    "Upazila [{$upazila['name_en']}] references unknown district [{$upazila['district_name_en']}].",
                );
            }
        }

        DB::transaction(function () use ($divisions, $districts, $upazilas): void {
            $divisionIds = [];

            foreach ($divisions as $divisionData) {
                $division = Division::query()->updateOrCreate(
                    ['slug' => $divisionData['slug']],
                    [
                        'name' => $divisionData['name'],
                        'name_en' => $divisionData['name_en'],
                    ],
                );
                $divisionIds[$divisionData['name_en']] = (int) $division->getKey();
            }

            $districtIds = [];

            foreach ($districts as $districtData) {
                $district = District::query()->updateOrCreate(
                    ['slug' => $districtData['slug']],
                    [
                        'division_id' => $divisionIds[$districtData['division_name_en']],
                        'name' => $districtData['name'],
                        'name_en' => $districtData['name_en'],
                    ],
                );
                $districtIds[$districtData['name_en']] = (int) $district->getKey();
            }

            foreach ($upazilas as $upazilaData) {
                Upazila::query()->updateOrCreate(
                    [
                        'district_id' => $districtIds[$upazilaData['district_name_en']],
                        'slug' => $upazilaData['slug'],
                    ],
                    [
                        'name' => $upazilaData['name'],
                        'name_en' => $upazilaData['name_en'],
                    ],
                );
            }
        });
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function readRows(string $path): array
    {
        $contents = file_get_contents($path);

        if ($contents === false) {
            throw new RuntimeException("Could not read geography data file [{$path}].");
        }

        try {
            $data = json_decode($contents, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException $exception) {
            throw new RuntimeException("Geography data file [{$path}] must contain valid JSON.", previous: $exception);
        }

        if (! is_array($data) || ! array_is_list($data)) {
            throw new RuntimeException("Geography data file [{$path}] must contain a JSON array of objects.");
        }

        $rows = [];

        foreach ($data as $index => $row) {
            if (! is_array($row) || array_is_list($row)) {
                throw new RuntimeException("Geography data file [{$path}] row ".($index + 1).' must be a JSON object.');
            }

            $normalizedRow = [];

            foreach ($row as $key => $value) {
                if (! is_string($key)) {
                    throw new RuntimeException("Geography data file [{$path}] row ".($index + 1).' has an invalid field name.');
                }

                $normalizedRow[$key] = $value;
            }

            $rows[] = $normalizedRow;
        }

        return $rows;
    }

    /**
     * @param  list<array<string, mixed>>  $rows
     * @return list<array{name: string, name_en: string, slug: string}>
     */
    private function normalizeDivisions(array $rows): array
    {
        $divisions = [];

        foreach ($rows as $index => $row) {
            $name = $this->requiredString($row, 'name', 'divisions.json', $index);
            $nameEn = $this->requiredString($row, 'name_en', 'divisions.json', $index);
            $divisions[] = [
                'name' => $name,
                'name_en' => $nameEn,
                'slug' => $this->slug($row, $nameEn),
            ];
        }

        $actualDivisions = [];

        foreach ($divisions as $division) {
            $actualDivisions[$division['name_en']] = $division['name'];
        }

        ksort($actualDivisions);
        $expectedDivisions = self::DIVISIONS;
        ksort($expectedDivisions);

        if ($actualDivisions !== $expectedDivisions) {
            throw new RuntimeException('divisions.json must contain the eight specified English and Bangla division names.');
        }

        return $divisions;
    }

    /**
     * @param  list<array<string, mixed>>  $rows
     * @return list<array{name: string, name_en: string, slug: string, division_name_en: string}>
     */
    private function normalizeDistricts(array $rows): array
    {
        if (count($rows) !== 64) {
            throw new RuntimeException('districts.json must contain all 64 verified district records.');
        }

        $districts = [];

        foreach ($rows as $index => $row) {
            $name = $this->requiredString($row, 'name', 'districts.json', $index);
            $nameEn = $this->requiredString($row, 'name_en', 'districts.json', $index);
            $districts[] = [
                'name' => $name,
                'name_en' => $nameEn,
                'slug' => $this->slug($row, $nameEn),
                'division_name_en' => $this->requiredString($row, 'division_name_en', 'districts.json', $index),
            ];
        }

        return $districts;
    }

    /**
     * @param  list<array<string, mixed>>  $rows
     * @return list<array{name: string, name_en: string, slug: string, district_name_en: string}>
     */
    private function normalizeUpazilas(array $rows): array
    {
        if ($rows === []) {
            throw new RuntimeException('upazilas.json must contain the verified upazila records.');
        }

        $upazilas = [];

        foreach ($rows as $index => $row) {
            $name = $this->requiredString($row, 'name', 'upazilas.json', $index);
            $nameEn = $this->requiredString($row, 'name_en', 'upazilas.json', $index);
            $upazilas[] = [
                'name' => $name,
                'name_en' => $nameEn,
                'slug' => $this->slug($row, $nameEn),
                'district_name_en' => $this->requiredString($row, 'district_name_en', 'upazilas.json', $index),
            ];
        }

        return $upazilas;
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function requiredString(array $row, string $field, string $file, int $index): string
    {
        $value = $row[$field] ?? null;

        if (! is_string($value) || trim($value) === '') {
            throw new RuntimeException("{$file} row ".($index + 1)." requires a non-empty [{$field}] value.");
        }

        return trim($value);
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function slug(array $row, string $nameEn): string
    {
        $value = $row['slug'] ?? null;

        if ($value !== null && (! is_string($value) || trim($value) === '')) {
            throw new RuntimeException("Geography slug for [{$nameEn}] must be a non-empty string when provided.");
        }

        return is_string($value) ? trim($value) : Str::slug($nameEn);
    }
}
