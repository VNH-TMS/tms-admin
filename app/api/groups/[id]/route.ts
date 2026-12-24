import { NextRequest, NextResponse } from "next/server";
import { getVerifiedAdminUser } from "@/lib/api-utils";
import {
  buildInternalSecretHeaders,
  GROUP_SERVICE_URL,
  recordAdminAudit,
} from "@/lib/admin-backend";

export async function DELETE(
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
    const res = await fetch(`${GROUP_SERVICE_URL}/groups/admin/${groupId}`, {
      method: "DELETE",
      headers: buildInternalSecretHeaders(identity),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        {
          error:
            data.message || data.error || `Không thể xóa nhóm (${res.status})`,
        },
        { status: res.status },
      );
    }

    await recordAdminAudit(identity, {
      action: "GROUP_DELETED",
      targetType: "group",
      targetId: groupId,
      targetLabel: data.groupName || groupId,
      details: "Quản trị viên xóa mềm nhóm làm việc khỏi hệ thống",
    });

    return NextResponse.json({
      success: true,
      ...data,
    });
  } catch (error) {
    console.error("Error deleting group:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Không thể xóa nhóm làm việc",
      },
      { status: 500 },
    );
  }
}
