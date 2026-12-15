export function normalizeReaderCode(value: string): string {
    const ascii = value.replace(/[০-৯]/g, (digit) =>
        String('০১২৩৪৫৬৭৮৯'.indexOf(digit)),
    );

    return ascii.replace(/\D/g, '').slice(0, 6);
}
