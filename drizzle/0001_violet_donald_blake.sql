CREATE TABLE `jina_search_usage` (
	`user_id` int NOT NULL,
	`usage_date` varchar(10) NOT NULL,
	`search_count` int NOT NULL DEFAULT 0,
	CONSTRAINT `jina_usage_user_day_uq` UNIQUE(`user_id`,`usage_date`)
);
--> statement-breakpoint
ALTER TABLE `jina_search_usage` ADD CONSTRAINT `jina_search_usage_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;