-- ============================================================================
-- ProfesoresUCSUR - Esquema PostgreSQL, RLS, Triggers y RPCs para Supabase
-- Ejecutar una sola vez en Supabase Dashboard -> SQL Editor (script idempotente)
-- ============================================================================

-- 1. Tablas principales (conservan los IDs exactos de Firestore)
CREATE TABLE IF NOT EXISTS public.profesores (
  id TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  facultad TEXT NOT NULL DEFAULT '',
  facultades TEXT[] NOT NULL DEFAULT '{}',
  sede TEXT NOT NULL DEFAULT '',
  sedes TEXT[] NOT NULL DEFAULT '{}',
  cursos TEXT[] NOT NULL DEFAULT '{}',
  bio TEXT NOT NULL DEFAULT '',
  alerta TEXT NOT NULL DEFAULT '',
  rating NUMERIC(3, 1) NOT NULL DEFAULT 0,
  total_resenas INTEGER NOT NULL DEFAULT 0,
  en_memoria BOOLEAN NOT NULL DEFAULT FALSE,
  mensaje_homenaje TEXT NOT NULL DEFAULT '',
  fechas_homenaje TEXT NOT NULL DEFAULT '',
  velas INTEGER NOT NULL DEFAULT 0,
  recomendaciones_facultad JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.resenas (
  id TEXT PRIMARY KEY,
  prof_id TEXT NOT NULL REFERENCES public.profesores(id) ON DELETE CASCADE,
  tipo TEXT,
  texto TEXT NOT NULL,
  criterios JSONB,
  facultad_alumno TEXT NOT NULL DEFAULT '',
  carrera TEXT NOT NULL DEFAULT '',
  ciclo TEXT NOT NULL DEFAULT '',
  semestre TEXT NOT NULL DEFAULT '',
  curso TEXT NOT NULL DEFAULT '',
  util INTEGER NOT NULL DEFAULT 0,
  no_util INTEGER NOT NULL DEFAULT 0,
  prof_nombre TEXT,
  prof_fac TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_resenas_prof_created
  ON public.resenas (prof_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.solicitudes (
  id TEXT PRIMARY KEY,
  curso TEXT NOT NULL,
  sede TEXT NOT NULL,
  votos INTEGER NOT NULL DEFAULT 1,
  periodo TEXT NOT NULL DEFAULT '',
  periodos JSONB NOT NULL DEFAULT '{}'::jsonb,
  contactos JSONB NOT NULL DEFAULT '[]'::jsonb,
  ultimo_voto TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.solicitudes
  ADD COLUMN IF NOT EXISTS periodo TEXT NOT NULL DEFAULT '';

ALTER TABLE public.solicitudes
  ADD COLUMN IF NOT EXISTS periodos JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE TABLE IF NOT EXISTS public.noticias (
  id TEXT PRIMARY KEY,
  titulo TEXT NOT NULL,
  contenido TEXT NOT NULL,
  imagen_url TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL DEFAULT '',
  autor_tipo TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.noticias
  ADD COLUMN IF NOT EXISTS autor_tipo TEXT NOT NULL DEFAULT 'admin';

CREATE TABLE IF NOT EXISTS public.feedbacks (
  id TEXT PRIMARY KEY,
  mensaje TEXT NOT NULL,
  contacto TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'pendiente',
  respuesta TEXT NOT NULL DEFAULT '',
  es_publico BOOLEAN NOT NULL DEFAULT FALSE,
  respondido_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.reportes (
  id TEXT PRIMARY KEY,
  prof_id TEXT NOT NULL,
  res_id TEXT NOT NULL,
  texto TEXT NOT NULL DEFAULT '',
  prof_nombre TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'pendiente',
  fecha TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.app_config (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Helper para verificar rol de Administrador
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.role() = 'authenticated'
    AND COALESCE(auth.jwt() ->> 'email', '') <> '';
$$;

-- 3. Trigger de validación para reseñas y homenajes (paridad con firestore.rules)
CREATE OR REPLACE FUNCTION public.validate_resena_before_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prof RECORD;
  v_key TEXT;
  v_val NUMERIC;
  v_keys_count INTEGER;
BEGIN
  -- Permitir inserciones históricas/administrativas desde service_role o admin autenticado
  IF current_user = 'service_role' OR auth.role() = 'service_role' OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.texto IS NULL OR char_length(trim(NEW.texto)) = 0 OR char_length(NEW.texto) > 500 THEN
    RAISE EXCEPTION 'El texto de la reseña debe tener entre 1 y 500 caracteres';
  END IF;

  IF char_length(COALESCE(NEW.facultad_alumno, '')) > 120
     OR char_length(COALESCE(NEW.carrera, '')) > 120
     OR char_length(COALESCE(NEW.ciclo, '')) > 10
     OR char_length(COALESCE(NEW.semestre, '')) > 30 THEN
    RAISE EXCEPTION 'Metadatos opcionales exceden la longitud permitida';
  END IF;

  SELECT id, cursos, en_memoria
    INTO v_prof
    FROM public.profesores
   WHERE id = NEW.prof_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profesor no encontrado';
  END IF;

  IF COALESCE(NEW.curso, '') <> '' THEN
    IF char_length(NEW.curso) > 120 OR NOT (NEW.curso = ANY(v_prof.cursos)) THEN
      RAISE EXCEPTION 'El curso seleccionado no pertenece a este profesor';
    END IF;
  END IF;

  NEW.util := 0;
  NEW.no_util := 0;
  NEW.prof_nombre := NULL;
  NEW.prof_fac := NULL;

  IF NEW.tipo = 'homenaje' THEN
    IF v_prof.en_memoria IS DISTINCT FROM TRUE THEN
      RAISE EXCEPTION 'Este perfil no está habilitado en modo En memoria';
    END IF;
    IF NEW.criterios IS NOT NULL THEN
      RAISE EXCEPTION 'Los mensajes de homenaje no deben incluir criterios';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.tipo IS NOT NULL THEN
    RAISE EXCEPTION 'Tipo de reseña no permitido';
  END IF;

  IF NEW.criterios IS NULL OR jsonb_typeof(NEW.criterios) <> 'object' THEN
    RAISE EXCEPTION 'Los criterios son obligatorios';
  END IF;

  SELECT COUNT(*) INTO v_keys_count FROM jsonb_object_keys(NEW.criterios);
  IF v_keys_count <> 4 THEN
    RAISE EXCEPTION 'Criterios inválidos';
  END IF;

  FOREACH v_key IN ARRAY ARRAY['claridad', 'puntualidad', 'trato', 'examenes'] LOOP
    IF NOT (NEW.criterios ? v_key) OR jsonb_typeof(NEW.criterios -> v_key) <> 'number' THEN
      RAISE EXCEPTION 'Falta criterio numérico: %', v_key;
    END IF;
    v_val := (NEW.criterios ->> v_key)::numeric;
    IF v_val < 1 OR v_val > 5 THEN
      RAISE EXCEPTION 'Criterio fuera de rango (1-5): %', v_key;
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_resena_insert ON public.resenas;
CREATE TRIGGER trg_validate_resena_insert
  BEFORE INSERT ON public.resenas
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_resena_before_insert();

-- 4. Trigger automático para recalcular rating y total_resenas en el servidor
CREATE OR REPLACE FUNCTION public.recalc_profesor_stats_for(p_prof_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
  v_rating NUMERIC(3, 1);
BEGIN
  IF p_prof_id IS NULL THEN
    RETURN;
  END IF;

  SELECT
    COUNT(*)::INTEGER,
    COALESCE(
      ROUND(
        AVG(
          (
            COALESCE((criterios ->> 'claridad')::numeric, 0) +
            COALESCE((criterios ->> 'puntualidad')::numeric, 0) +
            COALESCE((criterios ->> 'trato')::numeric, 0) +
            COALESCE((criterios ->> 'examenes')::numeric, 0)
          ) / 4.0
        ),
        1
      ),
      0
    )::NUMERIC(3, 1)
  INTO v_count, v_rating
  FROM public.resenas
  WHERE prof_id = p_prof_id
    AND tipo IS NULL
    AND criterios IS NOT NULL;

  UPDATE public.profesores
     SET rating = v_rating,
         total_resenas = v_count
   WHERE id = p_prof_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.recalc_profesor_stats()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.recalc_profesor_stats_for(OLD.prof_id);
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.prof_id IS DISTINCT FROM NEW.prof_id THEN
      PERFORM public.recalc_profesor_stats_for(OLD.prof_id);
    END IF;
    PERFORM public.recalc_profesor_stats_for(NEW.prof_id);
    RETURN NEW;
  ELSE
    PERFORM public.recalc_profesor_stats_for(NEW.prof_id);
    RETURN NEW;
  END IF;
END;
$$;

DROP TRIGGER IF EXISTS trg_recalc_profesor_stats ON public.resenas;
CREATE TRIGGER trg_recalc_profesor_stats
  AFTER INSERT OR UPDATE OR DELETE ON public.resenas
  FOR EACH ROW
  EXECUTE FUNCTION public.recalc_profesor_stats();

-- 4b. Trigger de validación para publicaciones de noticias (fase BETA comunidad + admin)
CREATE OR REPLACE FUNCTION public.validate_noticia_before_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.titulo IS NULL OR char_length(trim(NEW.titulo)) < 3 OR char_length(trim(NEW.titulo)) > 120 THEN
    RAISE EXCEPTION 'El título debe tener entre 3 y 120 caracteres';
  END IF;

  IF NEW.contenido IS NULL OR char_length(trim(NEW.contenido)) < 10 OR char_length(trim(NEW.contenido)) > 1000 THEN
    RAISE EXCEPTION 'El contenido debe tener entre 10 y 1000 caracteres';
  END IF;

  NEW.titulo := trim(NEW.titulo);
  NEW.contenido := trim(NEW.contenido);
  NEW.imagen_url := trim(COALESCE(NEW.imagen_url, ''));
  NEW.link := trim(COALESCE(NEW.link, ''));

  IF NEW.imagen_url <> '' THEN
    IF char_length(NEW.imagen_url) > 500 OR NEW.imagen_url !~* '^https?://' THEN
      RAISE EXCEPTION 'URL de imagen inválida';
    END IF;
  END IF;

  IF NEW.link <> '' THEN
    IF char_length(NEW.link) > 300 OR NEW.link !~* '^(https?://|[a-z0-9.-]+\.[a-z]{2,})' THEN
      RAISE EXCEPTION 'Enlace externo inválido';
    END IF;
  END IF;

  IF current_user = 'service_role' OR auth.role() = 'service_role' OR public.is_admin() THEN
    NEW.autor_tipo := CASE WHEN NEW.autor_tipo IN ('admin', 'comunidad') THEN NEW.autor_tipo ELSE 'admin' END;
  ELSE
    NEW.autor_tipo := 'comunidad';
    NEW.link := '';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_noticia_insert ON public.noticias;
CREATE TRIGGER trg_validate_noticia_insert
  BEFORE INSERT ON public.noticias
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_noticia_before_insert();

-- 5. Habilitar Row Level Security (RLS) y políticas
ALTER TABLE public.profesores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resenas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.solicitudes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.noticias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reportes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;

-- Profesores
DROP POLICY IF EXISTS "profesores_select_public" ON public.profesores;
CREATE POLICY "profesores_select_public" ON public.profesores
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "profesores_insert_public" ON public.profesores;
CREATE POLICY "profesores_insert_public" ON public.profesores
  FOR INSERT WITH CHECK (
    public.is_admin()
    OR (
      char_length(trim(nombre)) > 0
      AND en_memoria = FALSE
      AND velas = 0
      AND rating = 0
      AND total_resenas = 0
      AND COALESCE(alerta, '') = ''
    )
  );

DROP POLICY IF EXISTS "profesores_update_admin" ON public.profesores;
CREATE POLICY "profesores_update_admin" ON public.profesores
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "profesores_delete_admin" ON public.profesores;
CREATE POLICY "profesores_delete_admin" ON public.profesores
  FOR DELETE USING (public.is_admin());

-- Reseñas
DROP POLICY IF EXISTS "resenas_select_public" ON public.resenas;
CREATE POLICY "resenas_select_public" ON public.resenas
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "resenas_insert_public" ON public.resenas;
CREATE POLICY "resenas_insert_public" ON public.resenas
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "resenas_update_admin" ON public.resenas;
CREATE POLICY "resenas_update_admin" ON public.resenas
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "resenas_delete_admin" ON public.resenas;
CREATE POLICY "resenas_delete_admin" ON public.resenas
  FOR DELETE USING (public.is_admin());

-- Solicitudes
DROP POLICY IF EXISTS "solicitudes_select_public" ON public.solicitudes;
CREATE POLICY "solicitudes_select_public" ON public.solicitudes
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "solicitudes_insert_public" ON public.solicitudes;
CREATE POLICY "solicitudes_insert_public" ON public.solicitudes
  FOR INSERT WITH CHECK (
    public.is_admin()
    OR (char_length(trim(curso)) > 0 AND char_length(trim(sede)) > 0 AND votos >= 1)
  );

DROP POLICY IF EXISTS "solicitudes_update_admin" ON public.solicitudes;
CREATE POLICY "solicitudes_update_admin" ON public.solicitudes
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "solicitudes_delete_admin" ON public.solicitudes;
CREATE POLICY "solicitudes_delete_admin" ON public.solicitudes
  FOR DELETE USING (public.is_admin());

-- Noticias (fase de prueba BETA: lectura y publicación comunitaria + moderación admin)
DROP POLICY IF EXISTS "noticias_select_public" ON public.noticias;
CREATE POLICY "noticias_select_public" ON public.noticias
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "noticias_write_admin" ON public.noticias;
DROP POLICY IF EXISTS "noticias_insert_public" ON public.noticias;
CREATE POLICY "noticias_insert_public" ON public.noticias
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "noticias_update_admin" ON public.noticias;
CREATE POLICY "noticias_update_admin" ON public.noticias
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "noticias_delete_admin" ON public.noticias;
CREATE POLICY "noticias_delete_admin" ON public.noticias
  FOR DELETE USING (public.is_admin());

-- Feedbacks
DROP POLICY IF EXISTS "feedbacks_select_public_or_admin" ON public.feedbacks;
CREATE POLICY "feedbacks_select_public_or_admin" ON public.feedbacks
  FOR SELECT USING (es_publico = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "feedbacks_insert_public" ON public.feedbacks;
CREATE POLICY "feedbacks_insert_public" ON public.feedbacks
  FOR INSERT WITH CHECK (
    public.is_admin()
    OR (
      char_length(trim(mensaje)) > 0
      AND es_publico = FALSE
      AND COALESCE(respuesta, '') = ''
      AND respondido_at IS NULL
    )
  );

DROP POLICY IF EXISTS "feedbacks_update_admin" ON public.feedbacks;
CREATE POLICY "feedbacks_update_admin" ON public.feedbacks
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "feedbacks_delete_admin" ON public.feedbacks;
CREATE POLICY "feedbacks_delete_admin" ON public.feedbacks
  FOR DELETE USING (public.is_admin());

-- Reportes
DROP POLICY IF EXISTS "reportes_insert_public" ON public.reportes;
CREATE POLICY "reportes_insert_public" ON public.reportes
  FOR INSERT WITH CHECK (
    public.is_admin()
    OR (char_length(trim(prof_id)) > 0 AND char_length(trim(res_id)) > 0 AND estado = 'pendiente')
  );

DROP POLICY IF EXISTS "reportes_select_admin" ON public.reportes;
CREATE POLICY "reportes_select_admin" ON public.reportes
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "reportes_update_admin" ON public.reportes;
CREATE POLICY "reportes_update_admin" ON public.reportes
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reportes_delete_admin" ON public.reportes;
CREATE POLICY "reportes_delete_admin" ON public.reportes
  FOR DELETE USING (public.is_admin());

-- App Config (carreras)
DROP POLICY IF EXISTS "app_config_select_public" ON public.app_config;
CREATE POLICY "app_config_select_public" ON public.app_config
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "app_config_write_admin" ON public.app_config;
CREATE POLICY "app_config_write_admin" ON public.app_config
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 6. Funciones RPC atómicas y seguras
CREATE OR REPLACE FUNCTION public.increment_resena_vote(p_resena_id TEXT, p_tipo TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_tipo = 'util' THEN
    UPDATE public.resenas SET util = util + 1 WHERE id = p_resena_id;
  ELSIF p_tipo = 'no_util' THEN
    UPDATE public.resenas SET no_util = no_util + 1 WHERE id = p_resena_id;
  ELSE
    RAISE EXCEPTION 'Tipo de voto inválido: %', p_tipo;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_profesor_vela(p_prof_id TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_velas INTEGER;
BEGIN
  UPDATE public.profesores
     SET velas = COALESCE(velas, 0) + 1
   WHERE id = p_prof_id
     AND en_memoria = TRUE
  RETURNING velas INTO v_velas;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profesor no encontrado o no está en modo En memoria';
  END IF;

  RETURN v_velas;
END;
$$;

CREATE OR REPLACE FUNCTION public.recommend_profesor_facultad(p_prof_id TEXT, p_facultad TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current INTEGER;
  v_next JSONB;
BEGIN
  IF char_length(trim(COALESCE(p_facultad, ''))) = 0 THEN
    RAISE EXCEPTION 'Facultad inválida';
  END IF;

  SELECT COALESCE((recomendaciones_facultad ->> p_facultad)::INTEGER, 0)
    INTO v_current
    FROM public.profesores
   WHERE id = p_prof_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profesor no encontrado';
  END IF;

  UPDATE public.profesores
     SET recomendaciones_facultad = jsonb_set(
       COALESCE(recomendaciones_facultad, '{}'::jsonb),
       ARRAY[p_facultad],
       to_jsonb(v_current + 1),
       TRUE
     )
   WHERE id = p_prof_id
  RETURNING recomendaciones_facultad INTO v_next;

  RETURN v_next;
END;
$$;

CREATE OR REPLACE FUNCTION public.add_profesor_curso(
  p_prof_id TEXT,
  p_curso TEXT,
  p_sedes TEXT[] DEFAULT '{}',
  p_facultades TEXT[] DEFAULT '{}'
)
RETURNS public.profesores
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prof public.profesores%ROWTYPE;
  v_cursos TEXT[];
  v_sedes TEXT[];
  v_facs TEXT[];
BEGIN
  IF char_length(trim(COALESCE(p_curso, ''))) < 3 OR char_length(p_curso) > 120 THEN
    RAISE EXCEPTION 'Nombre de curso inválido';
  END IF;

  SELECT * INTO v_prof FROM public.profesores WHERE id = p_prof_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profesor no encontrado';
  END IF;

  SELECT ARRAY(
    SELECT DISTINCT x FROM unnest(COALESCE(v_prof.cursos, '{}') || ARRAY[p_curso]) AS t(x)
    WHERE COALESCE(trim(x), '') <> ''
  ) INTO v_cursos;

  IF COALESCE(array_length(p_sedes, 1), 0) > 0 THEN
    SELECT ARRAY(
      SELECT DISTINCT x FROM unnest(COALESCE(v_prof.sedes, '{}') || p_sedes) AS t(x)
      WHERE COALESCE(trim(x), '') <> ''
    ) INTO v_sedes;
  ELSE
    v_sedes := COALESCE(v_prof.sedes, '{}');
  END IF;

  IF COALESCE(array_length(p_facultades, 1), 0) > 0 THEN
    SELECT ARRAY(
      SELECT DISTINCT x FROM unnest(COALESCE(v_prof.facultades, '{}') || p_facultades) AS t(x)
      WHERE COALESCE(trim(x), '') <> ''
    ) INTO v_facs;
  ELSE
    v_facs := COALESCE(v_prof.facultades, '{}');
  END IF;

  UPDATE public.profesores
     SET cursos = v_cursos,
         sedes = v_sedes,
         sede = COALESCE(v_sedes[1], v_prof.sede, ''),
         facultades = v_facs,
         facultad = COALESCE(v_facs[1], v_prof.facultad, '')
   WHERE id = p_prof_id
  RETURNING * INTO v_prof;

  RETURN v_prof;
END;
$$;

CREATE OR REPLACE FUNCTION public.vote_solicitud(
  p_solicitud_id TEXT,
  p_contacto JSONB DEFAULT NULL,
  p_periodo TEXT DEFAULT NULL
)
RETURNS public.solicitudes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sol public.solicitudes%ROWTYPE;
  v_periodo TEXT := NULLIF(trim(COALESCE(p_periodo, '')), '');
BEGIN
  UPDATE public.solicitudes
     SET votos = votos + 1,
         ultimo_voto = NOW(),
         periodo = CASE
           WHEN COALESCE(trim(periodo), '') = '' AND v_periodo IS NOT NULL THEN v_periodo
           ELSE periodo
         END,
         periodos = CASE
           WHEN v_periodo IS NOT NULL THEN jsonb_set(
             COALESCE(periodos, '{}'::jsonb),
             ARRAY[v_periodo],
             to_jsonb(COALESCE((COALESCE(periodos, '{}'::jsonb) ->> v_periodo)::INTEGER, 0) + 1),
             TRUE
           )
           ELSE COALESCE(periodos, '{}'::jsonb)
         END,
         contactos = CASE
           WHEN p_contacto IS NOT NULL
             AND (COALESCE(p_contacto ->> 'nombre', '') <> '' OR COALESCE(p_contacto ->> 'correo', '') <> '')
           THEN COALESCE(contactos, '[]'::jsonb) || jsonb_build_array(p_contacto)
           ELSE COALESCE(contactos, '[]'::jsonb)
         END
   WHERE id = p_solicitud_id
  RETURNING * INTO v_sol;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Solicitud no encontrada';
  END IF;

  RETURN v_sol;
END;
$$;

CREATE OR REPLACE FUNCTION public.merge_profesores(p_eliminar_id TEXT, p_destino_id TEXT)
RETURNS public.profesores
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_elim public.profesores%ROWTYPE;
  v_dest public.profesores%ROWTYPE;
  v_cursos TEXT[];
  v_facs TEXT[];
  v_sedes TEXT[];
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Acceso restringido a administradores';
  END IF;

  IF p_eliminar_id = p_destino_id THEN
    RAISE EXCEPTION 'No se puede fusionar un profesor consigo mismo';
  END IF;

  SELECT * INTO v_elim FROM public.profesores WHERE id = p_eliminar_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profesor origen no encontrado';
  END IF;

  SELECT * INTO v_dest FROM public.profesores WHERE id = p_destino_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profesor destino no encontrado';
  END IF;

  UPDATE public.resenas
     SET prof_id = p_destino_id,
         prof_nombre = v_dest.nombre,
         prof_fac = v_dest.facultad
   WHERE prof_id = p_eliminar_id;

  SELECT ARRAY(
    SELECT DISTINCT x FROM unnest(COALESCE(v_dest.cursos, '{}') || COALESCE(v_elim.cursos, '{}')) AS t(x)
    WHERE COALESCE(trim(x), '') <> ''
    ORDER BY x
  ) INTO v_cursos;

  SELECT ARRAY(
    SELECT DISTINCT x FROM unnest(COALESCE(v_dest.facultades, '{}') || COALESCE(v_elim.facultades, '{}')) AS t(x)
    WHERE COALESCE(trim(x), '') <> ''
  ) INTO v_facs;

  SELECT ARRAY(
    SELECT DISTINCT x FROM unnest(COALESCE(v_dest.sedes, '{}') || COALESCE(v_elim.sedes, '{}')) AS t(x)
    WHERE COALESCE(trim(x), '') <> ''
  ) INTO v_sedes;

  UPDATE public.profesores
     SET cursos = v_cursos,
         facultades = v_facs,
         facultad = COALESCE(v_facs[1], v_dest.facultad, ''),
         sedes = v_sedes,
         sede = COALESCE(v_sedes[1], v_dest.sede, '')
   WHERE id = p_destino_id;

  DELETE FROM public.profesores WHERE id = p_eliminar_id;

  PERFORM public.recalc_profesor_stats_for(p_destino_id);

  SELECT * INTO v_dest FROM public.profesores WHERE id = p_destino_id;
  RETURN v_dest;
END;
$$;

-- Permisos de ejecución para RPCs
GRANT EXECUTE ON FUNCTION public.increment_resena_vote(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_profesor_vela(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recommend_profesor_facultad(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.add_profesor_curso(TEXT, TEXT, TEXT[], TEXT[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.vote_solicitud(TEXT, JSONB, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.merge_profesores(TEXT, TEXT) TO authenticated;

-- Contador anónimo de lectores que llegan al final de "Sobre la plataforma"
INSERT INTO public.app_config (key, value)
VALUES ('acerca_lecturas', '{"count": 0}'::jsonb)
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.increment_acerca_lecturas()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  INSERT INTO public.app_config (key, value, updated_at)
  VALUES ('acerca_lecturas', '{"count": 1}'::jsonb, NOW())
  ON CONFLICT (key) DO UPDATE
    SET value = jsonb_build_object(
          'count',
          COALESCE((public.app_config.value ->> 'count')::INTEGER, 0) + 1
        ),
        updated_at = NOW()
  RETURNING (value ->> 'count')::INTEGER INTO v_count;

  RETURN COALESCE(v_count, 1);
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_acerca_lecturas() TO anon, authenticated;

-- 7. Permisos explícitos de esquema y tablas (requerido en proyectos nuevos de Supabase)
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT ALL ON TABLE
  public.profesores,
  public.resenas,
  public.solicitudes,
  public.noticias,
  public.feedbacks,
  public.reportes,
  public.app_config
TO service_role;

GRANT SELECT, INSERT ON TABLE
  public.profesores,
  public.resenas,
  public.solicitudes,
  public.noticias,
  public.feedbacks
TO anon;

GRANT SELECT ON TABLE
  public.app_config
TO anon;

GRANT INSERT ON TABLE
  public.reportes
TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profesores,
  public.resenas,
  public.solicitudes,
  public.noticias,
  public.feedbacks,
  public.reportes,
  public.app_config
TO authenticated;

-- 8. Habilitar Realtime en public.solicitudes (idempotente)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'solicitudes'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.solicitudes;
  END IF;
END $$;

-- 9. Bucket de Supabase Storage para imágenes de Noticias (tope 300 KB por archivo)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'noticias-img',
  'noticias-img',
  true,
  307200,
  ARRAY['image/webp', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "noticias_img_select_public" ON storage.objects;
CREATE POLICY "noticias_img_select_public" ON storage.objects
  FOR SELECT USING (bucket_id = 'noticias-img');

DROP POLICY IF EXISTS "noticias_img_insert_public" ON storage.objects;
CREATE POLICY "noticias_img_insert_public" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'noticias-img'
    AND name NOT LIKE '%..%'
  );

DROP POLICY IF EXISTS "noticias_img_delete_admin" ON storage.objects;
CREATE POLICY "noticias_img_delete_admin" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'noticias-img'
    AND public.is_admin()
  );
