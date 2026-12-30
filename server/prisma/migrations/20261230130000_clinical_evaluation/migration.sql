-- Avaliacao clinica (exame independente, com menu proprio).
CREATE TABLE `ClinicalEvaluation` (
    `id` VARCHAR(191) NOT NULL,
    `animalId` VARCHAR(191) NULL,
    `animalName` VARCHAR(191) NOT NULL DEFAULT '',
    `date` VARCHAR(191) NOT NULL,
    `veterinarian` VARCHAR(191) NOT NULL,
    `veterinarianCrmv` VARCHAR(191) NOT NULL DEFAULT '',
    `ownerName` VARCHAR(191) NOT NULL DEFAULT '',
    `age` VARCHAR(191) NOT NULL DEFAULT '',
    `breed` VARCHAR(191) NOT NULL DEFAULT '',
    `coat` VARCHAR(191) NOT NULL DEFAULT '',
    `registration` VARCHAR(191) NOT NULL DEFAULT '',
    `weight` VARCHAR(191) NOT NULL DEFAULT '',
    `sections` JSON NULL,
    `notes` TEXT NOT NULL DEFAULT (''),
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `ClinicalEvaluation_animalId_idx`(`animalId`),
    INDEX `ClinicalEvaluation_date_idx`(`date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `ClinicalEvaluation` ADD CONSTRAINT `ClinicalEvaluation_animalId_fkey` FOREIGN KEY (`animalId`) REFERENCES `Animal`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
