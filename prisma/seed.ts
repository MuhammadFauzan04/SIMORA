import "dotenv/config";
import { db } from "./db";
import { hashPassword } from "../src/lib/password";

async function main() {
  await db.orm.public.User.create({
    email: "pengguna@pln.co.id",
    username: "pengguna",
    name: "Pengguna UP3 Talo",
    password: hashPassword("Pengguna123"),
    role: "Pengguna",
  });
  console.log("User demo berhasil dibuat.");
}

main().finally(() => db.close());
