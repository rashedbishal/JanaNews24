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

type Props = {
    articleId: number;
};

export function ArticleCorrectionForm({ articleId }: Props) {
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
                    toast.success('সংশোধনী নথিভুক্ত হয়েছে।');
                },
                onFinish: () => setProcessing(false),
            },
        );
    }

    return (
        <>
            <Button variant="outline" onClick={() => setOpen(true)}>
                সংশোধনী যোগ করুন
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>সংশোধনী নথিভুক্ত করুন</DialogTitle>
                        <DialogDescription>
                            সংশোধনীটি append-only রেকর্ড হিসেবে সংরক্ষিত হবে।
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <TextareaField
                            id="correction-note"
                            name="correction_note"
                            label="সংশোধনের বিবরণ"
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
                            label="আগের লেখা"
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
                            label="সংশোধিত লেখা"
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
                            label="পাঠকের জন্য প্রকাশ করুন"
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
                            বাতিল
                        </Button>
                        <Button
                            onClick={submit}
                            disabled={processing || note.trim() === ''}
                        >
                            {processing ? 'সংরক্ষণ হচ্ছে…' : 'সংশোধনী সংরক্ষণ'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
