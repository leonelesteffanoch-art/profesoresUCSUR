export const SITE_URL = "https://profesoresucsur.vercel.app";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

export const SEO_ROUTES = {
  home: {
    path: "/",
    file: "index.html",
    title: "Profesores UCSUR — Califica a tus profesores",
    description:
      "Uso exclusivo para alumnos de la Universidad Científica del Sur (UCSUR). Califica y descubre reseñas anónimas y reales de tus profesores.",
    ogTitle: "Profesores UCSUR — Califica a tus profesores",
    ogDescription:
      "Uso exclusivo para alumnos de la Universidad Científica del Sur. Reseñas reales y 100% anónimas de estudiantes UCSUR.",
    changefreq: "daily",
    priority: "1.0",
  },
  acerca: {
    path: "/acerca",
    file: "acerca.html",
    title: "Sobre la plataforma | ProfesoresUCSUR",
    description:
      "La historia real detrás de ProfesoresUCSUR: creada por un estudiante de la Universidad Científica del Sur, con descargo de responsabilidad y principios de anonimato.",
    ogTitle: "Sobre la plataforma | ProfesoresUCSUR",
    ogDescription:
      "Conoce cómo nació ProfesoresUCSUR, sus principios de anonimato, respeto académico y descargo de responsabilidad.",
    changefreq: "monthly",
    priority: "0.8",
    fallbackSections: [
      {
        heading: "Un buen maestro te cambia la carrera",
        paragraphs: [
          "ProfesoresUCSUR es una plataforma estudiantil independiente de la Universidad Científica del Sur (UCSUR). No nació solo para ver notas: nació de vivir en carne propia cómo un verdadero mentor en el primer ciclo te hace amar tu carrera.",
        ],
      },
      {
        heading: "Capítulo 01 · El origen y homenaje al primer mentor",
        paragraphs: [
          "Antes de la UCSUR, el creador pasó por otra universidad privada donde, con 16 años, conoció al decano que dictaba Introducción a la carrera: un maestro humilde y paciente que escuchaba al terminar la clase y despertó su vocación.",
          "Al trasladarse a la Científica del Sur eligió no convalidar y llevar Introducción desde cero. Vivir ese contraste fue la chispa que dio vida a esta guía.",
        ],
      },
      {
        heading: "Capítulo 02 · Contraste y reconocimiento en la UCSUR",
        paragraphs: [
          "Sin referencias previas, cada matrícula era una apuesta a ciegas. Visibilizar a los docentes extraordinarios que dominan su curso, comprenden al alumno y exigen con criterio eleva el nivel de todos.",
          "Reconocimiento a docentes inspiradores en la UCSUR como Rolando Garro Aponte, Bernard Pavel Barreto Veliz y Juan Carlos Quesada, entre muchos otros maestros con verdadera vocación.",
        ],
      },
      {
        heading: "Capítulo 03 · Creador, privacidad y principios",
        paragraphs: [
          "Hecho a pulso por un solo estudiante de la Universidad Científica del Sur, con el apoyo de Antigravity.",
          "100% anónimo, sin cuentas ni rastros: sin registros ni correos institucionales para opinar con tranquilidad.",
          "Crítica firme, cero hostilidad: evaluamos enseñanza, claridad, trato y exigencia. Insultos o datos privados se reportan y se retiran en moderación.",
          "Guía colaborativa e independiente: cualquiera puede sumar profesores, cursos, pedir secciones adicionales o escribir al buzón.",
        ],
      },
      {
        heading: "Capítulo 04 · Manifiesto y descargo de responsabilidad",
        paragraphs: [
          "“El cambio está en la unión de todos nosotros, no con hostilidad, sino con las acciones.” Construir una universidad mejor y un país mejor.",
          "Descargo de responsabilidad: ProfesoresUCSUR es una plataforma estudiantil independiente y no avala información privada filtrada. Si ves datos personales sin autorización, repórtalos en la reseña o en Sugerencias y Reportes para retirarlos.",
        ],
      },
    ],
  },
  ranking: {
    path: "/ranking",
    file: "ranking.html",
    title: "Mejores Profesores UCSUR | Ranking | ProfesoresUCSUR",
    description:
      "Ranking ponderado en tiempo real de los mejores profesores de la Universidad Científica del Sur por facultad y curso usando promedio bayesiano.",
    ogTitle: "Ranking de Profesores UCSUR | ProfesoresUCSUR",
    ogDescription:
      "Explora el Top de docentes mejor valorados en la Universidad Científica del Sur según reseñas reales y anónimas.",
    changefreq: "daily",
    priority: "0.9",
    fallbackSections: [
      {
        heading: "Mejores Profesores UCSUR",
        paragraphs: [
          "Ranking ponderado en tiempo real calculado con promedio bayesiano: combina la calificación promedio con el volumen de reseñas anónimas de estudiantes de la Universidad Científica del Sur.",
          "Puedes filtrar el ranking por facultad y por curso para encontrar a los docentes mejor evaluados antes de tu matrícula.",
        ],
      },
    ],
  },
  solicitudes: {
    path: "/solicitudes",
    file: "solicitudes.html",
    title: "Secciones Adicionales | ProfesoresUCSUR",
    description:
      "Solicita la apertura de nuevos cursos o secciones adicionales por cruce de horarios en la Universidad Científica del Sur.",
    ogTitle: "Secciones Adicionales UCSUR | ProfesoresUCSUR",
    ogDescription:
      "Organización estudiantil para pedir la apertura de secciones y horarios adicionales en la UCSUR.",
    changefreq: "daily",
    priority: "0.7",
    fallbackSections: [
      {
        heading: "Solicitudes de Secciones Adicionales",
        paragraphs: [
          "Espacio de organización estudiantil para proponer y respaldar la apertura de nuevas secciones de cursos en la Universidad Científica del Sur por cruce de horarios o falta de vacantes.",
        ],
      },
    ],
  },
  feedback: {
    path: "/feedback",
    file: "feedback.html",
    title: "Buzón de Sugerencias | ProfesoresUCSUR",
    description:
      "Envía tus sugerencias, ideas o reporta problemas de forma 100% anónima en ProfesoresUCSUR.",
    ogTitle: "Buzón de Sugerencias | ProfesoresUCSUR",
    ogDescription:
      "Comparte ideas, mejoras o reportes de manera anónima con la administración de ProfesoresUCSUR.",
    changefreq: "weekly",
    priority: "0.6",
    fallbackSections: [
      {
        heading: "Buzón de Ideas y Sugerencias",
        paragraphs: [
          "Envía tus ideas de mejora, reporta errores técnicos o solicita correcciones de manera 100% anónima y revisa el mural de respuestas oficiales.",
        ],
      },
    ],
  },
  noticias: {
    path: "/noticias",
    file: "noticias.html",
    title: "Publicaciones UCSUR | ProfesoresUCSUR",
    description:
      "Publicaciones, eventos académicos y avisos de la comunidad estudiantil de la Universidad Científica del Sur.",
    ogTitle: "Publicaciones UCSUR | ProfesoresUCSUR",
    ogDescription:
      "Eventos, becas, comunicados y publicaciones de estudiantes de la Universidad Científica del Sur.",
    changefreq: "weekly",
    priority: "0.7",
    fallbackSections: [
      {
        heading: "Publicaciones de Estudiantes UCSUR",
        paragraphs: [
          "Espacio de publicaciones, eventos académicos y avisos compartidos por estudiantes de la Universidad Científica del Sur.",
        ],
      },
    ],
  },
  agregar: {
    path: "/agregar",
    file: "agregar.html",
    title: "Agregar Profesor o Curso | ProfesoresUCSUR",
    description:
      "Registra nuevos profesores o asigna cursos para mantener actualizada la guía colaborativa de docentes de la UCSUR.",
    ogTitle: "Agregar Profesor o Curso | ProfesoresUCSUR",
    ogDescription:
      "Contribuye agregando un nuevo docente o vinculando cursos a un profesor existente en ProfesoresUCSUR.",
    changefreq: "monthly",
    priority: "0.6",
    fallbackSections: [
      {
        heading: "Agregar Profesor o Curso",
        paragraphs: [
          "Ayuda a mantener actualizada la guía colaborativa registrando docentes de la UCSUR o asignando nuevos cursos a perfiles existentes.",
        ],
      },
    ],
  },
};

export const STATIC_PRERENDER_KEYS = [
  "acerca",
  "ranking",
  "solicitudes",
  "feedback",
  "noticias",
  "agregar",
];
