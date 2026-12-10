export type User = {
    id: number;
    name: string;
    email?: string | null;
    avatar: string | null;
    designation: string | null;
    [key: string]: unknown;
};

export type Auth = {
    user: User | null;
    permissions: string[];
};
