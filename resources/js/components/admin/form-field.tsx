import { useState, type ComponentProps, type ReactNode } from 'react';
import { CharCounter, useCharCount } from '@/components/admin/char-counter';
import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { dhakaDateTimeToUtc, utcToDhakaDateTime } from '@/lib/dhaka-datetime';
import { useT } from '@/i18n';

type FieldProps = {
    id: string;
    name: string;
    label: string;
    error?: string;
    hint?: string;
    required?: boolean;
    optional?: boolean;
};

export function FormField({
    id,
    label,
    error,
    hint,
    required,
    optional,
    children,
}: FieldProps & { children: ReactNode }) {
    const { t } = useT();

    return (
        <div className="grid gap-2">
            <Label htmlFor={id}>
                {label}
                {required && (
                    <span className="ml-1 text-destructive" aria-hidden="true">
                        *
                    </span>
                )}
                {optional && (
                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                        ({t('common.optional')})
                    </span>
                )}
            </Label>
            {children}
            {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
            <InputError message={error} className="admin-field-error" />
        </div>
    );
}

type TextFieldProps = FieldProps &
    Omit<ComponentProps<typeof Input>, 'id' | 'name' | 'type'> & {
        type?: ComponentProps<typeof Input>['type'];
    };

export function TextField({
    id,
    name,
    label,
    error,
    hint,
    required,
    optional,
    type = 'text',
    className,
    maxLength,
    onInput,
    ...props
}: TextFieldProps) {
    const counter = useCharCount(props.value, props.defaultValue);

    return (
        <FormField
            id={id}
            name={name}
            label={label}
            error={error}
            hint={hint}
            required={required}
            optional={optional}
        >
            <div className="grid gap-1">
                <Input
                    {...props}
                    id={id}
                    name={name}
                    type={type}
                    required={required}
                    maxLength={maxLength}
                    onInput={(event) => {
                        counter.onInput(event);
                        onInput?.(event);
                    }}
                    aria-invalid={Boolean(error)}
                    className={className}
                />
                {maxLength !== undefined && (
                    <CharCounter count={counter.count} max={maxLength} />
                )}
            </div>
        </FormField>
    );
}

type TextareaFieldProps = FieldProps &
    Omit<ComponentProps<'textarea'>, 'id' | 'name'>;

export function TextareaField({
    id,
    name,
    label,
    error,
    hint,
    required,
    optional,
    className,
    maxLength,
    onInput,
    ...props
}: TextareaFieldProps) {
    const counter = useCharCount(props.value, props.defaultValue);

    return (
        <FormField
            id={id}
            name={name}
            label={label}
            error={error}
            hint={hint}
            required={required}
            optional={optional}
        >
            <div className="grid gap-1">
                <textarea
                    {...props}
                    id={id}
                    name={name}
                    required={required}
                    maxLength={maxLength}
                    onInput={(event) => {
                        counter.onInput(event);
                        onInput?.(event);
                    }}
                    aria-invalid={Boolean(error)}
                    className={cn(
                        'min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive',
                        className,
                    )}
                />
                {maxLength !== undefined && (
                    <CharCounter count={counter.count} max={maxLength} />
                )}
            </div>
        </FormField>
    );
}

export type SelectOption = { value: string; label: string };

type SelectFieldProps = FieldProps &
    Omit<ComponentProps<'select'>, 'id' | 'name' | 'children'> & {
        options: SelectOption[];
        placeholder?: string;
    };

export function SelectField({
    id,
    name,
    label,
    error,
    hint,
    required,
    optional,
    options,
    placeholder,
    className,
    ...props
}: SelectFieldProps) {
    const { t } = useT();
    const emptyOptionLabel = placeholder ?? t('common.message_100d5bb4b3');
    return (
        <FormField
            id={id}
            name={name}
            label={label}
            error={error}
            hint={hint}
            required={required}
            optional={optional}
        >
            <select
                {...props}
                id={id}
                name={name}
                required={required}
                aria-invalid={Boolean(error)}
                className={cn(
                    'h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive',
                    className,
                )}
            >
                <option value="">{emptyOptionLabel}</option>
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </FormField>
    );
}

type MultiSelectFieldProps = Omit<SelectFieldProps, 'multiple' | 'size'> & {
    defaultValue?: string[];
    value?: string[];
};

export function MultiSelectField({
    id,
    name,
    label,
    error,
    hint,
    required,
    optional,
    options,
    defaultValue,
    value,
    className,
    ...props
}: MultiSelectFieldProps) {
    return (
        <FormField
            id={id}
            name={name}
            label={label}
            error={error}
            hint={hint}
            required={required}
            optional={optional}
        >
            <select
                {...props}
                id={id}
                name={name.endsWith('[]') ? name : `${name}[]`}
                multiple
                required={required}
                defaultValue={defaultValue}
                value={value}
                aria-invalid={Boolean(error)}
                className={cn(
                    'min-h-28 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive',
                    className,
                )}
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </FormField>
    );
}

type SwitchFieldProps = FieldProps &
    Omit<ComponentProps<'input'>, 'id' | 'name' | 'type'> & {
        checkedValue?: string;
    };

export function SwitchField({
    id,
    name,
    label,
    error,
    hint,
    required,
    optional,
    checkedValue = '1',
    className,
    ...props
}: SwitchFieldProps) {
    const { t } = useT();

    return (
        <div className="grid gap-2">
            <div className="flex items-center justify-between gap-4">
                <Label htmlFor={id}>
                    {label}
                    {required && (
                        <span
                            className="ml-1 text-destructive"
                            aria-hidden="true"
                        >
                            *
                        </span>
                    )}
                    {optional && (
                        <span className="ml-1 text-xs font-normal text-muted-foreground">
                            ({t('common.optional')})
                        </span>
                    )}
                </Label>
                <span className="relative inline-flex">
                    <input
                        {...props}
                        id={id}
                        name={name}
                        type="checkbox"
                        role="switch"
                        value={checkedValue}
                        required={required}
                        aria-invalid={Boolean(error)}
                        className={cn('peer sr-only', className)}
                    />
                    <span
                        aria-hidden="true"
                        className="pointer-events-none h-6 w-11 rounded-full bg-muted transition-colors peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:opacity-50 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-background after:shadow-sm after:transition-transform peer-checked:after:translate-x-5"
                    />
                </span>
            </div>
            {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
            <InputError message={error} />
        </div>
    );
}

type DateTimeFieldProps = Omit<FieldProps, 'required'> & {
    value?: string | null;
    defaultValue?: string | null;
    onChange?: (utcIso: string | null) => void;
    required?: boolean;
};

export function DateTimeField({
    id,
    name,
    label,
    error,
    hint,
    required,
    optional,
    value,
    defaultValue,
    onChange,
}: DateTimeFieldProps) {
    const { t } = useT();
    const [internalValue, setInternalValue] = useState(
        value ?? defaultValue ?? '',
    );
    const utcValue = value !== undefined ? (value ?? '') : internalValue;

    function updateValue(localValue: string): void {
        const nextValue = dhakaDateTimeToUtc(localValue) ?? '';

        if (value === undefined) {
            setInternalValue(nextValue);
        }

        onChange?.(nextValue || null);
    }

    return (
        <FormField
            id={`${id}-local`}
            name={name}
            label={label}
            error={error}
            hint={hint ?? t('common.message_5b8e76d7a1')}
            required={required}
            optional={optional}
        >
            <Input
                id={`${id}-local`}
                type="datetime-local"
                value={utcToDhakaDateTime(utcValue)}
                onChange={(event) => updateValue(event.currentTarget.value)}
                required={required}
                aria-invalid={Boolean(error)}
            />
            <input type="hidden" name={name} value={utcValue} />
        </FormField>
    );
}
