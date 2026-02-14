# xhs-auto-poster

一个面向低配云服务器的**小红书普通图文自动发布**脚本项目（Puppeteer + Chromium）。

> 默认 `dry-run`（不点击发布），加 `--publish` 才会真发。

## 功能

- 自动登录（基于浏览器 Cookie）
- 进入创作中心并切换到「上传图文」
- 上传单张封面图
- 自动填写标题与正文
- 可选真实发布（`--publish`）
- 自动校验“标题/正文是否真的入框”
- 生成调试截图，便于排错

## 为什么需要它

小红书 Web 创作页是动态页面，且在低内存机器上跑浏览器时容易不稳定。本项目围绕以下目标优化：

- **1C1G / 2C2G 机器可运行**
- 发布流程可重复执行
- 失败有可读错误码（如 `AUTH_FAIL`、`NO_CONTENT_EDITOR`）

## 目录结构

- `src/post_note.js`：主发布脚本（普通图文）
- `src/generate_cover.py`：生成默认动漫风小龙虾封面
- `scripts/setup_debian.sh`：Debian/Ubuntu 依赖安装脚本
- `docs/TECHNICAL_OVERVIEW.md`：技术原理与流程说明

## 环境要求

- Node.js 20+
- Chromium
- `puppeteer-core`
- Python3 + Pillow（仅生成封面图时需要）

## 快速开始

### 1) 安装依赖（Debian/Ubuntu）

```bash
bash scripts/setup_debian.sh
```

### 2) 安装 Node 依赖

```bash
npm install
```

### 3) 生成默认封面（可选）

```bash
python3 src/generate_cover.py --output assets/xhs_default.png
```

### 4) 准备 Cookie

将 Cookie 字符串保存到文件，例如：

```bash
echo 'abRequestId=...; a1=...; web_session=...; id_token=...' > ~/.xhs_cookies
chmod 600 ~/.xhs_cookies
```

### 5) 先 dry-run（推荐）

```bash
node src/post_note.js \
  --title "自动化测试" \
  --content "这是一条测试内容" \
  --cookie ~/.xhs_cookies \
  --image assets/xhs_default.png
```

### 6) 真实发布

```bash
node src/post_note.js \
  --title "自动化真实发布" \
  --content "这条会真实点击发布" \
  --cookie ~/.xhs_cookies \
  --image assets/xhs_default.png \
  --publish
```

## 参数说明

- `--title`：标题（脚本会截断到 20 字符）
- `--content`：正文（脚本会截断到 900 字符）
- `--cookie`：Cookie 文件路径（默认 `~/.xhs_cookies`）
- `--image`：图片路径（默认 `assets/xhs_default.png`）
- `--chromium`：Chromium 可执行路径（默认 `/usr/bin/chromium`）
- `--publish`：启用真实发布（默认关闭）

## 合规提醒

- 请确保账号与内容符合小红书平台规则。
- 请勿用于刷量、批量营销、违规搬运。
- 本项目仅用于自动化技术研究与个人效率工具场景。

## License

MIT
