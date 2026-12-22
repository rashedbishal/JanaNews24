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
    role?: 'super_admin' | 'admin' | null;
    permissions?: string[];
};

export type LoginBackground = {
    url: string;
    srcset: string | null;
    width: number | null;
    height: number | null;
    focalX: number;
    focalY: number;
    zoom: number;
    isDefault: boolean;
};
