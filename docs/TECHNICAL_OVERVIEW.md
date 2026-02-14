# Technical Overview

## 1. 技术栈

- **Browser Automation**: Puppeteer Core
- **Runtime**: Node.js
- **Browser**: Chromium (system package)
- **Image Generation**: Pillow

## 2. 自动发布链路（普通图文）

1. 读取本地 Cookie（`web_session` / `id_token` 等）
2. 打开 `creator.xiaohongshu.com/publish/publish`
3. 切换标签到「上传图文」
4. 上传图片（必须有图，页面才会出现标题/正文编辑区）
5. 填写标题（input）
6. 填写正文（`.tiptap.ProseMirror`）
7. 验证入框成功（标题值与正文长度）
8. 非 `--publish`：截图并退出；`--publish`：点击发布并等待结果

## 3. 为什么“看起来输入了但实际上没入框”

动态编辑器可能在失焦、遮罩层、或异步渲染阶段吞掉键盘事件。

本项目的处理是：

- 输入后立即读取输入框值（标题）
- 输入后读取编辑器 `innerText.length`（正文）
- 小于阈值直接报错，避免“空发帖”

## 4. 低内存优化

Chromium 启动参数：

- `--no-sandbox`
- `--disable-dev-shm-usage`
- `--single-process`
- `--no-zygote`
- `--disable-gpu`
- `--disable-extensions`
- `--js-flags=--max-old-space-size=192`

## 5. 关键失败类型

- `AUTH_FAIL`: Cookie 过期或失效
- `TAB_SWITCH_FAIL`: 没有找到「上传图文」
- `NO_IMAGE_INPUT`: 上传控件不可见或页面结构变化
- `NO_TITLE_INPUT`: 标题输入框不可用
- `NO_CONTENT_EDITOR`: 正文编辑器不可用
- `CONTENT_NOT_FILLED`: 键入后正文长度校验失败

## 6. 后续可扩展

- 定时任务（cron）
- 发布前人工审核队列
- 评论区自动补充文案
- 多模板封面生成
