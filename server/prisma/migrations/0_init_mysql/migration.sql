-- CreateTable
CREATE TABLE `Client` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `responsible` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `document` VARCHAR(191) NOT NULL,
    `type` ENUM('PESSOA_FISICA', 'PESSOA_JURIDICA', 'PROPRIEDADE_RURAL') NOT NULL,
    `city` VARCHAR(191) NOT NULL,
    `state` VARCHAR(191) NOT NULL,
    `address` TEXT NOT NULL,
    `notes` TEXT NOT NULL,
    `status` ENUM('ATIVO', 'INATIVO') NOT NULL DEFAULT 'ATIVO',
    `monthlyFee` VARCHAR(191) NOT NULL DEFAULT '0',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Animal` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `identification` VARCHAR(191) NOT NULL,
    `species` ENUM('EQUINO') NOT NULL,
    `breed` VARCHAR(191) NOT NULL,
    `sex` VARCHAR(191) NOT NULL,
    `birthDate` VARCHAR(191) NOT NULL,
    `weight` VARCHAR(191) NOT NULL,
    `color` VARCHAR(191) NOT NULL,
    `notes` TEXT NOT NULL,
    `status` ENUM('ATIVO', 'INATIVO') NOT NULL DEFAULT 'ATIVO',
    `monthlyFee` VARCHAR(191) NOT NULL DEFAULT '0',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Visit` (
    `id` VARCHAR(191) NOT NULL,
    `clientId` VARCHAR(191) NOT NULL,
    `date` VARCHAR(191) NOT NULL,
    `time` VARCHAR(191) NOT NULL,
    `type` VARCHAR(191) NOT NULL,
    `notes` TEXT NOT NULL,
    `status` ENUM('AGENDADA', 'ABERTA', 'FINALIZADA', 'CANCELADA') NOT NULL DEFAULT 'AGENDADA',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Visit_clientId_idx`(`clientId`),
    INDEX `Visit_date_idx`(`date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `VisitAttendance` (
    `id` VARCHAR(191) NOT NULL,
    `visitId` VARCHAR(191) NOT NULL,
    `animalId` VARCHAR(191) NOT NULL,
    `complaint` TEXT NOT NULL,
    `observations` TEXT NOT NULL,
    `diagnosis` TEXT NOT NULL,
    `procedures` TEXT NOT NULL,
    `recommendations` TEXT NOT NULL,
    `dente` TEXT NOT NULL DEFAULT (''),
    `troteFrio` TEXT NOT NULL DEFAULT (''),
    `troteCirculo` TEXT NOT NULL DEFAULT (''),
    `palpacoes` TEXT NOT NULL DEFAULT (''),
    `flexoes` TEXT NOT NULL DEFAULT (''),
    `trabalhoMontado` TEXT NOT NULL DEFAULT (''),
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `VisitAttendance_animalId_idx`(`animalId`),
    UNIQUE INDEX `VisitAttendance_visitId_animalId_key`(`visitId`, `animalId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AttendanceSupply` (
    `id` VARCHAR(191) NOT NULL,
    `attendanceId` VARCHAR(191) NOT NULL,
    `inventoryItemId` VARCHAR(191) NULL,
    `customName` VARCHAR(191) NULL,
    `customUnit` VARCHAR(191) NULL,
    `quantity` DOUBLE NOT NULL,
    `unitCost` VARCHAR(191) NOT NULL,
    `clientPrice` VARCHAR(191) NOT NULL DEFAULT '0',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AttendanceSupply_attendanceId_idx`(`attendanceId`),
    INDEX `AttendanceSupply_inventoryItemId_idx`(`inventoryItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AttendanceService` (
    `id` VARCHAR(191) NOT NULL,
    `attendanceId` VARCHAR(191) NOT NULL,
    `description` TEXT NOT NULL,
    `value` VARCHAR(191) NULL,
    `installmentsCount` INTEGER NOT NULL DEFAULT 1,
    `firstDueDate` VARCHAR(191) NULL,
    `isKm` BOOLEAN NOT NULL DEFAULT false,
    `kmDistance` VARCHAR(191) NULL,
    `kmMergedNote` TEXT NULL,
    `catalogId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `AttendanceService_attendanceId_idx`(`attendanceId`),
    INDEX `AttendanceService_catalogId_idx`(`catalogId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `AttendanceServiceInstallment` (
    `id` VARCHAR(191) NOT NULL,
    `serviceId` VARCHAR(191) NOT NULL,
    `number` INTEGER NOT NULL,
    `dueDate` VARCHAR(191) NOT NULL,
    `amount` VARCHAR(191) NOT NULL,
    `transactionId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `AttendanceServiceInstallment_transactionId_key`(`transactionId`),
    INDEX `AttendanceServiceInstallment_serviceId_idx`(`serviceId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ServiceCatalog` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `price` VARCHAR(191) NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Prescription` (
    `id` VARCHAR(191) NOT NULL,
    `clientId` VARCHAR(191) NOT NULL,
    `animalId` VARCHAR(191) NOT NULL,
    `visitId` VARCHAR(191) NULL,
    `date` VARCHAR(191) NOT NULL,
    `veterinarian` VARCHAR(191) NOT NULL,
    `notes` TEXT NOT NULL,
    `status` ENUM('ATIVA', 'FINALIZADA', 'CANCELADA') NOT NULL DEFAULT 'ATIVA',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Prescription_clientId_idx`(`clientId`),
    INDEX `Prescription_animalId_idx`(`animalId`),
    INDEX `Prescription_visitId_idx`(`visitId`),
    INDEX `Prescription_date_idx`(`date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Medication` (
    `id` VARCHAR(191) NOT NULL,
    `prescriptionId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `dosage` VARCHAR(191) NOT NULL,
    `frequency` VARCHAR(191) NOT NULL,
    `duration` VARCHAR(191) NOT NULL,
    `instructions` TEXT NOT NULL,

    INDEX `Medication_prescriptionId_idx`(`prescriptionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PurchaseExam` (
    `id` VARCHAR(191) NOT NULL,
    `animalId` VARCHAR(191) NULL,
    `animalName` VARCHAR(191) NOT NULL DEFAULT '',
    `requesterName` VARCHAR(191) NOT NULL,
    `requesterPhone` VARCHAR(191) NOT NULL,
    `date` VARCHAR(191) NOT NULL,
    `veterinarian` VARCHAR(191) NOT NULL,
    `examTypes` JSON NOT NULL,
    `price` VARCHAR(191) NOT NULL,
    `notes` TEXT NOT NULL,
    `result` ENUM('PENDENTE', 'APROVADO', 'REPROVADO') NOT NULL DEFAULT 'PENDENTE',
    `examLocation` VARCHAR(191) NOT NULL DEFAULT '',
    `ownerName` VARCHAR(191) NOT NULL DEFAULT '',
    `trainingLevel` VARCHAR(191) NOT NULL DEFAULT '',
    `purpose` VARCHAR(191) NOT NULL DEFAULT '',
    `height` VARCHAR(191) NOT NULL DEFAULT '',
    `registration` VARCHAR(191) NOT NULL DEFAULT '',
    `passport` VARCHAR(191) NOT NULL DEFAULT '',
    `hasAbnormalFindings` BOOLEAN NOT NULL DEFAULT false,
    `checklistSections` JSON NULL,
    `vitalSigns` JSON NULL,
    `musculoskeletalAssessment` TEXT NOT NULL DEFAULT (''),
    `flexionTests` JSON NULL,
    `radiographsPerformed` BOOLEAN NOT NULL DEFAULT false,
    `radiographAxialFindings` JSON NULL,
    `radiographLimbFindings` JSON NULL,
    `radiographObservation` TEXT NULL,
    `radiographFindingsRating` VARCHAR(191) NOT NULL DEFAULT '',
    `ultrasoundFindingsRating` VARCHAR(191) NOT NULL DEFAULT '',
    `mountedWork` TEXT NOT NULL DEFAULT (''),
    `conclusion` TEXT NULL,
    `imagesLink` TEXT NOT NULL DEFAULT (''),
    `veterinarianCrmv` VARCHAR(191) NOT NULL DEFAULT '',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `PurchaseExam_animalId_idx`(`animalId`),
    INDEX `PurchaseExam_date_idx`(`date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryItem` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `category` ENUM('MEDICAMENTO', 'VACINA', 'MATERIAL', 'OUTRO') NOT NULL,
    `unit` VARCHAR(191) NOT NULL,
    `quantity` DOUBLE NOT NULL,
    `minQuantity` INTEGER NOT NULL,
    `expirationDate` VARCHAR(191) NOT NULL,
    `batchNumber` VARCHAR(191) NOT NULL DEFAULT '',
    `supplier` VARCHAR(191) NOT NULL,
    `notes` TEXT NOT NULL,
    `purchasePrice` VARCHAR(191) NOT NULL DEFAULT '0',
    `salePrice` VARCHAR(191) NOT NULL DEFAULT '0',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Purchase` (
    `id` VARCHAR(191) NOT NULL,
    `supplier` VARCHAR(191) NOT NULL,
    `date` VARCHAR(191) NOT NULL,
    `notes` TEXT NOT NULL,
    `status` ENUM('PENDENTE', 'RECEBIDA', 'CANCELADA') NOT NULL DEFAULT 'PENDENTE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PurchaseItem` (
    `id` VARCHAR(191) NOT NULL,
    `purchaseId` VARCHAR(191) NOT NULL,
    `inventoryItemId` VARCHAR(191) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `unitPrice` VARCHAR(191) NOT NULL,

    INDEX `PurchaseItem_purchaseId_idx`(`purchaseId`),
    INDEX `PurchaseItem_inventoryItemId_idx`(`inventoryItemId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Transaction` (
    `id` VARCHAR(191) NOT NULL,
    `type` ENUM('RECEITA', 'DESPESA') NOT NULL,
    `description` TEXT NOT NULL,
    `amount` VARCHAR(191) NOT NULL,
    `dueDate` VARCHAR(191) NOT NULL,
    `clientId` VARCHAR(191) NULL,
    `notes` TEXT NOT NULL,
    `status` ENUM('PENDENTE', 'PAGO', 'ATRASADO') NOT NULL DEFAULT 'PENDENTE',
    `paidAt` VARCHAR(191) NOT NULL DEFAULT '',
    `paymentMethod` VARCHAR(191) NOT NULL DEFAULT '',
    `animalId` VARCHAR(191) NULL,
    `visitAttendanceId` VARCHAR(191) NULL,
    `origin` ENUM('ATENDIMENTO', 'INSUMOS', 'COBRANCA_AVULSA', 'MENSALIDADE') NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Transaction_clientId_idx`(`clientId`),
    INDEX `Transaction_visitAttendanceId_origin_idx`(`visitAttendanceId`, `origin`),
    INDEX `Transaction_dueDate_idx`(`dueDate`),
    INDEX `Transaction_clientId_dueDate_idx`(`clientId`, `dueDate`),
    INDEX `Transaction_origin_dueDate_idx`(`origin`, `dueDate`),
    INDEX `Transaction_animalId_idx`(`animalId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Charge` (
    `id` VARCHAR(191) NOT NULL,
    `title` TEXT NOT NULL,
    `clientId` VARCHAR(191) NOT NULL,
    `notes` TEXT NOT NULL,
    `installmentsCount` INTEGER NOT NULL DEFAULT 1,
    `firstDueDate` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Charge_clientId_idx`(`clientId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ChargeItem` (
    `id` VARCHAR(191) NOT NULL,
    `chargeId` VARCHAR(191) NOT NULL,
    `animalId` VARCHAR(191) NOT NULL,
    `value` VARCHAR(191) NOT NULL,

    INDEX `ChargeItem_animalId_idx`(`animalId`),
    UNIQUE INDEX `ChargeItem_chargeId_animalId_key`(`chargeId`, `animalId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ChargeInstallment` (
    `id` VARCHAR(191) NOT NULL,
    `chargeId` VARCHAR(191) NOT NULL,
    `number` INTEGER NOT NULL,
    `dueDate` VARCHAR(191) NOT NULL,
    `amount` VARCHAR(191) NOT NULL,
    `transactionId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `ChargeInstallment_transactionId_key`(`transactionId`),
    INDEX `ChargeInstallment_chargeId_idx`(`chargeId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `SystemUser` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `role` ENUM('ADMIN', 'VETERINARIO') NOT NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `hidden` BOOLEAN NOT NULL DEFAULT false,
    `password` VARCHAR(191) NOT NULL,
    `tokenVersion` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `SystemUser_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ClinicSettings` (
    `id` VARCHAR(191) NOT NULL DEFAULT 'default',
    `name` VARCHAR(191) NOT NULL DEFAULT '',
    `document` VARCHAR(191) NOT NULL DEFAULT '',
    `phone` VARCHAR(191) NOT NULL DEFAULT '',
    `email` VARCHAR(191) NOT NULL DEFAULT '',
    `address` VARCHAR(191) NOT NULL DEFAULT '',
    `bankName` VARCHAR(191) NOT NULL DEFAULT '',
    `pixKey` VARCHAR(191) NOT NULL DEFAULT '',
    `accountHolder` VARCHAR(191) NOT NULL DEFAULT '',
    `kmRate` VARCHAR(191) NOT NULL DEFAULT '0',
    `closedThrough` VARCHAR(191) NOT NULL DEFAULT '',
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_AnimalToClient` (
    `A` VARCHAR(191) NOT NULL,
    `B` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `_AnimalToClient_AB_unique`(`A`, `B`),
    INDEX `_AnimalToClient_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `_AnimalToVisit` (
    `A` VARCHAR(191) NOT NULL,
    `B` VARCHAR(191) NOT NULL,

    UNIQUE INDEX `_AnimalToVisit_AB_unique`(`A`, `B`),
    INDEX `_AnimalToVisit_B_index`(`B`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Visit` ADD CONSTRAINT `Visit_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `Client`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `VisitAttendance` ADD CONSTRAINT `VisitAttendance_visitId_fkey` FOREIGN KEY (`visitId`) REFERENCES `Visit`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AttendanceSupply` ADD CONSTRAINT `AttendanceSupply_attendanceId_fkey` FOREIGN KEY (`attendanceId`) REFERENCES `VisitAttendance`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AttendanceSupply` ADD CONSTRAINT `AttendanceSupply_inventoryItemId_fkey` FOREIGN KEY (`inventoryItemId`) REFERENCES `InventoryItem`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AttendanceService` ADD CONSTRAINT `AttendanceService_attendanceId_fkey` FOREIGN KEY (`attendanceId`) REFERENCES `VisitAttendance`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AttendanceService` ADD CONSTRAINT `AttendanceService_catalogId_fkey` FOREIGN KEY (`catalogId`) REFERENCES `ServiceCatalog`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AttendanceServiceInstallment` ADD CONSTRAINT `AttendanceServiceInstallment_serviceId_fkey` FOREIGN KEY (`serviceId`) REFERENCES `AttendanceService`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `AttendanceServiceInstallment` ADD CONSTRAINT `AttendanceServiceInstallment_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `Transaction`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Prescription` ADD CONSTRAINT `Prescription_animalId_fkey` FOREIGN KEY (`animalId`) REFERENCES `Animal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Prescription` ADD CONSTRAINT `Prescription_visitId_fkey` FOREIGN KEY (`visitId`) REFERENCES `Visit`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Medication` ADD CONSTRAINT `Medication_prescriptionId_fkey` FOREIGN KEY (`prescriptionId`) REFERENCES `Prescription`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseExam` ADD CONSTRAINT `PurchaseExam_animalId_fkey` FOREIGN KEY (`animalId`) REFERENCES `Animal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseItem` ADD CONSTRAINT `PurchaseItem_purchaseId_fkey` FOREIGN KEY (`purchaseId`) REFERENCES `Purchase`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PurchaseItem` ADD CONSTRAINT `PurchaseItem_inventoryItemId_fkey` FOREIGN KEY (`inventoryItemId`) REFERENCES `InventoryItem`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Transaction` ADD CONSTRAINT `Transaction_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `Client`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Transaction` ADD CONSTRAINT `Transaction_animalId_fkey` FOREIGN KEY (`animalId`) REFERENCES `Animal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Transaction` ADD CONSTRAINT `Transaction_visitAttendanceId_fkey` FOREIGN KEY (`visitAttendanceId`) REFERENCES `VisitAttendance`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Charge` ADD CONSTRAINT `Charge_clientId_fkey` FOREIGN KEY (`clientId`) REFERENCES `Client`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ChargeItem` ADD CONSTRAINT `ChargeItem_chargeId_fkey` FOREIGN KEY (`chargeId`) REFERENCES `Charge`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ChargeItem` ADD CONSTRAINT `ChargeItem_animalId_fkey` FOREIGN KEY (`animalId`) REFERENCES `Animal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ChargeInstallment` ADD CONSTRAINT `ChargeInstallment_chargeId_fkey` FOREIGN KEY (`chargeId`) REFERENCES `Charge`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ChargeInstallment` ADD CONSTRAINT `ChargeInstallment_transactionId_fkey` FOREIGN KEY (`transactionId`) REFERENCES `Transaction`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_AnimalToClient` ADD CONSTRAINT `_AnimalToClient_A_fkey` FOREIGN KEY (`A`) REFERENCES `Animal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_AnimalToClient` ADD CONSTRAINT `_AnimalToClient_B_fkey` FOREIGN KEY (`B`) REFERENCES `Client`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_AnimalToVisit` ADD CONSTRAINT `_AnimalToVisit_A_fkey` FOREIGN KEY (`A`) REFERENCES `Animal`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `_AnimalToVisit` ADD CONSTRAINT `_AnimalToVisit_B_fkey` FOREIGN KEY (`B`) REFERENCES `Visit`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

