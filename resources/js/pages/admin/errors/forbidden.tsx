import { AdminStatusPage } from '@/pages/admin/errors/status-page';

type Props = {
    message: string;
};

export default function Forbidden({ message }: Props) {
    return <AdminStatusPage status={403} description={message} />;
}
