# Análisis de Riesgos FORM-SST-321

App web: https://luisospino11-bot.github.io/lista-riesgos/

- `index.html`, `app.js`, `data.js`, `pdf.js`: la app (Firebase Auth + Firestore).
- `firebase-messaging-sw.js`: notificaciones push y uso sin señal.
- `functions/`: Cloud Functions que envían las notificaciones.
- `firestore.rules`: permisos por rol.
- `.github/workflows/deploy.yml`: despliega funciones y reglas (secreto `FIREBASE_SERVICE_ACCOUNT`).
- `lista-simple.html`: versión anterior sin login.
