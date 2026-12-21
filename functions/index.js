/* Notificaciones push de la app de Análisis de Riesgos */
const {onDocumentCreated, onDocumentUpdated} = require("firebase-functions/v2/firestore");
const {setGlobalOptions} = require("firebase-functions/v2");
const admin = require("firebase-admin");

admin.initializeApp();
setGlobalOptions({region: "southamerica-east1", maxInstances: 5});
const db = admin.firestore();
const APP_URL = "https://luisospino11-bot.github.io/lista-riesgos/";

async function tokensDe(uids) {
  uids = [...new Set(uids.filter(Boolean))];
  const out = [];
  for (let i = 0; i < uids.length; i += 30) {
    const s = await db.collection("tokens").where("uid", "in", uids.slice(i, i + 30)).get();
    s.forEach((d) => out.push(d.id));
  }
  return out;
}

async function avisar(uids, title, body, ruta) {
  const tokens = await tokensDe(uids);
  console.log(`avisar "${title}": ${tokens.length} celular(es)`);
  if (!tokens.length) return;
  const res = await admin.messaging().sendEachForMulticast({
    tokens,
    notification: {title, body},
    webpush: {
      headers: {Urgency: "high", TTL: "86400"},
      notification: {icon: APP_URL + "icon-192.png", badge: APP_URL + "icon-192.png", tag: ruta, requireInteraction: true, vibrate: [200, 100, 200]},
      fcmOptions: {link: APP_URL + "#" + ruta},
    },
    data: {ruta},
  });
  const malos = [];
  res.responses.forEach((r, i) => {
    const c = r.error && r.error.code;
    if (c === "messaging/registration-token-not-registered" || c === "messaging/invalid-registration-token") malos.push(tokens[i]);
  });
  console.log(`enviadas ${res.successCount}, fallidas ${res.failureCount}`);
  await Promise.all(malos.map((t) => db.collection("tokens").doc(t).delete()));
}

async function uidsConRol(roles) {
  const s = await db.collection("users").where("rol", "in", roles).get();
  return s.docs.filter((d) => d.data().aprobado).map((d) => d.id);
}

exports.listaNueva = onDocumentCreated("listas/{id}", async (e) => {
  const d = e.data.data();
  const nombre = d.tipo === "arnes" ? "🦺 Inspección de alturas para firmar" : d.tipo === "permiso" ? "🧗 Permiso de trabajo en altura para autorizar" : "📋 Lista para firmar";
  await avisar([d.supervisorUid], nombre + (d.tipo === "arnes" && d.apto === false ? " · ⛔ NO APTO" : ""), `${d.tecnicoNombre} – ${d.equipo || ""}`, "/lista/" + e.params.id);
});

exports.listaCambio = onDocumentUpdated("listas/{id}", async (e) => {
  const a = e.data.before.data();
  const b = e.data.after.data();
  if (a.estado === b.estado) return;
  const ruta = "/lista/" + e.params.id;
  if (b.estado === "cerrada") {
    await avisar([b.supervisorUid], "🏁 Área entregada · permiso cerrado", `${b.tecnicoNombre} – ${b.tarea || b.equipo || ""}`, ruta);
  } else if (b.estado === "firmada") {
    await avisar([b.tecnicoUid], b.tipo === "permiso" ? "✅ Permiso autorizado: puede iniciar" : "✅ Su lista fue firmada", `${b.vbNombre || b.supervisorNombre} firmó – ${b.equipo || ""}`, ruta);
    await avisar(await uidsConRol(["soma"]), "📄 Lista firmada", `${b.tecnicoNombre} – ${b.equipo || ""}`, ruta);
  } else if (b.estado === "devuelta") {
    await avisar([b.tecnicoUid], "↩️ Lista devuelta para corregir", b.obsSupervisor || "", ruta);
  } else if (b.estado === "pendiente") {
    await avisar([b.supervisorUid], "📋 Lista corregida para firmar", `${b.tecnicoNombre} – ${b.equipo || ""}`, ruta);
  }
});

exports.usuarioNuevo = onDocumentCreated("users/{uid}", async (e) => {
  const hayAdmin = await db.collection("users").where("rol", "==", "admin").limit(1).get();
  if (hayAdmin.empty) {
    await e.data.ref.update({rol: "admin", aprobado: true});
    return;
  }
  const u = e.data.data();
  await avisar(await uidsConRol(["admin"]), "👤 Usuario nuevo por aprobar", `${u.nombre || ""} – ${u.email || ""}`, "/usuarios");
});

exports.usuarioEliminar = onDocumentUpdated("users/{uid}", async (e) => {
  const a = e.data.before.data();
  const b = e.data.after.data();
  if (!b.eliminar || a.eliminar) return;
  const uid = e.params.uid;
  try {
    await admin.auth().deleteUser(uid);
  } catch (x) {
    if (x.code !== "auth/user-not-found") throw x;
  }
  const t = await db.collection("tokens").where("uid", "==", uid).get();
  await Promise.all(t.docs.map((d) => d.ref.delete()));
  await db.collection("eliminados").doc(uid).set({email: b.email || "", fecha: admin.firestore.FieldValue.serverTimestamp()});
  await e.data.after.ref.delete();
  console.log("usuario eliminado", uid.slice(0, 5));
});

exports.pruebaNotificacion = onDocumentCreated("pruebas/{id}", async (e) => {
  const d = e.data.data();
  await avisar([d.uid], "🔔 Prueba de notificación", "Las notificaciones funcionan en este celular ✅", "/cuenta");
  await e.data.ref.delete();
});
