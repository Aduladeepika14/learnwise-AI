import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import DashboardClient from "./ui";
export default async function DashboardPage(){const user=await getSession();if(!user)redirect("/login");return <DashboardClient user={user}/>;}
