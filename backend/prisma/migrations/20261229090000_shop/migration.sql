-- AlterTable
ALTER TABLE "item_types" ADD COLUMN "price" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "coin_entries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "reason" VARCHAR(8) NOT NULL,
    "ref_id" VARCHAR(36) NOT NULL,
    "occurred_at" TIMESTAMPTZ NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coin_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_items" (
    "user_id" UUID NOT NULL,
    "item_code" VARCHAR(16) NOT NULL,
    "acquired_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_items_pkey" PRIMARY KEY ("user_id","item_code")
);

-- CreateIndex
CREATE INDEX "coin_entries_user_id_occurred_at_idx" ON "coin_entries"("user_id", "occurred_at");

-- CreateIndex
CREATE UNIQUE INDEX "coin_entries_user_id_reason_ref_id_key" ON "coin_entries"("user_id", "reason", "ref_id");

-- AddForeignKey
ALTER TABLE "coin_entries" ADD CONSTRAINT "coin_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_items" ADD CONSTRAINT "user_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_items" ADD CONSTRAINT "user_items_item_code_fkey" FOREIGN KEY ("item_code") REFERENCES "item_types"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Ràng buộc CHECK (Prisma không khai báo được)
ALTER TABLE "item_types" ADD CONSTRAINT "item_types_price" CHECK (price >= 0);
ALTER TABLE "coin_entries" ADD CONSTRAINT "coin_entries_reason" CHECK ((reason = 'focus' AND amount > 0) OR (reason = 'purchase' AND amount < 0));

-- Giá của đồ vật đã có trong bảng (BR-14): bản triển khai chỉ chạy migration, không chạy lại seeder
UPDATE "item_types" SET "price" = CASE
    WHEN code IN ('cactus', 'frame', 'catbed') THEN 50
    WHEN code IN ('fan', 'tv', 'catsit') THEN 150
    ELSE 300 END
WHERE code IN ('cactus', 'frame', 'catbed', 'fan', 'tv', 'catsit', 'vinyl', 'musicbox');

-- Tài khoản có trước cửa hàng giữ miễn phí 8 đồ vốn đang dùng được (BR-16)
INSERT INTO "user_items" ("user_id", "item_code")
SELECT u.id, t.code FROM "users" u CROSS JOIN "item_types" t
WHERE t.code IN ('cactus', 'frame', 'catbed', 'fan', 'tv', 'catsit', 'vinyl', 'musicbox');
