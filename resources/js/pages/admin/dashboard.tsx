import { Head } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function Dashboard() {
    return (
        <>
            <Head title="ড্যাশবোর্ড" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold">নিউজরুম ড্যাশবোর্ড</h1>
                    <p className="mt-1 text-muted-foreground">
                        সম্পাদকীয় ব্যবস্থাপনার সারসংক্ষেপ এখানে দেখা যাবে।
                    </p>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle>স্বাগতম</CardTitle>
                    </CardHeader>
                    <CardContent className="text-muted-foreground">
                        নিউজরুমের কাজ শুরু করতে বাম পাশের মেনু ব্যবহার করুন।
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
