import fs from "node:fs";
import path from "node:path";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, doc, getDoc, getDocs } from "firebase/firestore";
import { getAuth, signInWithEmailAndPassword, signInAnonymously } from "firebase/auth";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const rootDir = process.cwd();
loadEnvFile(path.join(rootDir, ".env"));
loadEnvFile(path.join(rootDir, ".env.migration"));

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

if (!firebaseConfig.projectId || !firebaseConfig.apiKey) {
  console.error("❌ Faltan variables VITE_FIREBASE_* en .env");
  process.exit(1);
}

function serializeValue(val) {
  if (val === null || val === undefined) return val;
  if (typeof val?.toDate === "function") {
    return val.toDate().toISOString();
  }
  if (val instanceof Date) {
    return val.toISOString();
  }
  if (Array.isArray(val)) {
    return val.map(serializeValue);
  }
  if (typeof val === "object") {
    if (typeof val.seconds === "number" && typeof val.nanoseconds === "number") {
      return new Date(val.seconds * 1000).toISOString();
    }
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = serializeValue(v);
    }
    return out;
  }
  return val;
}

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

async function run() {
  let isAdmin = false;
  if (process.env.FIREBASE_ADMIN_EMAIL && process.env.FIREBASE_ADMIN_PASSWORD) {
    await signInWithEmailAndPassword(auth, process.env.FIREBASE_ADMIN_EMAIL, process.env.FIREBASE_ADMIN_PASSWORD);
    isAdmin = true;
    console.log("🔐 Autenticado como Admin de Firebase (exportará también reportes y feedbacks privados).");
  } else {
    await signInAnonymously(auth);
    console.warn("⚠️ Exportando sin credenciales Admin (FIREBASE_ADMIN_EMAIL / FIREBASE_ADMIN_PASSWORD en .env.migration). Reportes y feedbacks no públicos no se incluirán.");
  }

  console.log("📥 Exportando profesores...");
  const profSnap = await getDocs(collection(db, "profesores"));
  const profesores = profSnap.docs.map(d => ({ id: d.id, ...serializeValue(d.data()) }));
  console.log(`   -> ${profesores.length} profesores`);

  console.log("📥 Exportando reseñas por profesor en lotes seguros...");
  const resenas = [];
  const BATCH_SIZE = 10;
  for (let i = 0; i < profesores.length; i += BATCH_SIZE) {
    const chunk = profesores.slice(i, i + BATCH_SIZE);
    const snaps = await Promise.all(
      chunk.map(p => getDocs(collection(db, "profesores", p.id, "resenas")))
    );
    snaps.forEach((snap, idx) => {
      const prof = chunk[idx];
      snap.docs.forEach(d => {
        resenas.push({
          id: d.id,
          profId: prof.id,
          ...serializeValue(d.data()),
        });
      });
    });
    if ((i + BATCH_SIZE) % 100 === 0 || i + BATCH_SIZE >= profesores.length) {
      console.log(`   -> Procesados ${Math.min(i + BATCH_SIZE, profesores.length)}/${profesores.length} profesores (${resenas.length} reseñas)`);
    }
    await new Promise(r => setTimeout(r, 80));
  }

  console.log("📥 Exportando noticias, solicitudes y config/carreras...");
  const [noticiasSnap, solicitudesSnap, carrerasSnap] = await Promise.all([
    getDocs(collection(db, "noticias")),
    getDocs(collection(db, "solicitudes")),
    getDoc(doc(db, "config", "carreras")),
  ]);

  const noticias = noticiasSnap.docs.map(d => ({ id: d.id, ...serializeValue(d.data()) }));
  const solicitudes = solicitudesSnap.docs.map(d => ({ id: d.id, ...serializeValue(d.data()) }));
  const carreras = carrerasSnap.exists() ? serializeValue(carrerasSnap.data()) : {};

  let feedbacks = [];
  let reportes = [];
  if (isAdmin) {
    console.log("📥 Exportando feedbacks y reportes (Admin)...");
    const [fbSnap, repSnap] = await Promise.all([
      getDocs(collection(db, "feedbacks")),
      getDocs(collection(db, "reportes")),
    ]);
    feedbacks = fbSnap.docs.map(d => ({ id: d.id, ...serializeValue(d.data()) }));
    reportes = repSnap.docs.map(d => ({ id: d.id, ...serializeValue(d.data()) }));
  } else {
    console.log("📥 Exportando feedbacks públicos...");
    const { query, where } = await import("firebase/firestore");
    const fbSnap = await getDocs(query(collection(db, "feedbacks"), where("esPublico", "==", true)));
    feedbacks = fbSnap.docs.map(d => ({ id: d.id, ...serializeValue(d.data()) }));
  }

  const backup = {
    exportedAt: new Date().toISOString(),
    projectId: firebaseConfig.projectId,
    counts: {
      profesores: profesores.length,
      resenas: resenas.length,
      solicitudes: solicitudes.length,
      noticias: noticias.length,
      feedbacks: feedbacks.length,
      reportes: reportes.length,
      carrerasKeys: Object.keys(carreras).length,
    },
    profesores,
    resenas,
    solicitudes,
    noticias,
    feedbacks,
    reportes,
    carreras,
  };

  const outPath = path.join(rootDir, "scripts", "backup_firestore.json");
  fs.writeFileSync(outPath, JSON.stringify(backup, null, 2), "utf8");
  console.log("\n✅ Exportación completada:", outPath);
  console.table(backup.counts);
  process.exit(0);
}

run().catch(err => {
  console.error("❌ Error durante la exportación:", err);
  process.exit(1);
});
