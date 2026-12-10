import { Form, Head } from '@inertiajs/react';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { logout } from '@/routes';
import { send } from '@/routes/verification';

export default function VerifyEmail({ status }: { status?: string }) {
    return (
        <>
            <Head title="ইমেইল যাচাই" />
            {status === 'verification-link-sent' && (
                <p className="text-center text-sm font-medium text-green-600">
                    আপনার ইমেইলে নতুন যাচাইকরণ লিংক পাঠানো হয়েছে।
                </p>
            )}
            <Form {...send.form()} className="space-y-6 text-center">
                {({ processing }) => (
                    <>
                        <p className="text-sm text-muted-foreground">
                            ইমেইলে পাঠানো লিংকে ক্লিক করে আপনার ঠিকানা যাচাই করুন।
                        </p>
                        <Button disabled={processing} variant="secondary">
                            {processing && <Spinner />}
                            যাচাইকরণ ইমেইল আবার পাঠান
                        </Button>
                        <TextLink
                            href={logout()}
                            className="mx-auto block text-sm"
                        >
                            লগআউট
                        </TextLink>
                    </>
                )}
            </Form>
        </>
    );
}

VerifyEmail.layout = {
    title: 'ইমেইল যাচাই',
    description: 'নিউজরুমে প্রবেশের আগে আপনার ইমেইল ঠিকানা যাচাই করুন।',
};
