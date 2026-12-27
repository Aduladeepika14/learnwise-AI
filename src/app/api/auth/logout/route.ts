import { NextResponse } from "next/server";
import { cookies } from "next/headers";
export async function POST(){(await cookies()).delete("lw_session");return NextResponse.json({ok:true});}
