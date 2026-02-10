/*
  Warnings:

  - You are about to drop the column `isFake` on the `Part` table. All the data in the column will be lost.
  - You are about to drop the column `quantity` on the `Part` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Part" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "image" TEXT,
    "stats" TEXT,
    "hasIntegratedBit" BOOLEAN NOT NULL DEFAULT false,
    "isCX" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Part" ("createdAt", "hasIntegratedBit", "id", "image", "isCX", "name", "stats", "type", "updatedAt") SELECT "createdAt", "hasIntegratedBit", "id", "image", "isCX", "name", "stats", "type", "updatedAt" FROM "Part";
DROP TABLE "Part";
ALTER TABLE "new_Part" RENAME TO "Part";
CREATE UNIQUE INDEX "Part_name_type_isCX_key" ON "Part"("name", "type", "isCX");
CREATE TABLE "new_UserPart" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "partId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "fakeQuantity" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "UserPart_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "UserPart_partId_fkey" FOREIGN KEY ("partId") REFERENCES "Part" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_UserPart" ("id", "partId", "quantity", "userId") SELECT "id", "partId", "quantity", "userId" FROM "UserPart";
DROP TABLE "UserPart";
ALTER TABLE "new_UserPart" RENAME TO "UserPart";
CREATE UNIQUE INDEX "UserPart_userId_partId_key" ON "UserPart"("userId", "partId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
