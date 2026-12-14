import { Link } from '@inertiajs/react';
import { show as contributorRoute } from '@/routes/public/contributors';

type Author = {
    name: string;
    slug: string | null;
};

export function ArticleByline({ authors }: { authors: Author[] }) {
    if (authors.length === 0) {
        return null;
    }

    return (
        <>
            {authors.map((author, index) =>
                author.slug ? (
                    <Link
                        key={`${author.slug}-${index}`}
                        href={contributorRoute({ slug: author.slug })}
                        className="text-base font-bold text-foreground hover:underline"
                    >
                        {author.name}
                    </Link>
                ) : (
                    <span
                        key={`author-${index}`}
                        className="text-base font-bold text-foreground"
                    >
                        {author.name}
                    </span>
                ),
            )}
        </>
    );
}
