import { useState } from "react";
import { Icon } from "../ui";
import { Field, Text, Select, Section } from "./fields";
import { ROLES } from "../../lib/admin/roles";

export function UsersAdmin({ ctx }) {
  const { content, toast, save, backend, owner, user } = ctx;
  const users = content.users;
  const [login, setLogin] = useState("");
  const [role, setRole] = useState("editor");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null);

  const write = (next, msg) => save([{ path: "content/users.json", json: next }], msg);
  const add = async () => {
    const l = login.trim().replace(/^@/, "");
    if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(l)) { toast("Enter a valid GitHub username."); return; }
    if (l.toLowerCase() === (owner || "").toLowerCase() || users.some(u => u.github.toLowerCase() === l.toLowerCase())) { toast("That person already has access."); return; }
    setBusy(true);
    try {
      await backend.invite(l);
      await write([...users, { github: l, role, added: new Date().toISOString().slice(0, 10), addedBy: user.login }], "Add " + ROLES[role].label + ": " + l);
      setLogin("");
      toast(backend.kind === "github" ? "Invited " + l + ". They must accept the email invite from GitHub before signing in." : "Added " + l + ".");
    } catch (e) { toast(e.message); }
    setBusy(false);
  };
  const change = async (l, r) => {
    setBusy(true);
    try { await write(users.map(u => u.github === l ? { ...u, role: r } : u), "Change role: " + l + " → " + ROLES[r].label); toast("Role updated."); }
    catch (e) { toast(e.message); }
    setBusy(false);
  };
  const remove = async l => {
    setBusy(true);
    try { await backend.uninvite(l); await write(users.filter(u => u.github !== l), "Remove user: " + l); toast(l + " no longer has access."); setRemoving(null); }
    catch (e) { toast(e.message); }
    setBusy(false);
  };

  return <div>
    <div className="ahead"><div><h1>Users</h1><p className="muted">Who can sign in to this dashboard, and what they can do.</p></div></div>
    <div className="roles">{Object.entries(ROLES).map(([k, r]) => <div key={k} className="card"><b>{r.label}</b><p className="small muted" style={{ margin: "4px 0 0" }}>{r.about}</p></div>)}</div>

    <Section title="Add a user">
      <div className="agrid" style={{ alignItems: "end" }}>
        <Field label="GitHub username" hint="They need a free GitHub account. GitHub emails them an invite to accept."><Text value={login} onChange={setLogin} placeholder="e.g. ralson-dev" onKeyDown={e => e.key === "Enter" && add()} /></Field>
        <Field label="Role"><Select value={role} onChange={setRole} options={[["editor", "Editor"], ["admin", "Admin"], ["superadmin", "Super admin"]]} /></Field>
      </div>
      <button className="abtn primary" onClick={add} disabled={busy}><Icon name="plus" />{busy ? "Adding…" : "Add user"}</button>
    </Section>

    <Section title={"People with access (" + (users.length + 1) + ")"}>
      <div className="alist">
        <div className="arow static"><div className="avatar">{(owner || "?").charAt(0).toUpperCase()}</div>
          <div className="arow-main"><b>{owner}</b><span className="small muted">Repository owner · always Super admin</span></div>
          <span className="abadge s-available">Super admin</span></div>
        {users.map(u => <div key={u.github} className="arow static">
          <div className="avatar">{u.github.charAt(0).toUpperCase()}</div>
          <div className="arow-main"><b>{u.github}{u.github.toLowerCase() === user.login.toLowerCase() ? " (you)" : ""}</b><span className="small muted">{u.added ? "Added " + u.added + (u.addedBy ? " by " + u.addedBy : "") : ""}</span></div>
          <select className="ai" style={{ width: "auto" }} value={u.role} disabled={busy} onChange={e => change(u.github, e.target.value)} aria-label={"Role for " + u.github}>
            {Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{r.label}</option>)}
          </select>
          {removing === u.github
            ? <><button className="abtn danger sm" onClick={() => remove(u.github)} disabled={busy}>Remove</button><button className="abtn ghost sm" onClick={() => setRemoving(null)}>Cancel</button></>
            : <button className="iconbtn sm" onClick={() => setRemoving(u.github)} aria-label={"Remove " + u.github}><Icon name="trash" /></button>}
        </div>)}
      </div>
    </Section>
    {backend.kind === "github" && <p className="af-hint">On a free private GitHub repo, the roles are enforced by this dashboard. Anyone you add can technically edit the repo on GitHub itself, so add only people you trust.</p>}
  </div>;
}
