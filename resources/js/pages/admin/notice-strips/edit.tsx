import { NoticeStripForm } from '@/components/admin/notice-strip-form';
import { update } from '@/routes/admin/notice-strips';
import type { NoticeSpeedValue, NoticeStripDocument } from '@/types/public';

type NoticeStrip = {
    id: number;
    message_json: NoticeStripDocument;
    speed: NoticeSpeedValue;
    is_active: boolean;
    starts_at: string | null;
    ends_at: string | null;
};

export default function EditNoticeStrip({
    noticeStrip,
    speeds,
}: {
    noticeStrip: NoticeStrip;
    speeds: { value: NoticeSpeedValue; pixels_per_second: number }[];
}) {
    return (
        <NoticeStripForm
            noticeStrip={noticeStrip}
            speeds={speeds}
            submitUrl={update.url({ noticeStrip: noticeStrip.id })}
            method="put"
        />
    );
}
