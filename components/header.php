<?php
if ($this->is('post')):
    $avatar = getAuthorAvatar($this->author->mail, $this->options);
else:
    // index/category/search/tag/author/date 等归档页统一使用站点配置头像
    $avatar = $this->options->headerAvatarUrl;
    // 判断是否有@符号
    if (strpos($avatar, '@') !== false) {
        $avatar = getAuthorAvatar($avatar, $this->options);
    } else {
        $avatar = getImageUrl($avatar);
    }
endif;

$gender = $this->options->headerGender;

// 卡片背景图片链接留空时，启用猫咪互动视频背景（视频源为抖音外链，poster 兜底图在 assets/cat/）
$headerImage = trim((string) $this->options->headerImage);
$useCatBackground = ('' === $headerImage);
?>
<header class="site__header<?php echo $useCatBackground ? ' site__header--cat' : ''; ?>"<?php if (!$useCatBackground): ?> style="background-image: url(<?php echo getImageUrl($headerImage); ?>);"<?php endif; ?>>
<?php if ($useCatBackground): ?>
    <div class="cat-bg">
        <img class="cat-poster" src="<?php $this->options->themeUrl(); ?>assets/cat/poster.webp" aria-hidden="true" alt="" onerror="this.remove()">
        <video class="cat-video" data-clip="a1" preload="none" muted playsinline aria-hidden="true"></video>
        <video class="cat-video" data-clip="a2" preload="none" muted playsinline aria-hidden="true"></video>
        <video class="cat-video" data-clip="b1" preload="none" muted playsinline aria-hidden="true"></video>
        <video class="cat-video" data-clip="b2" preload="none" muted playsinline aria-hidden="true"></video>
        <video class="cat-video" data-clip="c1" preload="none" muted playsinline aria-hidden="true"></video>
        <video class="cat-video" data-clip="d1" preload="none" muted playsinline aria-hidden="true"></video>
        <video class="cat-video" data-clip="d2" preload="none" muted playsinline aria-hidden="true"></video>
        <video class="cat-video" data-clip="e1" preload="none" muted playsinline aria-hidden="true"></video>
        <video class="cat-video" data-clip="e4" preload="none" muted playsinline aria-hidden="true"></video>
        <div class="cat-hotspot"></div>
    </div>
    <script src="<?php $this->options->themeUrl(); ?>assets/cat/cat.js?v=<?php echo filemtime(__DIR__ . '/../assets/cat/cat.js'); ?>" defer></script>
<?php endif; ?>
    <div class="header__content">
        <div class="header__logo">
            <img src="<?php echo htmlspecialchars($avatar); ?>"
                alt="<?php echo htmlspecialchars($this->author->name); ?>">
        </div>
        <div class="header__title">
            <span><?php $this->options->title(); ?></span>
            <?php if ($gender != 'none'): ?>
                <?php echo getSvg('gender-' . $gender, 'header__gender'); ?>
            <?php endif; ?>
        </div>
        <div class="header__description"><?php $this->options->description(); ?></div>
    </div>
</header>