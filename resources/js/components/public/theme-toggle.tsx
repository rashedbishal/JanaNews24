import { useAppearance } from '@/hooks/use-appearance';

/**
 * Both labels are rendered and CSS picks one, so server and client markup match
 * whatever the reader's theme is.
 */
export function ThemeToggle() {
    const { updateAppearance } = useAppearance();

    function toggle(): void {
        const isDark = document.documentElement.classList.contains('dark');

        updateAppearance(isDark ? 'light' : 'dark');
    }

    return (
        <button
            type="button"
            onClick={toggle}
            className="min-h-8 rounded-full border px-3.5 text-foreground hover:text-primary"
        >
            <span className="dark:hidden">রাতের পাঠ</span>
            <span className="hidden dark:inline">দিনের আলো</span>
        </button>
    );
}
