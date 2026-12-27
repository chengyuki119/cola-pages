# ═══════════════════════════════════════════════════════════════════════════
# 语言目录生成器（20261129 改造：中文=默认根路径，英文=/en/ 前缀）
#
#   中文（默认，根路径）        英文（/en/ 前缀）
#   /                     →   /en/
#   /shop/                →   /en/shop/
#   /bjd/                 →   /en/bjd/
#   ……其余页面同理
#
# 做三件事：
#   1. 给根路径的中文页补 SEO 头：canonical / hreflang(zh-Hans, en, x-default) / og / twitter
#   2. 由根路径中文页生成 /en/ 英文镜像：站内页面链接加 /en 前缀、<html lang> 和标题换英文、
#      canonical 与 og:url 指向 /en/ 地址（资源 /css /js /img 仍留在根目录共用）
#   3. 旧 /zh/... 目录全部改成跳转页：把旧链接送回对应的中文默认路径（不 404、保留 query/hash）
#   4. 顺带重写 sitemap.xml / robots.txt
#
# 用法（在任意目录执行）：
#   powershell -NoProfile -File tools/build-lang.ps1
# 注意：改完根路径的中文页后重跑本脚本，/en/ 会自动同步。别手改 /en/ 和 /zh/ 里的文件。
# ═══════════════════════════════════════════════════════════════════════════
$ErrorActionPreference = 'Stop'
$script:Root = Split-Path -Parent $PSScriptRoot
$script:Site = 'https://yukicheng.com'
$script:Ver = '20261129A'

# 有中英双路径的页面（相对路径；必须与 js/lang-path.js 的 ROUTES 一致）
$script:Pages = @(
  '/',
  '/shop/',
  '/bjd/',
  '/color-card/',
  '/works/',
  '/photos/',
  '/askbox/',
  '/about/',
  '/account/',
  '/policies/',
  '/faq/',
  '/brand/',
  '/how-to-order/',
  '/service/',
  '/tracking/',
  '/privacy-policy/',
  '/terms-of-service/',
  '/return-policy/',
  '/shipping-policy/',
  '/bjdselfie/',
  '/foodie/',
  '/foodie/map/',
  '/foodie/restaurant/',
  '/what-to-eat/',
  '/collection/',
  '/circle/',
  '/circle/oc/',
  '/receipt/',
  '/foodie/recommend/'
)

# 站内一级路径（链接改前缀时只认这些；css/js/img/photos/admin.html 不动）
$script:Segments = @($script:Pages | Where-Object { $_ -ne '/' } | ForEach-Object { ($_ -split '/')[1] })

# 标题（键 = 页面当前的 <title>，取自 site-common.js 的 TITLE_MAP）
$script:Titles = @{
  '小票收据 · Yuki / 柚子'         = @{ zh = '小票收据 · Yuki / 柚子'; en = 'Receipt · Yuki' }
  '小柚的小世界'                    = @{ zh = '小柚的小世界'; en = 'My Little World · Yuki' }
  '关于 Snow Yuzu · 小柚的小世界'   = @{ zh = '关于 Snow Yuzu · 小柚的小世界'; en = 'About Snow Yuzu · My Little World' }
  "我的账号 · Yuki's Shop"          = @{ zh = "我的账号 · Yuki's Shop"; en = "My Account · Yuki's Shop" }
  '联系我们 · Yuki / 柚子'          = @{ zh = '联系我们 · Yuki / 柚子'; en = 'Contact Us · Yuki' }
  'BJD · Yuki / 柚子'               = @{ zh = 'BJD · Yuki / 柚子'; en = 'BJD · Yuki / 柚子' }
  'BJD萌物自拍 · Yuki / 柚子'       = @{ zh = 'BJD萌物自拍 · Yuki / 柚子'; en = 'BJD Doll Selfies · Yuki' }
  '品牌介绍 · Snow Yuzu'            = @{ zh = '品牌介绍 · Snow Yuzu'; en = 'About the Brand · Snow Yuzu' }
  '收藏展示 · Yuki / 柚子'          = @{ zh = '收藏展示 · Yuki / 柚子'; en = 'Collection Display · Yuki' }
  'Color Cards · Yuki / 柚子'       = @{ zh = '色卡 · Yuki / 柚子'; en = 'Color Cards · Yuki / 柚子' }
  '常见问题 FAQ · Snow Yuzu'        = @{ zh = '常见问题 FAQ · Snow Yuzu'; en = 'FAQ · Snow Yuzu' }
  'Photo Gallery · Yuki / 柚子'     = @{ zh = '照片墙 · Yuki / 柚子'; en = 'Photo Gallery · Yuki / 柚子' }
  '网站政策 · Snow Yuzu'            = @{ zh = '网站政策 · Snow Yuzu'; en = 'Policies · Snow Yuzu' }
  '隐私政策 · Snow Yuzu'            = @{ zh = '隐私政策 · Snow Yuzu'; en = 'Privacy Policy · Snow Yuzu' }
  '退货与退款政策 · Snow Yuzu'      = @{ zh = '退货与退款政策 · Snow Yuzu'; en = 'Return & Refund Policy · Snow Yuzu' }
  '客户服务 · Snow Yuzu'            = @{ zh = '客户服务 · Snow Yuzu'; en = 'Customer Service · Snow Yuzu' }
  '配送政策 · Snow Yuzu'            = @{ zh = '配送政策 · Snow Yuzu'; en = 'Shipping Policy · Snow Yuzu' }
  "小柚的小铺 · Yuki's Shop"        = @{ zh = '小柚的小铺'; en = "Yuki's Shop" }
  '服务条款 · Snow Yuzu'            = @{ zh = '服务条款 · Snow Yuzu'; en = 'Terms of Service · Snow Yuzu' }
  '物流查询 · Snow Yuzu'            = @{ zh = '物流查询 · Snow Yuzu'; en = 'Track Your Order · Snow Yuzu' }
  '稿件展示 · Yuki / 柚子'          = @{ zh = '稿件展示 · Yuki / 柚子'; en = 'Commissions · Yuki' }
  '原创圈 · Yuki / 柚子'            = @{ zh = '原创圈 · Yuki / 柚子'; en = 'Original Circle · Yuki' }
  '我的OC · Yuki / 柚子'            = @{ zh = '我的OC · Yuki / 柚子'; en = 'My OCs · Yuki' }
  'Foodie Map · Snow Yuzu'          = @{ zh = 'Foodie Map · Snow Yuzu'; en = 'Foodie Map · Snow Yuzu' }
  'Restaurant · Foodie Map · Snow Yuzu' = @{ zh = 'Restaurant · Foodie Map · Snow Yuzu'; en = 'Restaurant · Foodie Map · Snow Yuzu' }
  'What To Eat Today · Foodie Map · Snow Yuzu' = @{ zh = 'What To Eat Today · Foodie Map · Snow Yuzu'; en = 'What To Eat Today · Foodie Map · Snow Yuzu' }
  'How to Order · Snow Yuzu'        = @{ zh = 'How to Order · Snow Yuzu'; en = 'How to Order · Snow Yuzu' }
}

$script:DescZh = '欢迎来到小柚的小世界 ♡'
$script:DescEn = "Welcome to Yuki's Little World ♡"

$enc = New-Object System.Text.UTF8Encoding($false)

function Read-Utf8([string]$p) { [System.IO.File]::ReadAllText($p, [System.Text.Encoding]::UTF8) }
function Write-Utf8([string]$p, [string]$t) {
  $d = Split-Path -Parent $p
  if (-not (Test-Path -LiteralPath $d)) { New-Item -ItemType Directory -Path $d -Force | Out-Null }
  [System.IO.File]::WriteAllText($p, $t, $enc)
}

function Strip-SeoBlock([string]$h) {
  return [regex]::Replace($h, '(?s)[ \t]*<!-- yk-seo:begin -->.*?<!-- yk-seo:end -->\s*', '')
}
function Strip-OgMeta([string]$h) {
  $h = [regex]::Replace($h, '(?m)^[ \t]*<meta property="og:[^>]*>[ \t]*\r?\n', '')
  $h = [regex]::Replace($h, '(?m)^[ \t]*<meta name="twitter:[^>]*>[ \t]*\r?\n', '')
  $h = [regex]::Replace($h, '(?m)^[ \t]*<link rel="canonical"[^>]*>[ \t]*\r?\n', '')
  return $h
}
function Bump-Ver([string]$h) {
  return [regex]::Replace($h, '(lang-path|site-menu|site-common|page-covers)\.js\?v=[0-9A-Za-z]+', ('$1.js?v=' + $script:Ver))
}
function Get-Title([string]$base, [string]$lang) {
  if ($script:Titles.ContainsKey($base)) { return $script:Titles[$base][$lang] }
  return $base
}
function New-SeoBlock([bool]$isEn, [string]$pagePath, [string]$title, [string]$desc) {
  $zhUrl = if ($pagePath -eq '/') { "$($script:Site)/" } else { "$($script:Site)$pagePath" }
  $enUrl = if ($pagePath -eq '/') { "$($script:Site)/en/" } else { "$($script:Site)/en$pagePath" }
  $url = if ($isEn) { $enUrl } else { $zhUrl }
  $loc = if ($isEn) { 'en_US' } else { 'zh_CN' }
  $alt = if ($isEn) { 'zh_CN' } else { 'en_US' }
  $img = "$($script:Site)/og-image.jpg"
  $nl = "`r`n"
  return @(
    '<!-- yk-seo:begin -->',
    ('<link rel="canonical" href="' + $url + '">'),
    ('<link rel="alternate" hreflang="zh-Hans" href="' + $zhUrl + '">'),
    ('<link rel="alternate" hreflang="en" href="' + $enUrl + '">'),
    ('<link rel="alternate" hreflang="x-default" href="' + $zhUrl + '">'),
    ('<meta property="og:type" content="website">'),
    ('<meta property="og:site_name" content="小柚的小世界">'),
    ('<meta property="og:title" content="' + $title + '">'),
    ('<meta property="og:description" content="' + $desc + '">'),
    ('<meta property="og:image" content="' + $img + '">'),
    ('<meta property="og:url" content="' + $url + '">'),
    ('<meta property="og:locale" content="' + $loc + '">'),
    ('<meta property="og:locale:alternate" content="' + $alt + '">'),
    ('<meta name="twitter:card" content="summary_large_image">'),
    ('<meta name="twitter:title" content="' + $title + '">'),
    ('<meta name="twitter:description" content="' + $desc + '">'),
    ('<meta name="twitter:image" content="' + $img + '">'),
    '<!-- yk-seo:end -->'
  ) -join $nl
}
function Insert-Seo([string]$h, [string]$block) {
  $i = $h.LastIndexOf('</title>')
  if ($i -ge 0) {
    $at = $i + '</title>'.Length
    return $h.Insert($at, "`r`n" + $block)
  }
  $j = $h.LastIndexOf('</head>')
  if ($j -lt 0) { throw '找不到 </title> 或 </head>，无法插入 SEO 头' }
  return $h.Insert($j, $block + "`r`n")
}
function File-OfPage([string]$p) {
  if ($p -eq '/') { return 'index.html' }
  return $p.TrimStart('/') + 'index.html'
}

# 站内页面链接加 /en 前缀（只动 href="/x..."、data-href="/x..." 这类根相对路径）
$script:EnHrefChanged = 0
$enEval = [System.Text.RegularExpressions.MatchEvaluator]{
  param($m)
  $attr = $m.Groups[1].Value
  $val = $m.Groups[2].Value
  if ($val -eq '' -or $val.StartsWith('/en') -or $val.StartsWith('/zh') -or $val.StartsWith('//')) { return $m.Value }
  if ($val -match '^/(\?|#|$)') { $script:EnHrefChanged++; return $attr + '="/en' + $val + '"' } # 首页 / 带 query、hash 的根链接
  $seg = ($val.TrimStart('/') -split '[\/?#]')[0]
  if ($script:Segments -notcontains $seg) { return $m.Value }
  $script:EnHrefChanged++
  return $attr + '="/en' + $val + '"'
}
function Convert-ToEn([string]$h, [string]$pagePath, [string]$title) {
  $h = [regex]::Replace($h, '(href|data-href)="(/[^"]*)"', $enEval)
  $h = $h -replace '<html lang="zh[^"]*"', '<html lang="en"'
  $h = [regex]::Replace($h, '<title>.*?</title>', ('<title>' + $title + '</title>'))
  return $h
}

# ── 1) 根路径中文页：版本号 + SEO 头 ──
$report = @()
foreach ($p in $script:Pages) {
  $f = Join-Path $script:Root (File-OfPage $p)
  if (-not (Test-Path -LiteralPath $f)) { Write-Host "缺页，跳过：$p"; continue }
  $h = Read-Utf8 $f
  $base = [regex]::Match($h, '<title>(.*?)</title>').Groups[1].Value
  $zhTitle = Get-Title $base 'zh'
  $h = Strip-SeoBlock $h
  $h = Strip-OgMeta $h
  $h = Bump-Ver $h
  $h = $h -replace '<html lang="en"', '<html lang="zh-CN"' # 中文页静态 lang 必须是中文（运行时由 lang-path 接管）
  $h = Insert-Seo $h (New-SeoBlock $false $p $zhTitle $script:DescZh)
  Write-Utf8 $f $h
  $report += $p
}

# ── 2) 生成 /en/ 英文镜像 ──
$enReport = @()
foreach ($p in $script:Pages) {
  $src = Join-Path $script:Root (File-OfPage $p)
  if (-not (Test-Path -LiteralPath $src)) { continue }
  $h = Read-Utf8 $src
  $base = [regex]::Match($h, '<title>(.*?)</title>').Groups[1].Value
  $enTitle = Get-Title $base 'en'
  $h = Strip-SeoBlock $h
  $h = Convert-ToEn $h $p $enTitle
  $h = Insert-Seo $h (New-SeoBlock $true $p $enTitle $script:DescEn)
  $out = Join-Path $script:Root ('en/' + (File-OfPage $p))
  Write-Utf8 $out $h
  $enReport += $p
}

# ── 3) 旧 /zh/... 全部改成跳转页 ──
$zhReport = @()
foreach ($p in $script:Pages) {
  $zhPath = if ($p -eq '/') { '/' } else { $p }
  $stub = @(
    '<!DOCTYPE html>',
    '<html lang="zh-CN"><head><meta charset="utf-8">',
    '<title>页面搬到新地址啦 · 小柚的小世界</title>',
    ('<link rel="canonical" href="' + $script:Site + $zhPath + '">'),
    '<meta name="robots" content="noindex, follow">',
    ('<meta http-equiv="refresh" content="0;url=' + $zhPath + '">'),
    '<script>/* 20261129：中文回到默认根路径，旧的 /zh/... 链接在这里一律送回对应中文页（保留 query 与 hash） */',
    '(function(){var q=location.search+location.hash;var p=location.pathname.replace(/^\/zh(?=\/|$)/,"");location.replace((p||"/")+q);})();',
    '</script>',
    ('</head><body style="font-family:system-ui,-apple-system,sans-serif;color:#65515D;background:#FFF8FA;padding:48px 20px;text-align:center;">'),
    ('<p>这一页搬到新地址了：<a href="' + $zhPath + '">' + $zhPath + '</a></p>'),
    '</body></html>'
  ) -join "`r`n"
  $out = Join-Path $script:Root ('zh/' + (File-OfPage $p))
  Write-Utf8 $out $stub
  $zhReport += $p
}

# ── 4) sitemap.xml / robots.txt ──
$today = '2026-11-29'
$sm = New-Object System.Collections.Generic.List[string]
$sm.Add('<?xml version="1.0" encoding="UTF-8"?>')
$sm.Add('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">')
foreach ($p in $script:Pages) {
  if ($p -eq '/foodie/') { continue } # /foodie/ 只是跳到 /foodie/map/ 的旧入口，不进 sitemap
  $zhUrl = if ($p -eq '/') { "$($script:Site)/" } else { "$($script:Site)$p" }
  $enUrl = if ($p -eq '/') { "$($script:Site)/en/" } else { "$($script:Site)/en$p" }
  $links = ('    <xhtml:link rel="alternate" hreflang="zh-Hans" href="' + $zhUrl + '"/>' + "`r`n" +
            '    <xhtml:link rel="alternate" hreflang="en" href="' + $enUrl + '"/>' + "`r`n" +
            '    <xhtml:link rel="alternate" hreflang="x-default" href="' + $zhUrl + '"/>')
  $sm.Add('  <url>')
  $sm.Add('    <loc>' + $zhUrl + '</loc>')
  $sm.Add('    <lastmod>' + $today + '</lastmod>')
  $sm.Add($links)
  $sm.Add('  </url>')
  $sm.Add('  <url>')
  $sm.Add('    <loc>' + $enUrl + '</loc>')
  $sm.Add('    <lastmod>' + $today + '</lastmod>')
  $sm.Add($links)
  $sm.Add('  </url>')
}
$sm.Add('</urlset>')
Write-Utf8 (Join-Path $script:Root 'sitemap.xml') ($sm -join "`r`n")

$robots = @(
  'User-agent: *',
  'Allow: /',
  'Disallow: /admin.html',
  'Disallow: /zh/',
  '',
  ('Sitemap: ' + $script:Site + '/sitemap.xml')
) -join "`r`n"
Write-Utf8 (Join-Path $script:Root 'robots.txt') $robots

Write-Host ("中文页（根路径）已补 SEO 头：{0} 个" -f $report.Count)
Write-Host ("英文镜像（/en/）已生成：{0} 个页面，改写站内链接 {1} 处" -f $enReport.Count, $script:EnHrefChanged)
Write-Host ("旧 /zh/ 跳转页已生成：{0} 个" -f $zhReport.Count)
Write-Host 'sitemap.xml / robots.txt 已重写'
