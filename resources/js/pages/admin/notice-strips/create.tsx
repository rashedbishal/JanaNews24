import { NoticeStripForm } from '@/components/admin/notice-strip-form';
import { store } from '@/routes/admin/notice-strips';
import type { NoticeSpeedValue } from '@/types/public';

export default function CreateNoticeStrip({
    speeds,
}: {
    speeds: { value: NoticeSpeedValue; pixels_per_second: number }[];
}) {
    return (
        <NoticeStripForm
            noticeStrip={null}
            speeds={speeds}
            submitUrl={store.url()}
            method="post"
        />
    );
}
