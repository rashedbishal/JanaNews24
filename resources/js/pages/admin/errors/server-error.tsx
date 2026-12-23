import { AdminStatusPage } from '@/pages/admin/errors/status-page';

export default function ServerError() {
    return <AdminStatusPage status={500} />;
}
