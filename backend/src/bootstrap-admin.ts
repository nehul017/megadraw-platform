import { z } from "zod";
import { connectDatabase, disconnectDatabase } from "./config/database";
import { User } from "./models/user.model";
import { Session } from "./models/session.model";
import { AuditLog } from "./models/audit-log.model";

// Run once, offline, with operator access to the deployment. This is not an API.
async function bootstrap() {
  const email = z.email().parse(process.env.BOOTSTRAP_ADMIN_EMAIL).toLowerCase();
  await connectDatabase();
  if (await User.exists({ role: "super_admin", isActive: true })) {
    throw new Error("An active super administrator already exists.");
  }
  const user = await User.findOne({email, isActive:true, emailVerified:true, role:"user"});
  if (!user) throw new Error("Register and verify a member first.");
  await Session.updateMany({userId:user._id, revokedAt:null},{$set:{revokedAt:new Date()}});
  await AuditLog.create({action:"admin.bootstrap",entityType:"user",entityId:user.id});
  const result=await User.updateOne({_id:user._id,role:"user",emailVerified:true,isActive:true},
    {$set:{role:"super_admin"}});
  if (!result.modifiedCount) throw new Error("Account state changed.");
  console.log("Super administrator created. Log in again to continue.");
}
void bootstrap().catch(()=>{
  console.error("Bootstrap refused. Check the email, account verification, database and existing staff.");
  process.exitCode=1;
}).finally(disconnectDatabase);
