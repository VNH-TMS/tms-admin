import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminUser } from "@/lib/api-utils";
import {
  buildInternalSecretHeaders,
  GROUP_SERVICE_URL,
  recordAdminAudit,
} from "@/lib/admin-backend";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  const identity = await getVerifiedAdminUser(request);
  if (!identity) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const groupId = params.id;
  if (!groupId) {
    return NextResponse.json({ error: "Thiếu mã nhóm" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const newOwnerId = String(body.newOwnerId || "").trim();
    const newOwnerUsername = String(body.newOwnerUsername || "").trim();

    if (!newOwnerId) {
      return NextResponse.json(
        { error: "Vui lòng chọn người nhận quyền Trưởng nhóm mới" },
        { status: 400 },
      );
    }

    const res = await fetch(
      `${GROUP_SERVICE_URL}/groups/admin/${groupId}/assign-owner`,
      {
        method: "POST",
        headers: buildInternalSecretHeaders(identity),
        body: JSON.stringify({
          newOwnerId,
          newOwnerUsername: newOwnerUsername || undefined,
          adminActorId: identity.sub,
        }),
      },
    );

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            data.message ||
            data.error ||
            `Không thể gán Trưởng nhóm mới (${res.status})`,
        },
        { status: res.status },
      );
    }

    await recordAdminAudit(identity, {
      action: "GROUP_OWNER_RESCUED",
      targetType: "group",
      targetId: groupId,
      targetLabel: data.groupName || groupId,
      details: `Chỉ định Trưởng nhóm mới: @${newOwnerUsername || newOwnerId}`,
    });

    return NextResponse.json({
      success: true,
      ...data,
    });
  } catch (error) {
    console.error("Error assigning group owner:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Không thể chuyển quyền Trưởng nhóm",
      },
      { status: 500 },
    );
  }
}
