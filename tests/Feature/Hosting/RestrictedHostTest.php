<?php

use Symfony\Component\Process\Process;

/**
 * Shared hosts such as Hostinger keep the pcntl extension loaded but block its
 * signal functions. Laravel's scheduler and queue worker used to crash there.
 */
function runArtisanOnRestrictedHost(array $arguments, array $environment = []): Process
{
    $process = new Process(
        [PHP_BINARY, '-d', 'disable_functions=pcntl_signal,pcntl_alarm,pcntl_signal_dispatch', 'artisan', ...$arguments],
        base_path(),
        // The child must use the database of the test that started it (parallel runs use their own).
        ['DB_DATABASE' => (string) config('database.connections.'.config('database.default').'.database'), ...$environment],
    );
    $process->setTimeout(120);
    $process->run();

    return $process;
}

it('runs the scheduler when the host blocks the pcntl signal functions', function (): void {
    $process = runArtisanOnRestrictedHost(['schedule:run']);
    $output = $process->getOutput().$process->getErrorOutput();

    expect($process->getExitCode())->toBe(0, $output)
        ->and($output)->not->toContain('FAIL')
        ->and($output)->not->toContain('undefined function');
});

it('runs the queue worker when the host blocks the pcntl signal functions', function (): void {
    $process = runArtisanOnRestrictedHost(
        ['queue:work', '--stop-when-empty', '--tries=1'],
        ['QUEUE_CONNECTION' => 'database'],
    );
    $output = $process->getOutput().$process->getErrorOutput();

    expect($process->getExitCode())->toBe(0, $output)
        ->and($output)->not->toContain('undefined function');
});
