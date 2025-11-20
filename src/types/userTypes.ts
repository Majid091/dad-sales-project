export interface AuthDataType {
    id?: string;
    email: string;
    first_name?: string;
    last_name?: string;
    role?: string;
    password: string
    new_password?: string,
    confirmPassword?: string,
    remember?: boolean
}
export interface UserType {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    role: string;
    password?: string
    new_password?: string,
    confirmPassword?: string
    technician_external_id: string,
    currentPage?: number
    pageSize?: number
    shop_id?: number
}