import { Check, Circle, X } from 'lucide-react';
import { useT } from '@/i18n';

export type PasswordRules = {
    minLength: number;
    requireLetters: boolean;
    requireMixedCase: boolean;
    requireNumbers: boolean;
    requireSymbols: boolean;
    uncompromised: boolean;
};

type Props = {
    password: string;
    rules: PasswordRules;
};

export function PasswordRulesChecklist({ password, rules }: Props) {
    const { t } = useT();

    const checks = [
        rules.minLength > 0
            ? {
                  key: 'passwordRules.minLength',
                  pass: password.length >= rules.minLength,
                  label: t('passwordRules.minLength').replace(
                      '{count}',
                      String(rules.minLength),
                  ),
              }
            : null,
        rules.requireLetters
            ? {
                  key: 'passwordRules.requireLetters',
                  pass: /[A-Za-z\u0980-\u09FF]/.test(password),
                  label: t('passwordRules.requireLetters'),
              }
            : null,
        rules.requireMixedCase
            ? {
                  key: 'passwordRules.requireMixedCase',
                  pass: /[a-z]/.test(password) && /[A-Z]/.test(password),
                  label: t('passwordRules.requireMixedCase'),
              }
            : null,
        rules.requireNumbers
            ? {
                  key: 'passwordRules.requireNumbers',
                  pass: /\d/.test(password),
                  label: t('passwordRules.requireNumbers'),
              }
            : null,
        rules.requireSymbols
            ? {
                  key: 'passwordRules.requireSymbols',
                  pass: /[^A-Za-z0-9\s]/.test(password),
                  label: t('passwordRules.requireSymbols'),
              }
            : null,
        rules.uncompromised
            ? {
                  key: 'passwordRules.uncompromised',
                  pass: true,
                  label: t('passwordRules.uncompromised'),
              }
            : null,
    ].filter((check): check is NonNullable<typeof check> => check !== null);

    return (
        <ul data-admin-password-rules className="space-y-1 text-sm">
            {checks.map((check) => (
                <li
                    key={check.key}
                    data-state={
                        password === ''
                            ? 'neutral'
                            : check.pass
                              ? 'satisfied'
                              : 'unsatisfied'
                    }
                >
                    {password === '' ? (
                        <Circle aria-hidden="true" />
                    ) : check.pass ? (
                        <Check aria-hidden="true" />
                    ) : (
                        <X aria-hidden="true" />
                    )}
                    {check.label}
                </li>
            ))}
        </ul>
    );
}
