-- AlterTable
ALTER TABLE `InventoryItem`
    ADD COLUMN `purchasePrice` VARCHAR(191) NOT NULL DEFAULT '0',
    ADD COLUMN `salePrice` VARCHAR(191) NOT NULL DEFAULT '0';

-- AlterTable
ALTER TABLE `VisitAttendance`
    ADD COLUMN `serviceValue` VARCHAR(191) NOT NULL DEFAULT '0';

-- AlterTable
ALTER TABLE `Transaction`
    ADD COLUMN `visitAttendanceId` VARCHAR(191) NULL,
    ADD COLUMN `origin` ENUM('ATENDIMENTO', 'INSUMOS') NULL;

-- CreateTable
CREATE TABLE `AttendanceSupply` (
    `id` VARCHAR(191) NOT NULL,
    `attendanceId` VARCHAR(191) NOT NULL,
    `inventoryItemId` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `unitCost` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AttendanceSupply_attendanceId_idx`(`attendanceId`),
    INDEX `AttendanceSupply_inventoryItemId_idx`(`inventoryItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Transaction_visitAttendanceId_origin_key` ON `Transaction`(`visitAttendanceId`, `origin`);

-- AddForeignKey
ALTER TABLE `AttendanceSupply` ADD CONSTRAINT `AttendanceSupply_attendanceId_fkey` FOREIGN KEY (`attendanceId`) REFERENCES `VisitAttendance`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AttendanceSupply` ADD CONSTRAINT `AttendanceSupply_inventoryItemId_fkey` FOREIGN KEY (`inventoryItemId`) REFERENCES `InventoryItem`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Transaction` ADD CONSTRAINT `Transaction_visitAttendanceId_fkey` FOREIGN KEY (`visitAttendanceId`) REFERENCES `VisitAttendance`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
