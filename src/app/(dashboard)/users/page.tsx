import { UserManager, type UserView } from "@/components/admin/user-manager";
import { requireOwner } from "@/lib/admin/current-user";
import { listUsers } from "@/lib/admin/users";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const owner = await requireOwner();
  const users = await listUsers();
  // Never send password hashes to the client.
  const safe: UserView[] = users.map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    status: u.status,
    lastLoginAt: u.lastLoginAt,
    createdAt: u.createdAt,
  }));

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-1">Users</h1>
      <p className="text-dark-muted text-sm mb-6">Admin accounts that can sign in to this dashboard.</p>
      <UserManager users={safe} currentUserId={owner.id} />
    </div>
  );
}
