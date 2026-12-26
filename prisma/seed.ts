import "dotenv/config";
import { db } from "./db";
import { hashPassword } from "../src/lib/password";

async function main() {
  const role = await db.orm.public.Role
    .where({ code: "USER" })
    .first();
  if (!role) {
    throw new Error("Role USER belum tersedia.");
  }

  await db.orm.public.User.create({
    email: "pengguna@pln.co.id",
    username: "pengguna",
    name: "Pengguna UP3 Talo",
    password: hashPassword("Pengguna123"),
    roleId: role.id,
  });
  console.log("User demo berhasil dibuat.");
}

main().finally(() => db.close());
