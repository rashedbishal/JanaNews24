<?php

namespace App\Support;

use Illuminate\Validation\Rules\Password;

class PasswordPolicy
{
    /**
     * @return array<int, mixed>
     */
    public static function rules(): array
    {
        return ['required', 'string', Password::default(), 'confirmed'];
    }

    /**
     * @return array{minLength:int,requireLetters:bool,requireMixedCase:bool,requireNumbers:bool,requireSymbols:bool,uncompromised:bool}
     */
    public static function describe(): array
    {
        $production = app()->isProduction();

        return [
            'minLength' => $production ? 12 : 0,
            'requireLetters' => $production,
            'requireMixedCase' => $production,
            'requireNumbers' => $production,
            'requireSymbols' => $production,
            'uncompromised' => $production,
        ];
    }
}
