/* Who can do what in the admin dashboard.
   The GitHub repo owner is always a Super admin. Everyone else is listed in
   content/users.json with a role, which the Super admin manages under Users. */
export const ROLES = {
  superadmin: { label: "Super admin", about: "Everything, including adding users and changing roles." },
  admin: { label: "Admin", about: "Books, blog, Today’s idea and site settings. Can publish, hide and delete." },
  editor: { label: "Editor", about: "Adds and edits book details and covers. New books stay hidden until an admin makes them live." }
};

const PERMS = {
  superadmin: ["books", "books.status", "books.delete", "blog", "daily", "settings", "users"],
  admin: ["books", "books.status", "books.delete", "blog", "daily", "settings"],
  editor: ["books"]
};
export const can = (role, perm) => !!(PERMS[role] && PERMS[role].includes(perm));

export function roleFor(login, users, owner) {
  if (!login) return null;
  const l = login.toLowerCase();
  if (owner && l === owner.toLowerCase()) return "superadmin";
  const u = users.find(x => String(x.github || "").toLowerCase() === l);
  return u && ROLES[u.role] ? u.role : null;
}
