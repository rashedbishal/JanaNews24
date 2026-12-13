type Correction = {
    id: number;
    correction_note: string;
    previous_text: string | null;
    corrected_text: string | null;
    created_at: string;
};

type Props = {
    corrections: Correction[];
};

export function ArticleCorrections({ corrections }: Props) {
    if (corrections.length === 0) {
        return null;
    }

    return (
        <section
            aria-labelledby="article-corrections-heading"
            className="space-y-3"
        >
            <h2 id="article-corrections-heading" className="text-xl font-bold">
                সংশোধনী
            </h2>
            {corrections.map((correction) => (
                <article
                    key={correction.id}
                    className="space-y-2 rounded-xl border bg-card px-5 py-4"
                >
                    <p>{correction.correction_note}</p>
                    {correction.previous_text && (
                        <p>
                            <span className="font-semibold">আগের তথ্য: </span>
                            <del className="text-muted-foreground">
                                {correction.previous_text}
                            </del>
                        </p>
                    )}
                    {correction.corrected_text && (
                        <p>
                            <span className="font-semibold">সংশোধিত তথ্য: </span>
                            <ins className="font-semibold no-underline">
                                {correction.corrected_text}
                            </ins>
                        </p>
                    )}
                    <time
                        dateTime={correction.created_at}
                        className="block text-sm text-muted-foreground"
                    >
                        {new Date(correction.created_at).toLocaleDateString(
                            'bn-BD',
                            { timeZone: 'Asia/Dhaka', dateStyle: 'long' },
                        )}
                    </time>
                </article>
            ))}
        </section>
    );
}
