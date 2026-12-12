ALTER TABLE `podcast_lists` ADD `kind` text DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE `podcast_lists` ADD `rules` text;