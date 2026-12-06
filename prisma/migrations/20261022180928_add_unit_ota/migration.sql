-- CreateTable
CREATE TABLE "Unit" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "propertyId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'Standard',
    "capacity" INTEGER NOT NULL DEFAULT 2,
    "roomCount" INTEGER NOT NULL DEFAULT 1,
    "basePrice" INTEGER NOT NULL DEFAULT 0,
    "floor" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Unit_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OtaSource" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "unitId" INTEGER NOT NULL,
    "platform" TEXT NOT NULL,
    "connectionType" TEXT NOT NULL DEFAULT 'ical',
    "importUrl" TEXT,
    "importEnabled" BOOLEAN NOT NULL DEFAULT true,
    "exportToken" TEXT NOT NULL,
    "lastSyncedAt" DATETIME,
    "lastSyncStatus" TEXT NOT NULL DEFAULT 'never',
    "lastSyncMessage" TEXT,
    "syncFailCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "OtaSource_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Unit_propertyId_idx" ON "Unit"("propertyId");

-- CreateIndex
CREATE INDEX "Unit_status_idx" ON "Unit"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Unit_propertyId_name_key" ON "Unit"("propertyId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "OtaSource_exportToken_key" ON "OtaSource"("exportToken");

-- CreateIndex
CREATE INDEX "OtaSource_unitId_idx" ON "OtaSource"("unitId");

-- CreateIndex
CREATE INDEX "OtaSource_platform_idx" ON "OtaSource"("platform");

-- CreateIndex
CREATE UNIQUE INDEX "OtaSource_unitId_platform_key" ON "OtaSource"("unitId", "platform");
