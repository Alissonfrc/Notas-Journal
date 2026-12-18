ALTER TABLE habitos ADD COLUMN tipo_registro VARCHAR(10) NOT NULL DEFAULT 'continuo';

UPDATE habitos h SET tipo_registro = 'discreto'
WHERE h.meta_diaria = trunc(h.meta_diaria)
  AND NOT EXISTS (SELECT 1 FROM registros_habitos r WHERE r.habito_id=h.id
                  AND r.quantidade <> trunc(r.quantidade));

ALTER TABLE habitos ADD CONSTRAINT habitos_tipo_registro_valido CHECK (
  tipo_registro = 'continuo' OR
  (tipo_registro = 'discreto' AND meta_diaria = trunc(meta_diaria)) OR
  (tipo_registro = 'check' AND tipo = 'construir' AND meta_diaria = 1)
);

-- Serializa gravações do mesmo hábito para evitar dois checks simultâneos.
CREATE FUNCTION validar_registro_habito() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE modo VARCHAR(10);
BEGIN
  SELECT tipo_registro INTO modo FROM habitos WHERE id=NEW.habito_id FOR NO KEY UPDATE;
  IF modo='discreto' AND NEW.quantidade <> trunc(NEW.quantidade) THEN
    RAISE EXCEPTION USING ERRCODE='P1001', MESSAGE='Informe uma quantidade inteira para este hábito.';
  END IF;
  IF modo='check' THEN
    IF NEW.quantidade <> 1 THEN
      RAISE EXCEPTION USING ERRCODE='P1001', MESSAGE='Cada check deve ter quantidade 1.';
    END IF;
    IF EXISTS (SELECT 1 FROM registros_habitos r WHERE r.habito_id=NEW.habito_id AND r.id<>NEW.id
      AND (r.data_hora AT TIME ZONE 'America/Sao_Paulo')::date =
          (NEW.data_hora AT TIME ZONE 'America/Sao_Paulo')::date) THEN
      RAISE EXCEPTION USING ERRCODE='P1002', MESSAGE='Este hábito já foi marcado nesse dia.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER validar_registro BEFORE INSERT OR UPDATE ON registros_habitos
FOR EACH ROW EXECUTE FUNCTION validar_registro_habito();

CREATE FUNCTION validar_mudanca_tipo_registro() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.tipo_registro='discreto' AND EXISTS (
    SELECT 1 FROM registros_habitos WHERE habito_id=NEW.id AND quantidade<>trunc(quantidade)
  ) THEN
    RAISE EXCEPTION USING ERRCODE='P1002', MESSAGE='Há registros fracionários no histórico. Mantenha o tipo contínuo.';
  END IF;
  IF NEW.tipo_registro='check' AND EXISTS (
    SELECT 1 FROM registros_habitos WHERE habito_id=NEW.id
    GROUP BY (data_hora AT TIME ZONE 'America/Sao_Paulo')::date
    HAVING count(*)>1 OR max(quantidade)<>1
  ) THEN
    RAISE EXCEPTION USING ERRCODE='P1002', MESSAGE='Para usar check, o histórico deve ter apenas um registro de valor 1 por dia registrado.';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER validar_mudanca_tipo BEFORE UPDATE OF tipo_registro ON habitos
FOR EACH ROW WHEN (OLD.tipo_registro IS DISTINCT FROM NEW.tipo_registro)
EXECUTE FUNCTION validar_mudanca_tipo_registro();
