export const B = "#1560AA", BD = "#0C447C", BL = "#deeaf8", OR = "#E87722";

export const FAC_COLOR = {
  "Ciencias de la Arquitectura": "#B45309", "Ciencias Biológicas": "#059669",
  "Ciencias de la Comunicación y Creatividad": "#9333EA", "Ciencias Empresariales": "#0891B2",
  "Ciencias de la Ingenieria": "#1560AA", "Ciencias de la Salud": "#E87722",
  "Ciencias Políticas y Derecho": "#7C3AED", "Ciencias de la Educación": "#DB2777",
  "Cursos Básicos y Generales": "#4F46E5",
};

export const FAC_BG = {
  "Ciencias de la Arquitectura": "#fef3c7", "Ciencias Biológicas": "#d1fae5",
  "Ciencias de la Comunicación y Creatividad": "#f3e8ff", "Ciencias Empresariales": "#e0f2fe",
  "Ciencias de la Ingenieria": "#deeaf8", "Ciencias de la Salud": "#fff3e0",
  "Ciencias Políticas y Derecho": "#ede9fe", "Ciencias de la Educación": "#fce7f3",
  "Cursos Básicos y Generales": "#e0e7ff",
};

export const FAC_EMOJI = {
  "Ciencias de la Arquitectura": "🏛️", "Ciencias Biológicas": "🔬",
  "Ciencias de la Comunicación y Creatividad": "🎨", "Ciencias Empresariales": "📊",
  "Ciencias de la Ingenieria": "⚙️", "Ciencias de la Salud": "🩺",
  "Ciencias Políticas y Derecho": "⚖️", "Ciencias de la Educación": "📚",
  "Cursos Básicos y Generales": "💡",
};

export const FACULTADES = ["Todas", "Ciencias de la Arquitectura", "Ciencias Biológicas", "Ciencias de la Comunicación y Creatividad", "Ciencias Empresariales", "Ciencias de la Ingenieria", "Ciencias de la Salud", "Ciencias Políticas y Derecho", "Ciencias de la Educación", "Cursos Básicos y Generales"];
export const FACULTADES_FORM = FACULTADES.filter(f => f !== "Todas");

export const SEMESTRES = ["2027 - 1", "Verano 2027", "2026-2", "2026-1", "2025-2", "2025-1", "2024-2", "2024-1", "2023-2", "2023-1", "2022-2", "2022-1", "Anterior"];
export const PERIODOS_SOLICITUD = ["2027 - 1"];
export const SEDES = ["Villa", "Norte", "Aramburú", "Ate"];

export const CRIT = ["claridad", "puntualidad", "trato", "examenes"];
export const CRIT_LABEL = { claridad: "Claridad", puntualidad: "Puntualidad", trato: "Trato", examenes: "Exámenes" };
export const CRIT_ICON = { claridad: "💡", puntualidad: "⏰", trato: "🤝", examenes: "📝" };

export const FORM_EMPTY = { texto: "", claridad: 0, puntualidad: 0, trato: 0, examenes: 0, facultadAlumno: "", carrera: "", ciclo: "", semestre: "", curso: "" };
export const ADD_EMPTY = { nombre: "", facultad: "Ciencias de la Ingenieria", curso: "", bio: "", sede: "Villa", ...FORM_EMPTY, incluirResena: true };

export const TITULOS_INICIO = [
  { lead: "¿Qué profesor", accent: "te tocó este ciclo?" },
  { lead: "Arma tu horario", accent: "sin sorpresas" },
  { lead: "Elige a tus profes", accent: "con ventaja" },
  { lead: "¿Con quién llevas", accent: "este ciclo?" },
  { lead: "Conoce a tu profe", accent: "antes de elegir" },
  { lead: "Tu matrícula", accent: "en modo experto" },
  { lead: "Encuentra a los", accent: "mejores profes" },
  { lead: "¿Te conviene", accent: "llevar con ese profe?" },
  { lead: "Reseñas reales", accent: "de tu propia facu" },
  { lead: "Que no te sorprenda", accent: "este nuevo ciclo" }
];

export const FRASES_INICIO = [
  "Opiniones reales de estudiantes de la Científica del Sur.",
  "Descubre quiénes son los mejores profes este ciclo.",
  "Tu guía de supervivencia para armar tu horario.",
  "Califica, comparte y ayuda a otros estudiantes.",
  "La verdad sobre tus profes, contada por estudiantes.",
  "Elige tus cursos sabiamente."
];
