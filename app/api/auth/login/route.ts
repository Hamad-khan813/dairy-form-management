import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation";
import { createSession } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { audit } from "@/lib/services/audit";
import { z } from "zod";

export async function POST(request: Request) {
  try {
    const input = loginSchema.parse(await request.json());
    const user = await prisma.user.findFirst({ where: { OR: [{ username: input.username }, { phone: input.username }], isDeleted: false } });
    if (!user || !user.isActive || !(await bcrypt.compare(input.password, user.passwordHash))) return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    await createSession(user.id);
    await audit(user.id, "sessions", user.id, "LOGIN", null, { username: user.username });
    return NextResponse.json({ ok: true });
  } catch (error) { return apiError(error); }
}
