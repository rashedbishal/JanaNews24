# Admin mutation audit coverage

This table is generated from the mutating admin route inventory and
`config/audit.php`. `old/new` means the action writes both old and new values
where the mutation has a prior state; create actions write `null` old values.

| Route                                   | Controller/action                             | Audit action or exemption       | Old/new |
| --------------------------------------- | --------------------------------------------- | ------------------------------- | ------- |
| `admin.ad-campaigns.store`              | AdvertisingController@storeCampaign           | `ad_campaign.created`           | yes     |
| `admin.ad-campaigns.update`             | AdvertisingController@updateCampaign          | `ad_campaign.updated`           | yes     |
| `admin.ad-campaigns.destroy`            | AdvertisingController@destroyCampaign         | `ad_campaign.deleted`           | yes     |
| `admin.ad-networks.store`               | AdvertisingController@storeNetwork            | `ad_network.created`            | yes     |
| `admin.ad-networks.update`              | AdvertisingController@updateNetwork           | `ad_network.updated`            | yes     |
| `admin.ad-networks.destroy`             | AdvertisingController@destroyNetwork          | `ad_network.deleted`            | yes     |
| `admin.ad-placements.store`             | AdvertisingController@storePlacement          | `ad_placement.created`          | yes     |
| `admin.ad-placements.update`            | AdvertisingController@updatePlacement         | `ad_placement.updated`          | yes     |
| `admin.ad-placements.destroy`           | AdvertisingController@destroyPlacement        | `ad_placement.deleted`          | yes     |
| `admin.advertisements.store`            | AdvertisingController@storeAdvertisement      | `advertisement.created`         | yes     |
| `admin.advertisements.update`           | AdvertisingController@updateAdvertisement     | `advertisement.updated`         | yes     |
| `admin.advertisements.destroy`          | AdvertisingController@destroyAdvertisement    | `advertisement.deleted`         | yes     |
| `admin.admin-users.store`               | AdminAccountController@store                  | `admin.created`                 | yes     |
| `admin.admin-users.update`              | AdminAccountController@update                 | `admin.updated`                 | yes     |
| `admin.admin-users.destroy`             | AdminAccountController@destroy                | `admin.deleted`                 | yes     |
| `admin.admin-users.activate`            | AdminAccountController@activate               | `admin.activated`               | yes     |
| `admin.admin-users.deactivate`          | AdminAccountController@deactivate             | `admin.deactivated`             | yes     |
| `admin.admin-users.password.reset`      | AdminAccountController@resetPassword          | `admin.password_reset`          | yes     |
| `admin.articles.direct.store`           | DirectArticleController@store                 | `article.posted`                | yes     |
| `admin.articles.direct.update`          | DirectArticleController@update                | `article.updated`               | yes     |
| `admin.articles.repost`                 | DirectArticleController@repost                | `article.reposted`              | yes     |
| `admin.articles.publish-now`            | DirectArticleController@publishNow            | `article.published`             | yes     |
| `admin.articles.corrections.store`      | CorrectionController@store                    | `article.correction_created`    | yes     |
| `admin.articles.archive`                | ArticlePublishController@archive              | `article.archived`              | yes     |
| `admin.breaking-news.store`             | BreakingNewsController@store                  | `breaking_news.created`         | yes     |
| `admin.breaking-news.update`            | BreakingNewsController@update                 | `breaking_news.updated`         | yes     |
| `admin.breaking-news.destroy`           | BreakingNewsController@destroy                | `breaking_news.deleted`         | yes     |
| `admin.breaking-news.reorder`           | BreakingNewsController@reorder                | `breaking_news.reordered`       | yes     |
| `admin.categories.store`                | CategoryController@store                      | `category.created`              | yes     |
| `admin.categories.update`               | CategoryController@update                     | `category.updated`              | yes     |
| `admin.categories.destroy`              | CategoryController@destroy                    | `category.deleted`              | yes     |
| `admin.categories.reorder`              | CategoryOrderController@store                 | `category.reordered`            | yes     |
| `admin.comments.update`                 | CommentModerationController@update            | `comment.moderated`             | yes     |
| `admin.comments.bulk`                   | CommentModerationController@bulk              | `comment.bulk_moderated`        | yes     |
| `admin.contributors.store`              | ContributorController@store                   | `contributor.created`           | yes     |
| `admin.contributors.update`             | ContributorController@update                  | `contributor.updated`           | yes     |
| `admin.contributors.destroy`            | ContributorController@destroy                 | `contributor.deleted`           | yes     |
| `admin.external-videos.store`           | ExternalVideoController@store                 | `external_video.created`        | yes     |
| `admin.external-videos.update`          | ExternalVideoController@update                | `external_video.updated`        | yes     |
| `admin.external-videos.destroy`         | ExternalVideoController@destroy               | `external_video.deleted`        | yes     |
| `admin.external-videos.resolve`         | ExternalVideoResolveController                | Exempt: JSON provider lookup    | n/a     |
| `admin.galleries.store`                 | GalleryController@store                       | `gallery.created`               | yes     |
| `admin.galleries.update`                | GalleryController@update                      | `gallery.updated`               | yes     |
| `admin.galleries.destroy`               | GalleryController@destroy                     | `gallery.deleted`               | yes     |
| `admin.galleries.publish`               | GalleryStatusController@publish               | `gallery.published`             | yes     |
| `admin.galleries.archive`               | GalleryStatusController@archive               | `gallery.archived`              | yes     |
| `admin.galleries.items.store`           | GalleryItemsController@store                  | `gallery.items_added`           | yes     |
| `admin.galleries.items.update`          | GalleryItemsController@update                 | `gallery.item_updated`          | yes     |
| `admin.galleries.items.destroy`         | GalleryItemsController@destroy                | `gallery.item_removed`          | yes     |
| `admin.galleries.items.reorder`         | GalleryItemsController@reorder                | `gallery.items_reordered`       | yes     |
| `admin.homepage-sections.store`         | HomepageSectionController@store               | `homepage_section.created`      | yes     |
| `admin.homepage-sections.update`        | HomepageSectionController@update              | `homepage_section.updated`      | yes     |
| `admin.homepage-sections.destroy`       | HomepageSectionController@destroy             | `homepage_section.deleted`      | yes     |
| `admin.homepage-sections.reorder`       | HomepageSectionController@reorder             | `homepage_section.reordered`    | yes     |
| `admin.homepage-sections.items.store`   | HomepageItemController@store                  | `homepage_item.added`           | yes     |
| `admin.homepage-sections.items.reorder` | HomepageItemController@reorder                | `homepage_item.reordered`       | yes     |
| `admin.homepage-items.update`           | HomepageItemController@update                 | `homepage_item.updated`         | yes     |
| `admin.homepage-items.destroy`          | HomepageItemController@destroy                | `homepage_item.deleted`         | yes     |
| `admin.locale.update`                   | LocaleController                              | Exempt: locale preference       | n/a     |
| `admin.media.store`                     | MediaController@store                         | `media.uploaded`                | yes     |
| `admin.media.update`                    | MediaController@update                        | `media.metadata_updated`        | yes     |
| `admin.media.destroy`                   | MediaController@destroy                       | `media.deleted`                 | yes     |
| `admin.media.uploads.init`              | MediaUploadController@store                   | Exempt: chunk upload part       | n/a     |
| `admin.media.uploads.chunk`             | MediaUploadController@chunk                   | Exempt: chunk upload part       | n/a     |
| `admin.media.uploads.complete`          | MediaUploadController@complete                | Exempt: chunk upload part       | n/a     |
| `admin.media.uploads.destroy`           | MediaUploadController@destroy                 | Exempt: chunk upload part       | n/a     |
| `admin.notice-strips.store`             | NoticeStripController@store                   | `notice_strip.created`          | yes     |
| `admin.notice-strips.update`            | NoticeStripController@update                  | `notice_strip.updated`          | yes     |
| `admin.notice-strips.destroy`           | NoticeStripController@destroy                 | `notice_strip.deleted`          | yes     |
| `admin.notice-strips.toggle`            | NoticeStripController@toggle                  | `notice_strip.toggled`          | yes     |
| `admin.notice-strips.reorder`           | NoticeStripController@reorder                 | `notice_strip.reordered`        | yes     |
| `admin.notifications.read`              | NotificationController@read                   | Exempt: notification read state | n/a     |
| `admin.notifications.read-all`          | NotificationController@readAll                | Exempt: notification read state | n/a     |
| `admin.settings.update`                 | SiteSettingController@update                  | `settings.updated`              | yes     |
| `admin.settings.profile.update`         | ProfileController@update                      | `profile.updated`               | yes     |
| `admin.settings.password.update`        | PasswordController@update                     | `profile.password_changed`      | yes     |
| `admin.slugs.transliterate`             | SlugController@transliterate                  | Exempt: JSON slug lookup        | n/a     |
| `admin.tags.store`                      | TagController@store                           | `tag.created`                   | yes     |
| `admin.tags.update`                     | TagController@update                          | `tag.updated`                   | yes     |
| `admin.tags.destroy`                    | TagController@destroy                         | `tag.deleted`                   | yes     |
| `admin._kit.reorder`                    | Local closure                                 | Exempt: local-only UI kit demo  | n/a     |
| `login.store`                           | AuthenticatedSessionController@store          | Exempt: authentication session  | n/a     |
| `logout`                                | AuthenticatedSessionController@destroy        | Exempt: authentication session  | n/a     |
| `password.email`                        | PasswordResetLinkController@store             | Exempt: authentication flow     | n/a     |
| `password.update`                       | NewPasswordController@store                   | Exempt: authentication flow     | n/a     |
| `verification.send`                     | EmailVerificationNotificationController@store | Exempt: authentication flow     | n/a     |
