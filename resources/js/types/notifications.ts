export type NotificationItem = {
    id: string;
    title: string;
    message: string;
    url: string | null;
    read: boolean;
    type: string;
    created_at: string;
};

export type NotificationSummary = {
    unread_count: number;
    latest: Pick<
        NotificationItem,
        'id' | 'title' | 'message' | 'url' | 'type' | 'created_at'
    >[];
};
