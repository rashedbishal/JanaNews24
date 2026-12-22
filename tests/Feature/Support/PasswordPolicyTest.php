<?php

use App\Support\PasswordPolicy;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

it('describes the production staff password policy and validates every rule', function (): void {
    app()->detectEnvironment(static fn (): string => 'production');
    $description = PasswordPolicy::describe();

    expect($description)->toBe([
        'minLength' => 12,
        'requireLetters' => true,
        'requireMixedCase' => true,
        'requireNumbers' => true,
        'requireSymbols' => true,
        'uncompromised' => true,
    ]);

    $rule = PasswordPolicy::rules()[2];
    expect($rule)->toBeInstanceOf(Password::class)
        ->and($rule->appliedRules())->toMatchArray([
            'min' => 12,
            'mixedCase' => true,
            'letters' => true,
            'numbers' => true,
            'symbols' => true,
            'uncompromised' => true,
        ]);

    Http::fake([
        'https://api.pwnedpasswords.com/range/*' => Http::response(''),
    ]);

    $cases = [
        ['Abcdefghij1!', null],
        ['Abcdefg1!', 'password'],
        ['123456789012!', 'password'],
        ['abcdefghij1!', 'password'],
        ['ABCDEFGHIJ1!', 'password'],
        ['Abcdefghij!', 'password'],
        ['Abcdefghij1', 'password'],
    ];

    foreach ($cases as [$password, $expectedError]) {
        $validator = Validator::make(
            ['password' => $password, 'password_confirmation' => $password],
            ['password' => PasswordPolicy::rules()],
        );

        if ($expectedError === null) {
            expect($validator->passes())->toBeTrue();
        } else {
            expect($validator->passes())->toBeFalse()
                ->and($validator->errors()->has($expectedError))->toBeTrue();
        }
    }
});

it('fails open when the password breach API is unreachable', function (): void {
    app()->detectEnvironment(static fn (): string => 'production');
    Http::fake([
        'https://api.pwnedpasswords.com/range/*' => Http::failedConnection(),
    ]);

    $password = 'Abcdefghij1!';
    $validator = Validator::make(
        ['password' => $password, 'password_confirmation' => $password],
        ['password' => PasswordPolicy::rules()],
    );

    expect($validator->passes())->toBeTrue();
});
