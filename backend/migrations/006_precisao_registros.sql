-- Um quarto de uma meta com 3 decimais pode exigir 5 casas.
ALTER TABLE registros_habitos ALTER COLUMN quantidade TYPE NUMERIC(14, 5);
