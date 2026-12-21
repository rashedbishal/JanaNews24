<?php

use App\Support\PasswordPolicy;
use Illuminate\Support\Facades\Validator;

it('describes the active staff password policy and validates against it', function (): void {
    $description = PasswordPolicy::describe();

    expect($description)->toBe([
        'minLength' => app()->isProduction() ? 12 : 0,
        'requireLetters' => app()->isProduction(),
        'requireMixedCase' => app()->isProduction(),
        'requireNumbers' => app()->isProduction(),
        'requireSymbols' => app()->isProduction(),
        'uncompromised' => app()->isProduction(),
    ]);

    $rules = PasswordPolicy::rules();
    $validator = Validator::make(
        ['password' => 'password', 'password_confirmation' => 'password'],
        ['password' => $rules],
    );

    expect($validator->passes())->toBe(! app()->isProduction());
});
