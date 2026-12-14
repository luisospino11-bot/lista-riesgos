// Diagnóstico sin datos personales (el repositorio es público)
const admin = require("firebase-admin");
admin.initializeApp({projectId: "lista-riesgos"});
const db = admin.firestore();
const ini = (n) => String(n || "").split(/\s+/).map((p) => p[0] || "").join("").toUpperCase();
(async () => {
  const users = await db.collection("users").get();
  const toks = await db.collection("tokens").get();
  const cnt = {};
  toks.forEach((t) => { const u = t.data().uid; cnt[u] = (cnt[u] || 0) + 1; });
  console.log("USUARIOS:", users.size, "TOKENS:", toks.size);
  users.forEach((u) => { const d = u.data(); console.log(`  ${u.id.slice(0, 5)} ${ini(d.nombre)} rol=${d.rol} aprobado=${d.aprobado} notificaciones=${cnt[u.id] || 0}`); });
  const ls = await db.collection("listas").orderBy("creado", "desc").limit(6).get();
  console.log("ULTIMAS LISTAS:");
  ls.forEach((l) => { const d = l.data(); console.log(`  ${l.id.slice(0, 5)} estado=${d.estado} tecnico=${d.tecnicoUid.slice(0, 5)} supervisor=${d.supervisorUid.slice(0, 5)} tokensSupervisor=${cnt[d.supervisorUid] || 0} creado=${d.creado && d.creado.toDate().toISOString()}`); });
  process.exit(0);
})().catch((e) => { console.error("ERROR", e.message); process.exit(1); });
