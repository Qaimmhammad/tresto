"use server";

import User from "@/models/user-model";
import serverFetch from "@/api/server-client";
import Branch from "@/models/branch-model";
import { runAction } from "@/helpers/api-error-message";
import type { ActionResult } from "@/helpers/action-result";

const USER_FIELDS = {
  name: "الإسم",
  user_name: "اسم المستخدم",
  password: "كلمة المرور",
  role: "الصلاحية",
  branch_id: "الفرع",
};
const USER_NOT_FOUND = "هذا المستخدم لم يعد موجوداً. حدّث الصفحة.";

export type CreateUserData = {
  name: string;
  user_name: string;
  role: "admin" | "branch_manager" | "employee";
  branch_id: string | null;
  password:string
};

export type UpdateUserData = {
  name: string;
  userName: string;
  role: "admin" | "branch_manager" | "employee";
  branchId: string | null;
  password?: string
};

type UsersResponse = {
  data: User[];
};

export async function getUsersAction(): Promise<User[]> {
  const response = await serverFetch<UsersResponse>("/users/all");

  return response.data;
}

export async function createUserAction(
  data: CreateUserData,
): Promise<ActionResult<User>> {
  return runAction(
    () => serverFetch<User>("/users", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    { fields: USER_FIELDS },
  );
}

export async function updateUserAction(
  id: string,
  data: UpdateUserData,
): Promise<ActionResult<User>> {
  return runAction(
    () => serverFetch<User>(`/users/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        name: data.name,
        user_name: data.userName,
        role: data.role,
        branch_id: data.branchId,
        ...(data.password
          ? { password: data.password }
          : {}),
      }),
    }),
    { fields: USER_FIELDS, notFound: USER_NOT_FOUND },
  );
}

export async function deleteUserAction(id: string): Promise<ActionResult> {
  return runAction(async () => {
    await serverFetch(`/users/${id}`, { method: "DELETE" });
    return null;
  }, { notFound: USER_NOT_FOUND });
}

export async function getBranchesAction(): Promise<any> {
  const response: any = await serverFetch("/branches");
  return response;
}