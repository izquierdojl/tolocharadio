CREATE TABLE `podcast_shares` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` integer NOT NULL,
	`kind` text NOT NULL,
	`podcast_id` integer NOT NULL,
	`episode_id` integer,
	`token_hash` text NOT NULL,
	`expires_at` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`podcast_id`) REFERENCES `podcasts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`episode_id`) REFERENCES `podcast_episodes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `podcast_shares_token_hash_unique` ON `podcast_shares` (`token_hash`);--> statement-breakpoint
CREATE INDEX `podcast_shares_user` ON `podcast_shares` (`user_id`);--> statement-breakpoint
CREATE INDEX `podcast_shares_episode` ON `podcast_shares` (`episode_id`);--> statement-breakpoint
CREATE INDEX `podcast_shares_expires` ON `podcast_shares` (`expires_at`);