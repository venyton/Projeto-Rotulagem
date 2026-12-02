-- The legacy TACO seed stored zero when total sugars were unavailable.
BEGIN;

UPDATE "Ingredient"
SET "sugarTotal" = NULL
WHERE "origin" = 'TACO'
  AND "sugarTotal" = 0
  AND "carbs" > 0;

UPDATE "TableItem"
SET "sugarTotal" = NULL
WHERE "source" IN ('TACO', 'Tabela oficial: TACO')
  AND "sugarTotal" = 0
  AND "carbs" > 0;

COMMIT;
