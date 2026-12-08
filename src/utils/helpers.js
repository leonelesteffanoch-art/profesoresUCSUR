import { CRIT } from "../constants.js";

export const avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

// Títulos académicos comunes que los alumnos suelen anteponer por error al nombre del profesor
const ACADEMIC_TITLES = new Set([
  "dr", "dra", "doctor", "doctora", "ing", "ingeniero", "ingeniera",
  "mg", "mag", "magister", "msc", "phd", "lic", "licenciado", "licenciada",
  "prof", "profe", "profesor", "profesora", "docente", "arq", "arquitecto", "arquitecta",
  "cd", "abog", "abogado", "abogada", "cpc", "psi", "psic", "obst"
]);

export const normalizeText = text => {
  if (!text) return "";
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
};

// Limpia títulos ("Dr.", "Ing.", etc.) y capitaliza correctamente el nombre del profesor
export const capitalizeName = name => {
  if (!name) return "";
  const rawWords = name.trim().replace(/\s+/g, " ").split(" ");
  const filteredWords = rawWords.filter((w, idx) => {
    const cleanToken = normalizeText(w).replace(/[.,]/g, "");
    if (idx === 0 && rawWords.length > 1 && ACADEMIC_TITLES.has(cleanToken)) return false;
    return true;
  });
  return filteredWords
    .map(w => w.toLowerCase())
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

// Diccionario académico de tildes automáticas y correcciones para cursos universitarios
const ACADEMIC_ACCENTS = {
  calculo: "Cálculo",
  matematica: "Matemática",
  matematicas: "Matemáticas",
  quimica: "Química",
  fisica: "Física",
  biologia: "Biología",
  etica: "Ética",
  estadistica: "Estadística",
  psicologia: "Psicología",
  anatomia: "Anatomía",
  fisiologia: "Fisiología",
  histologia: "Histología",
  embriologia: "Embriología",
  patologia: "Patología",
  fisiopatologia: "Fisiopatología",
  farmacologia: "Farmacología",
  semiologia: "Semiología",
  ecologia: "Ecología",
  economia: "Economía",
  filosofia: "Filosofía",
  sociologia: "Sociología",
  metodologia: "Metodología",
  investigacion: "Investigación",
  redaccion: "Redacción",
  comunicacion: "Comunicación",
  introduccion: "Introducción",
  administracion: "Administración",
  gestion: "Gestión",
  ingenieria: "Ingeniería",
  ingeneria: "Ingeniería",
  organica: "Orgánica",
  inorganica: "Inorgánica",
  analitica: "Analítica",
  bioquimica: "Bioquímica",
  genetica: "Genética",
  microbiologia: "Microbiología",
  parasitologia: "Parasitología",
  inmunologia: "Inmunología",
  epidemiologia: "Epidemiología",
  clinica: "Clínica",
  clinico: "Clínico",
  quirurgica: "Quirúrgica",
  quirurgico: "Quirúrgico",
  pediatria: "Pediatría",
  ginecologia: "Ginecología",
  psiquiatria: "Psiquiatría",
  neurologia: "Neurología",
  cardiologia: "Cardiología",
  dermatologia: "Dermatología",
  oftalmologia: "Oftalmología",
  otorrinolaringologia: "Otorrinolaringología",
  traumatologia: "Traumatología",
  urologia: "Urología",
  oncologia: "Oncología",
  geriatria: "Geriatría",
  nutricion: "Nutrición",
  bromatologia: "Bromatología",
  toxicologia: "Toxicología",
  topografia: "Topografía",
  geologia: "Geología",
  hidrologia: "Hidrología",
  mecanica: "Mecánica",
  estatica: "Estática",
  dinamica: "Dinámica",
  termodinamica: "Termodinámica",
  electronica: "Electrónica",
  electrica: "Eléctrica",
  programacion: "Programación",
  computacion: "Computación",
  informatica: "Informática",
  logistica: "Logística",
  produccion: "Producción",
  legislacion: "Legislación",
  constitucion: "Constitución",
  juridica: "Jurídica",
  juridicas: "Jurídicas",
  juridico: "Jurídico",
  politica: "Política",
  teoria: "Teoría",
  practica: "Práctica",
  practicas: "Prácticas",
  pacticas: "Prácticas",
  basica: "Básica",
  basico: "Básico",
  medica: "Médica",
  medico: "Médico",
  estomatologia: "Estomatología",
  odontologia: "Odontología",
  protesis: "Prótesis",
  cirugia: "Cirugía",
  zoologia: "Zoología",
  botanica: "Botánica",
  imagenologia: "Imagenología",
  radiologia: "Radiología",
  deontologia: "Deontología",
  ingles: "Inglés",
  logica: "Lógica",
  bioestadistica: "Bioestadística",
  biofisica: "Biofísica",
  bioetica: "Bioética",
  enfermeria: "Enfermería",
  cientificos: "Científicos",
  cientifica: "Científica",
  cientifico: "Científico",
  innovacion: "Innovación",
  agil: "Ágil",
  geometria: "Geometría",
  meteorologia: "Meteorología",
  climatologia: "Climatología",
  morfofisiologia: "Morfofisiología",
  morfologia: "Morfología",
  psicometria: "Psicometría",
  psicopatologia: "Psicopatología",
  expresion: "Expresión",
  topicos: "Tópicos",
  metodos: "Métodos",
  tecnologia: "Tecnología",
  tecnicas: "Técnicas",
  formulacion: "Formulación",
  evaluacion: "Evaluación",
  direccion: "Dirección",
  cotizacion: "Cotización",
  imaginacion: "Imaginación",
  rehabilitacion: "Rehabilitación",
  observacion: "Observación",
  estimulacion: "Estimulación",
  simulacion: "Simulación",
  orientacion: "Orientación",
  atencion: "Atención",
  educacion: "Educación",
  informacion: "Información",
  analisis: "Análisis",
  algebra: "Álgebra",
  diagnostico: "Diagnóstico",
  terapeutica: "Terapéutica",
  psicoterapeutico: "Psicoterapéutico",
  antibioticos: "Antibióticos",
  farmaceutica: "Farmacéutica",
  farmaceutico: "Farmacéutico",
  obstetrica: "Obstétrica",
  obstetricia: "Obstetricia",
  arquitectonico: "Arquitectónico",
  ecografia: "Ecografía",
  edafologia: "Edafología",
  etologia: "Etología",
  fisicoquimica: "Fisicoquímica",
  fisicoquimico: "Fisicoquímica",
  farmacotecnia: "Farmacotecnia",
  infectologia: "Infectología",
  macroeconomia: "Macroeconomía",
  microeconomia: "Microeconomía",
  romanisticas: "Romanísticas",
  diseno: "Diseño",
  acuativos: "Acuáticos",
  acuaticos: "Acuáticos",
  interpersonles: "Interpersonales",
  organizacional: "Organizacional",
  operaciones: "Operaciones",
  organizaciones: "Organizaciones",
  agronoma: "Agrónoma",
  agronomia: "Agronomía"
};

const LOWERCASE_CONNECTORS = new Set(["de", "del", "la", "las", "el", "los", "y", "e", "o", "u", "a", "en", "con", "para", "por", "al"]);
const ENGLISH_CONNECTORS = new Set(["and", "in", "of", "for"]);
const UPPERCASE_ACRONYMS = new Set(["bim", "sig", "ia", "ti", "tic", "mun", "cad", "erp", "crm", "bi", "iot", "sql"]);
const COURSE_ABBREVIATIONS = {
  "intro.": "Introducción",
  "intro": "Introducción",
  "ing.": "Ingeniería",
  "lab.": "Laboratorio",
  "adm.": "Administración",
  "admin.": "Administración"
};
const ROMAN_NUMERALS = new Set(["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"]);
const ARABIC_TO_ROMAN = { "1": "I", "2": "II", "3": "III", "4": "IV", "5": "V", "6": "VI", "7": "VII", "8": "VIII", "9": "IX", "10": "X" };
const ROMAN_TO_ARABIC = { "i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5", "vi": "6", "vii": "7", "viii": "8", "ix": "9", "x": "10" };

// Alias conocidos entre variantes de cursos y su nombre canónico en UCSUR
const COURSE_ALIASES = {
  "anatomia": "Anatomía General",
  "quimica": "Química General",
  "estadistica": "Estadística General",
  "contabilidad": "Contabilidad General",
  "matematica": "Matemática General",
  "lengua": "Lengua y Comunicación",
  "lengua comunicacion": "Lengua y Comunicación",
  "fisicoquimico": "Fisicoquímica",
  "matematicas discretas": "Matemática Discreta",
  "lenguaje programacion 1": "Lenguajes de Programación I",
  "desarrollo crecimiento": "Crecimiento y Desarrollo",
  "practicas crecimiento desarrollo": "Crecimiento y Desarrollo",
  "bioquimica teoria": "Bioquímica",
  "laboratorio bioquimica": "Bioquímica",
  "empresasociedadygobierno": "Empresa, Sociedad y Gobierno",
  "infectologia basica": "Infectología",
  "morfofisiologia general aplicada": "Morfofisiología General",
  "etica deontologia farmaceutica": "Deontología Farmacéutica",
  "etica deontolog profesional": "Ética y Deontología Profesional",
  "acto juridico obligaciones": "Acto Jurídico y Obligaciones",
  "innov agil gest emprend": "Innovación Ágil y Gestión del Emprendimiento",
  "fun neg intern glob minds": "Fundamentos de Negocios Internacionales",
  "diseno logico digital arquit": "Diseño Lógico Digital y Arquitectura de Computadoras",
  "fundamento ciencias empresariales": "Fundamentos de las Ciencias Empresariales",
  "introduccion ciencia politica": "Introducción a la Ciencia Política",
  "metodos investigacion s": "Métodos de Investigación",
  "metodos investigacion s a": "Métodos de Investigación",
  "cartografia sig": "Cartografía y SIG",
  "intro ing agronoma": "Introducción a la Ingeniería Agrónoma",
  "derecho reales": "Derechos Reales"
};

const LEGITIMATE_COMMA_COURSE_KEYS = new Set([
  "empresa sociedad gobierno",
  "economia instituciones derecho",
  "costo presupuesto cotizacion internacional"
]);

export const formatCourseName = course => {
  if (!course) return "";
  const cleaned = course
    .trim()
    .replace(/\s+&\s+/g, " y ")
    .replace(/\s+/g, " ");
  const words = cleaned.split(" ");

  return words.map((rawWord, idx) => {
    const lowerRaw = rawWord.toLowerCase();
    if (COURSE_ABBREVIATIONS[lowerRaw]) {
      return COURSE_ABBREVIATIONS[lowerRaw];
    }

    const match = rawWord.match(/^([("'¿¡]*)(.+?)([)"'.,:;!?]*)$/);
    if (!match) return rawWord;
    const [, prefix, core, suffix] = match;
    const lowerCore = core.toLowerCase();
    const norm = normalizeText(lowerCore);

    if (idx > 0 && ARABIC_TO_ROMAN[norm]) {
      return prefix + ARABIC_TO_ROMAN[norm] + suffix;
    }
    if (ROMAN_NUMERALS.has(norm)) {
      return prefix + norm.toUpperCase() + suffix;
    }
    if (UPPERCASE_ACRONYMS.has(norm)) {
      return prefix + norm.toUpperCase() + suffix;
    }
    if (idx > 0 && !prefix && (LOWERCASE_CONNECTORS.has(norm) || ENGLISH_CONNECTORS.has(norm))) {
      return prefix + norm + suffix;
    }
    if (ACADEMIC_ACCENTS[norm]) {
      return prefix + ACADEMIC_ACCENTS[norm] + suffix;
    }
    return prefix + lowerCore.charAt(0).toUpperCase() + lowerCore.slice(1) + suffix;
  }).join(" ");
};

export const normalizeCourseKey = course => {
  if (!course) return "";
  const cleaned = normalizeText(course)
    .replace(/&/g, " ")
    .replace(/[.,\-_/():;]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";

  const tokens = cleaned.split(" ").filter(Boolean);
  const canonicalTokens = tokens
    .filter((t, idx) => idx === 0 || (!LOWERCASE_CONNECTORS.has(t) && !ENGLISH_CONNECTORS.has(t)))
    .map(t => ROMAN_TO_ARABIC[t] || t);

  return canonicalTokens.join(" ");
};

export const scoreCourseQuality = course => {
  if (!course) return 0;
  let score = 0;
  const trimmed = course.trim().replace(/\s+/g, " ");
  if (trimmed === course) score += 2;
  else score -= 6;

  const accents = (course.match(/[áéíóúÁÉÍÓÚñÑ]/g) || []).length;
  score += accents * 5;

  if (/\b(Ii|Iii|Iv|Vi|Vii|Viii|Ix)\b/.test(course)) score -= 10;
  if (/\b(I|II|III|IV|V|VI|VII|VIII|IX|X)$/.test(trimmed)) score += 4;

  // Penalizar conectores capitalizados en medio del nombre (ej. "De", "Y", "La")
  const capConnectors = trimmed.match(/\s(De|Del|La|Las|El|Los|Y|E|O|U|A|En|Con|Para|Por|Al|And|In|Of|For)\b/g);
  if (capConnectors) score -= capConnectors.length * 4;

  // Penalizar siglas mal capitalizadas
  const badAcronyms = trimmed.match(/\b(Bim|Sig|Ia|Mun|Ti|Tic)\b/g);
  if (badAcronyms) score -= badAcronyms.length * 8;

  // Penalizar palabras en minúscula que no son conectores ni siglas (ej. "(electivo)", "diagnóstico", "sociales")
  if (/\([a-záéíóúñ]/.test(trimmed)) score -= 4;
  const words = trimmed.split(" ");
  words.forEach((w, idx) => {
    if (idx === 0) return;
    const clean = w.replace(/^[("'¿¡]+|[)"'.,:;!?]+$/g, "");
    const norm = normalizeText(clean);
    if (clean && /^[a-záéíóúñ]/.test(clean) && !LOWERCASE_CONNECTORS.has(norm) && !ENGLISH_CONNECTORS.has(norm)) {
      score -= 3;
    }
  });

  if (/\s&\s/.test(course) || /[.,;:\-_]+$/.test(trimmed)) score -= 6;

  const tokens = normalizeText(trimmed).split(" ").filter(Boolean);
  const allShortAcronyms = tokens.length > 0 && tokens.every(t => UPPERCASE_ACRONYMS.has(t) || ROMAN_NUMERALS.has(t));
  if (!allShortAcronyms && (course === course.toUpperCase() || course === course.toLowerCase())) {
    score -= 6;
  }

  return score;
};

const singularizeCourseTokens = key => {
  return key
    .split(" ")
    .filter(Boolean)
    .map(t => (t.length >= 5 && t.endsWith("s") && !t.endsWith("is") && !t.endsWith("us") ? t.slice(0, -1) : t))
    .join(" ");
};

export const resolveCanonicalCourse = (inputCourse, existingCourses = []) => {
  const formatted = formatCourseName(inputCourse);
  if (!formatted) return "";

  const rawKey = normalizeCourseKey(formatted);
  if (COURSE_ALIASES[rawKey]) {
    const aliasTarget = COURSE_ALIASES[rawKey];
    const aliasKey = normalizeCourseKey(aliasTarget);
    const existingAliasMatch = existingCourses.find(c => normalizeCourseKey(c) === aliasKey);
    if (existingAliasMatch && scoreCourseQuality(existingAliasMatch) >= scoreCourseQuality(aliasTarget)) {
      return existingAliasMatch;
    }
    return aliasTarget;
  }

  // Coincidencia exacta por llave normalizada
  const exactMatches = existingCourses.filter(c => normalizeCourseKey(c) === rawKey);
  if (exactMatches.length > 0) {
    const bestExisting = [...exactMatches].sort((a, b) => scoreCourseQuality(b) - scoreCourseQuality(a))[0];
    return scoreCourseQuality(formatted) > scoreCourseQuality(bestExisting) ? formatted : bestExisting;
  }

  // Coincidencia por singular/plural o variante "<Curso> General"
  const singKey = singularizeCourseTokens(rawKey);
  const softMatches = existingCourses.filter(c => {
    const ck = normalizeCourseKey(c);
    return singularizeCourseTokens(ck) === singKey || ck === `${rawKey} general` || `${ck} general` === rawKey;
  });
  if (softMatches.length > 0) {
    const bestExisting = [...softMatches].sort((a, b) => scoreCourseQuality(b) - scoreCourseQuality(a))[0];
    return scoreCourseQuality(bestExisting) >= scoreCourseQuality(formatted) ? bestExisting : formatted;
  }

  return formatted;
};

export const validateCourseInput = course => {
  const raw = (course || "").trim();
  if (!raw) return { valid: false, error: "⚠️ Escribe el nombre del curso." };
  if (raw.length < 3) return { valid: false, error: "⚠️ El nombre del curso es demasiado corto." };

  const norm = normalizeText(raw);

  // Rechazar cargos administrativos o roles en vez de asignaturas
  if (/\b(decano|decana|director|directora|coordinador|coordinadora|rector|rectora|docente|profesor|profesora|jefe de practica|asistente)\b/.test(norm)) {
    return { valid: false, error: "⚠️ Ingresa el nombre de una asignatura, no un cargo o rol del docente." };
  }

  // Rechazar separadores explícitos de múltiples cursos
  if (/[;/+]/.test(raw)) {
    return { valid: false, error: "⚠️ Ingresa UN solo curso a la vez (no uses '/', ';' ni '+')." };
  }

  // Rechazar rangos de números romanos o arábigos (ej. "Morfofisiología II-III", "Cálculo I y II", "Matemática 1 y 2")
  if (/\b(i|ii|iii|iv|v|vi|vii|viii|ix|x)\s*[-–]\s*(i|ii|iii|iv|v|vi|vii|viii|ix|x)\b/i.test(raw) ||
      /\b(i|ii|iii|iv|v|vi|vii|viii|ix|x)\s*(?:y|e|,)\s*(i|ii|iii|iv|v|vi|vii|viii|ix|x)\b/i.test(raw) ||
      /\b([1-9]|10)\s*(?:y|e|-|–|,)\s*([1-9]|10)\b/.test(norm)) {
    return { valid: false, error: "⚠️ Parece que escribiste varios niveles juntos. Ingresa UN solo curso a la vez (ej. 'Morfofisiología II')." };
  }

  // Rechazar comas salvo en cursos legítimos conocidos que llevan coma
  if (raw.includes(",")) {
    const key = normalizeCourseKey(raw);
    if (!LEGITIMATE_COMMA_COURSE_KEYS.has(key)) {
      return { valid: false, error: "⚠️ Por favor ingresa UN solo curso a la vez (no uses comas para separar varios cursos)." };
    }
  }

  return { valid: true };
};

export const initials = n => {
  if (!n) return "";
  return n.split(" ").map(x => x[0]).slice(0, 2).join("");
};

export const shortFaculty = fac => {
  if (!fac) return "";
  if (fac === "Cursos Básicos y Generales") return "Cursos Básicos";
  if (fac === "Ciencias de la Ingenieria") return "Ingeniería";
  return fac
    .replace(/^Ciencias de la\s+/i, "")
    .replace(/^Ciencias\s+/i, "")
    .trim();
};

export const ratingColor = r => r >= 4.5 ? "#059669" : r >= 3.5 ? "#1560AA" : r >= 2.5 ? "#E87722" : "#DC2626";

export const ratingLabel = r => r >= 4.5 ? "Excelente" : r >= 3.5 ? "Bueno" : r >= 2.5 ? "Regular" : "Deficiente";

export const isScoredReview = r =>
  Boolean(r && r.tipo !== "homenaje" && r.criterios && CRIT.some(c => Number(r.criterios[c] || 0) > 0));

export const calcRating = rs => {
  const scored = (rs || []).filter(isScoredReview);
  return scored.length
    ? parseFloat(avg(scored.map(x => avg(CRIT.map(c => Number(x.criterios?.[c] || 0))))).toFixed(1))
    : 0;
};

// Distancia de edición (Levenshtein) rápida para detectar errores ortográficos como "Velasquez" vs "Velazquez" o "Gomez" vs "Gomes"
const editDistance = (s1, s2) => {
  if (s1 === s2) return 0;
  const m = s1.length, n = s2.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
};

// Compara dos palabras tolerando equivalencias fonéticas comunes en apellidos hispanos (s/z, b/v, c/s) o 1 letra de error
const wordsMatchFuzzy = (w1, w2) => {
  if (w1 === w2) return 1;
  if (w1.length >= 4 && w2.length >= 4) {
    // Equivalencia fonética s/z, v/b
    const p1 = w1.replace(/z/g, "s").replace(/v/g, "b");
    const p2 = w2.replace(/z/g, "s").replace(/v/g, "b");
    if (p1 === p2) return 0.96;
    const dist = editDistance(w1, w2);
    if (dist === 1) return 0.9;
    if (dist === 2 && Math.min(w1.length, w2.length) >= 7) return 0.82;
  }
  if ((w1.length >= 3 && w2.startsWith(w1)) || (w2.length >= 3 && w1.startsWith(w2))) {
    return 0.78;
  }
  return 0;
};

// Extrae las palabras significativas de un nombre de profesor (sin títulos como Dr./Ing. ni conectores cortos)
export const getNameTokens = name => {
  if (!name) return [];
  return normalizeText(name)
    .replace(/[.,\-_/():;]/g, " ")
    .split(" ")
    .map(w => w.trim())
    .filter(w => w.length >= 2 && !ACADEMIC_TITLES.has(w) && !LOWERCASE_CONNECTORS.has(w));
};

// Validador inteligente de similitud para nombres de profesores y cursos:
// Detecta nombres parciales ("Juan Perez" vs "Juan Carlos Perez Gomez"), apellidos invertidos ("Perez Gomez Juan") y errores de tipeo
export const similarity = (a, b) => {
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;

  const wa = getNameTokens(a);
  const wb = getNameTokens(b);
  if (wa.length === 0 || wb.length === 0) return 0;

  const shorter = wa.length <= wb.length ? wa : wb;
  const longer = wa.length <= wb.length ? wb : wa;

  // Para cada palabra del nombre más corto, buscamos su mejor coincidencia en el nombre más largo (sin importar el orden)
  let matchedScore = 0;
  let exactOrNearMatches = 0;
  const usedLongerIdx = new Set();

  for (const sw of shorter) {
    let bestScore = 0;
    let bestIdx = -1;
    for (let i = 0; i < longer.length; i++) {
      if (usedLongerIdx.has(i)) continue;
      const s = wordsMatchFuzzy(sw, longer[i]);
      if (s > bestScore) {
        bestScore = s;
        bestIdx = i;
      }
    }
    if (bestIdx !== -1 && bestScore >= 0.75) {
      usedLongerIdx.add(bestIdx);
      matchedScore += bestScore;
      if (bestScore >= 0.88) exactOrNearMatches++;
    }
  }

  // Si alguien escribe nombre + apellido (2+ palabras) y TODAS coinciden dentro de un nombre completo de 3 o 4 palabras (ej. "Juan Perez" en "Juan Carlos Perez Gomez"), es altamente probable que sea el mismo profesor
  if (shorter.length >= 2 && exactOrNearMatches === shorter.length) {
    const avgQuality = matchedScore / shorter.length;
    return Math.max(0.88, avgQuality * 0.95);
  }

  // Si tienen al menos 2 palabras en común de 3 (ej. "Juan Perez Lopez" vs "Juan Perez")
  if (exactOrNearMatches >= 2 && shorter.length >= 2) {
    return Math.max(0.75, matchedScore / Math.max(wa.length, wb.length));
  }

  if (na.includes(nb) || nb.includes(na)) return 0.85;

  return matchedScore / Math.max(wa.length, wb.length);
};

const GENERIC_COURSE_QUALIFIERS = new Set(["general", "generales", "basica", "basico", "teoria", "laboratorio"]);
const ANTONYM_PREFIX_PAIRS = [["macro", "micro"], ["in", ""], ["des", ""], ["anti", ""], ["pre", "post"], ["endo", "exo"], ["hiper", "hipo"]];
const DISTINCT_WORD_PAIRS = new Set(["cualitativa|cuantitativa", "cuantitativa|cualitativa", "cualitativo|cuantitativo", "cuantitativo|cualitativo"]);

const areDistinctCourseRoots = (w1, w2) => {
  if (DISTINCT_WORD_PAIRS.has(`${w1}|${w2}`)) return true;
  for (const [p1, p2] of ANTONYM_PREFIX_PAIRS) {
    if (p2) {
      if ((w1.startsWith(p1) && w2.startsWith(p2) && w1.slice(p1.length) === w2.slice(p2.length)) ||
          (w2.startsWith(p1) && w1.startsWith(p2) && w2.slice(p1.length) === w1.slice(p2.length))) {
        return true;
      }
    } else {
      if ((w1.startsWith(p1) && w1.slice(p1.length) === w2) || (w2.startsWith(p1) && w2.slice(p1.length) === w1)) {
        return true;
      }
    }
  }
  return false;
};

const courseWordsMatch = (w1, w2) => {
  if (w1 === w2) return 1;
  if (areDistinctCourseRoots(w1, w2)) return 0;

  // Coincidencia singular / plural
  if ((w1.length >= 5 && w1.endsWith("s") && w1.slice(0, -1) === w2) ||
      (w2.length >= 5 && w2.endsWith("s") && w2.slice(0, -1) === w1)) {
    return 0.98;
  }

  // Coincidencia por truncamiento (ej. "deontologia" vs "deontolog") cuando >= 6 chars
  if (w1.length >= 6 && w2.length >= 6 && (w1.startsWith(w2) || w2.startsWith(w1))) {
    return 0.9;
  }

  if (w1.length >= 4 && w2.length >= 4) {
    const p1 = w1.replace(/z/g, "s").replace(/v/g, "b");
    const p2 = w2.replace(/z/g, "s").replace(/v/g, "b");
    if (p1 === p2) return 0.96;

    const dist = editDistance(w1, w2);
    // Para palabras de >= 6 letras toleramos 1 error (o 2 si >= 8) siempre que compartan las primeras 2 letras
    const sameStart = w1.slice(0, 2) === w2.slice(0, 2);
    if (dist === 1 && Math.min(w1.length, w2.length) >= 6 && (sameStart || Math.min(w1.length, w2.length) >= 9)) {
      return 0.9;
    }
    if (dist === 2 && Math.min(w1.length, w2.length) >= 8 && sameStart) {
      return 0.85;
    }
  }
  return 0;
};

// Similitud especializada para comparar nombres de cursos sin confundir especialidades distintas
export const courseSimilarity = (c1, c2) => {
  const k1 = normalizeCourseKey(c1);
  const k2 = normalizeCourseKey(c2);
  if (!k1 || !k2) return 0;
  if (k1 === k2) return 1;

  // Nunca agrupar niveles distintos (ej. "Economía I" vs "Economía II", "Física General" vs "Física I")
  const nums1 = (k1.match(/\b([1-9]|10)\b/g) || []).join("-");
  const nums2 = (k2.match(/\b([1-9]|10)\b/g) || []).join("-");
  if (nums1 !== nums2) return 0.2;

  const stripQualifiers = k => k.split(" ").filter(t => t && !GENERIC_COURSE_QUALIFIERS.has(t)).join(" ");
  const sq1 = stripQualifiers(k1);
  const sq2 = stripQualifiers(k2);
  if (sq1 && sq1 === sq2) return 0.95;

  if (singularizeCourseTokens(k1) === singularizeCourseTokens(k2)) return 0.96;

  const t1 = k1.split(" ").filter(Boolean);
  const t2 = k2.split(" ").filter(Boolean);

  // Comparación sin espacios únicamente cuando cambia la cantidad de palabras (ej. palabras pegadas "Empresasociedadygobierno")
  if (t1.length !== t2.length) {
    const compact1 = k1.replace(/\s+/g, "");
    const compact2 = k2.replace(/\s+/g, "");
    if (Math.min(compact1.length, compact2.length) >= 10) {
      const maxCompactDist = Math.min(compact1.length, compact2.length) >= 16 ? 3 : 2;
      if (editDistance(compact1, compact2) <= maxCompactDist && !areDistinctCourseRoots(compact1, compact2)) {
        return 0.94;
      }
    }
    return 0;
  }

  if (t1.length === 0) return 0;

  let total = 0;
  let strongMatches = 0;
  const used = new Set();

  for (const w1 of t1) {
    let best = 0;
    let bestIdx = -1;
    for (let i = 0; i < t2.length; i++) {
      if (used.has(i)) continue;
      const s = courseWordsMatch(w1, t2[i]);
      if (s > best) {
        best = s;
        bestIdx = i;
      }
    }
    if (bestIdx !== -1 && best >= 0.85) {
      used.add(bestIdx);
      total += best;
      strongMatches++;
    }
  }

  if (strongMatches !== t1.length) return 0;
  // Si es un curso de 1 sola palabra, solo permitir coincidencia si no es una raíz distinta (ej. Etología vs Ecología tiene dist=1 en 8 chars pero difieren en t/c, already guarded by sameStart=false since 'et' !== 'ec')
  return total / t1.length;
};

export const toMillis = d => {
  if (!d) return 0;
  if (typeof d?.toDate === "function") return d.toDate().getTime() || 0;
  if (typeof d?.seconds === "number") return d.seconds * 1000;
  const ms = new Date(d).getTime();
  return Number.isNaN(ms) ? 0 : ms;
};

export const safeExternalHref = raw => {
  const s = (raw || "").trim();
  if (!s) return "";
  if (/^(javascript|data|vbscript):/i.test(s)) return "";
  if (/^https?:\/\//i.test(s)) return s;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(s)) return `https://${s}`;
  return "";
};

export const formatFecha = d => {
  if (!d) return "";
  const date = d?.toDate ? d.toDate() : new Date(d);
  const ahora = new Date();
  const diff = (ahora - date) / 1000;
  if (diff < 60) return "Hace un momento";
  if (diff < 3600) return `Hace ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `Hace ${Math.floor(diff / 3600)}h`;
  return date.toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" }) +
    " · " + date.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
};

export const formatFechaCorta = d => {
  if (!d) return "";
  const date = d?.toDate ? d.toDate() : new Date(d);
  const ahora = new Date();
  const diff = (ahora - date) / 1000;
  if (diff < 60) return "Hace un momento";
  if (diff < 3600) return `Hace ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `Hace ${Math.floor(diff / 3600)}h`;
  return date.toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric" });
};

export const formatFechaExacta = d => {
  if (!d) return "";
  const date = d?.toDate ? d.toDate() : new Date(d);
  return date.toLocaleDateString("es-PE", { day: "numeric", month: "long", year: "numeric" }) +
    " a las " + date.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", hour12: true });
};
