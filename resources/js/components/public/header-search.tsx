import {
    useEffect,
    useRef,
    useState,
    type FormEvent,
    type KeyboardEvent,
} from 'react';
import { router } from '@inertiajs/react';
import { search as searchRoute } from '@/routes/public';
import { suggestions as suggestionsRoute } from '@/routes/public/search';

type Suggestion = { id: number; title: string; url: string };
type HeaderSearchProps = { id: string };

const MIN_CHARACTERS = 2;
const DELAY_MS = 200;

/** Search box with headlines suggested under it while the reader types. */
export function HeaderSearch({ id }: HeaderSearchProps) {
    const listId = `${id}-list`;
    const [query, setQuery] = useState('');
    const [items, setItems] = useState<Suggestion[]>([]);
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const root = useRef<HTMLFormElement>(null);

    useEffect(() => {
        const text = query.trim();

        if (Array.from(text).length < MIN_CHARACTERS) {
            setItems([]);

            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(() => {
            fetch(suggestionsRoute.url({ query: { q: text } }), {
                headers: { Accept: 'application/json' },
                signal: controller.signal,
            })
                .then((response) =>
                    response.ok ? response.json() : { data: [] },
                )
                .then((body: { data: Suggestion[] }) => {
                    setItems(body.data);
                    setActive(-1);
                    setOpen(true);
                })
                // Suggestions are a convenience: a failed request just shows none.
                .catch(() => undefined);
        }, DELAY_MS);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    useEffect(() => {
        function onPointerDown(event: PointerEvent) {
            if (!root.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        }

        document.addEventListener('pointerdown', onPointerDown);

        return () => document.removeEventListener('pointerdown', onPointerDown);
    }, []);

    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        const chosen = active >= 0 ? items[active] : undefined;

        setOpen(false);

        if (chosen) {
            router.visit(chosen.url);

            return;
        }

        const text = query.trim();

        if (text !== '') {
            router.get(searchRoute.url(), { q: text });
        }
    }

    function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
        if (event.key === 'Escape') {
            // A search box empties itself on Escape. With the list open, the
            // first press only closes the list; the next one clears the text.
            if (open && items.length > 0) {
                event.preventDefault();
            }

            setOpen(false);
            setActive(-1);
        } else if (
            (event.key === 'ArrowDown' || event.key === 'ArrowUp') &&
            items.length > 0
        ) {
            event.preventDefault();
            setOpen(true);
            const step = event.key === 'ArrowDown' ? 1 : -1;
            setActive((current) => {
                const next = current + step;

                return next < -1
                    ? items.length - 1
                    : next >= items.length
                      ? -1
                      : next;
            });
        }
    }

    const showList = open && items.length > 0;

    return (
        <form
            ref={root}
            role="search"
            action={searchRoute.url()}
            onSubmit={submit}
            className="relative flex gap-2"
        >
            <input
                type="search"
                name="q"
                required
                maxLength={100}
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                onFocus={() => setOpen(true)}
                onKeyDown={onKeyDown}
                role="combobox"
                aria-expanded={showList}
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={
                    showList && active >= 0 ? `${id}-${active}` : undefined
                }
                autoComplete="off"
                aria-label="সংবাদ খুঁজুন"
                placeholder="বিষয় বা শিরোনাম খুঁজুন"
                className="h-11 w-full min-w-0 rounded-lg border bg-card px-3.5 text-sm lg:w-64"
            />
            <button
                type="submit"
                className="h-11 shrink-0 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
                খুঁজুন
            </button>
            <ul
                id={listId}
                role="listbox"
                aria-label="প্রস্তাবিত সংবাদ"
                hidden={!showList}
                className="absolute top-full left-0 z-50 mt-1 max-h-80 w-full min-w-64 overflow-y-auto rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg lg:w-96"
            >
                {items.map((item, index) => (
                    <li
                        key={item.id}
                        id={`${id}-${index}`}
                        role="option"
                        aria-selected={index === active}
                        // Keeps focus in the input, so the click still lands.
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => {
                            setOpen(false);
                            router.visit(item.url);
                        }}
                        className={`cursor-pointer rounded-md px-3 py-2 text-sm leading-snug [overflow-wrap:anywhere] ${
                            index === active
                                ? 'bg-accent text-accent-foreground'
                                : 'hover:bg-accent/60'
                        }`}
                    >
                        {item.title}
                    </li>
                ))}
            </ul>
        </form>
    );
}
