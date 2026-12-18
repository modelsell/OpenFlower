CREATE TABLE IF NOT EXISTS `canvas` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `userId` INT NOT NULL,
  `projectId` INT NOT NULL,
  `canvasId` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NULL,
  `content` LONGTEXT NULL,
  `contentUrl` VARCHAR(500) NULL,
  `snapshotUrl` VARCHAR(500) NULL,
  `version` INT DEFAULT 1,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deletedAt` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UQ_canvas_user_project_id` (`userId`,`projectId`,`canvasId`),
  INDEX `IDX_canvas_updatedAt` (`updatedAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;