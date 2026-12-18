ALTER TABLE `canvas_assets`
  ADD COLUMN IF NOT EXISTS `sourceJson` TEXT NULL AFTER `tagsJson`;
