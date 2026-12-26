import type { ReactNode } from 'react';

type Props = {
    children: ReactNode;
};

export function AdminPageTransition({ children }: Props) {
    return <div data-admin-page-transition>{children}</div>;
}
