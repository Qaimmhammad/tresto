


export type UserRole = 
| "admin"
| "branch_manager"
| "employee"

type User = {
    id: string,
    name: string,
    userName: string,
    role: UserRole,
    restaurantId: string,
    // Raw column from GET /user; null for restaurant admins (not tied to a branch).
    branch_id: string | null,
    // Optional contact details; the email is what a forgotten password is reset with.
    email: string | null,
    phone: string | null,
    createdAt: string, 
    updatedAt: string,
    branch: {
        branchId: string,
        name: string
    } 
}

export default User ; 