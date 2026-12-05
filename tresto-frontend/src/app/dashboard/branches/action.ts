"use server";

import type Branch from "@/models/branch-model";
import serverFetch from "@/api/server-client";
import { runAction } from "@/helpers/api-error-message";
import type { ActionResult } from "@/helpers/action-result";

const BRANCH_FIELDS = { name: "اسم الفرع", address: "عنوان الفرع" };

export type CreateBranchData = {
  name: string;
  address: string;
};

export type UpdateBranchData = {
  name: string;
  address: string;
};


export async function getBranchesAction() {
  const response = await serverFetch<Branch[]>(
    `/branches`,
  );

  return response;
}

export async function createBranchAction(
  data: CreateBranchData,
): Promise<ActionResult<Branch>> {
  return runAction(
    () => serverFetch<Branch>("/branches", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    { fields: BRANCH_FIELDS },
  );
}

export async function updateBranchAction(
  branchId: string,
  data: UpdateBranchData,
): Promise<ActionResult<Branch>> {
  return runAction(
    () => serverFetch<Branch>(`/branches/${branchId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
    { fields: BRANCH_FIELDS, notFound: "هذا الفرع لم يعد موجوداً. حدّث الصفحة." },
  );
}

/** Delivery on/off for one branch; sends only the flag. */
export async function updateBranchDeliveryAction(
  branchId: string,
  deliveryAvailable: boolean,
): Promise<void> {
  await serverFetch(`/branches/${branchId}/delivery-availability`, {
    method: "PATCH",
    body: JSON.stringify({ delivery_available: deliveryAvailable }),
  });
}

/** Delivery on/off for every branch of the restaurant at once. */
export async function updateAllBranchesDeliveryAction(
  deliveryAvailable: boolean,
): Promise<void> {
  await serverFetch(`/branches/delivery-availability`, {
    method: "PATCH",
    body: JSON.stringify({ delivery_available: deliveryAvailable }),
  });
}

export async function deleteBranchAction(
  branchId: string,
): Promise<ActionResult> {
  return runAction(
    async () => {
      await serverFetch(`/branches/${branchId}`, { method: "DELETE" });
      return null;
    },
    { notFound: "هذا الفرع لم يعد موجوداً. حدّث الصفحة." },
  );
}