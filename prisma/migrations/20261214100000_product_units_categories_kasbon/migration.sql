-- CreateEnum
CREATE TYPE "debts_status" AS ENUM ('open', 'paid');

-- CreateTable
CREATE TABLE "categories" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "icon" VARCHAR(50) NOT NULL DEFAULT 'box',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(0),
    "updated_at" TIMESTAMP(0),

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "categories_name_unique" ON "categories"("name");

-- Backfill categories from the old products.category strings
INSERT INTO "categories" ("name", "icon", "sort_order", "created_at", "updated_at")
SELECT DISTINCT trim("category"), 'box', 0, now(), now()
FROM "products"
WHERE "category" IS NOT NULL AND trim("category") <> '';

-- AlterTable
ALTER TABLE "products" ADD COLUMN "category_id" BIGINT,
ADD COLUMN "unit" VARCHAR(20) NOT NULL DEFAULT 'pcs';

-- Point each product at its category before the old column is dropped
UPDATE "products" p
SET "category_id" = c."id"
FROM "categories" c
WHERE p."category" IS NOT NULL AND trim(p."category") = c."name";

-- DropIndex
DROP INDEX "products_category_index";

-- AlterTable
ALTER TABLE "products" DROP COLUMN "category";

-- AlterTable
ALTER TABLE "transaction_items" ADD COLUMN "unit_factor" INTEGER,
ADD COLUMN "unit_id" BIGINT,
ADD COLUMN "unit_label" VARCHAR(50);

-- CreateTable
CREATE TABLE "product_units" (
    "id" BIGSERIAL NOT NULL,
    "product_id" BIGINT NOT NULL,
    "label" VARCHAR(50) NOT NULL,
    "factor" INTEGER NOT NULL,
    "price" INTEGER NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(0),
    "updated_at" TIMESTAMP(0),

    CONSTRAINT "product_units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "debts" (
    "id" BIGSERIAL NOT NULL,
    "transaction_id" BIGINT NOT NULL,
    "user_id" BIGINT,
    "customer_name" VARCHAR(255) NOT NULL,
    "amount" INTEGER NOT NULL,
    "paid_amount" INTEGER NOT NULL DEFAULT 0,
    "status" "debts_status" NOT NULL DEFAULT 'open',
    "note" TEXT,
    "created_at" TIMESTAMP(0),
    "paid_at" TIMESTAMP(0),

    CONSTRAINT "debts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "product_units_product_id_idx" ON "product_units"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_units_product_id_label_unique" ON "product_units"("product_id", "label");

-- CreateIndex
CREATE UNIQUE INDEX "debts_transaction_id_unique" ON "debts"("transaction_id");

-- CreateIndex
CREATE INDEX "debts_status_created_at_idx" ON "debts"("status", "created_at");

-- CreateIndex
CREATE INDEX "debts_user_id_idx" ON "debts"("user_id");

-- CreateIndex
CREATE INDEX "products_category_id_idx" ON "products"("category_id");

-- CreateIndex
CREATE INDEX "transaction_items_unit_id_idx" ON "transaction_items"("unit_id");

-- AddForeignKey
ALTER TABLE "product_units" ADD CONSTRAINT "product_units_product_id_foreign" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "debts" ADD CONSTRAINT "debts_transaction_id_foreign" FOREIGN KEY ("transaction_id") REFERENCES "transactions"("id") ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "debts" ADD CONSTRAINT "debts_user_id_foreign" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_foreign" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "transaction_items" ADD CONSTRAINT "transaction_items_unit_id_foreign" FOREIGN KEY ("unit_id") REFERENCES "product_units"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
