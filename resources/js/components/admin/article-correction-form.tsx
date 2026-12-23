import { useState } from 'react';
import { router } from '@inertiajs/react';
import { toast } from 'sonner';
import { store } from '@/routes/admin/articles/corrections';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { SwitchField, TextareaField } from '@/components/admin/form-field';
import { useT } from '@/i18n';

type Props = {
    articleId: number;
};

export function ArticleCorrectionForm({ articleId }: Props) {
    const { t } = useT();
    const [open, setOpen] = useState(false);
    const [note, setNote] = useState('');
    const [previousText, setPreviousText] = useState('');
    const [correctedText, setCorrectedText] = useState('');
    const [isPublic, setIsPublic] = useState(true);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    function submit(): void {
        setProcessing(true);
        setErrors({});
        router.post(
            store.url({ article: articleId }),
            {
                correction_note: note,
                previous_text: previousText || null,
                corrected_text: correctedText || null,
                is_public: isPublic,
            },
            {
                preserveScroll: true,
                onError: setErrors,
                onSuccess: () => {
                    setOpen(false);
                    setNote('');
                    setPreviousText('');
                    setCorrectedText('');
                    toast.success(t('articles.message_60b94d0a88'));
                },
                onFinish: () => setProcessing(false),
            },
        );
    }

    return (
        <>
            <Button variant="outline" onClick={() => setOpen(true)}>
                {t('articles.message_ba7e14f0aa')}
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent
                    closeLabel={t('common.close')}
                    className="admin-article-dialog"
                >
                    <DialogHeader>
                        <DialogTitle>
                            {t('articles.message_a12c738f1a')}
                        </DialogTitle>
                        <DialogDescription>
                            {t('articles.message_58ed7290a5')}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <TextareaField
                            id="correction-note"
                            name="correction_note"
                            label={t('articles.message_e03a17f4c8')}
                            maxLength={1000}
                            value={note}
                            onChange={(event) =>
                                setNote(event.currentTarget.value)
                            }
                            error={errors.correction_note}
                            rows={3}
                            required
                        />
                        <TextareaField
                            id="previous-text"
                            name="previous_text"
                            label={t('articles.message_a97284c0da')}
                            maxLength={2000}
                            value={previousText}
                            onChange={(event) =>
                                setPreviousText(event.currentTarget.value)
                            }
                            error={errors.previous_text}
                            rows={2}
                        />
                        <TextareaField
                            id="corrected-text"
                            name="corrected_text"
                            label={t('articles.message_9a88ebac96')}
                            maxLength={2000}
                            value={correctedText}
                            onChange={(event) =>
                                setCorrectedText(event.currentTarget.value)
                            }
                            error={errors.corrected_text}
                            rows={2}
                        />
                        <SwitchField
                            id="correction-public"
                            name="is_public"
                            label={t('articles.message_ca5faeb892')}
                            checked={isPublic}
                            onChange={(event) =>
                                setIsPublic(event.currentTarget.checked)
                            }
                        />
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setOpen(false)}
                            disabled={processing}
                        >
                            {t('articles.message_6dd8610b8c')}
                        </Button>
                        <Button
                            onClick={submit}
                            disabled={processing || note.trim() === ''}
                        >
                            {processing
                                ? t('articles.message_aad59490b0')
                                : t('articles.message_bbc49aabee')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
