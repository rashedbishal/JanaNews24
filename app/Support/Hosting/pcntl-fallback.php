<?php

/*
|--------------------------------------------------------------------------
| Fallback for hosts that load pcntl but block its signal functions
|--------------------------------------------------------------------------
|
| Shared hosts such as Hostinger keep the pcntl extension loaded but list
| pcntl_signal() and pcntl_alarm() in disable_functions. Laravel's scheduler and
| queue worker only check that the extension is loaded, so they then call the
| blocked functions and crash (the scheduler also leaves its overlap lock behind).
|
| Both functions only react to signals (Ctrl-C) and time out stuck jobs, neither
| of which matters for a cron-driven run, so do-nothing versions are defined, and
| only when the real ones are unavailable. A host that allows them is unaffected.
|
*/

if (extension_loaded('pcntl') && ! function_exists('pcntl_signal')) {
    function pcntl_signal(int $signal, callable|int $handler, bool $restart_syscalls = true): bool
    {
        return true;
    }
}

if (extension_loaded('pcntl') && ! function_exists('pcntl_alarm')) {
    function pcntl_alarm(int $seconds): int
    {
        return 0;
    }
}

if (extension_loaded('pcntl') && ! function_exists('pcntl_signal_dispatch')) {
    function pcntl_signal_dispatch(): bool
    {
        return true;
    }
}

/*
| When a job times out the worker stops itself with posix_kill(getmypid(), SIGKILL).
| Both are blocked on such hosts; without them it simply exits. getmypid() is only
| replaced together with posix_kill(), so a fallback pid can never reach a real kill.
*/
if (extension_loaded('posix') && ! function_exists('posix_kill') && ! function_exists('getmypid')) {
    function posix_kill(int $process_id, int $signal): bool
    {
        return false;
    }

    function getmypid(): false
    {
        return false;
    }
}
